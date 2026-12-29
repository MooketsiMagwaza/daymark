# Work orders

Updated 2026-12-29 for 0.7.0. After a change here, run `npm run docs:diagrams`. It is built, around the new [direction](product/DIRECTION.md): a portfolio project for small teams. The 0.5 list is in git: `git show v0.5.0:docs/WORK_ORDERS.md`.

![The build board](images/build.svg)

## 0.6.0

| # | Work | Branch | State |
| --- | --- | --- | --- |
| **DM-30** | Direction: problem, solution, what to optimise for | `docs/direction-0.6` | Done |
| **DM-31** | People on tasks. A window in a landscape, places on top, projects in a rail. Today opens on one next thing | `feat/frame-and-today` | Done |
| **DM-32** | Calendar cards that match the reference | `feat/calendar-objects` | Done |
| **DM-33** | Team server: accounts, roles, invitations, live changes, one-command deploy | `feat/team-server` | Done |
| **DM-34** | Front door: README, diagrams, build board, release, packages | `docs/front-door` | Done |

## 0.7.0

| # | Work | Branch | State |
| --- | --- | --- | --- |
| **DM-35** | Design lab: six looks to choose from. Frame was chosen | `design/lab` | Done |
| **DM-36** | Frame: one fixed screen everywhere, Today, People, and the calendar laid out again | `feat/frame-system` | Done |
| **DM-37** | Canvas, with tools from Pathfinder Draw and more | `feat/frame-system` | Done |
| **DM-38** | Pages made of blocks, with links that go both ways | `feat/frame-system` | Done |
| **DM-39** | Library | `feat/frame-system` | Done |
| **DM-40** | Live pointers on a canvas | `feat/frame-system` | Done |
| **DM-42** | Full screen, one sidebar, and quieter screens | `feat/full-screen` | Done |
| **DM-43** | Real sample documents, and files people add: kept on the server, or in the browser in the demo | `feat/real-files` | Done |
| **DM-44** | Demo and actual version apart, with `setup.sh`, HTTPS, and daily copies | `feat/real-files` | Done |
| **DM-45** | The plan for the engine, with measurements | `feat/real-files` | Done |
| **DM-62** | A dock, a bezel, a drop, cards that lean, and a pointer of its own | `feat/bezel` | Done |
| **DM-41** | A film of one card, from the app itself | `feat/film` | Done |
| **DM-63** | Tasks and Log by the day, canvases in their project's colour | `feat/film` | Done |

## Next: these need the owner

| # | Work | Priority | Done when |
| --- | --- | --- | --- |
| 1 | **DM-01** Use it for one real project for two weeks | P1 | There is a list of what got in the way |
| 2 | **DM-03** Choose the public address, then build with `SITE_URL` (and `BASE_PATH`). The settings are built and tested | P1 | Link previews show the image |
| 3 | **DM-04** Make the repository public and publish the draft release | P1 | Someone else installs it unaided |
| 4 | **DM-05** Try a real iPhone or Android phone, Safari on a Mac, and VoiceOver or NVDA. Orca was tried on Linux: it reads a form error when you return to the field, but not the moment it appears, because WebKitGTK sends no event for it | P1 | Findings fixed or listed |

## Next: work

| Work | Priority |
| --- | --- |
| **DM-15** macOS build. It needs a Mac, or the automatic build on the public repository | P2 |
| **DM-23** Sign the Windows and macOS installers, or explain the warning people will see. Needs a paid certificate | P3 |
| **DM-19** Automatic checks and installers. The workflows are written in `.github/workflows/` but have never run; they need the public repository (DM-04) | P2 |

## Next: the engine

The reasons, the numbers, and when each is done are in [the engine](product/ENGINE.md).

| Phase | Work |
| --- | --- |
| 1. Nothing gets lost | DM-46 data versions, DM-47 history, DM-48 copies elsewhere and restore, DM-49 export with files |
| 2. Opens at once | DM-50 only what changed, DM-51 project by project |
| 3. Find anything | DM-52 job queue, DM-53 search on the server, DM-54 look inside files |
| 4. Write in the same sentence | DM-55 count how often it matters, DM-56 shared typing if it does |
| 5. Open to the outside | DM-57 roles for one project, DM-58 guest link, DM-59 calendar address, DM-60 access keys, DM-61 desktop joins a team |

Not planned: billing, mail, chat, calls.

## Done since 0.5.0

DM-21: [mind maps](product/MINDMAP.md), in each project beside the board.

DM-18 and DM-20: the `.deb`, `.rpm`, and AppImage are built on Ubuntu 22.04. The `.deb` installs and opens on Ubuntu 22.04, the `.rpm` on Fedora, and the AppImage opens on Arch.

The Windows half of DM-15: the installer is built in a container and was tried on Windows 11.

DM-22 was withdrawn: the keyboard works as soon as Daymark opens on Windows. The first test had switched windows in between.

## Done in 0.5.0

DM-02 (desktop app tried by hand), 06 (OpenAI terms), 07 to 14, 16, and 17. Parts of DM-03, 04, 05, and 15 as noted above.
