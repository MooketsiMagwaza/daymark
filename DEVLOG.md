# Development log

## 2026-12-22 · Prototype

- Set up a static Astro build with server-rendered demo markup and a small browser runtime for interaction.
- Started with Overview, Tasks, Timeline, Activity, Settings, and a product landing page. Added browser-local edits, motion controls, loading skeletons, adaptive popovers, and rescheduling.
- The workspace initially blocked local ports. An offline HTML preview made the prototype available before the dev server could run.

## 2026-12-23 · Reference revisions

- Reworked the overview around the sky-blue workspace, three-column composition, layered white cards, and a green horizon.
- Built the timeline around a light calendar, a dark queue, a yellow utility strip, and three analytics panels. Added search, Cards/Blocks/Table modes, workweek and full-week views, a density control, and archive and restore.
- Used separate task-card treatments for schedule events and the queue. Added participant portraits, checklist progress, a meeting action, and an arrow morph on hover and focus.
- Adapted the rental reference into project cards with studio-object cutouts and a sculpted dark progress rail.
- Separated the root product home from the workspace overview. Added Issues, Notes, Chat, Mail, and Meetings under shared navigation. Notes and messages link to the issues and pages they refer to.
- Added source panels for metrics. Focus uses the sample time log, while planned time sums issue durations. Separate sources keep those two figures meaningful when the schedule changes.

## 2026-12-23 · Full-viewport layout and theming

- Removed the outer presentation margins from the product home and overview. Standardized the page gutter and pinned the workspace header.
- Sized the desktop timeline against the viewport and gave the calendar and queue independent scrolling. The timeline stacks at tablet and phone widths.
- Split the styles into tokens, shared primitives, the shell, individual screens, overlays, and motion. Each feature stylesheet owns its responsive rules.
- Added independently selectable color modes and accent palettes. Dark and Daymark are the defaults. System mode responds to the device color scheme. Existing saved settings merge with the palette default.
- Updated the route map and interaction guide, documented the data and CSS modules, and recorded the release as 0.2.0.

### Verification

- Production build emits 12 static routes.
- Browser checks cover desktop and phone navigation, responsive details, project and chart drilldowns, issue editing, notes persistence, chat threads, the local outbox, meetings, and timeline drag-and-drop.
- Appearance checks cover persisted palettes, system color-mode changes, the replayable loader, and the full-viewport desktop timeline.

## 2026-12-23 · Product and workspace navigation

- Reserved the top navbar for product navigation and made the workspace sidebar the common app navigation. Search, issue creation, notifications, projects, and Settings live there.
- Kept the timeline rail as a calendar utility strip. Timeline and overview use container widths to reflow when the sidebar takes up space.
- Adapted the overview landscape and agenda cards to the product home. Landing cards open real demo records. On the overview, the grass stays in the viewport while the content scrolls over it.
- Added shared CSS for the grass sway and drifting air trails. Both scenes respect the artwork and motion preferences.
- Verified the product links and agenda preview, desktop sidebar, phone drawer, wind animation, reduced motion, and full-width layouts at five viewport widths. Re-ran the suite, timeline, and palette checks.

## 2026-12-26 · Audit

- Recorded the request word for word. Wrote one reading of it, then had an agent write another from the raw text, and compared them.
- Six parallel Sonnet audits covered intent, interface inventory, interactions, code and data, outside patterns, and the product. The inventory found 142 interface items with 42 radii, 41 font sizes, 320 hex colours, and 15 breakpoints.
- No reference images exist in the project, only the written breakdown in the old design guide.

## 2026-12-26 · One system

- Rebuilt from tokens up, because the drift was in every stylesheet. Codebase CSS went from 3,170 lines to about 720 before the design sheet was added.
- Stayed with Astro and plain JavaScript. The data is local and the screens are few; a framework would add weight without solving a present problem. Idiomorph (0BSD) gives in-place updates.
- Kept skeletons as components but took them off local screens. A fake wait contradicts "answers instantly".
- Chose Undo over confirmation dialogs, since every action is reversible.
- The design check reads the source for raw values and stray component markup. Tested by adding a deliberately wrong rule set: all eight mistakes were reported and the check failed.

### Verification

- Build: 14 pages. Unit tests: 11 pass, including 4.5:1 text contrast on every surface in every mode. Browser tests: 26 pass, covering navigation, undo, menus, forms, dragging, storage damage, layout shift, and overflow at 390, 768, and 1024 px.
- Time from click to finished layout, median of nine, headless Chromium on the development machine: Overview 433 ms before, 5.6 ms after. Other screens 3 to 8 ms before, 3 to 4 ms after.
- Not tested: screen readers, Safari and Firefox, real phones, and orchid and lagoon by eye. Accent contrast is covered by a unit test.

## 2026-12-26 · Direction

- Compared three futures: a full workplace suite, a local project home, and a demo only. Recommended the local project home; reasons, risks, and stages are in `docs/product/DIRECTION.md`. Waiting for the owner's decision.
- The owner confirmed that the landscape, portraits, and project art are AI-generated.

## 2026-12-26 · The overhaul

- The owner accepted the direction and chose the AGPL. Built stages 1 to 3 together, plus tags and the map.
- Replaced project names as references with ids, and hand-written undo functions with a before-and-after comparison. Undo now touches only the records a change touched, which matters once delete can remove a whole project.
- Chose files over a database for the desktop app. A year of one person's projects is small enough to read whole, and the files stay useful without Daymark.
- The desktop app rereads the folder when its window gets focus. Watching large folders and links inside them is untested in Tauri, and focus covers the usual case of editing elsewhere and coming back.
- Split `app.js` into runtime, dialogs, actions, and events.

### Found while testing

- Idiomorph's option to protect the focused field skips everything inside the focused element. After navigation that is the whole page, so the next change was saved but not drawn. The option is now used only for fields.
- Dragging in from the list crossed the board's edge and scrolled it. Edge scrolling now starts only after the pointer has been well inside.

### Verification

- 32 unit tests, 33 browser tests in Chromium, 7 file tests in Rust. Screens viewed at 1440 px in dark and light and at 390 px in dark.
- The Linux app was run with a temporary folder: first-run screen, opening an existing folder, saving a task and a note, picking up an outside edit, and refusing a path outside the folder. A script drove the page, so the system file dialogs, opening files in other apps, and copying files in were not exercised.
- Built a deb and an rpm. The AppImage was not built.
- Not tested: Safari, Firefox, Windows, macOS, real phones, screen readers, and installing the packages.
- `npm audit` reports 5 issues in SVG tooling that Astro uses while building. None of it is in the built site. The offered fix is an older Astro, so it was not applied.

## 2026-12-26 · Working through the orders, 0.5.0

- Calendars are read-only. Writing back would need accounts, which the direction rules out. `ical.js` reads them, because repeats, exceptions, and time zones are easy to get wrong. It loads only when a calendar is read.
- The folder is watched, but a change waits while someone is typing, dragging, or in a dialog.
- "Find it" stops after three seconds. One certain match is linked at once, with Undo; otherwise it lists what it found.
- Calendar events are never copied when a change is compared. With 500 extra tasks and 5,000 events, finishing a task fell from 166 to 138 ms; most of the rest is drawing the long list.

### Found by trying the real app

- A new folder greeted its owner with the sample person's name and portrait.
- WebKit, which the Linux and macOS app uses, gives Escape to a search box, drops focus when an element moves, and leaves it on a field in a closed dialog. Search could not be closed, only the first arrow key worked, and Undo did nothing after a form. All three are fixed.
- The file tree was not indented on any system: a list rule was stronger.
- A quick drop on the timeline used the last drawn position, not the place of release.
- The resize handle missed its own corner, because the handle was rounded.
- Half-hour titles were cut across, Sunday was clipped at 1440 px, and calendar events on Overview were unreadable over the hills.

### Verification

- 36 unit tests and 10 file tests. Browser tests: 54 in Chromium, with an accessibility audit in four combinations of theme and width; 50 each in Firefox and WebKit, where the audit is not run.
- The desktop app was driven by mouse and keyboard on a separate virtual screen: choosing a folder in the system dialog, linking a folder, keeping a copy, previews, opening a file in another app, dragging a file in from another program, an outside edit arriving after leaving a field, finding a folder that had moved, following a calendar address, closing and reopening.
- The deb was installed on clean Ubuntu 24.04 and opened to the first screen.
- A build for a sub-address was served from one, with nothing missing.
- Not tested: Windows, macOS, real phones, screen readers, the rpm, the AppImage, and a real calendar provider over https.

## 2026-12-26 · Cards closer to the references

- Compared the cards with the three reference images side by side. The first system kept their colours but flattened the objects: no action on the card, thin bars, small corners, and pale tones. The parts that make them read as cards are now options of the one `card()`, so every screen has them.
- The dark tab and pill keep one colour in both modes, because they belong to the card and not to the page.
- Circles show the mix of work by area. They are weaker than bars for exact comparison, so the counts stay beside them.
- The lab draws with the same functions as the app and has its own test, which puts long text into every component. It found that long button labels ran out of their space.
- Checks: 36 unit tests; 56 browser tests in Chromium, 52 in Firefox, 52 in WebKit. Screens viewed at 1440 px in both modes and at 390 px.

## 2026-12-26 · Listening with a screen reader

- Drove the real desktop app in a container with Orca and read its speech log. Three faults the automatic checks had missed: every dialog was announced with the first dialog's name, opening a screen said nothing about where you were, and card buttons said only "Start".
- Orca keeps the first name it hears for an element, so the dialog is put back in the page each time it opens. Focus moves to the screen's heading.
- Single letters are Orca's own browse keys, so C, G, and ? can clash with it. They can be turned off in Settings.
- Still open: after an empty title, Orca says "invalid entry" but was not heard reading "Enter a title." The message is attached to the field as its description.
- Checks: 36 unit, 10 Rust, and 58 Chromium, 54 Firefox, 54 WebKit tests.

## 2026-12-26 · Installers for other systems

- Linux packages are built on Ubuntu 22.04 and need glibc 2.34. Installed and opened in containers: `.deb` on Ubuntu 22.04, `.rpm` on Fedora; the AppImage opened on Arch. Checked as far as the first screen.
- Windows has its own container. The NSIS in Ubuntu 22.04 (3.08) lacks a file that Tauri's installer script includes; Debian 13 has 3.11, which has it.

## 2026-12-26 · Windows 11

- Tried in a virtual machine with Microsoft's evaluation copy. Checked: silent install, first screen, sample, folder chooser, a folder with a space in its name, a project called "Garden: shed?" (saved in "Garden shed"), a new task, an edit made by another program, and closing and reopening.
- Not checked: drag from Explorer, linked files, previews, calendars, uninstalling, and the warning for unsigned installers.
- The machine froze at 53% on the first try. Setup finished after keeping it on the fast processor cores and turning on the Hyper-V timing options; both changed at once, so which one mattered is unknown.

## 2026-12-26 · Focus after an error

- Removed a delayed refocus added for Orca. It did not make Orca read the message, and for a moment typing had nowhere to go. A browser test caught it, but only on some runs.

## 2026-12-26 · AppImage step failed once

- After the focus fix, one Linux build stopped with "failed to run linuxdeploy" and no reason. The same step then passed twice without any change, so the cause is unknown. If it returns, run `npx tauri bundle --bundles appimage --verbose` in the container to see the full output.
- The rebuilt AppImage opens on Arch. The rebuilt `.deb`, `.rpm`, and Windows installer were not installed again; only the focus fix differs from the ones that were.

## 2026-12-26 · Second round on Windows

- Checked and working: dragging files in from Explorer, image and text previews, following a calendar address, Find it after a file moves, uninstalling (projects stay), installing by hand, and installing over an earlier version.
- Found there and fixed: dates cut from a universal-time stamp, a window larger than the screen, a preview lost after Find it, wide scrollbars, and text over the grass on short windows. All but the scrollbars and window also applied to Linux.
- Still not checked: the warning for unsigned installers. The test copy was fetched with curl, which does not mark a file as downloaded, so Windows had no reason to warn.
- Orca reads "Enter a title." on returning to the field. The live announcement is in the page and correctly marked, but Orca's log shows no event for it from WebKitGTK.
- Checks: 38 unit, 10 Rust, and 58 Chromium, 54 Firefox, 54 WebKit tests.
- The window setting is only in `tauri.windows.conf.json`. On Linux the same setting pushed the window 62 px down, and window managers there place windows themselves. A test keeps the two files alike.
- "Find it" searched only the old folder and below. It now widens to the two folders above when nothing matches, but never the top of a disk.

## 2026-12-26 · One product, checked side by side

- Photographed every screen, dialog, menu and side panel, then measured title position, header height and control sizes at 1440 and 390 px. The differences came from a few exceptions in the stylesheets, so most of the work was removing them: the timeline's own padding and header, the project header's offset, the accent's own buttons.
- The sidebar's New task lost its yellow. On Tasks it sat beside an identical yellow button, and two main actions are no main action.
- All stages had the same lilac label, so a list of 26 tasks showed no progress at a glance. Shape and a tick now tell them apart, not only colour.
- Map names choose a free side in order of connections, and hide when there is none. The layout is unchanged, so a known map keeps its shape.
- Left alone on purpose: the calendar, boards and notes stay light paper in dark mode, as in the references; Settings and Log keep a 720 px column, which is easier to read; List or Cards on Tasks is a saved preference, so it has no address.
- A browser test now fails when a screen's title or content starts at another height or a screen has two main buttons. A unit test covers names on the map.

### Second pass

- Looked at what the first pass skipped: empty workspaces, menus, the other timeline layouts, 820 px, and dialogs on a phone.
- The first pass had taken the "Needs a decision" heading off its card, which put it back over the hills at tablet width. It is on the card again, and a test covers it.
- An empty screen repeated the yellow header button. The header keeps it, because that place never moves; the empty state now has a quiet copy.
- On coloured cards the card's own label rule hid the difference between To do and In progress. Both rules now agree.

## 2026-12-27 · Guidance, and a whole life for every record

- An empty workspace told people what was missing but not what to do. The help text now has one source, so the app, landing page, and docs cannot disagree; the check fails if the docs fall behind.
- The first steps are counted from the records instead of being stored. They stay right after an undo, an import, or an edit made by another app.
- The tour is a panel beside the work, not a layer over it, so each stop can be tried. It moves to the top on the board, where it covered the days.
- Listing what can happen to each record showed three gaps: a project could be archived but never finished, a log entry could not be corrected, and demo work could not reach the desktop app. All three are closed.
- `tests/journey.mjs` follows one project from the landing page to a restored backup. The test runs it at full speed and `scripts/demo.mjs` films the same steps, so a film that can be made is also a flow that works.
- The log test failed only because it ran at 2 AM: the sample had an entry stamped 8:21 AM that day. Sample times are now never later than the present.
- Checks: 42 unit, 10 Rust, 70 Chromium, 66 Firefox, and 66 WebKit tests. Three Firefox tests timed out when it shared the machine with WebKit and the film; run alone, all passed.
- Not checked: the new screens in the installed desktop app, and the tour with a real screen reader.

## 2026-12-27 · A product home worth arriving at, and build docs

- The owner called the landing page horrendous and pointed to Awwwards. Winners were measured, not only looked at: see [the research](docs/research/LANDING.md). Ours was one size of type on one blue, and never showed the app.
- The idea comes from the name. A daymark is seen by daylight, so the page is one day.
- Scroll-driven CSS animation is new in Firefox, so a small listener reports the scroll position instead. It works in every engine.
- `align-content: center` also acts on ordinary blocks, which pushed the phone's text 359 px below its picture. A test now measures that distance.
- Fumadocs needs React. Astro already includes a Markdown reader and code highlighter, so the build docs add no package. A test follows every link in them, and another fails when a document is not listed.
- Checks: 43 unit, 10 Rust, 74 Chromium, 70 Firefox, and 70 WebKit tests. Looked at 390, 820, and 1440 px, and the docs in both color modes. Not checked: a real phone, and the pages inside an installed desktop app.

## 2026-12-27 · Mind maps, a narrated film, and an evening

- The owner asked for a full product, full documentation, and a full build. Mind maps were the one planned screen still missing, so they were built now instead of after two weeks of use (DM-01).
- A mind map is saved as a nested Markdown list. That format has no place for sides, colors, or ids: a line across the page separates the sides, colors go in the first lines, and ids are made again on reading.
- Lines in the file that are not list items become branches, so an edit in another app never disappears.
- The voice runs on this computer instead of a web service, so making the film sends nothing anywhere. The film waits for each sentence, and its captions come from the same text.
- The walkthrough page needed a picture that only the film makes, so the first build after adding a step failed. When adding a step with a picture, put any picture in its place first.
- The sunset, night, and toolbox pictures were made with Codex from the existing artwork, so the hills are the same hills all day.
- The film is left out of the installers. The desktop app never shows the product home.
- Firefox closed itself partway through the suite with three tests at once. The commit before this work did the same, once in two runs, so the cause is not here. With one or two at once every test passes.
- In WebKit, Shift+Tab stayed on a branch after dragging it, because Tab stops are counted from where the mouse went down. The branch now loses and regains focus after a drop.
- Checks: 52 unit, 10 Rust, 79 Chromium, 75 WebKit, 75 Firefox.
- Opened in a container, the packaged app cut "Two bookshops" to "Two…". Branch sizes came from one average letter width. They now use the font's own letter widths plus a little, and a test with wide, narrow, accented, and Japanese words runs in all three engines.
- One Linux build stopped with exit code 126 because its log filled the space allowed in `/tmp`. Send long build logs to disk.
- "Every tab is ready in the click's own frame" failed while another project was compiling. Compared with the commit before, over 30 rounds each, the times are the same. The test now takes the best of up to three loads, with the same 100 ms limit.
- Installers rebuilt. The `.deb` on Ubuntu 22.04, the `.rpm` on Fedora, and the AppImage on Arch each opened a real folder, found a mind map by search, and saved a new idea to its Markdown file. The Windows installer was built but not opened this time.

## 2026-12-28 · A place, not a panel

- Put the app beside the owner's other project and the three references. What made the others good was the same in each: they open on one object with something to do to it, in a scene of their own. Daymark opened on "25%" inside a dark admin sidebar.
- The sidebar is still one element, so a phone gets one drawer, but on a wide screen it is `display: contents` and its two halves are placed separately. Nothing is drawn twice.
- The bar of places stays white in both modes. It is the one object that has to read over a blue, an orange, and a violet sky.
- Today's colours follow the sky, not the colour mode: `.on-daylight`, and two small sets of roles for dusk and night.
- `nextFor()` picks what is begun, then what is planned for this person, then what matters most. It is a rule people can predict, not a score.
- The board and the mind map now fill the window exactly. With the taller project banner, the strip of days had slipped below the edge.
- Browser tests can be split: `SHARD=1/2` and `SHARD=2/2` in two processes. `TIMES=1` lists the slowest.
- Checked: 52 unit and 79 Chromium tests; 1440, 1024, and 390 px; all three skies.

## 2026-12-28 · Calendar cards with something in them

- The old cards were one layout in five colours. In the reference, colour is the last difference, not the only one: a call, a poster, and a checklist are told apart by shape before anything is read.
- `eventBody()` spends the height of a card like a budget: title and time first, then the thing that makes the kind recognisable, then steps, then faces. Nothing is cut in half; what does not fit is left out.
- Pictures are drawn from the task's id, so a task keeps its picture and nothing is stored or downloaded.
- The dock replaced a filter bar above the calendar, which gave the hours one more row.
- The full journey failed now and then at a menu. A scroll event that was still pending closed the menu that had just opened. Menus now close only when the thing they hang from has moved.

## 2026-12-28 · A team server

- No packages. Node has an HTTP server, SQLite, and scrypt built in. A server for six people does not need more, and there is nothing to keep up to date except Node.
- Field-level patches instead of a library for merging text (CRDT). People on a small team rarely write the same paragraph at the same moment. They do rename and move the same card. The text of one note is still "last save wins", and the docs say so.
- `patch.js` is shared by three parts. Undo needed the same thing as sync: put back these fields and leave the rest alone.
- The browser keeps a copy of what the server knows and sends the difference. The rest of the app did not change: it still edits `state.db` and calls `save`.
- A browser believes a change is in when it hears its own echo, not when the request ends. The order of the echoes is the order of the database.
- Found by the tests: a write to a stream that had just closed could have stopped the server; "Saved" was shown for 150 ms before anything was sent; and someone whose role changed while they were offline was never told. All three are fixed.
- Found by reading: the first version passed changes on to others before cleaning them, and one shared limit for invitations would have let one person block everyone.
- An open form now saves only what was changed in it. Before, it would have put back a title a teammate had just improved.
- Checked: 86 unit tests, 19 of them the server over HTTP; two people in two browsers; the container with a read-only disk and no rights, restarted, backed up, and reset.
- A Chromium page crashed twice in a board test while a container was being built or pictures were being taken. The same tests then passed 24 times out of 24. No memory kill and no crash report were found, so the cause is not known.

## 2026-12-28 · A front door

- The diagrams are drawn by a script from the work orders, the changelog, the tests, and the colour tokens. The design check fails when one is old, so the build board cannot claim something the work orders do not.
- SVG files instead of Mermaid: the same picture works on GitHub, on the build docs, and offline, in the project's own colours.
- Signing out now empties the window. Before, the Back button could show the team's work from memory. Found by reading the code again, then covered by a test.
- Filmed again, because every screen changed. The film is the full journey test with a voice, so it also proves the journey works.
- Checked for 0.6.0: 87 unit and 10 Rust tests; the site in Chromium (79), Firefox (75), and WebKit (75); two people on one server in all three.

## 2026-12-28 · Six looks to choose from

- Stopped restyling the app in place. One attempt is kept, unmerged, on `feat/one-canvas`; five of its browser checks fail.
- The lab draws one week of work in six ways: Frame, Bento, Planner, Sky, Studio, and Vault. The data and the actions are the same, so only the design differs.
- It has its own styles on purpose. The locked design system stays as it is until a look is chosen.
- Checked in Chromium: dragging a card and undoing it, moving things on the canvas, pressing every control in each look, linked items in the graph, choosing, the mix after a reload, and each look at desktop and phone width. Not checked in Firefox or WebKit. Dragging needs a mouse.
- Changed after the first showing: each look was one long page with every part stacked on it. Now every look fills the window and never scrolls, its menu switches screens, and each thing has one place. Only a list inside a screen may scroll. A phone shows one thing per screen and one day at a time. Measured at 1366 × 720, 1440 × 800, 1920 × 970, and phone size.

## 2026-12-28 · Frame, and four tools in one window

- The owner chose Frame from the design lab, and asked for a full system with a design canvas, block pages, and a document library.
- The rule behind the layout came from their review of the first demos: people want one screen with what they need, not a page to scroll. The shell is now as tall as the window, and a list inside it scrolls. That removed the statistics under the calendar and "Coming up" on Projects, because both repeated another screen.
- The canvas started from Pathfinder Draw, the owner's Obsidian plugin: its shape recognition, connectors, snapping, and PDF writer. Items are plain records and a drag draws only the moving item, so the page is not rebuilt until the pointer lifts.
- Paper on a canvas stays light in dark mode. Colours on a drawing are content, and content should look the same to everyone.
- A page's blocks have ids now. Two people can edit different blocks of one page, and undo of a split or a move goes through the same field-level history as everything else.
- Pages and canvases go in folders by pointing at a folder record. On disk they stay in `notes/` and `canvases/`, so moving one never renames a file.
- A pointer on a canvas is sent only to windows with the same canvas open, at most every 60 ms, and is not kept.
- Found by the new checks: people were written to the desktop folder but never read back; windows between 861 and 1140 px hid half the calendar.

### Verification

- 97 unit tests, 79 browser checks, 37 tool checks, and 11 team steps in Chromium.
- Every screen at 1024, 1280, 1440, and 1920 px has no page scroll; none is wider than 390 px.

## 2026-12-29 · Full screen, one sidebar

The owner looked at the finished Frame version and called it ugly: the sidebar was wrong, it should be full screen, and too much was going on.

- **What was wrong.** The frame came from a picture of an app lying on a coloured page. Copying the page with it cost a border on every side and made the app look like a picture of itself. Navigation was in two places, and eight of nine places were symbols without words. Today had a tilted card, dotted paper, dashed connectors, corner badges, three coloured counters, a dock, and a dashed slot, all asking to be looked at first.
- **What changed.** The shell is two columns, a sidebar and the page. The page is white, and thin lines divide it. Each screen keeps one loud thing. Today lost its dock: New task is always in the sidebar, and pages, links, and projects are made where they live. The Tasks screen lost its own New task button for the same reason.
- **Removed.** The backdrop colours, the time-of-day setting, the frame, and the tokens only they used. A saved backdrop choice is ignored.
- **Tests that moved.** Four checks pressed New task on the Tasks screen and now press it in the sidebar. One canvas check drew where the Layers panel now is, so it draws further right.
- **Found by looking.** At 1024 px the project title broke inside a word and the People cards lost their first line. A finished review was too faint in dark mode; the accessibility check caught that one.

## 2026-12-29 · Real files, two versions, and a plan for the engine

- **Why real documents.** The sample had names with nothing behind them, so the library looked full and opened nothing. The documents are drawn by `scripts/samples.mjs` from HTML with Chromium, so they can be changed like code. It stops when a page runs over its edge, which happened at once with the circuit. Each was looked at; the wiring, a hand, the cover, and the map were drawn again.
- **One field says where a file is.** `store` is a sample, a name on the server, or a name in this browser. `cleanStore()` lets nothing else through, on the server too, so a record cannot point at another address.
- **A picture of the first page, not a PDF viewer.** A viewer in the page would need a frame, which the security policy forbids, or a package of 37 MB. Uploaded PDFs open in a new tab and have no picture yet (DM-54).
- **Files on the server are named after their contents.** The same file twice takes room once, caches never go stale, and a daily copy is made with hard links and takes no room. The price: removing a file needs a check that nothing uses it. It waits a week from the moment it was last used, not from when it was added, or Undo would find nothing.
- **What people add cannot run.** Only pictures, PDFs, and plain text open in the browser. The rest is downloaded, and answers carry their own strict policy.
- **The demo and the actual version** were one address with a door between them, which confused both. They are still one build and one image; `DAYMARK_DEMO=1` decides.
- **The container was broken** since pages and canvases came: the server imports `studio/model.js`, and the image did not have it. Nothing had started the image since. A unit test now follows every import from `server/main.js` and compares it with the Dockerfile.
- **Measured before planning.** 25 people hear a change in about 2 ms, also with 50,000 pages. Opening sends everything, 24 MB at that size. So the plan puts loading before search, and keeps SQLite.
- **Checked in containers** (Podman, with Compose): set up from nothing in 54 seconds, account made, sample added, a file uploaded, container restarted, file still there, copy made, updated with the answers kept. The same through Caddy over HTTPS with its own local certificate. The demo container answers 404 to every question about accounts. Not checked: a real domain with a public certificate, and Docker itself, which was not running on this machine.


## 2026-12-29 · The dock and the bezel

The owner still found it horrendous, and described what they wanted: a rounded floating bar whose mark moves like a raindrop, a screen recessed in a thick bezel like a phone's, docks that open on hover, tilted cards that follow the pointer, and a pointer of its own.

- **One idea holds it together.** Everything is one soft material. What stands on it is lit from above; what is pressed into it has its shadow inside. So the drop and the screen use the same kind of hollow, and the dock and the cards the same kind of height.
- **The dock lies over the screen instead of pushing it.** Pushing would lay out every screen again on each pass of the pointer. Words have a fixed width, so they do not move while it opens.
- **It opened too fast.** The first curve covered 70 px in one 45 ms step. The new one starts gently and takes 620 ms, and the places can be pressed from the first moment.
- **The drop** is one element with a top and a bottom that move at different speeds. That stretches it without drawing a new shape for every frame.
- **The pointer is a picture given to the system**, so it is never late. Only the ring around it is ours, and it hides over writing, dialogs, and canvases.
- **Found by tests.** The closed lower dock covered 340 × 88 px of every screen without being seen, and took the clicks there. It also made the page 39 px too tall.
- **Found by trying it.** After a click the dock stayed open, because the link still had focus. It now stays open for the keyboard only.

## 2026-12-29 · One card in twenty-five seconds

The owner asked for what Tandem, another project of theirs, has: a film, a roadmap with dates, versions with names. They added a recording of someone's reaction to that film: good to look at, but "my eyes are darting around just trying to figure out where I'm supposed to go".

- **So the film has one subject.** A card. It is bright, everything else is one flat colour, and the words stand on top of it. A test follows the subject through every frame.
- **The test found two real faults.** A line about both laptops stayed after the news had crossed to the second. And a card you pick up in the app flew in from the corner of the window: the lean I had added to cards eased its position too. That was in the product, not the film.
- **The other screens are blue in the wide shot, not true to life.** The first version showed them dimmed. It was grey, and the eye went to the calendar instead of the card.
- **The pointer is drawn by the film.** Browsers leave it out of pictures, and this way it stays bright over what is dimmed.
- **Tasks was a table.** The calendar's large date is what people remember from Daymark, so Tasks and Log now use it too. It also took the date out of every row.
- **The narrated walkthrough left the product home.** It ran for minutes and showed screens that no longer exist. The written one stays.

## 2026-12-29 · Every screen as one picture

The owner asked for the look alone, judged as screenshots in a portfolio. So each screen was looked at whole, at full size, before anything was changed.

- **Most screens stopped at two thirds.** Today, Projects, People, and Canvas left the bottom of the frame empty. They now share out the height they are given, and drop detail when it is short.
- **One thing stands out on each.** On Today it is the next task, with the laptop standing out of its card. On Canvas it is the newest canvas.
- **Colour carries the project.** Library tiles, folders, and canvases take the tone of the project they belong to. They were grey.
- **The portfolio pictures are made by a script** from the built app. The first set showed the old screens, because the build had stopped on a document that was out of date and the script used what was there.
- **Speed.** A test said the calendar took 164 ms to open. The computer was busy: measured in turns against the version before, both have a median of 42 ms.
- **Looked at other calendars** in Muzli's collection of Dribbble shots. The good ones share a near-black anchor, large dates, real pictures inside the cards, and a screen that is tilted or cropped with one piece in front. The side column, the calendar cards, and the portfolio pictures follow from that. No design was copied.
- **Speed, measured properly.** The first comparison opened the calendar from Today, and showed nothing. From Projects, as the test does, it was slower: 56 ms against 42. A `:has()` rule on Projects was replaced and the difference is gone. The test still fails now and then on a busy computer, in the version before this one too.
- **The first checks on GitHub** found what this computer could not. Windows changed line endings, so generated documents looked out of date. Firefox let a long word out of a number card by two pixels. The shared machines are slower than the time limits assumed, so `PACE` now stretches them there and only there.
- **Why Today felt jittery.** The angle of a card was worked out from its own edges, and leaning moved those edges, so it kept correcting itself. The words moved on nearly every frame. On Today the cards now only change their shadow, and a test watches that nothing moves.
- **The second lab** gives every task one name on every screen, so the browser's view transitions carry it. The default blend made the whole page flash pale; its own fades, with the old one leaving after the new one is there, do not.

## 2026-12-30 · Two references, copied

- The owner called the looks of the last days ugly, and gave two references instead: the QClay board for a computer and the Trantor wallet for a phone. They are followed closely in layout, proportion, and colour. The words, pictures, data, and code are ours.
- Violet from the reference (`#6863fc`) gives white text 4.4:1. It is `#635efb` here, which gives 4.6:1.
- Today became the board. The one large next task went, because the week already shows it; the task's own panel has Start and its steps.
- The list beside the calendar went as well: it held the same tasks as the days next to it. "Only high priority" moved into Filters.
- A phone has its own markup for Today, chosen by `state.phone`, instead of the board made narrow by CSS. Both in one page would have meant every task twice.
- Everyone's saved settings held `theme: 'light'`, chosen or not, because defaults are saved with them. `look: 2` marks settings made since; older ones start on Auto once.
- `feel.js` (the drop, the lean, the ring) was removed with 40 tokens. The remaining movement is the short fade on entering a screen.
- The owner then asked for dark mode in Figma's colours. The greys lost their violet tint, and the tones moved to Figma's brand colours. White text on Figma's own blue (`#0d99ff`) is about 3:1, so buttons use the deeper `#0a6dc2`, and the bright one is kept for charts.
- The film was captured again in dark mode. A dark app printed in one flat colour came out as mud, so the print is turned round there: the ground is the flat colour, and what is on it is a shade darker.
- Safari's engine cannot keep a file object in a private window, so files added to the demo were lost there. They are kept as bytes now, and older ones still open.
- The desktop test for moved files compared paths with `/`, which Windows does not use. The app was right and the test was not.
- The portfolio pictures were taken in a window taller than any laptop, on 4:3 grounds, and looked elongated. They are 16:10 now, from a 1440 × 900 window.
- Project cards stretched to fill the screen and were twice as tall as wide. They have a fixed proportion now, and the room under them went to the next five tasks.
- In the film the two laptops stood so close that their inner corners went through each other. They stand 41 cm apart instead of 33, and the camera is further back. The film and the pictures are in light mode, with one picture in dark.
- GitHub had no Mac to give the desktop check, twice, and cancelled it after 15 minutes. No step had run.
- The files test that failed now and then had found a real fault: an upload refused at its first byte was cleaned up before the disk had made its draft, which then stayed. The server waits for the draft to close first. The test refuses 200 at once.

## 2026-12-31 · A story for a phone

- The owner found the film nice but too still for Instagram, and asked for pointers that pull things about, shapes that melt, camera angles, anticipation, and green ticks, timed to a song.
- The two references were Tandem's tall film (one line of large words above, flat colour that floods in) and Tingdong's (words held long enough to read). An earlier film of Tandem's with redrawn screens was rejected, so nothing is redrawn here: the cards are the app's markup with the app's stylesheet.
- The song stops three times: where the note is stretched, where the week hangs in the air, and where everything is squeezed into a ring. Each lets go on the first sound after it.
- Cards that melt are drawn as distances in a shader, on the same tilted sheet as the page. With no melting they are exactly the app's rounded card, so the two change places unseen.
- The springs are worked out once for the whole film, eight steps to a picture, so any frame can be drawn alone and always looks the same.
- The first cut was 24 seconds with thirteen named pointers. The owner liked the ticks and the ending, and found the rest too full and too quick. The ending moved sixteen beats later, to the song's next stop, so it is the same to the frame. The room went to the places in between, the crowd went from ten to five, and a pointer is gone when it has nothing to do.
- The second cut's calendar was the app's own, cropped, at a slant, and mostly empty. The owner said it did not look like a calendar, felt about to fall off the edge, and that the longer stops were slow because nothing happened in them. The week is now drawn after their reference: whole, square to the frame, and full. This gives up "nothing is redrawn" for these two sets, so the film says "With sample data" and no longer "Real cards from the app".
- At each stop somebody now uses the place: boxes ticked and a line typed on the page, two notes put down on the canvas. These are photographs of the app being used, one after each action.
- The close view of a note being written is gone. The idea is typed in a chat instead.
- The third cut stayed fourteen seconds on the calendar: a card every two beats, and then five people moved cards that were already in place. The owner grew impatient there and found the rest neglected. The three cards now land inside one beat and the week is gone after about three seconds. The time went to a phone and the projects, each used while it is seen. The five people are on the canvas, where the app does show other people's pointers, and bring something new. Each place has its own colour, so that it is felt as a new one.
- The fourth cut also went to the map, and the owner found the phone and the map too quick and ugly. Six places had not left enough time for any. The map is thin lines and small words, which a phone cannot show, so it is out. The phone has its time: four seconds, large, and one thing to follow, tasks that fly into the day's bar until nothing is left.

- The fifth cut lost the zine on the phone. It showed unrelated projects and put 350-pixel cards over a 330-pixel screen, covering the navigation. The sixth cut takes the rain sketch off the canvas and turns it into a two-ink cover. The cover becomes the project thumbnail. The three tasks from the week stay inside the phone and finish two beats apart. This screen is drawn for the film. The app itself is unchanged.
- The three returns stay at frames 211, 1008 and 1831. The phone checks fall on beats 26, 28 and 30. Across all 433 frames from the phone settling to the start of the ring, the cards clear the navigation, the labels stay inside the safe area, and the count ends at 100%.
- The three exports have the same 2,263 picture frames. The mix measures −13.7 LUFS with a peak of −1.9 dBFS. All 11 page and canvas captures matched a fresh build. The design check, 108 unit tests, five video tests and 128 browser checks passed.

- The last page click in the sixth cut had no immediate result. Jun now presses the link as the view moves to a connected map. The print is *Form*, a study in lime, black and repeated curves. The phone screen is 496 × 1116 inside its frame, with separate status and navigation areas. The checklist cleared the frame and controls across 335 settled frames. The 129 BPM cut runs 2,206 frames and measures −13.9 LUFS with a −2.6 dBFS peak.
- For the five 50-second films, the first big change falls at 27.10 seconds, a pause at 40.44 and the answer at 43.77. Each has a different subject to follow through those changes. The board viewer reads the timing from the same scripts that draw the films. The live shots in E are stock clips of two teams, with a fictional shared floor plan drawn for the film.
- The first five treatments were useful as motion studies. They lost the shared project detail and independent motion of the earlier stories. The two supplied references both use 30 fps. Changing cadence alone would leave the same staging problems. The [cut review](docs/build/FILM-REVIEW.md) records the evidence behind the [production checklist](docs/build/FILM-QA.md).
- The original and ktmelodies versions keep the seventh story’s artwork and adjust the gestures, effect timings and camera to each track. They run for 2,263 and 2,346 frames. The mixes measured −14.0 and −14.2 LUFS. The 3,000-frame version introduces a swarm of pointers and a three-dimensional print sequence. It saves completion marks for the phone.
- The layout check verified link feedback, the artwork and all 1,424 frames of the four phone holds. The smallest gap to the navigation was 9 pixels. The offline player keeps a separate checklist for each cut. It can match a shot between edits and export notes with frame numbers. Design checks, 108 unit tests, five film tests and the local documentation build passed.
- The print edit runs exactly 50 seconds. Its final local mix measures −14.1 LUFS with a −2.0 dBTP peak. All 91 browser checks and 37 tool checks passed. The 3D sheets meet on the first major change in the recording. The cover moves back into the phone before the checklist begins.

## 2026-12-31 · Three object studies

- Built a printer, clock and split-flap board in Three.js as independent 12-second studies. The printer feeds a bent strip and the 16 cells of the board have separate hinged faces. All three use the same 22.10–34.10 second excerpt in private review.
- A first pass cut away from the button as it moved and cropped the board as the tick appeared. In the revision, the press completes before the cut. The camera holds for 107 frames on the slip. Its bottom edge clears the lower 340-pixel mask by at least 23 pixels. The whole board holds for 299 frames from the weekdays through the green result.
- A second review found the date advancing with the hands near ten past ten. They now meet at twelve on the change. The framing check projects the subject at each frame, checks the camera holds and verifies the date and hands. The 720 frames per cut decoded at 1080 × 1920 and 60 fps. Integrated levels were −14.5, −14.5 and −14.4 LUFS. Framing checks use a simulated phone overlay.

## 2026-12-31 · Solo trial, Form 01 and launch checks

People who saw the phone story wanted to use the project. Form 01 is now an optional import with three editable tasks, a printer brief, a linked board and six cover ideas. The public entry point runs Solo. Teams stays in development on a separate local server. A static home has its own small script so reading the site never starts the editor or opens a team session.

- Calendar keeps its date grid when space allows. The left column animates into a ribbon, the right queue shares the filters, and the three summaries use the current records. Narrow screens switch between calendar and queue. Opening a project picks a real scheduled task when one exists.
- Pages keeps the block editor and adds buttons for formatting, links, insertion and sketches. A tablet test found that opening a canvas while the textarea still had focus could cause a second render during navigation. Blur now happens before the change. Mind maps store bounded pencil paths with the record and in Markdown front matter. The layer uses map-relative coordinates, so changing the layout can move branches relative to an annotation.
- Windows and Android builds are previews. The downloads page reads the files present at build time. The release verifier checks both binary types, served hashes, route availability and the absence of a team session in the static trial. Windows is unsigned and Android is debug-signed. Device installation still needs testing.
- The team service uses versioned SQLite transactions and an owner-only aggregate metrics endpoint. No SQLite engine travels to the phone. A rehearsal using the prior store created an owner, project and task, then backed up and reopened the database with schema 2. Records and revisions matched. A new change persisted through another restart and the old snapshot reopened independently.
- Checks included the design lock, unit and migration tests, the Astro build, a local two-person server, Rust file tests and browser accessibility and layout checks. Under fourfold CPU throttling in Chromium, opening the trial, adding Form 01, ticking a task, reloading and switching calendar views made no team requests. The home loaded 3,752 bytes of external JavaScript before the app opened. This is a simulated device exercise.

## 2026-12-31 · Project artwork and navigation

The home page now leads with the Form 01 print cover. Opening it previews the project before the visitor chooses to add it. The three sample projects share lightweight SVG artwork across the workspace and calendar. A miniature portfolio, a bound sketchbook and an analogue timer give each one a distinct silhouette. Phone layouts reserve space for the due date and put actions under the Projects heading.

The sidebar button beside Search stores the ribbon preference locally. Calendar still opens compact and both widths use the same background in each theme. Library folders use the card colours on neutral tiles. File counts wrap when space is tight.

The design check, 112 unit tests, 47 interaction checks and 91 browser checks passed. A colour assertion initially read an intermediate frame during a theme change. It now waits for the sidebar transition to finish. Reviewed the desktop, tablet and phone layouts in Chromium and exercised the packaged Android web assets offline. Native installs remain untested.

## 2026-12-31 · From idea to print on the home page

The home page uses the widescreen Form 01 picture with the original v7 effects track. The desktop picture hash matches the studio master. Both exports have identical stereo AAC audio and run for 36.767 seconds. A 720p version reduces the transfer on screens up to 860 pixels wide. Both wait for a play request. The earlier short remains available in the production notes.

The player sits on a graphite surface patterned after the cover. The scrolling cards also have a faint dot grid. A link below the film opens the editable project preview. Checked all 12 captions, audio decoding, native controls and the project link in Chromium at 320, 390, 820 and 1280 pixels. An initial run timed out during development. A repeat without edits played the desktop film through to the end with no stalls. The design check, 112 unit tests and 91 browser checks passed. Phone and tablet checks used simulated viewports.

## 2026-12-31 · Keyboard sounds

The chat and printer brief used alternating trackpad clicks at fixed intervals. Each now plays a different continuous [keyboard recording](video/foley/README.md) at its original speed. The first key lands with the first letter in each scene. Compared the exported cues and checked the source mix sample by sample outside those two passages. The picture streams match the previous versions, and both sizes carry the same stereo audio with a true peak of −4.1 dBFS.

## 2026-12-31 · Solo launch review

Three agents independently assessed the interface, resilience and observability. These scores are engineering judgments. They have no statistical confidence interval and do not represent customer feedback.

| Area | Before | After | Finding |
| --- | --- | --- | --- |
| Solo experience | 4/10 | 8/10 | The old Today screen looked like somebody else's account. A visitor could miss the first useful action. |
| First visit | 3/10 | 8/10 | A blank opening gave too little context. We kept the editable sample, named it and put Start my own beside it. Returning visitors see Open solo. |
| Tour safety | 2/10 | 9/10 | A fresh start could discard edits. Only the untouched sample qualifies now. Archived work survives the tour. |
| Project previews | 4/10 | 9/10 | Cards could lead nowhere after clearing samples. Previews show the project and ask before adding it. |
| Phone tour | 4/10 | 8/10 | Prompts competed with the highlighted task. Shorter instructions and a compact layout leave room at 320 × 568. |
| Visual identity | 8/10 | 8/10 | Retained the project artwork and calendar colours. Landscape calendar space grew from 60 to 352 pixels in the compact test. |
| Reliability | 4/10 | 8/10 | Damaged storage, competing tabs and quota limits now have recovery paths. Clearing site data can still lose unexported work. |
| Observability | 3/10 | 8.5/10 | Checked 26 panels, 35 queries and six local alert rules. Public probing and external notification routing remain operator tasks. |

Compared a crowded dashboard, a blank opening and a labelled sample with an immediate opt-out. Checked portrait and landscape layouts, keyboard paths, tour exits, reload, conflicting edits, offline retry, viewer permissions, failed database upgrades and damaged backups. The Astro homepage and project links work before the editor loads. The trial keeps weekly insights local. A Node host can count requests without sending project content to Grafana.

The biggest remaining risks are cold loads for large teams, device-specific installation and assistive technology. See the [work-order review](docs/WORK_ORDERS.md) for the release boundaries and [operations](docs/build/OPERATIONS.md) for the monitoring and recovery drill.

### Local verification

| Engine | Browser | Tools and accessibility | Team |
| --- | ---: | ---: | ---: |
| Chromium | 94 | 50 | 16 |
| Firefox | 90 | 49 | 16 |
| WebKit on Linux | 90 | 50 | 16 |

All listed checks passed, along with 134 unit tests and 10 Rust tests. Counts vary by browser because some platform features have dedicated checks. WebKit ran both 45-test groups sequentially in an offline Playwright container. The full project journey took 56.5 seconds during the first group on a busy host. Measure the new parallel jobs on GitHub before closing #33. The dependency audit returned zero findings after updating the SVG tools. Both the root and subpath release checks covered 42 local resources, both installer digests and a saved task after reload.

The two previews were packaged before the final documentation edits. Windows is unsigned and Android uses a debug certificate. This run did not install either package on hardware. The release checks do not certify Safari, assistive technology or a public deployment.

## 2026-12-31 · Solo interaction review

Three parallel reviews followed common intentions with isolated browser profiles. They tried to reschedule a task, find an action without a mouse and back out of a destructive decision. These ratings are the reviewers’ judgments. There was no participant study.

| Interaction | Before | After | What still costs effort |
| --- | ---: | ---: | --- |
| Calendar on a phone | 2/10 | 8/10 | A hold takes practice. A finger can cover a short event. In landscape, the dock still consumes a substantial part of the day. |
| Calendar with a mouse or keyboard | 5/10 | 8.5/10 | The grip gives precise control. People still need to discover the arrow shortcuts. |
| Record actions | 4/10 | 8.5/10 | Visible menus fixed unreachable actions in a modal, checklist, page list and Library. A small ellipsis still competes with short titles. |
| Deletion and recovery | 3/10 | 8.5/10 | A named confirmation makes scope clear. Removing many individual records takes extra taps. Revoking access is permanent. |

A screenshot pass sampled 60 combinations of route, window size and colour mode. It caught overlapping header controls and a short phone that showed finished work ahead of the next task. The first open task now fits above the dock at 320 × 568. The calendar scrolls internally on short landscape screens. The raised Home button cancels a drop. Ordinary swipes still scroll, and the moving preview shows the date, time range and half-hour step. Tap Edit for an exact time.

We compared three ways to pick up a calendar task, two ways to confirm a deletion and two pointer treatments. See the [four-book review and design decisions](docs/research/PATTERNS.md#release-interaction-review--2026-12-31). The system pointer is the default. Accent pointers are optional. Theme, pointer and motion changes no longer turn an untouched sample into a saved project. Sheet dismissal keeps drafts and a phone menu keeps Undo available after the message disappears.

The bots exercised selected text, focus return, stale tabs, bulk canvas deletion, nested folders, backup replacement, rotation, theme changes and rapid navigation. Each new interaction check rejects page errors and unexpected API or external requests in Solo. The tests run in [browser CI](.github/workflows/check.yml). An early run exposed a missing phone Undo control on a stale build. Rebuilding and rerunning the whole interaction group verified the fix.

[Calendar move at 390 × 844](docs/images/calendar-move.png) · [Project deletion at 320 × 568](docs/images/project-confirmation.png)

On simulated phones in Gaborone, New York, Berlin and Auckland, a bot moved a 09:30 task to 10:00, reloaded the page, dropped the task on tomorrow and undid the last move. The date changed while the wall time stayed at 10:00 across New Year, both seasonal clock changes and leap day. The 320 px screen can clip the end of a long task. Its floating label still shows the full range. The calendar keeps its light paper surface in dark mode.

### Verification after the interaction changes

| Local suite | Passed |
| --- | ---: |
| Node unit and integration | 137 |
| Chromium journeys | 94 |
| Chromium tools and accessibility | 50 |
| Chromium interactions | 38 |
| Chromium two-person server scenarios | 16 |
| Firefox interactions | 29 |
| Linux WebKit interactions | 29 |
| Rust file handling | 10 |

All 403 executions passed. The total includes shared scenarios across engines. Chromium supplied continuous touch events for nine cases. Firefox and WebKit reran the interaction suites in this pass. The earlier full runs on those engines are recorded above.

Both the root and subpath Astro builds passed the Solo browser check, including 42 local resources, the preview hashes and persistence after reload. All 14 JavaScript and CSS bundles matched between the tested snapshot, final root site and APK. The x64 Windows preview contains the same app bundle. These local previews were rebuilt before the last test documentation changes. Windows is unsigned. Android uses a debug certificate. Native installation, real phone input, Safari, assistive technology and hosted deployment remain unverified. See [work orders](docs/WORK_ORDERS.md#launch-review--2026-12-31) for the wider scope.

## 2026-12-31 · Consolidating Solo and the film

Solo deliberately returns 404 for every API route. The base container checked the team health endpoint, so a healthy Solo server could block the HTTPS proxy. The image now checks robots.txt for Solo and database readiness for Teams. The monitoring overlay inherits the same check. CI starts both modes and verifies that the Solo session endpoint stays unavailable.

The release source includes the captioned Form 01 film with its keyboard recordings and the Android and Windows build scripts. Installer files, private audio mixes, local data, credentials and build caches stay outside Git.

## 2026-12-31 · Visible build information

The repository had an Astro home page, but its README opened directly on the film and its local preview example skipped the home page. Show the build version and framework at the top of both. Link the version to the changelog and include it in Settings and Downloads. A build number identifies the software independently of whether GitHub has a published release. Check it against both desktop manifests and the HTML of the root and subpath builds.

## 2027-01-01 · Solo on GitHub Pages

The public project path is `/daymark/`. A manual workflow builds the site from main, verifies the version, canonical URLs, local assets and a saved task after reload, then uploads only `dist/`. The deploy job alone can publish Pages. The web release has its own scope so tagging v0.7.0 cannot replace the Teams image or start a native installer release.
