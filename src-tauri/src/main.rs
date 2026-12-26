// The desktop shell: a window around the same page, plus the commands it may call. File work is in workspace.rs.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod workspace;

use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_opener::OpenerExt;
use workspace::{Entry, Operation, TextFile};

type Answer<T> = Result<T, String>;

#[derive(Default)]
struct Root(Mutex<Option<PathBuf>>);

fn say(error: impl ToString) -> String {
    error.to_string()
}
fn root(state: &State<Root>) -> Answer<PathBuf> {
    state.0.lock().map_err(say)?.clone().ok_or_else(|| "Choose a Daymark folder first".into())
}
fn note_file(app: &AppHandle) -> Answer<PathBuf> {
    Ok(app.path().app_config_dir().map_err(say)?.join("folder.txt"))
}

/// The folder from last time, if it is still there.
#[tauri::command]
async fn startup(app: AppHandle, state: State<'_, Root>) -> Answer<Option<String>> {
    let Ok(saved) = fs::read_to_string(note_file(&app)?) else { return Ok(None) };
    let folder = PathBuf::from(saved.trim_end_matches('\n'));
    if !folder.is_dir() {
        return Ok(None);
    }
    *state.0.lock().map_err(say)? = Some(folder.clone());
    Ok(folder.to_str().map(Into::into))
}

#[tauri::command]
async fn choose_root(app: AppHandle, state: State<'_, Root>) -> Answer<Option<String>> {
    let Some(picked) = app.dialog().file().set_title("Choose your Daymark folder").blocking_pick_folder() else { return Ok(None) };
    let folder = picked.into_path().map_err(say)?;
    let text = folder.to_str().ok_or("That folder’s name cannot be read")?.to_owned();
    let note = note_file(&app)?;
    fs::create_dir_all(note.parent().unwrap_or(Path::new("."))).map_err(say)?;
    fs::write(note, &text).map_err(say)?;
    *state.0.lock().map_err(say)? = Some(folder);
    Ok(Some(text))
}

#[tauri::command]
async fn read_workspace(state: State<'_, Root>) -> Answer<Vec<TextFile>> {
    workspace::read(&root(&state)?).map_err(say)
}

#[tauri::command]
async fn apply(state: State<'_, Root>, operations: Vec<Operation>) -> Answer<()> {
    workspace::apply(&root(&state)?, &operations).map_err(say)
}

#[tauri::command]
async fn pick(app: AppHandle, kind: String) -> Answer<Vec<Entry>> {
    let dialog = app.dialog().file();
    let picked = match kind.as_str() {
        "folder" => dialog.set_title("Link a folder").blocking_pick_folder().map(|path| vec![path]),
        "file" => dialog.set_title("Find the file").blocking_pick_file().map(|path| vec![path]),
        _ => dialog.set_title("Link files").blocking_pick_files(),
    };
    Ok(picked.unwrap_or_default().into_iter().filter_map(|path| workspace::describe(&path.into_path().ok()?)).collect())
}

#[tauri::command]
async fn keep_copies(app: AppHandle, state: State<'_, Root>, project: String) -> Answer<Vec<Entry>> {
    let root = root(&state)?;
    let picked = app.dialog().file().set_title("Copy files into this project").blocking_pick_files().unwrap_or_default();
    let files: Vec<_> = picked.into_iter().filter_map(|path| path.into_path().ok()).collect();
    if files.is_empty() { Ok(vec![]) } else { workspace::keep(&root, &project, &files).map_err(say) }
}

#[tauri::command]
async fn list_folder(path: PathBuf) -> Answer<Vec<Entry>> {
    workspace::list(&path).map_err(say)
}

#[tauri::command]
async fn missing_paths(paths: Vec<PathBuf>) -> Vec<PathBuf> {
    paths.into_iter().filter(|path| !path.exists()).collect()
}

#[tauri::command]
async fn open_path(app: AppHandle, path: PathBuf) -> Answer<()> {
    if !path.is_absolute() || !path.exists() {
        return Err("That file is no longer there".into());
    }
    app.opener().open_path(path.to_string_lossy(), None::<&str>).map_err(say)
}

#[tauri::command]
async fn reveal_path(app: AppHandle, path: PathBuf) -> Answer<()> {
    app.opener().reveal_item_in_dir(path).map_err(say)
}

#[tauri::command]
async fn open_url(app: AppHandle, url: String) -> Answer<()> {
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("Only web addresses can be opened".into());
    }
    app.opener().open_url(url, None::<&str>).map_err(say)
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .manage(Root::default())
        .invoke_handler(tauri::generate_handler![startup, choose_root, read_workspace, apply, pick, keep_copies, list_folder, missing_paths, open_path, reveal_path, open_url])
        .run(tauri::generate_context!())
        .expect("Daymark could not start");
}
