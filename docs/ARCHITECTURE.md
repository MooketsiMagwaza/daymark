# Architecture and data

## Rendering and navigation

[The Astro route](../src/pages/%5B...page%5D.astro) generates static HTML for each page. It renders starter data through the same view functions used in the browser. The initial document supplies the product navbar or workspace sidebar, page markup, dialog, popover, announcement, and toast regions.

[The browser runtime](../src/scripts/demo.js) restores the current browser’s demo state and handles keyboard, pointer, form, and navigation events. App links use ordinary URLs and intercept unmodified clicks for in-place scene changes. Browser back and forward select the route and its record again. Notes, channels, and mail support an `id` query parameter. The landing preview uses the same issue cards and detail dialog as the overview. The route list and examples are in [the README](../README.md).

| Module | Owns |
| --- | --- |
| `data.js` | Issue fixtures, workspace defaults, navigation labels, categories, date and time helpers, and the fixed activity log. |
| `suite-data.js` | Project profiles, starter notes, chat and mail fixtures, and issue keys and stage labels. |
| `workspace.js` | Shared navigation, page composition, product home, overview, activity, issues, settings, and loading skeleton. |
| `suite.js` | Projects, notes, channel, mailbox, and meeting views. |
| `timeline.js` | Visible schedule selection, calendar grid and table, queue, and schedule analytics. |
| `demo.js` | Session state, persistence, record drilldowns, forms, search, transitions, and rescheduling. |

The HTML renderers escape user text before interpolation. UI stubs use local browser data. Mail actions write to a demo outbox, and meeting mic and camera controls toggle local UI state.

## Saved and session state

Daymark uses the origin’s `localStorage` key `daymark.demo.v1`. The saved value contains:

| Key | Contents |
| --- | --- |
| `tasks` | Issue IDs, titles, projects, categories, dates, start times, durations, status, stage, priority, notes, checklist, origin, and archive state. |
| `suite.notes` | Page IDs, titles, project references, and ordered blocks. A checklist block also stores its checked state. |
| `suite.messages` | Channel, author, body, timestamp, linked note or issue, and parent message ID for a reply. |
| `suite.mail` | Inbox or outbox messages, recipient or sender, subject, body, read state, and linked records. |
| `preferences` | Name, color mode, accent palette, motion, artwork, compact issues, and loading previews. |
| `notificationsRead` | Whether the sample notification has been read. |

The runtime merges saved preferences with the defaults. Existing issue records pick up any unset demo checklist metadata by ID. Issues marked archived are kept in storage and excluded from active views. The timeline can restore them. Week offset, layout, search, filters, and open detail panels are session state. Notes, chat, mail, and issue forms persist as they are edited or submitted. A blocked browser store leaves the current session usable.

## Metric sources

| Display | Calculation and drilldown |
| --- | --- |
| Overview issue counts | Counts active records scheduled for the selected demo day or week, grouped by open or done status. The sheet lists the contributing issues. |
| Overview focus goal | Logged focus hours divided by the demo target of 5 hours for the day or 36 for the week. The sheet lists entries and the formula. |
| Project completion | Done issues divided by active project issues. The project sheet lists those issues, the owner, and project notes. |
| Calendar task progress | Done issues divided by visible scheduled issues after the date, search, and type filters. |
| Calendar work mix | Counts visible schedule records by category. |
| Calendar planned time | Adds the durations of visible issues. The completed portion of a daily bar adds the durations of done issues. Overlapping events each contribute their own duration. |
| Activity | Reads the two prefilled weeks of daily focus and collaboration hours. Each bar and total opens its entries. |

The demo week begins on May 19, 2025. Date and time display is formatted with a fixed timezone to keep the sample data consistent. Planned hours come from the current events and fixed logged hours come from the activity fixture.

## Detail surfaces and rescheduling

A native dialog hosts issue details, project drilldowns, metric sources, note and message records, edit forms, search, and demo rooms. Task and project details use an edge panel on desktop and a bottom sheet on phones. Popovers use their trigger and the visual viewport to choose a position. They flip above when needed and move horizontally to stay in view. If neither side has enough space, interactive popovers dock near the bottom. Escape dismisses the open surface, and focus returns to the trigger when it still exists.

The timeline maps a pointer to a day column and a half-hour slot after a 6 px movement threshold. The handle captures the pointer. A floating preview uses edge resistance, and the drop target is clamped to the visible days and the valid hours for the event’s duration. The scroll region moves near its edges. Pointer release commits the move; cancellation restores the original placement. Arrow keys on the handle adjust the day or time. A separate edit form supports direct entry and checks that events end by 6 PM.

## Build and assets

Astro writes one static HTML entry per route, bundled CSS and JavaScript under `_astro/`, and the files in `public/assets/`. The assets include the brand mark, landscape artwork, project cutouts, and the portrait sheet. `npm run build` builds the deployable site; `npm run preview` serves that build locally. The runtime uses the Astro base path when constructing navigation and image URLs in markup.

See [CSS and theming](THEMING.md) and the [design and interaction guide](../DESIGN.md) for the layout rules and motion timings.
