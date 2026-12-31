# Changelog

## 0.7.0 · Solo web release · 2027-01-01

[Open Daymark](https://mooketsimagwaza.github.io/daymark/) or [start the tour](https://mooketsimagwaza.github.io/daymark/dashboard/?tour=1). Solo saves projects on this device. Use Settings to export a backup.

- **Build information.** Find the Daymark version and Astro links above the home page title. Settings also links to the changelog.

- **Solo hosting.** Docker checks a static file in Solo mode so HTTPS can start without the optional monitoring services.

- **Move a task on a phone.** Hold, drag and follow the half-hour preview. Stay near an edge to scroll or drop on another day to keep its time. Tap Edit for an exact time.
- **Confirm deletions.** Review what will be removed, with Cancel selected first. Undo is also available from the phone menu.
- **Menus and gestures.** Use right-click, Shift+F10 or visible action buttons. Pull down a phone sheet to close it. Search has its own Close button.
- **Appearance.** Try a pointer that matches the accent, change modes with a sliding indicator and retain the first-visit sample. Both device and in-app motion limits apply.

- **A safer start in Solo.** Preview projects before adding them, keep existing work through the tour and pick up saved projects from the Astro home page. Open This week to see the tasks behind each count.
- **Backups.** Export Solo projects with attachments as a ZIP. See a warning if storage fills, a saved copy is unreadable or another tab changes the workspace.
- **Local Teams.** Restore a page revision, search team pages, load changes on repeat visits and verify a backup in a new folder. Optional Prometheus metrics feed two Grafana dashboards and six alert rules.

- **From idea to print.** Watch the widescreen Form 01 film on the home page with recorded keyboard sounds and English captions. Smaller screens get a lighter video on demand.

- **Try it solo.** The Astro home opens a browser workspace without an account. Add the Form 01 zine to try the tasks, printer brief, board and cover map from the film. The [preview guide](docs/build/OPERATIONS.md) covers Windows and Android downloads.
- **Project previews.** Open the Form 01 print cover from the home page. Project cards show a portfolio, a sketchbook and a timer. Library folders have brighter colours on neutral tiles.
- **Navigation.** Use the button beside Search to minimise the sidebar on any desktop page. The ribbon keeps the sidebar colour and remembers your choice on this device.
- **Calendar.** The navigation slides into a ribbon when you open the calendar. A task queue and three live summaries follow the visible dates and filters. On phones, switch between the day and its tasks.
- **Pages and maps.** Format selected text, start a linked sketch, follow a page to its mind map, and draw and erase pencil strokes. Map ink travels with Markdown exports.
- **Teams in development.** Added [API documentation](docs/build/API.md), owner-only request metrics and transactional SQLite migrations. Teams remains separate from the public trial.

- **Three object studies.** A launch ticket, a mechanical clock and a split-flap board. The [film notes](docs/build/FILM.md#three-object-studies) explain how to test framing and camera holds.

- **Film review.** A [production guide](docs/build/FILM-QA.md), an offline player with timed notes and checks for phone layout and export quality. Three alternate timings include a 50-second cut where a printed zine opens in 3D.
- **Five motion studies.** A race, a radio show, a sunrise, a camera and a supper club. Each has its own [storyboard and animation](docs/build/FILM.md#five-directions-for-the-second-story).
- **A story for a phone.** A team turns a message into three tasks, chooses a cover together, and sends a zine to print. The same cover travels from the canvas to the phone. [How it was made](docs/build/FILM.md#the-story).

### Gong · 2026-12-29

A frame of its own, and three new places to work.

- **A film.** One card, from an idea to done, in twenty-five seconds. It is filmed from the real app with two people on one server, and only one thing is lit at a time. [How it was made](docs/build/FILM.md). It replaces the narrated walkthrough on the product home.
- **A new look.** On a computer Daymark is a board: one near-black window with your projects as a tree on the left, the week in cards of full colour, and your last canvases and the hours of the week under it. Cards on the week say whose they are, when, and what they are about: a call has a Join button, a design its picture, a review its file, a task its steps.
- **A phone gets its own Today.** What is left as one large number, the week as bars, and the next two tasks, on one screen. Calendar, home, and everything else are at the bottom.
- **Projects keep the shape of a card** instead of filling the screen, and what is coming up in all of them is under them.
- **A free place on the board** is marked, and opens a task at that hour.
- **Dark mode in Figma's colours.** Neutral greys, one blue for where you are and the main action, and cards in violet, coral, green, yellow, and sky.
- **New project pictures.** A browser window, a sketchbook, and a stopwatch in colored glass replace the laptop, the tablet, and the timer.
- **Light and dark are one press away.** Auto is dark on a computer and light on a phone.
- **Nothing moves by itself any more.** The docks, the bezel, the tilted cards, and the pointer with a ring are gone, and so is the list beside the calendar that repeated what was on it.
- **A second round in the design lab** (`lab/new.html`): Sky, Night, Poster, and Ribbon. Tasks travel from screen to screen.
- **Page covers are landscapes**, library tiles take their project's colour, and lists to choose from are drawn by Daymark.
- **[Pictures for a portfolio](docs/portfolio/)**, made from the app by `npm run portfolio`.
- **Tasks and Log read by the day.** A large date stands beside what is on it, as in the calendar, and today has its own ground.
- **Canvases show their project's colour**, and are larger. The library and the lists reach the bottom of the screen and fade out there.
- **A page that is not there** is drawn like every other screen.
- **A [roadmap](ROADMAP.md) with dates, [names for versions](docs/VERSIONS.md), and [decisions](docs/decisions/README.md)** with what each one costs.
- Fixed: files added to the demo in a private Safari window were not kept.
- Fixed: a card you picked up flew in from the corner of the window instead of following the hand.

- **One fixed screen.** Every screen fits the window and never scrolls as a whole. Today, People, and the calendar were laid out again so nothing is on two screens.
- **Canvas.** An endless sheet with frames, shapes, text, sticky notes, pen, pencil, highlighter, pictures, and connectors that follow what they join. Snapping, layers, groups, align and tidy, ten ready-made pieces, slides, and export as PNG, SVG, or PDF. Live tasks, pages, and files can lie on it, and a sticky note can become a task.
- **Pages** replace notes. Blocks for headings, lists, to-dos, toggles, quotes, callouts, code, pictures, and things from Daymark. `/` opens the menu, `[[` links pages, blocks drag by their handle, and a page has a symbol and a cover. Older notes open as they were.
- **Library.** Every folder, page, canvas, mind map, and file, with a tree, a grid or a list, and drag to move.
- **Real documents in the sample.** Eighteen files that open: wireframes, a homepage specification, a circuit, a timer data sheet, a paper data sheet, a print quote, a zine proof, a map, a scan, tables, and a program. The library shows their first page, their table, or their words.
- **Add files in the browser.** Drag them in, or choose “Files from this computer”. A team shares them through its server; the demo keeps them in the browser.
- **The demo and the actual version are apart.** A team server opens on the team, starts empty, and no longer offers the demo at its door. `./setup.sh --demo` runs only the demo.
- **Set up with one script.** `./setup.sh` asks who may open it, starts it, gets a certificate if you have a domain, and gives a link to make the first account. Running it again updates.
- **A copy every day** of everything, files included, and the last seven are kept. `backup` now makes a folder instead of one file.
- **A plan for the engine**, with measurements: [the engine](docs/product/ENGINE.md).
- **People** has its own screen: who is on what, and where the week goes.
- On a team, pointers of others show live on a canvas.
- The map shows canvases and links between pages.
- The three number panels under the calendar are gone. The calendar has their room.
- Fixed: the container did not start, because files the server needs were missing from the image. A test now follows every import.
- Fixed: a double-click on a project in the library also opened the folder that appeared under the pointer.
- Fixed: rows under “Connected to” in the library hid the name of the task.
- Fixed: people were saved in a desktop folder but never read back.

- **Design lab** (`lab/index.html`, opens without a build): six complete looks for Daymark on the same sample week, each a set of fixed screens that fit the window, nine parts to compare, and a mix you can put together.

## 0.6.0 · 2026-12-28

From a planner for one person to a place for a small team.

### Work as a team

- **A server you run with one command**: `docker compose up -d`. Node and SQLite, no packages to install. See [Team server](docs/build/SERVER.md).
- **Accounts and roles.** Owners invite with a link that works once. Members change everything, viewers look.
- **Live.** A teammate's change appears without a reload. Faces in the top bar show who is here and where.
- **Changes meet instead of colliding.** Two people can edit different parts of one task, board, or mind map. Undo takes back only what you did.
- **Offline**, writing goes on. It is sent when the connection is back.
- The demo needs no account and still stays in the browser.
- The log says who.
- Settings uses the width of the window.
- Web addresses on tasks and files are kept only if they are ordinary links.

### A front door

- The README, the build docs, and the product home show the app as it is now, with diagrams drawn from the project's own files.
- A [build board](docs/images/build.svg) shows what is done and what is next.
- [Packages](docs/build/PACKAGES.md) lists everything Daymark is built with, and why.

### The app is a place now

- **A window in a landscape.** Places sit in one bar on top, and projects down the side as their own objects, each with a ring for how far it has come. Behind them is the hill from the product home. It follows the clock: day, dusk, night. Settings can fix it.
- **Today** replaces Overview. It opens on one next thing: what it is, the task itself, and the place to do its next step. Below are the rest of the day, what needs someone, and who is on what.
- **The calendar matches its reference.** One white sheet with large pale day numbers, today in lilac with a stem that grows to this minute, and a dark dock for what is shown. Each kind of card looks like itself: a call shows its people and how to join, design and focus have a picture, a review shows its file, and a task its steps. A card shows as much as its length has room for.
- **People.** Put faces on tasks. They show on cards, rows, project banners, and Today.
- **Project banners** in the project's own colour, with its object, progress, days left, and people.
- **Review** is a new kind of task, in blue. A review waiting for you is listed on Today.
- "Move to today" and "Give it a day" beside anything that is stuck, and "Tick it off" for a step, without opening the task.
- Fixed: a menu could close at once if the page was still settling after a scroll.

## 0.5.0 · 2026-12-27

### Added

- A narrated film of one project from start to finish, on the product home, with captions.
- Mind maps in every project. Type ideas with Tab and Enter, and they arrange themselves. Turn a branch into a task with steps, a note, or cards on the board. Saved as Markdown lists.
- Build docs at `/docs/`: how Daymark is designed, built, tested, and released, with search. They show the project's own Markdown.
- Guides for setting up, common changes, testing, and releasing.
- Help: 20 topics and 21 questions in the app, also found by search. The landing page and `docs/guide/` use the same text.
- A tour of eight stops on the real screens. It starts from the landing page, Help, or an empty Overview, and ends with "Start my own".
- First steps on Overview for a new workspace. Each ticks itself off. Settings can hide or show them.
- Finish a project: a summary, a closing line for the log, and a place under Finished on Projects. Reopen brings it back.
- Edit a log entry.
- The desktop app can bring in projects from a copy exported by the demo.
- A walkthrough with pictures, and a film of it: `npm run demo`.
- A component lab at the top of `/design/`: change any component's text, state, colour, and size, and copy the call that draws it.
- Start and Finish on task cards. Steps, linked files, and the next open step show on the card.
- A line on the timeline for the time now, and "Coming up" under Projects.
- A setting that turns off single-letter shortcuts, for screen readers and dictation.
- A Windows installer, tried on Windows 11.
- Containers that build the Windows and Linux installers: `scripts/release/build.sh`. The Linux packages now also run on Ubuntu 22.04.

### Changed

- A new product home. It follows one task through one day, from morning to night, with full-screen projects and real pictures of the app.
- Empty screens say what belongs there, how to begin in two or three steps, and where to read more. Without a project, they lead to making one.
- Choosing an empty folder on the desktop opens Overview with the first steps, not an empty Projects screen.
- Cards follow the original references: stronger colours, rounder corners, a round open button, dark pills, striped progress, and a dark corner with the due date on projects.
- The timeline shows progress as a gauge, the mix of work as circles, and finished time as stripes. An hour is taller, so cards show their steps.
- The sample has 26 tasks across two weeks.
- Every screen has the same header: title, caption, and actions at the same height. The timeline's caption counts its tasks and planned time.
- To do, In progress, and Done look different from each other: an outline, a filled label, and a tick.
- Checkboxes look the same everywhere, in notes and steps as well as task lists.
- New task in the sidebar is quieter, so each screen has one main button.
- Accent is chosen the same way as Color mode. Pressed filters without a color of their own match other selections.
- On a phone, the main button stays at the top right on Projects, and the day picker puts every date on its own line.

### Fixed

- Early in the day, the sample's log had an entry from later that morning, above anything you wrote.
- Starting empty no longer keeps the sample person's name.
- Settings on the desktop explains when you are looking at the sample, and offers to choose a folder.
- Messages are in a named region, so screen readers can find them.
- Names on the map no longer cover each other. One without room shows when you point at its dot.
- Empty screens show one main button, and say "No tasks yet" where they said "0 of 0 tasks". Empty Notes no longer shows a blank column.
- High priority has one name everywhere. It was also called Important and priority.
- Reopen has its own symbol, not a tick. Titles in the timeline's table no longer look like links.
- On a phone, Overview starts with its title like every other screen.
- Dates line up in task lists, and log entries line up with finished tasks.
- The interface and sample use one spelling: color.
- File and calendar dates use your own time zone. In the Americas, a file changed in the evening showed tomorrow's date.
- On Windows, the window opens inside the screen on small displays.
- "Find it" also looks in the two folders above, so a file moved up or sideways is found.
- Longer messages stay for six seconds, and no longer cover the buttons of a dialog you open meanwhile.
- The preview comes back after "Find it", and a missing file no longer offers Open.
- "Needs a decision" sits on a card, so it stays readable over the hills.
- Thin scrollbars, so Windows no longer draws them over rounded corners.
- Form errors are announced to screen readers.
- A long button label is shortened instead of running out of its space.
- Screen readers now hear the right dialog name, the heading of each screen, and which task a card's button is for.

### The first build of 0.5.0, a day earlier

### Added

- Drop files from a file manager onto a project or its board.
- Previews of pictures and text files.
- "Find it" looks for a linked file that moved, by name, size, and date.
- Groups, colours, and card sizes on the board. Those made in other JSON Canvas apps are kept.
- Tasks that repeat every day, weekday, week, two weeks, or month.
- A one-day timeline, which phones start with.
- Bold, italic, code, links, and lists in notes, with Ctrl/Cmd+B and Ctrl/Cmd+I.
- Calendars: add an `.ics` file, or an address in the desktop app. Events are read-only and can become tasks.
- `SITE_URL` and `BASE_PATH` for putting the demo at a public address, and a contributor guide.

### Changed

- The desktop app notices changes in its folder while it is open. It waits until you stop typing or dragging.
- A new workspace no longer starts with the sample person's name and portrait.
- A file added from inside a linked folder appears in that folder.

### Fixed

- What is inside a folder is indented in the file tree.
- Dropping quickly on the timeline uses the place where you let go.
- In Safari's engine, which the desktop app uses on Linux and macOS: Escape closes search, arrow keys keep working after the first press, and Undo works after closing a form.
- The resize corner of a board card can be grabbed at its very tip.
- Short tasks on the timeline show a whole title, and a full week fits at 1440 px.
- A slow double-click no longer closes the dialog it opened.
- Accessibility: the profile link has a name, headings are in order, and map labels are cut at whole words.

### Removed

- `focus-landscape.webp`, which nothing used.

## 0.4.0 · 2026-12-26

Daymark is now a home for one person's projects instead of a workplace demo.

### Added

- Projects you can create, edit, archive, and delete, each with tasks, files, a board, notes, and a log.
- A board: place cards, connect them, and drop them on a day to schedule them.
- Files: a tree of folders, files, and web links, with tags and what each one belongs to.
- A map of everything and its connections, and a log of what you wrote and finished.
- A desktop app for Linux that links real folders and saves notes as Markdown, boards as JSON Canvas, and the rest as JSON.
- Export and import, start empty, late and undated tasks on Overview, and click an empty calendar slot to add a task.
- Licence: AGPL-3.0-or-later.

### Changed

- Dates follow the real day. The sample is always current.
- "Issue" is now "task". The calendar runs from 7 AM to 11 PM.
- Undo restores only the records a change touched.
- Work saved by 0.3 is copied into its own project. The old copy is left in place.

### Removed

- Chat, Mail, Meetings, and Activity. Old addresses lead to the log, Overview, and timeline.
- Teams, owners, and sample people.

### Fixed

- After changing screens, the first change on the new screen was saved but not shown.

## 0.3.0 · 2026-12-26

### Added

- One design system: tokens, a component catalogue, 16 page templates, and a living sheet at `/design/`.
- A design check that runs before every build, unit tests, and browser tests.
- A project skill that describes how to build with the system.
- Undo for every change to a record, by toast or Ctrl/Cmd+Z. Delete for issues, notes, and blocks.
- Right-click menus, keyboard shortcuts with a list, and links that open an issue.
- Issues without a date. Loose time and length entry, such as `2pm` and `1.5h`. Errors beside the field.
- Reset demo, a warning when the browser cannot save, and tabs that stay in step.
- Logo files, app icons, a share image, a 404 page, and self-hosted Inter and Newsreader.

### Changed

- Every screen is drawn from shared components. An issue or project has the same colour everywhere.
- Screens open without a loading animation. Pages update in place, so focus and scrolling survive.
- One easing curve and three durations replace the mixed motion.
- The product home explains how Daymark works and what is simulated.
- Search covers issue keys and note text, and can create an issue.
- Closing an edited form keeps a draft.

### Removed

- The overview's artificial loading screen and its setting.
- The timeline's yellow action rail. Its actions were already available elsewhere on the page.
- Card tilt and the corner change on hover.

### Fixed

- Activity and focus totals no longer include future days.
- A double-click no longer opens and then closes a dialog.

## 0.2.1 · 2026-12-23

- Reserved the top navbar for the product home and made the workspace sidebar the shared navigation across app pages. On small screens, the sidebar opens as a drawer.
- Rebuilt the product home around the daylight landscape and an interactive agenda preview.
- Kept the grass visible at the bottom of the overview viewport and added animated wind streaks. Artwork and reduced-motion preferences apply to both daylight scenes.
- Reflowed the timeline using its available workspace width. The yellow rail now contains calendar actions while the sidebar carries page links.

## 0.2.0 · 2026-12-23

### Added

- System color mode alongside Dark and Light.
- Daymark, Orchid, and Lagoon accent palettes with previews in Settings.
- Architecture, storage and data notes, CSS ownership, theming instructions, a changelog, and a dev log.

### Changed

- Product home and workspace views span the viewport. The workspace header stays in view while scrolling.
- The desktop timeline fills the space below the header. The calendar and queue scroll inside the frame, with the toolbar and analytics in reach.
- Projects, issue lists, notes, chat, and mail use the room available on wider screens. Phones retain stacked pages, a navigation drawer, and bottom sheets.
- Shared styles and screen styles are imported through one CSS entry point. Palette values live in the token module.
- Existing preferences, issue edits, notes, chat posts, and mail continue to load from the same browser store.

## 0.1.0 · 2026-12-22 to 2026-12-23

### Added

- Static Astro product home, overview, settings, and activity pages.
- A daylight workspace with layered agenda cards, workspace metrics, quick actions, and a loading preview.
- Timeline Cards, Blocks, and Table layouts, searchable tasks, category and priority filters, density, archive and restore, and pointer and keyboard rescheduling.
- Illustrated project cards with dark progress rails and project details.
- Issue creation and editing, block-based notes, chat threads, a demo inbox and outbox, and demo meeting rooms.
- Source panels for overview, schedule, activity, and project metrics.
- Keyboard interactions, reduced motion, responsive detail sheets, and browser-local persistence.
