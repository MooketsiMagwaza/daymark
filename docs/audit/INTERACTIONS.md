# Daymark interaction audit

Baseline studied: `/tmp/claude-1000/s/854444189072/scratchpad/baseline` (frozen), served at `http://127.0.0.1:4390`. `demo.js:N` means `src/scripts/demo.js` line N.

**How to read the evidence tags**

- **[R]** reproduced by running it in headless Chromium (1440×900 and 390×844, input sent through the DevTools protocol; no physical device, no screen reader, no Firefox or Safari).
- **[C]** read from the code only.

Table rows with no tag are [C].

---

## 0. Worst problems first

| # | Problem | Evidence |
|---|---|---|
| 1 | Every state change replaces the whole app through `innerHTML`, so CSS transitions on changed controls never run. The mobile drawer snaps open, switches and segments jump. | `demo.js:72`; drawer and switch had 0 running animations [R] |
| 2 | Double-clicking "New issue" opens the dialog and immediately closes it: the second click lands on the backdrop. | `demo.js:684-688` [R] |
| 3 | Esc or a backdrop click discards a half-filled form with no warning. | `demo.js:841`, `684-688` [R] |
| 4 | Unsent text is wiped by unrelated actions: chat draft (channel switch, posting a thread reply), typed display name (toggling any switch). | `demo.js:72`, `787`, `757` [R] |
| 5 | A fake 420 ms skeleton (850 ms on replay) delays the Overview, although the data is already in memory and a render takes under about 12 ms. Clicking "Overview" while on it replays it. | `demo.js:95-111`, `384-386` [R] |
| 6 | The skeleton does not match the page: the first agenda card moves 106 px on a 390 px screen, the focus score moves 32 px at 1440 px. | `workspace.js:244-253` [R] |
| 7 | The success toast renders behind the modal backdrop, so feedback for actions inside a dialog is dimmed and blurred. | `[...page].astro:39-42`, `overlays.css:49` [R] |
| 8 | No undo anywhere. Archive, status, drag-reschedule, mark-read are one click; Ctrl+Z does nothing. | `demo.js:352`, `897` [R] |
| 9 | Cancelling a drag with Esc and then releasing on the handle opens the task dialog. | `demo.js:855`, `997-1000` [R] |
| 10 | A saved light theme flashes dark on every hard load: theme is applied only by JS. | `demo.js:50-54`, `tokens.css:1-3` [R with JS disabled] |

---

## 1. Current interactions

### 1.1 Motion tokens and what actually moves

| Motion | Duration / easing | Where | Note |
|---|---|---|---|
| Route "scene" fade + 7 px rise | `--scene` 280 ms, `--curve` | `motion.css:1-2` | Only on `enterRoute`, never on in-page changes |
| Dialog slide-up | 240 ms | `demo.js:162-165` | Open only |
| Dialog morph from source (task, project) | 330 ms | `demo.js:150-161` | Open only |
| Popover, toast pop-in | 180 ms | `overlays.css:40,43,49` | Enter only |
| Dropped card settle | 180 ms | `demo.js:991-993` | |
| Hover colour / shape | 150 ms / 220 ms | `tokens.css` (`--fast`, `--medium`) | |
| Project art hover | 320 ms | `projects.css:20` | Off-token |
| Skeleton shimmer | 1.15 s loop | `motion.css:5-6` | |
| Load bar | 800 ms loop | `motion.css:16-17` | Lives only 420 ms |
| Grass and wind | 13–18 s loop | `daylight.css:34-57` | Runs constantly |

There are no exit animations: dialogs, popovers, toasts and the old page vanish in one frame. Motion off (setting or OS) disables CSS and `.animate()` (`motion.css:8-13`, `demo.js:46-48`) but **not** the 420 ms skeleton timer.

### 1.2 Global gestures and keys

| Trigger | Where | Causes | Motion | Feedback | Undo | Keyboard | file:line |
|---|---|---|---|---|---|---|---|
| Click (delegated on `button, a`) | document | dispatches all rows below | per target | per target | per target | native Enter/Space | `demo.js:682-720` |
| Click backdrop | dialog | close dialog | none | focus returns | no, input lost [R] | Esc | `demo.js:684-688` |
| Click outside | popover | close popover | none | — | reopen | Esc | `demo.js:690` |
| Double-click | — | **no handler**; runs click twice. "New" opens then closes [R]; task checkbox toggles twice [R] | — | — | — | — | — |
| Right-click | — | **no handler**; browser menu [R] | — | — | — | — | — |
| Ctrl/⌘+K | global | open search dialog | slide 240 ms | focus in field | Esc | is the key | `demo.js:844-848` |
| Esc | global | priority: dialog → drag → popover → drawer | none | focus returns | — | — | `demo.js:849-864` |
| ↓ in search field; ↑/↓ on results | search | move focus | none | focus ring | — | — | `demo.js:865-873` |
| Enter in search field | search | **nothing** [R] | — | none | — | — | (no form) |
| Arrows on drag handle | timeline | move day (±1) or time (±30 min) | **none** (the drop animation is pointer-only) | toast, announcement | reverse arrow | is the key | `demo.js:874-884` |
| Hover | cards, rows, buttons | lift, reshape, colour | 150–320 ms | visual | — | only some have `:focus-visible` twins | CSS |
| Focus | all | 2 px outline | none | — | — | — | `base.css:9` |
| Scroll (capture, passive) | window, any scroller | reposition or close popover | none | — | — | — | `demo.js:325` |
| Scroll timeline / queue | timeline | native; `overscroll-behavior: contain` on calendar | — | sticky day header and time rail | — | scroller is focusable | `timeline.css:47-66` |
| Resize, visualViewport resize/scroll | window | reposition popover | none | — | — | — | `demo.js:324-327` |
| Cross 860 px | window | close drawer, re-render | none | — | — | — | `demo.js:328-333` |
| OS theme change | window | apply theme (no render) | none | — | — | — | `demo.js:56` |
| History back/forward | window | `enterRoute`; closes dialog; scroll to top; skeleton on Overview [R] | scene 280 ms | — | forward | browser | `demo.js:136-141` |
| Pointer down/move/up/cancel | drag handle | drag after 6 px; edge auto-scroll; dashed target; tilted preview | rAF | live time label, then toast | **no** | arrow keys | `demo.js:906-1014` |
| Touch drag on handle | timeline | works (`touch-action: none`) [R] | same | same | no | — | `timeline.css:102` |
| Submit | forms | §1.8 | | | | Enter in single-line inputs | `demo.js:765-839` |
| Skip link | top | focus `#main` | none | — | — | Enter | `demo.js:692-695` |
| Landing anchors `#main`, `#workflows` | landing | native jump, no smooth scroll | none | — | back | Enter | `workspace.js:225` |

### 1.3 `data-route` (links)

Plain click: `preventDefault` → `pushState` (only if the URL differs) → `enterRoute`: scroll to top, rebuild app, focus `#main`, scene fade. Modifier-click falls through to the browser (`demo.js:696-705`). Back button undoes it. Clicking the current route still re-enters it [R].

| Value | Where it appears | Extra behaviour | file:line |
|---|---|---|---|
| `home` | brand | | `workspace.js:27` |
| `dashboard` | sidebar, landing CTAs | 420 ms skeleton when "Loading previews" is on | `workspace.js:226,230`; `demo.js:99-110` |
| `projects`, `meetings` | sidebar, landing tiles | | `workspace.js:39-40,238` |
| `tasks` | sidebar, landing tiles | clears project; resets filter to All. `data-filter-link` is read but never emitted | `demo.js:699-702` |
| `timeline` | sidebar, agenda links, quick action, meetings backlink, landing | | `workspace.js:120,146,148,234`; `suite.js:105` |
| `notes` | sidebar, note list, related links, search, project dialog | `data-record` sets `?id=` | `suite.js:24,48` |
| `chat` | sidebar, channel list | `?id=` | `suite.js:70` |
| `mail` | sidebar, message list | `?id=`; opening marks read and persists | `suite.js:89`; `demo.js:117-126` |
| `activity` | sidebar, metric dialog footer | resets range to current | `demo.js:703` |
| `settings` | sidebar, profile popover | | `workspace.js:45`; `demo.js:251` |

Search results list every `routeLabels` entry as a route link (`demo.js:223,227`).

### 1.4 `data-action` (every value)

"Render" means full `#app` rebuild with no transition. Undo "toggle" means click again.

| Value | Where | Causes | Motion | Feedback | Undo | Keyboard | demo.js |
|---|---|---|---|---|---|---|---|
| `menu` | mobile bar, scrim | toggle drawer | **none, snaps** [R] | scrim; focus moves | toggle, Esc | Enter | 524 |
| `new` | sidebar, Issues, empty states, quick action, timeline queue and rail | open issue dialog | slide | dialog | Cancel/Esc | Enter | 529 |
| `new-meeting` | Meetings | dialog, type preset | slide | dialog | Cancel | Enter | 530 |
| `issue-mode` | Issues | filter view list/cards | none | pressed state | toggle | Enter | 531 |
| `new-note` | Notes | **creates and saves an empty note at once**, navigates | scene | focus title | **none, no delete** [R] | Enter | 536 |
| `note-block` | Notes | save, append block, render | none | focus new block | **none, no delete** | Enter | 544 |
| `mail-folder` | Mail | filter folder, `replaceState` | none | pressed | toggle | Enter | 554 |
| `mail-read` | Mail | toggle read | none | label flips, dot | toggle | Enter | 561 |
| `compose-mail` | Mail Compose / Reply | open mail dialog | slide | dialog | Cancel | Enter | 570 |
| `edit` | task dialog, event popover | open edit dialog ("Reschedule" also opens the full form) | slide | dialog | Cancel | Enter | 571 |
| `search` | sidebar, mobile bar, quick action | open search | slide | focus field | Esc | Ctrl/⌘+K | 572 |
| `close` | dialogs, meeting "Leave room" | close dialog | none | focus returns | reopen | Esc | 573 |
| `close-popover` | popover X | close | none | focus to anchor | reopen | Esc | 574 |
| `read` | notifications popover | mark all read, persist | none | toast, dot gone | **none** | Enter | 575 |
| `period` | Overview | Today/This week; also resets activity range | none | pressed | toggle | Enter | 583 |
| `filter` | Issues | All/Open/Done | none | pressed | toggle | Enter | 584 |
| `project` | sidebar pins, project dialog | filter Issues by project (navigates if needed; not in URL) | scene or none | `aria-pressed` | Clear / All projects | Enter | 585 |
| `clear-filters` | Issues empty state | reset | none | list returns | no | Enter | 586 |
| `week` | timeline arrows, date button, rail | previous/next/demo week, ±52 clamp; leaves archive | none | heading changes; silent at the clamp | opposite arrow | Enter (no shortcut) | 587 |
| `schedule-view` | timeline | Workweek/Full | none | pressed | toggle | Enter | 593 |
| `timeline-mode` | timeline | Cards/Blocks/Table | none | pressed | toggle | Enter | 594 |
| `timeline-type` | queue filters, dock dots | filter by type, click again for all | none | pressed, count | toggle | Enter | 600 |
| `timeline-archive` | dock, rail | show archived | none | label swaps | toggle | Enter | 607 |
| `timeline-priority` | queue header | priority-only queue | none | pressed | toggle | Enter | 612 |
| `timeline-artwork` | dock | toggle and persist artwork preference (app-wide) | none | pressed | toggle | Enter | 617 |
| `timeline-density` | settings popover | comfortable/compact; **popover closes** and focus jumps to the dock button even if opened from the rail [R] | none | layout | toggle | Enter | 623 |
| `timeline-reset` | settings popover | reset filters and view | none | **no toast** | **none** | Enter | 628 |
| `event-priority` | event popover | toggle priority | none | toast | toggle | Enter | 633 |
| `join-meeting` | Meetings, queue strip | open demo room dialog | slide | dialog | Leave | Enter | 643 |
| `room-toggle` | meeting room | mic/camera label flip, edited in place | 150 ms colour | label | toggle | Enter | 657 |
| `copy-timeline` | toolbar, rail | copy bare `/timeline/` URL (no week or filters); fallback dialog | none | toast | n/a | Enter | 663, 365 |
| `archive-task` | task dialog, event popover, archive table | archive/restore | none | toast, focus moves | only via Archived view | Enter | 664, 352 |
| `activity-range` | Activity | this/previous week | none | bars jump | toggle | Enter | 665 |
| `theme` | Settings | persist colour mode | none | instant | toggle | Enter | 666 |
| `palette` | Settings | persist accent | none | instant | toggle | Enter | 667 |
| `status` | task row checkbox, task dialog | done ⇄ open | none; in a dialog the **morph replays** [R] | toast | toggle | Enter | 673, 335 |
| `replay` | Settings | go to Overview with 850 ms skeleton, even if previews are off [R] | skeleton | "Overview loaded" (screen reader) | back | Enter | 674, 384 |

### 1.5 `data-popover`

All: click toggles, pop-in 180 ms, `role="region"`, focus moves to first control, closed by Esc, outside click, re-click, any render, or anchor scrolling out of view (`demo.js:256-322`). Tabbing out leaves it open [R]. Becomes a bottom sheet under 480 px or when it does not fit (`demo.js:301`).

| Kind | Anchor | Content and next step | Undo | file:line |
|---|---|---|---|---|
| `notifications` | sidebar bell | one hard-coded notice, "Mark as read" | no | `workspace.js:33`; `demo.js:252` |
| `profile` | sidebar profile | name, Settings link | n/a | `workspace.js:46`; `demo.js:251` |
| `chart` | activity bar | hours, "View source" → metric `activity-day` | n/a | `workspace.js:102`; `demo.js:250` |
| `plan` | daily-plan bar | planned/done, → metric `schedule-day` | n/a | `timeline.js:119`; `demo.js:245` |
| `event` | ⋯ on calendar card (only if height ≥ 40 px) | Reschedule, priority, Archive | priority toggles | `timeline.js:45`; `demo.js:239` |
| `timeline-settings` | dock, rail | density, reset | reset: no | `timeline.js:178,196`; `demo.js:246` |

### 1.6 `data-metric` (all open the read-only "DATA SOURCE" dialog; slide 240 ms; Enter; `demo.js:422-477`)

| Value | Anchor | Body |
|---|---|---|
| `overview-open`, `overview-done` | pulse numbers (`workspace.js:139-140`) | matching issue rows |
| `focus-goal` | focus score, pulse "Focused" (`workspace.js:131,141`) | formula and hours table |
| `overview-focus` | focus report (`workspace.js:154`) | hours table, link to Activity |
| `activity-focus`, `activity-collab`, `activity-total` | metric cards (`workspace.js:189-191`) | hours table |
| `activity-day` | chart popover | one day |
| `schedule-progress`, `schedule-mix`, `schedule-plan` | timeline stats (`timeline.js:113-118`) | formula and rows |
| `schedule-day` | plan popover | that day's rows |

Issue rows inside replace the dialog with task details (`demo.js:714-717`). There is no "back" to the source list.

### 1.7 `data-task`, `data-project-detail`, `data-record-detail`, `data-change`, `data-drag`

| Hook | Where | Causes | Motion | Feedback / undo | file:line |
|---|---|---|---|---|---|
| `data-task` | agenda card, issue row, calendar card, queue card, table row, meeting title, search result, record rows, linked-issue buttons | task details side sheet (bottom sheet ≤540 px) | 330 ms morph | dialog; close | `demo.js:204-217,714` |
| `data-project-detail` | featured project, project cards | project sheet | 330 ms morph | close | `demo.js:400-413,708` |
| `data-record-detail="note"` | "Page details" | metadata dialog | slide | close | `suite.js:53`; `demo.js:479` |
| `="channel"` | "Channel details" | metadata dialog | slide | close | `suite.js:73` |
| `="message"` | thread button | thread dialog with reply form | slide | close | `suite.js:75`; `demo.js:490` |
| `="mail"` | "Message details" | metadata dialog | slide | close | `suite.js:92` |
| `data-change="project"` | Issues select | filter | none | toggle | `demo.js:743` |
| `="checklist"` | task dialog checkbox | toggle step, persist, render behind | native | announcement; uncheck | `demo.js:747` |
| `="setting"` (`motion`, `artwork`, `compact`, `skeletons`) | Settings switches | persist, render (knob does not slide [R]) | none | announcement; toggle | `demo.js:755` |
| `data-drag` click without moving | grip | opens task details | morph | — | `demo.js:718-721` |

Also: `data-id`, `data-value` are parameters only. Meeting row has no click target on the row itself, only title and button.

### 1.8 Forms and live inputs

| Form / input | Submit / event | Causes | Feedback | Undo | demo.js |
|---|---|---|---|---|---|
| `#task-form` | submit | create or update, close, render | toast | edit again; no delete | 817 |
| `#note-form` | every `input` and `change` autosaves; submit re-renders | persist | toast only on "Save page" | **none** | 736, 742, 769 |
| `#chat-form` | submit | append message, scroll log to end | screen-reader only | **no edit/delete** | 774 |
| `#thread-form` | submit | append reply, rebuild dialog | screen-reader only | no | 774 |
| `#mail-form` | submit | add to outbox, navigate | toast | no | 796 |
| `#profile-form` | submit | rename | toast | retype | 804 |
| `#search-input` | input | replace results | count announced | clear | 723 |
| `#timeline-search` | input | **full re-render per keystroke**, then restore focus and caret | count | clear | 728 |
| task-form | input | hides error | — | — | 737 |

---

## 2. Missing or inconsistent

**Right-click:** none. Cards, rows, mail and notes offer no context menu [R]. The calendar ⋯ menu is the only per-item menu; the same task elsewhere has none.

**Double-click:** no handler, and it misfires (§0 #2). On toggles it nets to nothing [R].

**Undo:** none. No Ctrl+Z, no toast action. Permanent with no inverse: create issue, create note, add block, post message or reply, save mail, mark notifications read, timeline reset. There is no delete for anything, so stray "Untitled" notes accumulate (three clicks made three [R]).

**Multi-select:** none. No shift/ctrl click, no bulk bar. Ctrl-click on a task button is an ordinary click.

**Shortcuts:** only Ctrl/⌘+K and drag-handle arrows. No new-issue key, no list j/k, no Ctrl+Enter to send or submit (Enter in chat inserts a newline and sends nothing [R]), no week navigation keys, no shortcut help. Ctrl+K is not shown visually, only in `aria-keyshortcuts` (`workspace.js:35`).

**Inconsistencies**

- Same "open item" intent: tasks and projects morph; records and metrics slide.
- Selection in Mail, Notes, Chat navigates (scene fade, scroll to top); filters elsewhere swap with no motion.
- "Reschedule" opens the full edit form.
- Project filter lives in memory only: not in the URL, lost on reload. So are week, filters and view modes [R for week].
- Mail shows the first message selected but leaves it unread [R] (`suite.js:83` vs `demo.js:117`).
- Note sidebar title stays stale while typing [R]; "Save page" is redundant with autosave.
- Status and priority give toasts; checklist, chat, thread and settings give screen-reader text only; timeline reset gives nothing.
- A new issue dated outside the visible view toasts "Task created" and shows nothing (tried 2099-01-03 [R]).
- Default date on Timeline is that week's Monday, not a clicked slot; empty calendar slots are not clickable.

**Hover-only or hover-dependent affordances**

- Dock type filters are 13 px unlabeled colour dots; the name is only in `title` (`timeline.js:179`).
- Icon buttons (rail, week arrows, copy) rely on `title` for their label (`data.js:169`).
- Lift, shape and arrow-morph effects signal clickability on hover only. `.metric`, `.agenda-card` have no `:focus-visible` twin (`components.css:26`, `overview.css:66`); project and queue cards do.
- No `@media (hover: hover)` anywhere, so hover styles can stick after a tap [C].

**Touch equivalents**

- Drag works by handle only [R]; the card body does not drag, and there is no long-press.
- No swipe (week change, drawer, sheet dismiss).
- Targets under 44×44 px at 390 px [R]: event ⋯ 19×16, dock dots 13×13, meeting "Join" 84×20, queue "Priority" 61×26, timeline segments 29 tall, drag handle 30×40, task checkbox 38×38.
- Bottom sheets have no grab handle or swipe-down.

---

## 3. Speed and stability

### 3.1 Artificial delays

| Delay | Quote | file:line |
|---|---|---|
| 420 ms skeleton | `duration = 420` … `loadTimer = setTimeout(() => { state.loading = false; … }, duration)` | `demo.js:95,105-109` |
| 850 ms replay | `navigate('dashboard', { load: true, duration: 850 })` | `demo.js:385` |

Measured: 434 ms and 869 ms [R]. It runs on every in-app entry to Overview (not on a direct URL load), with motion off, and on a re-click of the current tab [R]. Skeletons default to on (`data.js:94`). After the timer a second `render({ scene: true })` fades the content in again, so the page fades twice.

Other timers: toast 2.9 s (`demo.js:92`), no pause on hover, no dismiss, replaced by the next one.

### 3.2 Whole-app re-render

```js
app.innerHTML = renderPage({ scene });        // demo.js:72
```

Render cost on timeline: median 7.4 ms (toggle), about 8 ms (keystroke), max 11 ms on this machine [R]. Raw speed is fine for demo data; the cost is what is lost.

| Lost | Detail |
|---|---|
| Transitions | New nodes are born in their final state. Drawer (`shell.css:71`), switch knob (`settings.css:10`), segment fill never animate [R]. |
| Focus | Restored only if the new element's `outerHTML` is identical, among `a, button, input, select` (`demo.js:61,76`). `textarea` is excluded: after saving an edited note, focus falls to `body` [R]. Many handlers patch this by hand. |
| Text drafts and caret | Chat box, note block select, profile name. Only the timeline search restores its caret (`demo.js:729-734`); IME composition there would likely break [C]. |
| Scroll | Only `.timeline-scroll` and `.queue-list` are saved (`demo.js:63-64,79-80`). Sidebar 301 → 0 [R]. Chat log → 0 after a thread reply [R]; its position is not saved. Dialog scroll resets when its `innerHTML` is replaced (`demo.js:147`). |
| Popover | Closed on every render (`demo.js:66`), including the delayed skeleton render. |
| Images, loops | `<img>` elements and grass/wind animations are recreated, restarting the loop [C]. |

Chat log also **opens at the oldest message** on load (scrollTop 0 of 1372 [R]); it only scrolls down after you post (`demo.js:791`).

`state.week`, note edits and `persist()` write to `localStorage` synchronously; note typing serialises the whole store per keystroke (`demo.js:37,736`). `persist` swallows failures (`demo.js:38`), so "saved" toasts can be false when storage is blocked or full.

### 3.3 Layout shift sources

1. **Skeleton geometry** (y position, skeleton → real) [R]:

| Block | 1440 px | 390 px |
|---|---|---|
| Focus score | 258 → 226 | 254 → 173 |
| Pulse card | 394 → 411 | 289 → 210 |
| First agenda card | 216 → 209 (height 126 → 135) | 463 → 357 |
| Quick links | 216 → 209 | 929 → 830 |
| Header height | 112 → 107 | 128 → 67 |

2. `.load-track` adds and removes 2 px above `main` (`workspace.js:267`, `motion.css:15`).
3. Pre-JS paint: server HTML is rendered from default state (`[...page].astro:24,38`), then replaced with the saved state. Light theme flashes dark [R]; saved name, tasks and palette also swap [C].
4. Filtering removes rows with no transition; under "Open", ticking a task removes it under the pointer and focus moves to `main` [R].
5. Note textareas use `field-sizing: content` (`collaboration.css:46`); unsupported browsers fall back to `rows` [C].
6. `<img class="project-object">` has width and height (good, `suite.js:19`).

### 3.4 Work on scroll and pointermove

- `positionPopover` on every scroll in the document, capture phase (`demo.js:325`). Exits immediately when no popover is open. When open it does write → read → write → read → write (`demo.js:297-311`), forcing layout twice per event. Not throttled; also bound to `visualViewport` scroll (`demo.js:327`).
- `pointermove` (`demo.js:1003-1011`) is cheap: it stores coordinates.
- `dragFrame` (`demo.js:964-975`) runs every frame for the whole drag, even when still: several `getBoundingClientRect` reads, DOM writes, `window.scrollBy` near edges. Acceptable, but could skip when nothing changed.
- Continuous background: a large image scaled or skewed forever plus four streaks (`daylight.css:34-57`).

---

## 4. Form behaviour

| Field | Default | Validated | When | On error |
|---|---|---|---|---|
| Task title | empty, or current | `required`, `maxlength=64`; non-blank after trim | native + submit | native bubble, or inline "Enter a task name." Input kept [R] |
| Project | current filter, else Studio Launch | select | — | — |
| Type | `task` or `meeting` | select | — | — |
| Date | demo day `2025-05-19`; on Timeline, that week's Monday | `required`, 2000–2099 | submit, native | native bubble |
| Start time | 09:00 | `required`, 08:00–17:30, any minute | submit, native | "Value must be 8:00 AM or later." [R] |
| Duration | 60 | 30/45/60/90/120 | — | — |
| Start + duration | — | end ≤ 18:00 | **submit only** | inline message, input kept [R] |
| Priority / Status | Normal / To do | select | — | — |
| Task notes | empty | `maxlength=480` | typing | silently truncated |
| Chat / reply | empty | `required`, 1400 | submit | whitespace only: **nothing happens, no message** [R] |
| Mail To / Subject / Body | empty, or from the replied mail | `required`, 90/110/2600; all non-blank | submit | whitespace only: silent no-op (`demo.js:796`). "To" accepts any text |
| Display name | current | `required`, 42 | submit | whitespace: field **emptied**, native bubble (`demo.js:806-811`) |
| Note title / blocks | empty | `maxlength` 90 / 2600 | — | none needed; autosaves |
| Timeline search | current | `maxlength=80` | per keystroke | empty state |
| Global search | empty | none | per keystroke | "No matches." |

**Strictness.** Time, date and duration are whatever the native pickers and selects produce; there is no free-text parsing, so "9", "930", "tomorrow" or "1.5h" are not accepted. 09:07 is accepted [R] though drag and arrows work in 30-minute steps. `minutes()` does a bare `split(':')` with no guard (`data.js:155-158`). Restored `localStorage` is only checked for being arrays (`data.js:118`, `suite-data.js:227-229`); a malformed task would break rendering [C].

**Inline validation:** none on blur or while typing. The one custom error is shown at submit, is not tied to a field (`aria-describedby` absent) and does not move focus.

**Errors keep input**, but dismissing the dialog destroys it, and reopening starts blank [R].

---

## 5. Scorecard

| Rule | Grade | Evidence | Fix |
|---|---|---|---|
| Instant response | **Fail** on Overview, pass elsewhere | 420/850 ms timers, `demo.js:105,385`; renders about 8 ms [R] | Delete the timer and the `loading` state for local data. Keep the skeleton only behind a real promise, shown after about 150 ms. |
| Consistent transitions | **Fail** | Morph vs slide; enter but no exit; drawer, switch, segments never move [R]; 150/180/220/240/280/320/330 ms in use | Three tokens (fast 150, medium 220, large 280) and one curve; export them to JS. Patch DOM regions instead of replacing `#app` so CSS transitions run. Add exit motion for dialog, popover, toast. |
| No jumps | **Fail** | skeleton offsets up to 106 px; dark flash; scroll reset in sidebar and chat [R] | Remove fake skeleton; inline a head script that sets `data-theme`/`data-palette` before paint; keyed DOM update that keeps scroll containers; anchor chat to bottom; animate row removal or delay it until pointer leaves. |
| 10-second attention limit | **Pass** (trivially) | Longest wait 0.87 s | Keep it. When a real backend arrives: spinner or skeleton under 10 s, progress and cancel above it. Note no timeout or error state exists today. |
| Labour illusion only on real waits | **Fail** | Replay and default skeleton simulate work, `demo.js:384-386`, setting text "Preview skeletons" `workspace.js:215` | Ship previews off, or move "Replay load" to a clearly labelled design-preview panel. |
| Honest skeletons | **Fail** | Shape mismatch [R]; data already present; only Overview has one | Build the skeleton from the same layout classes and fixed heights as the real cards; show only while data is missing. |
| Inline validation | **Partial / weak** | Only submit-time; silent no-ops for blank chat and mail [R] | Validate on blur and on time/duration change; put the message under the field with `aria-describedby`; disable Send until non-blank; offer only durations that end by 18:00. |
| Postel's law | **Partial** | Trims titles and messages; no free-text time or date; 09:07 accepted but grid is 30 min | Accept "9", "9:30", "930", "2pm"; "today", "tue"; round to 15 min and show the result. Sanitise restored state. |
| Default effect | **Partial (mostly good)** | Project, type, date, time, duration prefilled (`demo.js:185-200`) | Default start = next free slot; date = clicked slot or today, not Monday; remember last project and view modes. |
| Progressive disclosure | **Partial** | New issue shows 8 fields at once, `demo.js:188-196`; popovers and ⋯ menus are good | Show title, date, time; fold project, type, priority, status, notes under "More". Quick-add on Enter. |
| Recognition over recall | **Partial** | Labeled sidebar and type pills are good; colour-only dock dots, hidden Ctrl+K and arrow keys (sr-only hint, `timeline.js:51`), "Overview" route is "dashboard" | Label or legend the dots; show "⌘K" on the Search button; add a "?" shortcut sheet; show recent items in empty search (today it lists only pages, `demo.js:221-228`). |

---

## 6. Proposed interaction contract

One rule per input. "Always" means on every screen.

| Input | Rule |
|---|---|
| **Click / tap** | Acknowledge within 100 ms. A row or card opens its detail; a button does exactly what its label says; a toggle flips in place with the 150 ms transition. |
| **Double-click** | Never required and never harmful: treated as one click (ignore `event.detail > 1` on creators and toggles; no backdrop dismiss for 300 ms after open). |
| **Right-click / long-press** | On any task, note, mail or message opens the same menu as its ⋯ button. Elsewhere the browser menu stays. |
| **Hover** | Only previews clickability, only inside `@media (hover: hover)`, never the sole route to a label or action, and always has a `:focus-visible` twin. |
| **Focus** | Visible ring; never lost by an update; after closing an overlay it returns to the opener; after removal it goes to the neighbouring item. |
| **Scroll** | The app never moves a scroll position the user set. New route starts at top, Back restores, chat starts at the newest message. |
| **Drag** | Always has a ⋯-menu and keyboard equivalent; shows target and time while moving; Esc cancels with no other effect; drop is undoable. |
| **Key** | Esc closes the topmost layer only. Enter submits or opens the highlighted result. Ctrl/⌘+Enter sends from any textarea. Ctrl/⌘+Z undoes the last data change. Single-letter shortcuts are inactive in text fields and listed under "?". |
| **Submit** | Validate inline before it; on error keep every value and focus the first bad field; on success show one visible confirmation in the current layer. |
| **Input (typing)** | Never replaces the field being typed in. Drafts survive navigation, dismissal and re-render. |
| **Dismiss (Esc, backdrop, X)** | Clean form closes at once. Dirty form keeps a draft or asks. |
| **Destructive or bulk change** | Apply immediately, toast with "Undo" for at least 6 s, pause on hover or focus, render inside the top layer. |
| **Resize** | Layout adapts; open layers stay open and reposition; nothing re-mounts. |
| **History** | Every view worth returning to (week, filters, selection, open task) is in the URL; Back closes an overlay before leaving the page. |
| **Motion** | Enter and exit both use the three duration tokens and one curve; reduced motion removes movement, not state feedback. |
| **Waiting** | No timer that exists only to look busy. Indicators appear only after 150 ms of real pending work. |

### Suggested order of work

1. Delete the artificial delay; inline the theme script; put the toast in the top layer; guard double-click and dirty dismiss.
2. Replace full `innerHTML` rendering with a keyed DOM patch (fixes transitions, focus, drafts and scroll together).
3. Undo stack plus toast action.
4. Shared item menu (⋯, right-click, long-press) and larger touch targets.
5. Inline validation and lenient parsing.
