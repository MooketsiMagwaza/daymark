# Changelog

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
