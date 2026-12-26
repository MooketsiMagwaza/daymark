# Daymark design and interaction guide

## Reference breakdown

| Reference | What to carry forward | Where it appears in Daymark |
| --- | --- | --- |
| 1. Scenic productivity dashboard | A personal greeting, clear daily priorities, and a landscape that sets the tone without competing with controls | A sky-blue workspace fills the viewport around a focus score and yellow metrics tile, a stack of white agenda cards, and a quick-action column. The hills run along the bottom of the workspace and return on the landing page. |
| 2. Rental cards and detail view | High-contrast category colors, a clear primary action, and visual continuity from a compact card to its details | Projects uses saturated cards on charcoal with oversized object cutouts, a sculpted dark progress rail, participant portraits, and a circular action. The detail sheet expands from the card and keeps its color and artwork. Agenda cards carry their category chip into the detail header. |
| 3. Calendar and urgent tasks | A visible schedule, strong time alignment, and compact reporting alongside the work | A paper-colored calendar shares a frame with a charcoal upcoming-task rail and a yellow utility strip. A band below the calendar summarizes the visible date range. |

Daymark pairs a four-point mark with a serif wordmark and sky-blue and charcoal surfaces. Settings supports Dark, Light, and System color modes and Daymark, Orchid, and Lagoon accents. Yellow identifies meetings, coral identifies design reviews, mint identifies focus time, and lilac identifies general tasks. Every category also has a label. The agenda and task deck use these category colors. The calendar and its queue use a wider set of colors to match the reference’s card treatments. Text labels, icons, and project names identify the work.

## Screens and states

| Screen | Entry and exit | Interactive states |
| --- | --- | --- |
| Landing | Open from the wordmark or mobile navigation. The product home lives at the root. Its main call to action opens the workspace overview. | Feature tiles link to workspace screens. |
| Overview | Opens at `/dashboard/`. | Today and This week update the focus goal, task counts, and agenda for the demo date range. An empty agenda offers task creation. |
| Projects | Open from workspace navigation or the featured project. | Product-style cards open a project panel with ownership, issues, notes, and completion math. |
| Issues | Open from navigation, a project, or a metric. | Switch between list and cards, combine project and status filters, and create, edit, prioritize, or complete an issue. |
| Notes | Open from navigation or linked project and conversation records. | Create project pages with heading, text, and checklist blocks. Edits save in the current browser. |
| Chat | Open from Connect or the mobile drawer. | Choose a channel, inspect messages, open related records, or post to the local demo channel. |
| Mail | Open from Connect or the mobile drawer. | Choose a message, view details, mark it read, or compose a reply for the local outbox. |
| Meetings | Open from Connect, the mobile drawer, or a calendar meeting card. | Inspect the scheduled issue or enter a demo room. |
| Timeline | Open from the agenda or navigation. | Switch between Cards, Blocks, and Table, or switch between the workweek and full week. Search by name, category, or project. Filter by type and show only priorities in the queue. Drag events, open a task’s action menu, or restore it from the archive. |
| Activity | Open from navigation or the focus report. | Switch between sample weeks. Click a day’s bars for precise hours. |
| Settings | Open from the profile popover, timeline toolbar, or mobile navigation. | Change the color theme, artwork, motion, and task density. Save a display name or replay loading. |

Notifications have unread and caught-up states. Search covers pages, task titles, and project names. No matches shows an empty message. The task form keeps input in place when a validation error needs correction.

## Timeline drag

Drag starts after the pointer moves 6 px from the handle. The original task stays dimmed while a floating preview follows the pointer and a dashed placeholder shows the proposed slot. The horizontal position picks a day. The vertical position snaps to the nearest 30 minutes.

At the edges of the schedule, the floating preview moves about 28% of the pointer distance near the boundary and slows further as the pointer travels. The drop target stays inside the visible dates and between 8 AM and 6 PM, with space reserved for the full task duration. The calendar pans when the pointer nears an edge. Near the screen’s top or bottom, the page can scroll vertically as well.

Release to save the date and time to the browser. The task keeps its duration and status. Escape or pointer cancellation restores the original placement. Overlapping events are allowed and offset modestly. Tasks can also be rescheduled in the details form, or with the move handle focused. Left and Right change the day. Up and Down change the time by 30 minutes.

## Timeline cards and analytics

Calendar cards show time and title. Longer cards add the project, participants, and checklist progress. Blocks keep the time and title in flatter compact shapes. Table presents the same tasks as rows.

The dark upcoming-task rail brings high-priority tasks to the top. Its cards show time, title, notes, project, participants, and checklist completion when available. Meeting cards open a local demo room. On hover or keyboard focus, the diagonal card arrow bends forward and the round outline becomes a rounded square. The grip rotates on hover.

The bottom dock provides type filters, artwork, density settings, and a reversible archive. The three panels below it calculate completed tasks, category mix, and planned time from the visible schedule. A daily bar opens its planned and completed totals.

## Inspecting data

The product home uses a top navbar and a preview of the daily agenda. The workspace sidebar provides access to the overview, projects, timeline, issues, notes, and Connect views. On phones the sidebar opens as a drawer.

Project progress comes from completed issues divided by active issues in that project. Overview counts apply the selected day or week. The focus goal uses the sample activity log and a daily or weekly target. Timeline completion, type counts, and planned time come from the dates and filters visible on the schedule. Selecting a metric opens its contributing entries and, where applicable, the calculation.

Issues, notes, chat posts, mail, and meeting schedules have readable records. Links in projects and conversations open the relevant issue or notes page. Desktop details appear beside the workspace, while phone details open in a bottom sheet.

## Panels and popovers

- Create, edit, and search use centered dialogs on desktop. Task details use a side panel. At 540 px and below, dialogs dock to the bottom and scroll internally. Task details retain the source card’s category color.
- Notifications, profile, and task action popovers start below their trigger, flip above when there is more room, and shift horizontally to stay within the viewport. At widths below 480 px, or when neither side has enough height, interactive popovers dock near the bottom. Chart details use a compact anchored popover.
- Outside clicks and Escape dismiss popovers. Native dialogs trap keyboard focus. Closing a dialog returns focus to its opener when it still exists. Route changes focus the new page.
- Open search with Command/Ctrl+K. Use the arrow keys to move between results and Enter to open one.

## Motion

| Moment | Duration | Behavior |
| --- | --- | --- |
| Button and navigation feedback | 150 ms | Fill and outline changes. A press briefly scales the button down. |
| Card hover and focus | 220 ms | The agenda card lifts and tilts. The timeline queue arrow morphs from diagonal to forward and its outline rounds into a square. |
| Scene entry | 280 ms | The next page fades in over a 7 px rise. |
| Task detail morph | 330 ms | The panel grows from the source card’s measured size and position. |
| Centered dialog or sheet | 240 ms | The panel fades in with a short rise. |
| Popover or confirmation | 180 ms | The surface fades and settles. A drop takes the same time to settle. |
| Loading preview | 420 ms on overview navigation, 850 ms on replay | Skeletons reserve space for the greeting, focus score, agenda, and quick actions. An indeterminate line runs along the top of the content area. |
| Daylight wind | 13–18 seconds per pass | Soft air trails drift across the grass and sky. The photo sways on a separate 15-second cycle. |
| Confirmation | Visible for 2.9 seconds | Task and preference changes receive a brief status message. |

The app’s motion switch and the system’s reduced-motion setting suppress visual animation. State changes, mouse and keyboard drag, and feedback remain available.

## Responsive layout

Desktop workspaces use a sticky sidebar and shared page gutter. The product home and overview use the daylight landscape with slow wind trails. The desktop timeline fits the open viewport beside the sidebar, with independently scrolling calendar and queue regions. The timeline’s yellow utility strip contains calendar actions. At a workspace width of 880 px, the queue moves below the calendar. At a viewport width of 860 px, workspace navigation becomes a drawer. On phones, task cards stack and the time grid scrolls independently.

## Possible extensions

A project detail page could pair a milestone schedule with its filtered task list. A team page could show assignments and availability. Saved calendar views could add a single-day layout for phones. If a future version fetches data, failed loads can show a retry action in the same frame and keep pending edits available.

See [CSS and theming](docs/THEMING.md) for the token and layout map, and [architecture and data](docs/ARCHITECTURE.md) for the implementation and metric provenance.
