# Work orders

Updated 2026-12-31 for 0.7.0. After a change here, run `npm run docs:diagrams`. It is built, around the new [direction](product/DIRECTION.md): a portfolio project for small teams. The 0.5 list is in git: `git show v0.5.0:docs/WORK_ORDERS.md`.

What is still to do is also in the [issues](https://github.com/MooketsiMagwaza/daymark/issues), grouped by [milestone](https://github.com/MooketsiMagwaza/daymark/milestones).

![The build board](images/build.svg)

## Launch review · 2026-12-31

The public scope is the Astro site and browser Solo. The [operations guide](build/OPERATIONS.md) covers the two downloadable previews, local Teams and monitoring. This review describes the workspace. Publication and external issue changes are separate actions.

| Orders | Evidence and remaining work |
| --- | --- |
| DM-01, 03, 04, 05 | Root and subpath builds checked locally. The public origin is [GitHub Pages](https://mooketsimagwaza.github.io/daymark/). A real two-week project, an independent install, physical phones, Safari and screen reader checks remain open. |
| DM-15, 19, 23 | Windows and Android previews rebuilt. CI includes a subpath browser journey. Signing warnings are documented in [Releasing](build/RELEASING.md). Hosted runners, a macOS build and native installation checks remain open. |
| DM-46, 47 | Transactional schema upgrades, a pre-upgrade SQLite copy, rollback tests and 90 days of team page versions. Restoring a page creates another edit. Deleted pages lose their history. |
| DM-48, 49 | Tested recovery into a new directory, optional mounted backups and Solo ZIP round trips with attachments. Object storage, a full Team export and a native installer import still need work. |
| DM-50, 51 | An encrypted same-session cache reduced the repeat workspace response after one edit from 8,817,491 to 608 bytes on synthetic data. First load still reads the workspace. |
| DM-52, 53, 54 | Authenticated page search passed the 50,000-page benchmark. Durable jobs and reading text from uploads remain planned. |
| DM-55, 56 | Verified the overlap counter with two test accounts. Measure a real team for two weeks before deciding on shared typing. |
| DM-57 to 61 | Future team integrations and permissions. No project-level isolation, guest links, subscribed calendar, API keys or team desktop sync are advertised. |

All eight hosted checks passed on [main at cd35c2a](https://github.com/MooketsiMagwaza/daymark/actions/runs/53045985080) before the Pages setup. WebKit checks are now split between two CI jobs. Track hosted timing in [#33](https://github.com/MooketsiMagwaza/daymark/issues/33). For [#34](https://github.com/MooketsiMagwaza/daymark/issues/34), scoped SVGO dependency overrides cleared all five npm warnings in the local lockfile. Recheck them on the next Astro upgrade. Earlier releases and withdrawn orders retain their recorded status below.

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
| **DM-65** | The board look, a short Today for a phone, Figma's colours, and glass project pictures. It replaces DM-62 | `feat/board-look` | Done |

## Next: these need the owner

| # | Work | Priority | Done when |
| --- | --- | --- | --- |
| 1 | **[DM-01](https://github.com/MooketsiMagwaza/daymark/issues/29)** Use it for one real project for two weeks | P1 | There is a list of what got in the way |
| 2 | **DM-03** Verify the public social preview for the GitHub Pages site | P1 | Link previews show the image |
| 3 | **DM-04** Verify independent installation from the release source | P1 | Someone else installs it unaided |
| 4 | **[DM-05](https://github.com/MooketsiMagwaza/daymark/issues/30)** Try a real iPhone or Android phone, Safari on a Mac, and VoiceOver or NVDA. Orca was tried on Linux: it reads a form error when you return to the field, but not the moment it appears, because WebKitGTK sends no event for it | P1 | Findings fixed or listed |

## Next: work

| Work | Priority |
| --- | --- |
| **DM-15** macOS build. It needs a Mac, or the automatic build on the public repository | P2 |
| **[DM-23](https://github.com/MooketsiMagwaza/daymark/issues/31)** Sign the Windows and macOS installers for distribution. Preview warnings are documented | P3 |
| **[DM-19](https://github.com/MooketsiMagwaza/daymark/issues/32)** Confirm hosted checks and installers on the release commit | P1 |

## Next: the engine

The reasons, the numbers, and when each is done are in [the engine](product/ENGINE.md).

| Phase | Work |
| --- | --- |
| 1. Nothing gets lost | [DM-46](https://github.com/MooketsiMagwaza/daymark/issues/13) data versions, [DM-47](https://github.com/MooketsiMagwaza/daymark/issues/14) history, [DM-48](https://github.com/MooketsiMagwaza/daymark/issues/15) copies elsewhere and restore, [DM-49](https://github.com/MooketsiMagwaza/daymark/issues/16) export with files |
| 2. Opens at once | [DM-50](https://github.com/MooketsiMagwaza/daymark/issues/17) only what changed, [DM-51](https://github.com/MooketsiMagwaza/daymark/issues/18) project by project |
| 3. Find anything | [DM-52](https://github.com/MooketsiMagwaza/daymark/issues/19) job queue, [DM-53](https://github.com/MooketsiMagwaza/daymark/issues/20) search on the server, [DM-54](https://github.com/MooketsiMagwaza/daymark/issues/21) look inside files |
| 4. Write in the same sentence | [DM-55](https://github.com/MooketsiMagwaza/daymark/issues/22) count how often it matters, [DM-56](https://github.com/MooketsiMagwaza/daymark/issues/23) shared typing if it does |
| 5. Open to the outside | [DM-57](https://github.com/MooketsiMagwaza/daymark/issues/24) roles for one project, [DM-58](https://github.com/MooketsiMagwaza/daymark/issues/25) guest link, [DM-59](https://github.com/MooketsiMagwaza/daymark/issues/26) calendar address, [DM-60](https://github.com/MooketsiMagwaza/daymark/issues/27) access keys, [DM-61](https://github.com/MooketsiMagwaza/daymark/issues/28) desktop joins a team |

Not planned: billing, mail, chat, calls.

## Done since 0.5.0

DM-21: [mind maps](product/MINDMAP.md), in each project beside the board.

DM-18 and DM-20: the `.deb`, `.rpm`, and AppImage are built on Ubuntu 22.04. The `.deb` installs and opens on Ubuntu 22.04, the `.rpm` on Fedora, and the AppImage opens on Arch.

The Windows half of DM-15: the installer is built in a container and was tried on Windows 11.

DM-22 was withdrawn: the keyboard works as soon as Daymark opens on Windows. The first test had switched windows in between.

## Done in 0.5.0

DM-02 (desktop app tried by hand), 06 (OpenAI terms), 07 to 14, 16, and 17. Parts of DM-03, 04, 05, and 15 as noted above.
