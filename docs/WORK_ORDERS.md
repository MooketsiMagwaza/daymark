# Work orders

Updated 2026-12-26 for 0.4.0, around the accepted [direction](product/DIRECTION.md). The list up to 0.3.0 is in git: `git show e21e2c1:docs/WORK_ORDERS.md`. **P1** before a public release, **P2** makes it better, **P3** when people ask.

## Next, in order

| # | Work | Priority | Done when |
| --- | --- | --- | --- |
| 1 | **DM-01** Use it for one real project for two weeks | P1 | The owner has a list of what got in the way |
| 2 | **DM-02** Try the desktop app by hand on Linux: pick a folder, link files, close, reopen, edit a note elsewhere | P1 | Each step works as the README says |
| 3 | **DM-03** Public address in `astro.config.mjs`; turns on canonical and share-image tags | P1 | Link previews show the image |
| 4 | **DM-04** Repository, contributor guide, first release with installers | P1 | Someone else installs it unaided |
| 5 | **DM-05** Screen-reader pass; Safari, Firefox, and a real phone | P1 | Findings fixed or listed |
| 6 | **DM-06** Confirm OpenAI's current consumer terms for the artwork | P1 | Noted in [ASSETS.md](design/ASSETS.md) |

## Later

| Work | Priority |
| --- | --- |
| **DM-07** Drop files from the file manager onto a project | P2 |
| **DM-08** Preview images and text files in the file panel | P2 |
| **DM-09** Find a moved file by name and size, not only by picking it | P2 |
| **DM-10** Groups and card sizes on the board; keep those made in other apps | P2 |
| **DM-11** Watch the folder while the window is open, not only on focus | P2 |
| **DM-12** Repeating tasks | P2 |
| **DM-13** Day view for phones | P2 |
| **DM-14** Bold, links, and lists inside note paragraphs | P2 |
| **DM-15** Windows and macOS builds | P2 |
| **DM-16** Read a calendar file or subscription | P3 |
| **DM-17** Remove unused `focus-landscape.webp` (92 KB) | P3 |

Not planned: accounts, teams, a server, mail, calls.

## Done in 0.4.0

Closes the earlier WO-06 (data layer), 07 (dates from today), 11 and 12 (project page, create, edit, archive), 18 (landing), 20 and 21 (scope), 23 (generator recorded), 24 (in-progress shown), 26 (edit steps), 27 (late and undated on Overview), 29 (click an empty slot), 34 (links), 38 (export and import), and the split of `app.js`. Dropped with the workplace idea: WO-13, 25, 33, 41 to 46.
