//! Everything Daymark does to files. It writes only inside the workspace folder, and never deletes: replaced and
//! removed files are kept in `.daymark/trash`.
use serde::{Deserialize, Serialize};
use std::{
    collections::{HashSet, VecDeque},
    fs, io,
    io::Read,
    path::{Component, Path, PathBuf},
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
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

/// Files that may be the missing one. `exact` have the same name and size, or the same size and time under a new name.
#[derive(Serialize, Default)]
pub struct Found {
    pub exact: Vec<Entry>,
    pub close: Vec<Entry>,
}

#[derive(Serialize)]
pub struct Preview {
    pub kind: &'static str,
    pub mime: &'static str,
    pub text: String,
    pub cut: bool,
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
    for file in [".daymark/settings.json", ".daymark/people.json", ".daymark/calendars.json"] {
        take(root.join(file), file.into())?;
    }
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
        for (kind, ending) in [("notes", ".md"), ("mindmaps", ".md"), ("canvases", ".json")] {
            let mut pages: Vec<_> = fs::read_dir(folder.join(kind)).into_iter().flatten().filter_map(Result::ok).collect();
            pages.sort_by_key(|entry| entry.file_name());
            for page in pages {
                let Ok(file) = page.file_name().into_string() else { continue };
                if !file.starts_with('.') && file.to_lowercase().ends_with(ending) {
                    take(page.path(), format!("{name}/{kind}/{file}"))?;
                }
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

/// Whether a change here is worth reading again. Daymark's own trash and half-written files are not.
pub fn matters(root: &Path, path: &Path) -> bool {
    let Ok(inside) = path.strip_prefix(root) else { return false };
    let parts: Vec<_> = inside.components().map(|part| part.as_os_str().to_string_lossy()).collect();
    !parts.is_empty() && !(parts[0] == ".daymark" && parts.get(1).is_some_and(|part| part == "trash" || part == "moving")) && !parts.iter().any(|part| part.starts_with(".daymark-"))
}

/// Looks for a file that moved: near where it was, in the other linked folders, and in the workspace. If it is in none of
/// them, the two folders above are next. It stops after three seconds or 200,000 items, and never follows links.
pub fn find_moved(old: &Path, folder: bool, size: Option<u64>, modified: &str, near: impl Iterator<Item = PathBuf>) -> Found {
    let started = Instant::now();
    let mut found = Found::default();
    let Some(name) = old.file_name() else { return found };
    let mut queue: VecDeque<(PathBuf, u8)> = VecDeque::new();
    // The top of a disk is never searched.
    let mut above = old.ancestors().skip(1).skip_while(|path| !path.is_dir()).filter(|path| path.parent().is_some()).take(3);
    queue.extend(above.next().map(|path| (path.to_path_buf(), 0)));
    queue.extend(near.map(|path| (path, 0)));
    let (mut seen, mut looked) = (HashSet::new(), 0);
    while let Some((at, depth)) = queue.pop_front().or_else(|| above.next().filter(|_| found.exact.is_empty()).map(|path| (path.to_path_buf(), 0))) {
        if !seen.insert(at.clone()) {
            continue;
        }
        for entry in fs::read_dir(&at).into_iter().flatten().filter_map(Result::ok) {
            looked += 1;
            if looked > 200_000 || started.elapsed() > Duration::from_secs(3) || found.exact.len() + found.close.len() >= 8 {
                return found;
            }
            let (Ok(kind), label) = (entry.file_type(), entry.file_name()) else { continue };
            if label.to_string_lossy().starts_with('.') || label == "node_modules" || kind.is_symlink() {
                continue;
            }
            let path = entry.path();
            if kind.is_dir() && depth < 8 {
                queue.push_back((path.clone(), depth + 1));
            }
            let same_name = label == name;
            let same_kind = kind.is_dir() == folder;
            if !same_kind || (!same_name && (folder || path.extension() != old.extension())) {
                continue;
            }
            let Some(details) = describe(&path) else { continue };
            let same_size = size.is_some_and(|size| size > 0 && details.size == Some(size));
            if (same_name && (folder || same_size)) || (same_size && !modified.is_empty() && details.modified == modified) {
                found.exact.push(details);
            } else if same_name {
                found.close.push(details);
            }
        }
    }
    found
}

const LARGEST_IMAGE: u64 = 40 * 1024 * 1024;
const PREVIEW_TEXT: u64 = 64 * 1024;

fn image_type(start: &[u8]) -> Option<&'static str> {
    match start {
        [0x89, b'P', b'N', b'G', ..] => Some("image/png"),
        [0xFF, 0xD8, 0xFF, ..] => Some("image/jpeg"),
        [b'G', b'I', b'F', b'8', ..] => Some("image/gif"),
        [b'R', b'I', b'F', b'F', _, _, _, _, b'W', b'E', b'B', b'P', ..] => Some("image/webp"),
        [b'B', b'M', ..] if start.len() > 26 && start[6..10] == [0; 4] => Some("image/bmp"),
        [_, _, _, _, b'f', b't', b'y', b'p', b'a', b'v', b'i', b'f', ..] => Some("image/avif"),
        _ => None,
    }
}

/// What a file looks like, judged by its contents and not its name.
pub fn preview(path: &Path) -> io::Result<Preview> {
    let none = Preview { kind: "none", mime: "", text: String::new(), cut: false };
    let meta = fs::metadata(path)?;
    if !meta.is_file() {
        return Ok(none);
    }
    let mut start = Vec::new();
    fs::File::open(path)?.take(PREVIEW_TEXT).read_to_end(&mut start)?;
    let is_svg = path.extension().is_some_and(|part| part.eq_ignore_ascii_case("svg"));
    if let Some(mime) = image_type(&start).or(is_svg.then_some("image/svg+xml")) {
        return Ok(if meta.len() <= LARGEST_IMAGE { Preview { kind: "image", mime, ..none } } else { none });
    }
    let cut = meta.len() > start.len() as u64;
    // The cut can fall in the middle of a letter; anything else that is not UTF-8 is not text.
    let end = match std::str::from_utf8(&start) {
        Ok(_) => start.len(),
        Err(error) if cut && error.error_len().is_none() => error.valid_up_to(),
        Err(_) => return Ok(none),
    };
    if start[..end].contains(&0) || end == 0 {
        return Ok(none);
    }
    Ok(Preview { kind: "text", text: String::from_utf8_lossy(&start[..end]).into_owned(), cut, ..none })
}

pub fn read_image(path: &Path) -> io::Result<Vec<u8>> {
    if preview(path)?.kind != "image" {
        return Err(problem("This is not a picture Daymark can show"));
    }
    fs::read(path)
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
        apply(root.path(), &[write("Shed/project.json", "{}", None), write("Shed/notes/Plan.md", "# Plan", None), write("Shed/mindmaps/Ideas.md", "# Ideas", None), write("Shed/canvases/Sketch.json", "{}", None), write(".daymark/settings.json", "{}", None)]).unwrap();
        fs::create_dir(root.path().join("Not a project")).unwrap();
        fs::write(root.path().join("Not a project/notes.md"), "mine").unwrap();
        let paths: Vec<_> = read(root.path()).unwrap().into_iter().map(|file| file.path).collect();
        assert_eq!(paths, [".daymark/settings.json", "Shed/project.json", "Shed/notes/Plan.md", "Shed/mindmaps/Ideas.md", "Shed/canvases/Sketch.json"]);
        assert_eq!(fs::read_dir(root.path().join("Shed")).unwrap().count(), 4, "no temporary files are left");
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
    fn finds_what_moved() {
        let home = tempfile::tempdir().unwrap();
        let at = |path: &str| home.path().join(path);
        fs::create_dir_all(at("work/deep/er")).unwrap();
        fs::create_dir_all(at("other")).unwrap();
        let old = at("work/plan.pdf");
        let look = |size, modified: &str| find_moved(&old, false, Some(size), modified, [at("other")].into_iter());
        fs::write(at("work/deep/er/plan.pdf"), "12345").unwrap();
        fs::write(at("other/plan.pdf"), "123").unwrap();
        let found = look(5, "");
        assert_eq!((found.exact.len(), found.close.len()), (1, 1), "the same size is certain, another size is a guess");
        assert!(found.exact[0].path.replace('\\', "/").ends_with("deep/er/plan.pdf"));
        fs::rename(at("work/deep/er/plan.pdf"), at("work/deep/final.pdf")).unwrap();
        let time = describe(&at("work/deep/final.pdf")).unwrap().modified;
        assert!(look(5, &time).exact[0].path.ends_with("final.pdf"), "a renamed file is known by its size and time");
        assert!(look(5, "").exact.is_empty());
        fs::create_dir_all(at("aside")).unwrap();
        fs::write(at("aside/plan.pdf"), "1234567").unwrap();
        assert!(look(7, "").exact[0].path.replace('\\', "/").ends_with("aside/plan.pdf"), "a file moved up or sideways is found too");
        let gone = at("lost/deep");
        assert_eq!(find_moved(&gone, true, None, "", std::iter::empty()).exact.len(), 1, "folders are known by name");
    }

    #[test]
    fn previews_by_content() {
        let home = tempfile::tempdir().unwrap();
        let kind = |name: &str, bytes: &[u8]| {
            fs::write(home.path().join(name), bytes).unwrap();
            preview(&home.path().join(name)).unwrap()
        };
        assert_eq!(kind("a.txt", b"\x89PNG\r\n\x1a\n").mime, "image/png");
        assert_eq!(kind("a.png", b"just words").kind, "text");
        assert_eq!(kind("a.bin", b"a\0b").kind, "none");
        assert_eq!(kind("latin.txt", b"caf\xe9 au lait").kind, "none");
        assert_eq!(kind("empty", b"").kind, "none");
        let long = kind("long.txt", "é".repeat(40_000).replacen('é', "e", 1).as_bytes());
        assert!(long.cut && long.kind == "text" && long.text.ends_with('é'));
        assert!(read_image(&home.path().join("a.png")).is_err());
        assert_eq!(preview(home.path()).unwrap().kind, "none");
    }

    #[test]
    fn own_leftovers_do_not_count_as_changes() {
        let root = Path::new("/w");
        assert!(matters(root, Path::new("/w/Shed/notes/a.md")) && matters(root, Path::new("/w/.daymark/settings.json")));
        for path in ["/w", "/w/.daymark/trash/1 a", "/w/Shed/.daymark-1.tmp", "/elsewhere/a"] {
            assert!(!matters(root, Path::new(path)), "{path}");
        }
    }

    #[test]
    fn dates_are_right() {
        assert_eq!(iso(0), "1970-01-01T00:00:00Z");
        assert_eq!(iso(951_782_400), "2000-02-29T00:00:00Z");
        assert_eq!(iso(1_798_243_199), "2026-12-25T23:59:59Z");
    }
}
