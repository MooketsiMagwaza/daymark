# Changelog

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
