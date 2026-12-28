<p align="center"><img src="public/assets/mark.svg" width="72" height="72" alt=""></p>
<h1 align="center">Daymark</h1>
<p align="center"><strong>A place for a small team's work to land. It opens on the one thing to do next.</strong></p>

![Today: a landscape behind a window that says "Write the first case study", with the task and its next step beside it](public/assets/screens/today.webp)

## Why

Two to six people are making something together. The plan is in a calendar, the files are in a drive, and who is doing what is in a chat. Everyone opens three apps and still asks *what should I do now?*

Daymark answers with **one next thing**, shows the real object, and lets you do it there.

## What it looks like

| | |
| --- | --- |
| ![The week, with a different card for each kind of work](public/assets/screens/timeline.webp) | **A week of things you recognise.** A call shows its people. A design shows its picture. A review shows its file, and a task its steps. |
| ![A project's banner in its own colour, with its tasks](public/assets/screens/project.webp) | **Projects are objects.** Each keeps its own colour and thing, with a ring for how far it has come. |
| ![A board with connected cards](public/assets/screens/board.webp) | **A board and a mind map** in every project. Drop a card on a day and it is planned. |

The light outside follows the clock.

| Day | Dusk | Night |
| --- | --- | --- |
| ![Today by day](public/assets/screens/today.webp) | ![Today at dusk](public/assets/screens/dusk.webp) | ![Today at night](public/assets/screens/night.webp) |

## Try it

**Look around**, in your browser. Needs Node 22.23.4 or newer.

```sh
npm ci && npm run build && npm run preview      # http://localhost:4321/dashboard/?tour=1
```

**Work as a team**, on your own server.

```sh
docker compose up -d
docker compose logs daymark                     # shows the setup code
```

Open `http://localhost:4330/signin/`, name your team, and send the others a link. [Put it online](docs/build/SERVER.md#put-it-online).

**Work alone, offline**, with ordinary files in a folder you choose. Needs [Rust and the Tauri system packages](https://v2.tauri.app/start/prerequisites/).

```sh
npm run desktop
```

## How it works

![One interface, three ways to save: the demo in the browser, a team server, and files on the desktop](docs/images/system.svg)

![The path of one change: Ada drags a card, only what differs is sent, the server checks and saves it, and Mo sees it move](docs/images/change.svg)

A few choices worth a look:

- **Changes merge by field.** Ada renames a task while Mo moves it: both stay. Undo uses the same code, so it never takes back a teammate's work. [`patch.js`](src/scripts/data/patch.js)
- **The server has no packages.** Accounts, roles, live changes, and offline catch-up in Node and SQLite. [`server/`](server), [how it works](docs/build/SERVER.md)
- **The design system is enforced.** A check fails on a colour, size, or shadow that is not a token, and on a card drawn by hand. [`check-design.mjs`](scripts/check-design.mjs), [the language](DESIGN.md)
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
| [Questions](docs/guide/FAQ.md) | [Building a screen](.claude/skills/daymark-design/SKILL.md) | [Changelog](CHANGELOG.md) |

The same documents are on the site at `/docs/`, and the design system at `/design/`.

## Licence

Code: [AGPL-3.0-or-later](LICENSE). Fonts: SIL Open Font License. The artwork and the faces are AI-generated, and nobody in them is real; see [assets](docs/design/ASSETS.md).
