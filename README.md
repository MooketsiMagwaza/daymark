<p align="center"><img src="public/assets/mark.svg" width="72" height="72" alt=""></p>
<h1 align="center">Daymark</h1>
<p align="center"><a href="https://mooketsimagwaza.github.io/daymark/"><strong>Open Daymark</strong></a> · <a href="https://mooketsimagwaza.github.io/daymark/dashboard/">Try Solo</a> · <a href="CHANGELOG.md"><strong>Build v0.7.0</strong></a> · Built with <a href="src/layouts/Landing.astro"><strong>Astro</strong></a> · <a href="docs/build/RELEASING.md">Release guide</a></p>
<p align="center"><strong>A calendar, a design canvas, pages, and a library in one window. It opens on your week.</strong></p>

<p align="center"><a href="public/assets/film/daymark.mp4"><img src="docs/images/film.webp" width="880" alt="A sticky note that says Print the cover becomes a task, is carried to Friday on a calendar, and is ticked off on a second laptop"></a></p>
<p align="center"><sub>Filmed from the app itself. <a href="public/assets/film/daymark.mp4">Watch it with sound</a>, 25 seconds.</sub></p>

<p align="center"><a href="#try-it">Try it</a> · <a href="docs/guide/README.md">Walkthrough</a> · <a href="ROADMAP.md">Roadmap</a> · <a href="docs/decisions/README.md">Decisions</a> · <a href="DEVLOG.md">Dev log</a> · <a href="docs/build/FILM.md">How the film was made</a></p>

## Why

People making something together keep the plan in a calendar, the drawings in a design tool, the writing in a notes app, and the files in a drive. The parts never see each other.

Daymark is a collaborative software calendar that holds all four. A sticky note on a canvas becomes a task. A page shows the live canvas it talks about. Every screen is one fixed window: what you need is on it, and it does not scroll away.

## What it looks like

![Today: projects as a tree on the left, the week in pastel cards, a free place marked Add new task, and the last canvases and the hours of the week under it](public/assets/screens/today.webp)

Larger pictures of eight screens are in [docs/portfolio](docs/portfolio/).

| | |
| --- | --- |
| ![The week, with a different card for each kind of work](public/assets/screens/timeline.webp) | **A week of things you recognise.** A call shows its people. A design shows its picture. A review shows its file, and a task its steps. |
| ![A canvas with a web page, a phone screen, sticky notes, and live tasks joined by arrows](public/assets/screens/canvas.webp) | **A canvas.** Frames, shapes, ink, connectors that follow, ready-made pieces, slides, and PNG, SVG, or PDF. Teammates' pointers move on it live. |
| ![A page with a cover, a callout, to-dos, and a link to another page](public/assets/screens/page.webp) | **Pages made of blocks.** `/` for anything, `[[links]]` that go both ways, and live tasks and canvases inside the text. |
| ![Folders, pages, canvases, and files as tiles, with a tree beside them](public/assets/screens/library.webp) | **A library.** Everything in folders, with a tree, a grid or list, and drag to move. |
| ![A project's banner in its own colour, with its tasks](public/assets/screens/project.webp) | **Projects are objects.** Each keeps its own colour and thing, with a ring for how far it has come. |
| ![A board with connected cards](public/assets/screens/board.webp) | **A board and a mind map** in every project. Drop a card on a day and it is planned. |

## Try it

**[Try Solo](https://mooketsimagwaza.github.io/daymark/dashboard/)** in your browser. The public trial saves on this device. Try the sample, take the tour or choose **Start my own** on Today. Export a ZIP with your attachments before clearing site storage. Open `/project/?id=form-01` to work on the zine from the phone story. For the local build, use Node 22.23.4 or newer.

```sh
npm ci && npm run build && npm run preview      # http://localhost:4321/
```

**Local previews.** The web release includes the browser app and source. Windows and Android previews can be built locally. The [build and launch guide](docs/build/OPERATIONS.md) explains how to package the installers and verify the site. A fresh checkout omits generated binaries.

**Teams is in development.** There is no public team service. The optional [Prometheus and Grafana setup](docs/build/OPERATIONS.md) reports aggregate server traffic and health. Static Solo sends no telemetry. For local testing, see [the setup guide](docs/build/SERVER.md) and the [API reference](docs/build/API.md).

**Work alone, offline**, with ordinary files in a folder you choose. Needs [Rust and the Tauri system packages](https://v2.tauri.app/start/prerequisites/).

```sh
npm run desktop
```

## How it works

![One interface, three ways to save: the demo in the browser, a team server, and files on the desktop](docs/images/system.svg)

![The parts of the engine: what is built is filled, what is planned has a dashed edge](docs/images/engine.svg)

![The path of one change: Ada drags a card, only what differs is sent, the server checks and saves it, and Mo sees it move](docs/images/change.svg)

A few choices worth a look:

- **Changes merge by field.** Ada renames a task while Mo moves it: both stay. Undo uses the same code, so it never takes back a teammate's work. [`patch.js`](src/scripts/data/patch.js)
- **The server has no packages.** Accounts, roles, shared files, live changes, and offline catch-up in Node and SQLite. A change reaches 25 people in about 2 ms. [`server/`](server), [how it works](docs/build/SERVER.md)
- **The design system is enforced.** A check fails on a colour, size, or shadow that is not a token, and on a card drawn by hand. [`check-design.mjs`](scripts/check-design.mjs), [the language](DESIGN.md)
- **The canvas has no library.** Geometry, ink, snapping, connectors, and a PDF writer in about 1,500 lines, grown from my own Obsidian plugin, Pathfinder Draw. [`studio/`](src/scripts/studio)
- **Your files stay yours.** The desktop app writes Markdown, JSON, and JSON Canvas. It never moves or deletes a file you linked.

## Built with

[Astro](https://astro.build), plain JavaScript, and plain CSS. [Idiomorph](https://github.com/bigskysoftware/idiomorph) for updates, [ical.js](https://github.com/kewisch/ical.js) for calendars, [Tauri](https://tauri.app) for the desktop. [Every package, and why](docs/build/PACKAGES.md).

## Where it stands

![The build board](docs/images/build.svg)

![Tests written for each part](docs/images/tests.svg)

```sh
npm run check                                   # design rules and unit tests
npm run build && npm run test:browser           # every screen, and an accessibility audit
npm run test:team                               # two people, two browsers, one server
npm run test:desktop                            # files on disk
```

The desktop app has been tried on Windows 11, Ubuntu, Fedora, and Arch Linux. It has not been tried on macOS, or with a screen reader other than Orca.

## Read more

| To use it | To build on it | To see how it was made |
| --- | --- | --- |
| [Walkthrough](docs/guide/README.md) | [Architecture](docs/ARCHITECTURE.md) | [Direction](docs/product/DIRECTION.md) |
| [Help](docs/guide/HELP.md) | [Contributing](CONTRIBUTING.md) | [Dev log](DEVLOG.md) |
| [Questions](docs/guide/FAQ.md) | [Building a screen](.claude/skills/daymark-design/SKILL.md) | [Changelog](CHANGELOG.md), and what the [versions](docs/VERSIONS.md) are called |

The same documents are on the site at `/docs/`, and the design system at `/design/`.

## Licence

Code: [AGPL-3.0-or-later](LICENSE). Fonts: SIL Open Font License. The artwork and the faces are AI-generated, and nobody in them is real; see [assets](docs/design/ASSETS.md).
