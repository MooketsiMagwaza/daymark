# Architecture

Astro builds static HTML. The same functions render that HTML and every later update in the page. There is no server and no framework. The desktop app is a window around the same build, plus a short list of commands written in Rust.

## Code map

| File in `src/scripts/` | Owns |
| --- | --- |
| `core.js` | Icons, task types, dates, navigation. Constants only |
| `data/workspace.js` | What a record contains, repair, lookups, changes and undo |
| `data/seed.js` | Sample projects, dated from today |
| `data/format.js` | How a workspace looks as files |
| `data/mindmap.js` | A mind map's branches, layout, and Markdown |
| `data/calendar.js` | Reads a calendar file into plain events. Loaded only when one is read |
| `data/browser-store.js`, `data/desktop-store.js` | Saving, in a browser or through the shell |
| `ui.js`, `records.js` | Components; tasks, projects, and files drawn with them |
| `screens.js`, `timeline.js`, `board.js`, `mindmap.js`, `map.js`, `landing.js` | Screens |
| `landing-motion.js` | Tells the product home how far it has scrolled. The movement itself is CSS |
| `help-content.js` | Every word of help: topics, questions, the tour. The app, the landing page, and `docs/guide/` read it |
| `help.js` | The Help screen, the tour, and the first steps on Overview |
| `frame.js` | View state, sidebar, choice of screen |
| `runtime.js` | The running state, drawing, undo, navigation |
| `dialogs.js` | Panels, forms, menus, search |
| `actions.js` | What each `data-action` and form does |
| `desktop.js` | Bridge to the shell |
| `mind-edit.js` | Keys, writing, and dragging in a mind map |
| `drag.js`, `board-drag.js`, `drop.js` | Pointer work on the calendar and the board; files dropped from outside |
| `markdown.js` | Bold, links, and lists inside a note |
| `parse.js`, `forms.js`, `overlays.js` | Loose input, validation, dialog mechanics |
| `app.js` | Start-up and events |

Dependencies point one way: `app` → `actions` → `dialogs` → `runtime` → screens → `records` → `ui` → `core`.

The build docs at `/docs/` are the project's own Markdown. `src/docs-nav.js` lists the pages, `src/docs.js` turns them into HTML at build time, and `scripts/docs-page.js` adds search. `layouts/Docs.astro` is the frame.

`src-tauri/src/main.rs` lists the commands; `workspace.rs` does the file work. `src/styles/tokens.css` holds every visual value.

## A change

1. A click finds its `data-action` and runs the function of that name in `actions.js`.
2. `commit(message, change)` runs the change and compares before and after, record by record.
3. Only the records that differ are kept for Undo, so undoing never disturbs later work elsewhere.
4. The store saves. Idiomorph changes only the parts of the page that differ.

View state (filters, zoom, open folders) lives beside the data in `state` and is not saved.

## Data

`projects`, `tasks`, `notes`, `files`, `boards`, `mindmaps`, `log`, `calendars`, and `settings`. Records refer to each other by id. `repair()` runs on everything loaded: bad values become defaults, broken references are dropped, and records whose project is missing go to a project called "Recovered".

| Where | Browser | Desktop |
| --- | --- | --- |
| Saved in | `localStorage`, key `daymark.workspace` | The chosen folder |
| When | At once | 400 ms after the last change, and on closing |
| Changed elsewhere | Other tabs follow | The folder is watched. The change waits while someone is typing, dragging, or in a dialog |

- `finishedOn` is the day a project was finished. A finished project is also `archived`; reopening clears both.
- The first steps are worked out from the records, so nothing about them is saved except hiding them.
- Bringing in an exported copy adds projects that are not here yet and changes no others.

Version 0.3 data (`daymark.demo.v1`) is left in place. Tasks, notes, and messages the person wrote are copied once into a project called "From the earlier version".

- A repeating task is one record. Finishing it makes the next one, with a fresh date.
- A calendar keeps events from 90 days back to 400 days ahead, at most 5,000. They are replaced as a whole and never edited.

## Saving files safely

- `planWrites()` finds the smallest set of moves, writes, and removals.
- The shell checks every path first. It refuses anything outside the folder or through a symlink.
- Each file is written beside its target and swapped in, so a crash cannot leave half a file.
- Nothing is deleted. Removed files, and files another app changed since Daymark read them, go to `.daymark/trash/`.
- A `project.json` that cannot be read is reported and left alone; its folder name is not reused.

The page can only call the commands in `main.rs`. They can list any folder, and preview and open any existing file, because linked files can be anywhere. They can write only inside the chosen folder. One command uses the network: it reads a calendar address the person entered. The page itself cannot connect anywhere.

## Where numbers come from

Every total is counted from tasks. Finished means the day a task was marked done. Planned time is the sum of durations. Selecting a number lists its tasks.

## Checks

| Command | Covers |
| --- | --- |
| `npm run check:design` | Raw values, stray component markup, out-of-date token reference and help pages |
| `npm test` | Data, file format, storage, parsers, contrast, escaping, empty data |
| `npm run test:browser` | The built site, and an accessibility audit. `ENGINE` is `chromium`, `firefox`, or `webkit`; `CHROMIUM` is its path if it is not `/usr/bin/chromium`; `FULL=1` prints long failures; `WORKERS` is how many run at once |
| `npm run test:desktop` | Reading, writing, refusing, and keeping files |

## Known limits

- Two devices editing one synced folder at the same moment: the last save wins, and the other version goes to `.daymark/trash/`.
- Notes show bold, italic, code, links, and lists. Other Markdown, such as tables, is kept and shown as typed.
- Calendars are read-only. Mail, calls, and invitations are out of scope.
- A moved file is looked for in nearby and linked folders, not on the whole disk.
- Text files over 8 MB are refused, and folders show their first 1,000 items.
