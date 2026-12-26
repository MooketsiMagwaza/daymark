//! Everything Daymark does to files. It writes only inside the workspace folder, and never deletes: replaced and
//! removed files are kept in `.daymark/trash`.
use serde::{Deserialize, Serialize};
use std::{
    fs, io,
    path::{Component, Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

const LARGEST: u64 = 8 * 1024 * 1024;

#[derive(Serialize)]
pub struct TextFile {
    pub path: String,
    pub text: String,
}

#[derive(Serialize)]
pub struct Entry {
    pub name: String,
    pub path: String,
    pub kind: &'static str,
    pub size: Option<u64>,
    pub modified: String,
}

#[derive(Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum Operation {
    Write { path: String, text: String, was: Option<String> },
    Move { from: String, path: String },
    Trash { path: String },
}

fn problem(message: impl Into<String>) -> io::Error {
    io::Error::other(message.into())
}

/// Turns a path from the page into one inside the workspace, or refuses it.
fn inside(root: &Path, relative: &str) -> io::Result<PathBuf> {
    let path = Path::new(relative);
    let plain = path.components().all(|part| matches!(part, Component::Normal(_)));
    if relative.is_empty() || !plain || relative.contains('\\') {
        return Err(problem(format!("{relative} is not a workspace path")));
    }
    // A link inside the workspace must not lead a write somewhere else.
    let mut at = root.to_path_buf();
    for part in path.components() {
        at.push(part);
        if at.symlink_metadata().is_ok_and(|meta| meta.file_type().is_symlink()) {
            return Err(problem(format!("{relative} goes through a link")));
        }
    }
    Ok(at)
}

fn stamp() -> u128 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|time| time.as_millis()).unwrap_or_default()
}

fn trash_place(root: &Path, relative: &str) -> io::Result<PathBuf> {
    let name = relative.replace('/', " - ");
    let folder = root.join(".daymark/trash");
    fs::create_dir_all(&folder)?;
    let first = stamp();
    Ok((0..).map(|step| folder.join(format!("{} {name}", first + step))).find(|path| !path.exists()).unwrap())
}

/// Writes beside the target, then swaps it in, so a crash never leaves half a file.
fn write_whole(target: &Path, text: &str) -> io::Result<()> {
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent)?;
    }
    let beside = target.with_file_name(format!(".daymark-{}.tmp", stamp()));
    let result = (|| {
        let mut file = fs::File::create(&beside)?;
        io::Write::write_all(&mut file, text.as_bytes())?;
        file.sync_all()?;
        fs::rename(&beside, target)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&beside);
    }
    result
}

pub fn apply(root: &Path, operations: &[Operation]) -> io::Result<()> {
    // Check every path first, so a bad one stops the save before anything changes.
    for operation in operations {
        match operation {
            Operation::Write { path, .. } | Operation::Trash { path } => drop(inside(root, path)?),
            Operation::Move { from, path } => {
                inside(root, from)?;
                inside(root, path)?;
            }
        }
    }
    for operation in operations {
        match operation {
            Operation::Trash { path } => {
                let target = inside(root, path)?;
                if target.exists() {
                    fs::rename(&target, trash_place(root, path)?)?;
                }
            }
            Operation::Move { from, path } => {
                let (source, target) = (inside(root, from)?, inside(root, path)?);
                if !source.exists() {
                    continue;
                }
                if target.exists() {
                    fs::rename(&target, trash_place(root, path)?)?;
                }
                if let Some(parent) = target.parent() {
                    fs::create_dir_all(parent)?;
                }
                fs::rename(&source, &target)?;
            }
            Operation::Write { path, text, was } => {
                let target = inside(root, path)?;
                // Someone else changed this file since Daymark read it: keep their version.
                if let Ok(current) = fs::read(&target) {
                    let expected = was.as_deref().map(str::as_bytes);
                    if expected != Some(current.as_slice()) && current != text.as_bytes() {
                        fs::write(trash_place(root, path)?, &current)?;
                    }
                }
                write_whole(&target, text)?;
            }
        }
    }
    Ok(())
}

/// Reads the files Daymark understands: each project's details, log, board, and notes.
pub fn read(root: &Path) -> io::Result<Vec<TextFile>> {
    let mut found = Vec::new();
    let mut take = |path: PathBuf, relative: String| -> io::Result<()> {
        let Ok(meta) = path.symlink_metadata() else { return Ok(()) };
        if !meta.is_file() {
            return Ok(());
        }
        if meta.len() > LARGEST {
            return Err(problem(format!("{relative} is too large to open")));
        }
        found.push(TextFile { text: String::from_utf8_lossy(&fs::read(&path)?).into_owned(), path: relative });
        Ok(())
    };
    take(root.join(".daymark/settings.json"), ".daymark/settings.json".into())?;
    let mut projects: Vec<_> = fs::read_dir(root)?.filter_map(Result::ok).filter(|entry| entry.file_type().is_ok_and(|kind| kind.is_dir())).collect();
    projects.sort_by_key(|entry| entry.file_name());
    for project in projects {
        let (Ok(name), folder) = (project.file_name().into_string(), project.path()) else { continue };
        if name.starts_with('.') || !folder.join("project.json").is_file() {
            continue;
        }
        for file in ["project.json", "log.json", "board.canvas"] {
            take(folder.join(file), format!("{name}/{file}"))?;
        }
        let mut notes: Vec<_> = fs::read_dir(folder.join("notes")).into_iter().flatten().filter_map(Result::ok).collect();
        notes.sort_by_key(|entry| entry.file_name());
        for note in notes {
            let Ok(file) = note.file_name().into_string() else { continue };
            if !file.starts_with('.') && file.to_lowercase().ends_with(".md") {
                take(note.path(), format!("{name}/notes/{file}"))?;
            }
        }
    }
    Ok(found)
}

pub fn describe(path: &Path) -> Option<Entry> {
    let meta = fs::metadata(path).ok()?;
    let modified = meta.modified().ok().and_then(|time| time.duration_since(UNIX_EPOCH).ok()).map(|time| iso(time.as_secs())).unwrap_or_default();
    Some(Entry {
        name: path.file_name().unwrap_or(path.as_os_str()).to_string_lossy().into_owned(),
        path: path.to_str()?.to_owned(),
        kind: if meta.is_dir() { "folder" } else { "file" },
        size: meta.is_file().then_some(meta.len()),
        modified,
    })
}

/// One level of a folder. Hidden files are left out; very large folders are cut short.
pub fn list(folder: &Path) -> io::Result<Vec<Entry>> {
    let mut entries: Vec<_> = fs::read_dir(folder)?.filter_map(Result::ok).filter(|entry| !entry.file_name().to_string_lossy().starts_with('.')).filter_map(|entry| describe(&entry.path())).collect();
    entries.sort_by(|left, right| left.name.to_lowercase().cmp(&right.name.to_lowercase()));
    entries.truncate(1000);
    Ok(entries)
}

/// Copies files into the project's own folder without replacing anything there.
pub fn keep(root: &Path, project: &str, files: &[PathBuf]) -> io::Result<Vec<Entry>> {
    let folder = inside(root, project)?.join("files");
    fs::create_dir_all(&folder)?;
    let mut kept = Vec::new();
    for file in files {
        let stem = file.file_stem().unwrap_or_default().to_string_lossy();
        let extension = file.extension().map(|part| format!(".{}", part.to_string_lossy())).unwrap_or_default();
        let target = (1..).map(|count| folder.join(if count == 1 { format!("{stem}{extension}") } else { format!("{stem} {count}{extension}") })).find(|path| !path.exists()).unwrap();
        fs::copy(file, &target)?;
        kept.extend(describe(&target));
    }
    Ok(kept)
}

/// Seconds since 1970 as an ISO date, without a date library (Howard Hinnant's civil_from_days).
fn iso(seconds: u64) -> String {
    let (days, rest) = ((seconds / 86400) as i64 + 719_468, seconds % 86400);
    let era = days / 146_097;
    let doe = days - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let (day, month) = (doy - (153 * mp + 2) / 5 + 1, if mp < 10 { mp + 3 } else { mp - 9 });
    let year = yoe + era * 400 + i64::from(month <= 2);
    format!("{year:04}-{month:02}-{day:02}T{:02}:{:02}:{:02}Z", rest / 3600, rest % 3600 / 60, rest % 60)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn write(path: &str, text: &str, was: Option<&str>) -> Operation {
        Operation::Write { path: path.into(), text: text.into(), was: was.map(Into::into) }
    }
    fn trash(root: &Path) -> Vec<String> {
        fs::read_dir(root.join(".daymark/trash")).into_iter().flatten().map(|entry| fs::read_to_string(entry.unwrap().path()).unwrap()).collect()
    }

    #[test]
    fn writes_and_reads_back() {
        let root = tempfile::tempdir().unwrap();
        apply(root.path(), &[write("Shed/project.json", "{}", None), write("Shed/notes/Plan.md", "# Plan", None), write(".daymark/settings.json", "{}", None)]).unwrap();
        fs::create_dir(root.path().join("Not a project")).unwrap();
        fs::write(root.path().join("Not a project/notes.md"), "mine").unwrap();
        let paths: Vec<_> = read(root.path()).unwrap().into_iter().map(|file| file.path).collect();
        assert_eq!(paths, [".daymark/settings.json", "Shed/project.json", "Shed/notes/Plan.md"]);
        assert_eq!(fs::read_dir(root.path().join("Shed")).unwrap().count(), 2, "no temporary files are left");
    }

    #[test]
    fn refuses_paths_outside_and_changes_nothing() {
        let root = tempfile::tempdir().unwrap();
        for path in ["../x", "/etc/x", "a/../../x", "", "a\\..\\x", "./x"] {
            assert!(apply(root.path(), &[write("ok.md", "x", None), write(path, "x", None)]).is_err(), "{path}");
        }
        assert!(!root.path().join("ok.md").exists());
    }

    #[cfg(unix)]
    #[test]
    fn does_not_write_through_links() {
        let (root, other) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
        std::os::unix::fs::symlink(other.path(), root.path().join("Shed")).unwrap();
        assert!(apply(root.path(), &[write("Shed/project.json", "{}", None)]).is_err());
        assert_eq!(fs::read_dir(other.path()).unwrap().count(), 0);
    }

    #[test]
    fn keeps_what_it_replaces_or_removes() {
        let root = tempfile::tempdir().unwrap();
        apply(root.path(), &[write("a.md", "one", None)]).unwrap();
        apply(root.path(), &[write("a.md", "two", Some("one"))]).unwrap();
        assert!(trash(root.path()).is_empty(), "its own earlier version needs no copy");
        fs::write(root.path().join("a.md"), "edited elsewhere").unwrap();
        apply(root.path(), &[write("a.md", "three", Some("two"))]).unwrap();
        assert_eq!(trash(root.path()), ["edited elsewhere"]);
        apply(root.path(), &[Operation::Trash { path: "a.md".into() }]).unwrap();
        assert!(!root.path().join("a.md").exists());
        assert!(trash(root.path()).contains(&"three".to_string()));
    }

    #[test]
    fn moving_onto_a_file_keeps_that_file() {
        let root = tempfile::tempdir().unwrap();
        apply(root.path(), &[write("a.md", "a", None), write("b.md", "b", None), Operation::Move { from: "a.md".into(), path: "b.md".into() }]).unwrap();
        assert_eq!(fs::read_to_string(root.path().join("b.md")).unwrap(), "a");
        assert_eq!(trash(root.path()), ["b"]);
    }

    #[test]
    fn copies_never_replace_and_lists_skip_hidden() {
        let (root, other) = (tempfile::tempdir().unwrap(), tempfile::tempdir().unwrap());
        let source = other.path().join("plan.pdf");
        fs::write(&source, "pdf").unwrap();
        fs::write(other.path().join(".hidden"), "").unwrap();
        for expected in ["plan.pdf", "plan 2.pdf"] {
            assert_eq!(keep(root.path(), "Shed", std::slice::from_ref(&source)).unwrap()[0].name, expected);
        }
        assert_eq!(list(other.path()).unwrap().len(), 1);
        assert!(source.exists());
    }

    #[test]
    fn dates_are_right() {
        assert_eq!(iso(0), "1970-01-01T00:00:00Z");
        assert_eq!(iso(951_782_400), "2000-02-29T00:00:00Z");
        assert_eq!(iso(1_798_243_199), "2026-12-25T23:59:59Z");
    }
}
