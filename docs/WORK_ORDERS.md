# Work orders

Updated 2026-12-26 for 0.5.0, around the accepted [direction](product/DIRECTION.md). Earlier lists are in git: `git show 92dfbb0:docs/WORK_ORDERS.md`. **P1** before a public release, **P2** makes it better, **P3** when people ask.

## Next: these need the owner

| # | Work | Priority | Done when |
| --- | --- | --- | --- |
| 1 | **DM-01** Use it for one real project for two weeks | P1 | There is a list of what got in the way |
| 2 | **DM-03** Choose the public address, then build with `SITE_URL` (and `BASE_PATH`). The settings are built and tested | P1 | Link previews show the image |
| 3 | **DM-04** Create the public repository and publish the first release. The contributor guide is written | P1 | Someone else installs it unaided |
| 4 | **DM-05** Try a real iPhone or Android phone, Safari on a Mac, and a screen reader (Orca, NVDA, or VoiceOver) | P1 | Findings fixed or listed |

## Next: work

| Work | Priority |
| --- | --- |
| **DM-15** Windows and macOS builds. Icons and settings are ready; nothing has been built or run there. Needs those systems, or automatic builds on the public repository | P2 |
| **DM-18** Build Linux packages on an older system. The ones built here need glibc 2.39 (Ubuntu 24.04 or newer) | P1 |
| **DM-19** Automatic checks and installers on the public repository | P2 |
| **DM-20** Install the rpm on Fedora; build and try the AppImage | P2 |

## Future surfaces

| Work | Priority |
| --- | --- |
| **DM-21** Mind maps: type ideas into a tree that arranges itself, then turn branches into tasks and notes. [Plan](product/MINDMAP.md) | P2, after DM-01 |

Not planned: accounts, teams, a server, mail, calls.

## Done in 0.5.0

DM-02 (desktop app tried by hand), 06 (OpenAI terms), 07 to 14, 16, and 17. Parts of DM-03, 04, 05, and 15 as noted above.
