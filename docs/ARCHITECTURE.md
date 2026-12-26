# Architecture

Astro builds static HTML. The same functions render that HTML and every later update in the page. There is no server and no framework. The desktop app is a window around the same build, plus eleven commands written in Rust.

## Code map

| File in `src/scripts/` | Owns |
| --- | --- |
| `core.js` | Icons, task types, dates, navigation. Constants only |
| `data/workspace.js` | What a record contains, repair, lookups, changes and undo |
| `data/seed.js` | Sample projects, dated from today |
| `data/format.js` | How a workspace looks as files |
| `data/browser-store.js`, `data/desktop-store.js` | Saving, in a browser or through the shell |
| `ui.js`, `records.js` | Components; tasks, projects, and files drawn with them |
| `screens.js`, `timeline.js`, `board.js`, `map.js`, `landing.js` | Screens |
| `frame.js` | View state, sidebar, choice of screen |
| `runtime.js` | The running state, drawing, undo, navigation |
| `dialogs.js` | Panels, forms, menus, search |
| `actions.js` | What each `data-action` and form does |
| `desktop.js` | Bridge to the shell |
| `drag.js`, `board-drag.js` | Pointer work on the calendar and the board |
| `parse.js`, `forms.js`, `overlays.js` | Loose input, validation, dialog mechanics |
| `app.js` | Start-up and events |

Dependencies point one way: `app` → `actions` → `dialogs` → `runtime` → screens → `records` → `ui` → `core`.

`src-tauri/src/main.rs` lists the commands; `workspace.rs` does the file work. `src/styles/tokens.css` holds every visual value.

## A change

1. A click finds its `data-action` and runs the function of that name in `actions.js`.
2. `commit(message, change)` runs the change and compares before and after, record by record.
3. Only the records that differ are kept for Undo, so undoing never disturbs later work elsewhere.
4. The store saves. Idiomorph changes only the parts of the page that differ.

View state (filters, zoom, open folders) lives beside the data in `state` and is not saved.

## Data

`projects`, `tasks`, `notes`, `files`, `boards`, `log`, and `settings`. Records refer to each other by id. `repair()` runs on everything loaded: bad values become defaults, broken references are dropped, and records whose project is missing go to a project called "Recovered".

| Where | Browser | Desktop |
| --- | --- | --- |
| Saved in | `localStorage`, key `daymark.workspace` | The chosen folder |
| When | At once | 400 ms after the last change, and on closing |
| Changed elsewhere | Other tabs follow | Read again when the window gets focus |

Version 0.3 data (`daymark.demo.v1`) is left in place. Tasks, notes, and messages the person wrote are copied once into a project called "From the earlier version".

## Saving files safely

- `planWrites()` finds the smallest set of moves, writes, and removals.
- The shell checks every path first. It refuses anything outside the folder or through a symlink.
- Each file is written beside its target and swapped in, so a crash cannot leave half a file.
- Nothing is deleted. Removed files, and files another app changed since Daymark read them, go to `.daymark/trash/`.
- A `project.json` that cannot be read is reported and left alone; its folder name is not reused.

The page can only call the commands in `main.rs`. They can list any folder and open any existing file, because linked files can be anywhere. They can write only inside the chosen folder.

## Where numbers come from

Every total is counted from tasks. Finished means the day a task was marked done. Planned time is the sum of durations. Selecting a number lists its tasks.

## Checks

| Command | Covers |
| --- | --- |
| `npm run check:design` | Raw values, stray component markup, out-of-date token reference |
| `npm test` | Data, file format, storage, parsers, contrast, escaping, empty data |
| `npm run test:browser` | The built site in Chromium. Set `CHROMIUM` if it is not at `/usr/bin/chromium` |
| `npm run test:desktop` | Reading, writing, refusing, and keeping files |

## Known limits

- Two devices editing one synced folder at the same moment: the last save wins, and the other version goes to `.daymark/trash/`.
- `board.canvas` keeps text, notes, files, links, and lines. Groups, colours, and sizes set in another app are lost when Daymark saves the board.
- A Markdown note keeps its words. Formatting inside a paragraph shows as typed.
- Text files over 8 MB are refused, and folders show their first 1,000 items.
