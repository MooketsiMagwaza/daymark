# Daymark

A home for personal projects. Each project keeps its tasks, files, notes, board, and log together, and shows when you will work on it. For one person, on their own computer. No account and no server.

**Drag a file onto the board. Connect it to a task. Drop the task on a day.**

## Two ways to run it

**In a browser.** The demo opens with three sample projects and saves in that browser. It cannot link folders on your computer.

```sh
npm ci
npm run dev -- --port 4327
```

Open `http://127.0.0.1:4327/dashboard/?tour=1` to start with a tour. `npm run build && npm run demo` films the [whole walkthrough](docs/guide/README.md).

**On the desktop.** Same interface, saved as ordinary files in a folder you choose. Needs [Rust and the Tauri system packages](https://v2.tauri.app/start/prerequisites/).

```sh
npm run desktop          # run it
npm run desktop:build    # make installers for the system you are on
```

Node 22.23.4 or newer. The desktop app has been tried on Windows 11, Ubuntu, Fedora, and Arch Linux, not on macOS. The desktop app also previews pictures and text files, takes files dragged from a file manager, notices edits made in other apps, and looks for linked files that have moved.

## Your files

Linked files stay where they are. Daymark never moves, renames, or deletes them. Its own work looks like this and can be read without it:

```
Your folder/
  Garden shed/
    project.json     details, tasks, links to files
    notes/Plan.md    notes, as Markdown
    mindmaps/*.md    mind maps, as nested lists
    board.canvas     the board, as JSON Canvas
    log.json         the log
    files/           copies you asked to keep
  .daymark/
    settings.json
    trash/           earlier versions of anything replaced or removed
```

To back up, copy the folder. To sync, keep it in a folder that already syncs.

## Calendars

Add a calendar file (`.ics`) in Settings, or a calendar address in the desktop app. Its events appear on the timeline and Overview beside your tasks. Daymark only reads them. Reading an address is the one time the app uses the network. A private calendar address is saved in `.daymark/calendars.json`, so share that folder with care.

## Screens

| Route | Screen |
| --- | --- |
| `/` | Product home |
| `/docs/` | How Daymark is built |
| `/dashboard/` | Overview: today, across projects |
| `/projects/`, `/project/?id=…` | Projects; one project's tasks, files, board, mind maps, notes, and log |
| `/timeline/` | A week or a day, 7 AM to 11 PM. Drag to reschedule |
| `/tasks/`, `/notes/`, `/log/` | The same records from every project |
| `/map/` | Everything and how it is connected |
| `/settings/` | Name, appearance, calendars, export and import |
| `/help/` | How everything works, questions, and the tour |
| `/design/` | The design system |

Press **?** for shortcuts and **Ctrl/Cmd+K** to search.

## Checks

```sh
npm run check                           # design lock and unit tests
npm run build && npm run test:browser   # the built site in Chromium
ENGINE=firefox npm run test:browser     # or webkit, once Playwright's own copy is installed
npm run test:desktop                    # file handling in the desktop app
git config core.hooksPath .githooks     # run the first check before each commit
```

## Documentation

- [Walkthrough](docs/guide/README.md), [help](docs/guide/HELP.md), [questions](docs/guide/FAQ.md), [what can happen to each record](docs/guide/LIFECYCLE.md)
- [Work orders](docs/WORK_ORDERS.md): what is done and what comes next
- [Architecture](docs/ARCHITECTURE.md), [design language](DESIGN.md), [theming](docs/THEMING.md)
- [The design skill](.claude/skills/daymark-design/SKILL.md): how to build a new screen
- [Contributing](CONTRIBUTING.md)
- [Everything else](docs/README.md), [changelog](CHANGELOG.md), [dev log](DEVLOG.md)

## Put the demo online

```sh
SITE_URL=https://example.com BASE_PATH=/daymark npm run build   # leave out BASE_PATH at the top of a domain
```

Upload `dist/`. `SITE_URL` turns on canonical links and the preview image shown when a link is shared.

## Licence

Code: [AGPL-3.0-or-later](LICENSE). Fonts: SIL Open Font License. Artwork is AI-generated; see [assets](docs/design/ASSETS.md).
