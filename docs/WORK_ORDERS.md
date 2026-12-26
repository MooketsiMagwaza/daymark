# Work orders

Updated 2026-12-26 for 0.3.0. Numbers match the evaluation in [audit/PRODUCT.md](audit/PRODUCT.md), which holds the acceptance check for each. Priorities: **P0** makes the demo wrong or loses work, **P1** needed for a convincing demo, **P2** makes it better, **P3** needed for a real product.

## Next, in order

| # | Work | Priority | Needs |
| --- | --- | --- | --- |
| 1 | **WO-20** Decide the scope of Mail, Meetings, Activity, and Chat. Recommendation: [product/DIRECTION.md](product/DIRECTION.md). If accepted, this list is rewritten around it | P1 | Owner |
| 2 | **WO-23** Artwork is AI-generated (confirmed). Record which generator, and check its terms | P1 | Owner |
| 3 | **WO-06** Versioned data source with members; move old saves across ([plan](architecture/DEMO_DATABASE.md), phases 1 to 4) | P1 | |
| 4 | **WO-07** Dates relative to today | P1 | WO-06 |
| 5 | **WO-21** Apply the scope decision | P1 | WO-20 |
| 6 | **WO-11** Project page with its own URL | P1 | WO-06 |
| 7 | **WO-12** Create, edit, archive projects | P1 | WO-11 |
| 8 | **WO-13** Assignee and "My issues" | P1 | WO-06 |
| 9 | Demo chip, five-step checklist, simulation labels (database plan, phase 6) | P1 | WO-06 |
| 10 | **WO-18** Show the timeline on the landing page | P1 | WO-20 |
| 11 | **WO-19** Set the public address in `astro.config.mjs`, which turns on canonical and share-image tags | P1 | Owner |

## Done in 0.3.0

| Work order | Result |
| --- | --- |
| WO-01 | Future days no longer count as logged time |
| WO-02 | An issue can have no date |
| WO-03 | Artificial loading removed |
| WO-04 | Dismissed forms keep a draft |
| WO-05 | Landing page says what is real, simulated, and private |
| WO-08 | Storage failures reported; open tabs stay in step |
| WO-09 | Reset demo, with Undo |
| WO-10 | Issue link `/tasks/?id=…` opens that issue |
| WO-14 | "Issue" everywhere; "Task" is only an issue type |
| WO-15 | Delete issues, notes, and blocks, with Undo |
| WO-16 | Search covers issue keys and note text, and offers to create |
| WO-17 | Daymark 404 page |
| WO-22 | Notes keyboard flow; saves as you type |
| WO-28 | Timeline controls each have one place |
| WO-31 | Copied links say they work in this browser |
| WO-32 | Right-click menu |
| WO-35 | Shortcuts and a list of them |
| WO-36 | One avatar treatment |
| WO-37 | Loader replay removed from Settings |

Partly done: **WO-18** (hero, how it works, projects, what's real, FAQ, closing call; timeline section missing), **WO-19** (icons, share image, robots; needs the address), **WO-40** (keyboard paths and contrast are tested; no screen-reader pass).

## Later

| Work | Priority | Needs |
| --- | --- | --- |
| **WO-24** In-progress tab, sorting, grouping | P2 | WO-13 |
| **WO-25** Comments on issues | P2 | |
| **WO-26** Edit checklist items | P2 | |
| **WO-27** Overdue, unscheduled, and recent on Overview | P2 | |
| **WO-29** Click an empty slot to create | P2 | |
| **WO-30** Day view on phones | P2 | |
| **WO-33** Members page | P2 | WO-13 |
| **WO-34** Create links between notes, issues, and messages | P2 | |
| **WO-38** Export and import | P2 | WO-06 |
| **WO-39** Check text contrast over the grass on phones | P2 | |
| **WO-40** Screen-reader pass | P2 | |
| Split `app.js` into state, router, actions, and forms | P2 | WO-06 |
| Remove unused `focus-landscape.webp` (92 KB) | P2 | Owner |
| **WO-41** Server, database, sync | P3 | WO-06 |
| **WO-42** Accounts, invitations, first run | P3 | WO-41 |
| **WO-43** Roles and permissions | P3 | WO-42 |
| **WO-44** Inbox and notifications | P3 | WO-42 |
| **WO-45** Real-time chat or calendar sync | P3 | WO-42 |
| **WO-46** Privacy, terms, billing | P3 | WO-42 |
