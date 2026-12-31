# Architecture

Astro builds the product page from `Landing.astro`, `ProjectStory.astro` and `SoloActions.astro`. Its links work before scripts run. Plain JavaScript updates the workspace after it opens. The same build runs three ways: as a demo that saves in the browser, on a [team server](build/SERVER.md) in Node, and in a desktop app with a short list of commands written in Rust.

![One interface, three ways to save](images/system.svg)

## Code map

| File in `src/scripts/` | Owns |
| --- | --- |
| `core.js` | Icons, task types, dates, navigation. Constants only |
| `data/workspace.js` | What a record contains, repair, lookups, changes and undo |
| `data/seed.js` | Sample projects, dated from today |
| `data/format.js` | How a workspace looks as files |
| `data/blocks.js` | A page's blocks, and their Markdown |
| `data/mindmap.js` | A mind map's branches, layout, and Markdown |
| `data/calendar.js` | Reads a calendar file into plain events. Loaded only when one is read |
| `data/stored.js`, `data/sample-files.js` | Where the bytes of a file are, and the list of sample documents |
| `data/patch.js` | The difference between two versions of a record. Undo, the browser, and the server share it |
| `data/browser-store.js`, `data/desktop-store.js`, `data/team-store.js` | Saving: in a browser, as files, or on a team server |
| `ui.js`, `records.js` | Components; tasks, projects, and files drawn with them |
| `screens.js`, `timeline.js`, `board.js`, `mindmap.js`, `map.js` | Screens |
| `landing.js`, `history.js` | Landing page content and the team page history dialog, respectively |
| `data/backup.js`, `data/team-cache.js` | Solo ZIP archives and encrypted Team snapshots |
| `pages.js`, `page-edit.js` | The Pages screen; writing, the `/` and `[[` menus, dragging blocks |
| `library.js`, `library-edit.js` | The Library screen; opening, moving, dragging |
| `studio/geometry.js`, `studio/model.js` | A canvas as numbers: bounds, connectors, ink, snapping; what an item holds and every change to a selection. No page needed |
| `studio/render.js`, `studio/overlay.js`, `studio/studio.js` | Drawing it, the handles over it, and the panels around it |
| `studio/edit.js`, `studio/actions.js`, `studio/export.js` | Pointer and keys, commands and menus, and PNG, SVG, and PDF |
| `landing-motion.js` | Tells the product home how far it has scrolled. The movement itself is CSS |
| `help-content.js` | Every word of help: topics, questions, the tour. The app, the landing page, and `docs/guide/` read it |
| `help.js` | The Help screen, the tour, and the first steps on Today |
| `frame.js` | View state, the side column, the bar on a phone, choice of screen |
| `home.js` | Today: the board with canvases and hours under it, and the short version for a phone |
| `runtime.js` | The running state, drawing, undo, navigation |
| `dialogs.js` | Panels, forms, menus, search |
| `actions.js` | What each `data-action` and form does |
| `desktop.js` | Bridge to the shell |
| `keep.js` | Keeps the files people add, on the server or in the browser, and reads them back for a preview |
| `team.js` | Bridge to the team server: signing in, who is here, roles |
| `mind-edit.js` | Keys, writing, and dragging in a mind map |
| `drag.js`, `board-drag.js`, `drop.js` | Pointer work on the calendar and the board; files dropped from outside |
| `markdown.js` | Bold, links, and `[[names]]` inside a block |
| `parse.js`, `forms.js`, `overlays.js` | Loose input, validation, dialog mechanics |
| `app.js` | Start-up and events |

Dependencies point one way: `app` → `actions` → `dialogs` → `runtime` → screens → `records` → `ui` → `core`.

The build docs at `/docs/` are the project's own Markdown. `src/docs-nav.js` lists the pages, `src/docs.js` turns them into HTML at build time, and `scripts/docs-page.js` adds search. `layouts/Docs.astro` is the frame.

`src-tauri/src/main.rs` lists the commands; `workspace.rs` does the file work. `src/styles/tokens.css` holds every visual value.

## A change

![The path of one change on a team server](images/change.svg)

1. A click finds its `data-action` and runs the function of that name in `actions.js`.
2. `commit(message, change)` runs the change and compares before and after, record by record.
3. Only the fields that differ are kept for Undo, so undoing never disturbs later work, yours or a teammate's.
4. The store saves. Idiomorph changes only the parts of the page that differ.

View state (filters, zoom, open folders) lives beside the data in `state` and is not saved.

## Data

`projects`, `tasks`, `notes`, `files`, `boards`, `mindmaps`, `designs` (canvases), `log`, `calendars`, `people`, and `settings`. Records refer to each other by id. `repair()` runs on everything loaded: bad values become defaults, broken references are dropped, and records whose project is missing go to a project called "Recovered".

| Where | Demo | Team | Desktop |
| --- | --- | --- | --- |
| Saved in | `localStorage`, key `daymark.workspace` | SQLite, on the server | The chosen folder |
| Files people add | IndexedDB, `daymark-files` | A folder beside the database, named after their contents | Stay where they are. Only linked |
| When | At once | 150 ms after the last change | 400 ms after the last change, and on closing |
| Changed elsewhere | Other tabs follow | Shown at once. It waits while someone is writing a note, dragging, or in a menu | The folder is watched. The change waits while someone is typing, dragging, or in a dialog |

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
| `npm run test:team` | Two people in two browsers on one real server, offline included |
| `npm run test:browser` | The built site, and an accessibility audit. `ENGINE` is `chromium`, `firefox`, or `webkit`; `CHROMIUM` is its path if it is not `/usr/bin/chromium`; `FULL=1` prints long failures; `WORKERS` is how many run at once |
| `npm run test:desktop` | Reading, writing, refusing, and keeping files |

## Known limits

- Two devices editing one synced folder at the same moment: the last save wins, and the other version goes to `.daymark/trash/`.
- Notes show bold, italic, code, links, and lists. Other Markdown, such as tables, is kept and shown as typed.
- Calendars are read-only. Mail, chat, and calls are out of scope; a call is a link.
- A moved file is looked for in nearby and linked folders, not on the whole disk.
- Text files over 8 MB are refused, and folders show their first 1,000 items.
