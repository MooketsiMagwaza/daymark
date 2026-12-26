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

- Recorded the request word for word. Wrote one reading of it, then had an agent write another from the raw text, and compared them in `docs/brief/COMPARISON.md`.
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
