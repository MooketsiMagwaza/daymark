# Daymark: product evaluation

Date: 2026-12-26. Subject: the frozen baseline (package version 0.2.1) served on port 4390. Later changes to the working tree are not covered.

**How to read this.** *Observed* means seen in a screenshot, in a scripted browser session, or read directly in the source. *Inferred* is my judgement about users or consequences. No user research, analytics or market data was available, and none is claimed. Comparisons with other tools in the category come from general product knowledge, not from a study done for this report.

Checked at 1440×900 and 390×844, dark mode (landing and overview use their own light daylight palette). Not checked: light mode across screens, the Orchid and Lagoon palettes, real touch devices, screen readers, Safari or Firefox, performance timing, and timeline drag in a live session.

## 1. Verdict

Daymark is a well-styled, single-person, single-browser prototype of a studio workspace. It is not yet a product, and most of its breadth is surface: eleven destinations over 8 seeded issues, 3 hard-coded projects, 3 notes, 4 chat messages and 3 mails. The plausible audience (inferred) is a small design or creative studio that wants work, calendar and notes in one place; today it can serve only as a clickable demo for them. **Strongest:** a recognisable visual identity, a timeline with real depth (drag, keyboard rescheduling, filters, archive, explainable metrics), records that link to each other, and metrics that open onto their sources. **Weakest:** it has no model of a team (no assignee, no members, no sign-in, nothing shared), an issue cannot exist without a date and time, the shared project data cannot be created or edited, Chat, Mail and Meetings add length to the menu without adding capability, and the landing page is one screen that does not say what the thing is or that it is a demo.

## 2. Screen by screen

Ratings: **solid** = does its job for a demo with minor gaps; **partial** = usable but a basic expectation is missing; **shell** = looks like the feature, does not do the job.

| Screen | Rating |
| --- | --- |
| Landing | partial |
| Overview | partial |
| Projects | partial |
| Issues | partial |
| Timeline | solid |
| Notes | partial |
| Chat | shell |
| Mail | shell |
| Meetings | shell |
| Activity | shell |
| Settings | solid |

### Overview (`/dashboard/`) — partial
- **Purpose:** what matters today.
- **Works (observed):** clear agenda, Today/This week switch, counts that open their sources, three quick actions.
- **Broken or shallow:**
  - The focus figures come from a fixed log, not from the issues. On Monday 19 May, "31h this week" counts hours for Tuesday to Sunday, which have not happened yet in the demo's own calendar.
  - "Today" is frozen at 19 May 2025.
  - Opening Overview shows an artificial 420 ms skeleton by default, although nothing is loading. This works against "every tab has to answer instantly".
  - The featured project is hard-coded to Studio Launch.
  - Wording differs: "Create a task" here, "New issue" in the sidebar.
- **Expected next (inferred):** overdue and unscheduled work, "assigned to me", recent activity.

### Projects — partial
- **Purpose:** see each body of work and its progress.
- **Works:** distinctive cards; progress is computed from real issue states; the panel lists issues and notes and states the formula.
- **Broken or shallow:** no create, edit, archive or delete; three projects are constants in code. No URL, so a project cannot be linked or bookmarked. No dates, milestones or health. In the side panel the hero artwork sits off-centre with a large empty area beside it (observed).
- **Expected next:** a real project page; "New project".

### Issues — partial
- **Purpose:** track work.
- **Works:** create, edit, complete, priority, checklist display and ticking, List/Cards, status and project filters, empty state with "Clear filters".
- **Broken or shallow:**
  - Every issue must have a date and a start time between 8:00 and 17:30. There is no backlog. This is the biggest modelling error for an issue tracker.
  - No assignee, labels or comments; checklist items cannot be added or edited.
  - No sort, grouping or bulk action. Priority is only Normal or High.
  - Opening an issue does not change the URL (observed).
  - Search does not match issue keys such as `DL-101`.
  - Issues can be archived but not deleted, and the archive is reachable only from Timeline.
  - "Task" and "issue" are used for the same object.
- **Expected next:** an "In progress" filter (the status exists but has no tab), assignee, unscheduled issues, a linkable issue page.

### Timeline — solid
- **Purpose:** plan the week.
- **Works:** week navigation, Cards/Blocks/Table, workweek or full week, search, type and priority filters, drag with 30-minute snap, keyboard moves, archive and restore, three small analytics panels with sources.
- **Broken or shallow:** dense, with controls in five places (header, subheader, rail, bottom dock, right-hand yellow strip), some duplicated (archive, filters, settings). The link button copies the timeline address, but the recipient would see their own local data, so it is not sharing. On a phone only about two days are visible and the grid scrolls sideways. No day or month view, no click on an empty slot to create (inferred from the event handlers).
- **Expected next:** click-to-create, day view on phones, a "Today" that means today.

### Notes — partial
- **Purpose:** briefs and meeting notes.
- **Works:** create a page, edit title and text, add heading, text and checklist blocks, assign a project, saves as you type.
- **Broken or shallow:** no delete for a page or a block, no reorder, no Enter-for-new-block or slash menu, no formatting or links. A "Save page" button sits beside autosave, so it is unclear whether work is safe. Resize grips and native selects make the editor look like a form. A bad `?id=` silently shows the first note (observed).
- **Expected next:** delete, Enter/Backspace behaviour, turning a checklist line into an issue.

### Chat — shell
- **Purpose:** talk next to the work.
- **Works:** three channels, post, one level of replies, links to notes and issues.
- **Broken or shallow:** nobody else can ever answer. No unread state, edit, delete, mentions, new channel or new link to a record. A user can follow the seeded links but cannot create one.

### Mail — shell
- **Purpose:** studio email.
- **Works:** inbox and outbox, read/unread, reply or compose into a local outbox. The page says it is a demo inbox.
- **Broken or shallow:** nothing is sent. "To" accepts any text. No delete, archive, search or drafts. The message shown by default still has its unread dot (observed). This is a whole product category that would need a provider integration to be real.

### Meetings — shell
- **Purpose:** upcoming meetings.
- **Works:** lists meeting-type issues; create a meeting; demo room with on/off toggles.
- **Broken or shallow:** it is a filtered view of the timeline. Completed meetings still offer "Join demo room". The room has no media. No invitees, agenda link or notes. The subtitle promises "reschedule" but the rows have no reschedule control (it is inside the issue panel).

### Activity — shell
- **Purpose:** where time went.
- **Works:** clean chart, two sample weeks, drill-down to the numbers.
- **Broken or shallow:** the data is two hard-coded arrays. Nothing the user does changes it, there is no way to log time, and it includes future days. It sits under "Connect" in the menu, where it does not belong.

### Settings — solid
- **Works:** colour mode, accent, motion, artwork, density, display name; honest "demo workspace" framing.
- **Gaps:** no "Reset demo data" (the only way back is clearing browser storage), no export/import. "Loading states / Replay dashboard load" is a developer control exposed as a user setting.

### Across the app
- **Data safety:** everything is in one `localStorage` key. A failed write is swallowed silently, and there is no `storage` listener, so two open tabs can overwrite each other (read in source; not reproduced).
- **Lost input:** clicking outside a dialog or pressing Escape closes forms, including a half-written issue or mail, with no warning (read in source).
- **Right-click:** there is no context menu anywhere (checked on timeline cards; no handler in source). The owner asked about this.
- **Search:** covers pages, issue titles and project names, and note titles. Not note text, chat, mail or issue keys.
- **Feedback:** toasts confirm actions but offer no Undo.
- **Identity:** the same user appears as a blue "AM" circle, a peach "AM" circle and a photo portrait.

## 3. Landing page

### What it is now (observed)
A sticky header (brand, "Product", "Workflows", "Open workspace"), a hero ("Give work a place to land.", one sentence, "Explore the workspace", an agenda preview over a grass photo) and a row of seven tiles that carry only a name and icon. At 1440×900 the whole page is 902 px tall; on a 390 px phone it is 1236 px. No footer.

| Aspect | Assessment |
| --- | --- |
| Message | The headline is memorable but says nothing about the category. The sentence under it is good. Nothing says who it is for. |
| Hierarchy | Clear: headline, sentence, button, preview. |
| Proof | Only the small agenda preview. The timeline, the strongest screen, is never shown. |
| Calls to action | Two buttons with different words for the same destination ("Open workspace", "Explore the workspace"). Fine otherwise. |
| Navigation | "Product" points at the top of the page you are on and "Workflows" at a tile row already visible on desktop, so both appear to do nothing. |
| Missing | How it works, screenshots, what is demo and what is real, data/privacy note, FAQ, footer. |
| Mobile | Lays out well with no sideways scroll. The header is crowded. Seven tiles become a two-column block with one orphan. |
| SEO and social | Title is "Product home · Daymark". One meta description, calling it a "dashboard template", which contradicts the page. No canonical, Open Graph or Twitter tags, no share image, no `robots.txt`, sitemap or PNG/ICO icon fallback (all 404). |
| Trust and honesty | Good: no invented customers, logos, ratings or numbers. Problem: the page never says this is a local demo, and "talk through decisions" suggests working collaboration. Say it plainly, and keep it that way until it changes. |

### Proposed order and draft copy
1. **Header:** logo · How it works · What's real · **Open the demo**.
2. **Hero:** "Give work a place to land." / "Daymark keeps a small studio's projects, issues, calendar and notes in one place." / **Open the demo** / "No account. Sample data. Your changes stay in this browser."
3. **The week view** (large real screenshot): "See the week, move the work." "Drag an issue to a new slot. The plan updates with it."
4. **Linked records** (two screenshots): "Open the note from the issue." "Briefs, issues and projects point to each other, so context is one click away."
5. **Numbers you can check:** "Every number opens its list." "Progress is completed issues divided by all active issues. Click it to see which ones."
6. **Make it yours:** "Light or dark, three accents, motion off if you prefer."
7. **What's real in this demo:** "Works: projects view, issues, calendar, notes, settings. Simulated: chat, mail, meeting rooms, activity hours. Nothing is sent anywhere."
8. **FAQ:** "Where is my data?" In this browser only. / "Can my team use it?" Not yet; there are no accounts. / "Can I reset it?" (only after WO-09 ships).
9. **Closing call:** "Try it with the sample studio." **Open the demo**.
10. **Footer:** name, one-line description, demo notice, links to the screens, credits for artwork and portraits.

Do not add testimonials, logo strips, pricing or usage figures until they are real.

## 4. Missing surfaces and states

| Surface or state | Demo | Real product | Today |
| --- | --- | --- | --- |
| Project detail page with URL | Yes | Yes | Panel only |
| Issue detail page or panel with URL | Yes | Yes | Panel, no URL |
| Branded 404 | Yes | Yes | Framework default page on this preview server; no `404.html` in the build |
| Empty states for every list | Yes | Yes | Some (agenda, issues, timeline, outbox, meetings); not all |
| Demo notice and reset | Yes | Reset not needed | Partial wording, no reset |
| Storage-failure message | Yes | Yes (as sync error) | Silent |
| Unsaved-input guard | Yes | Yes | None |
| Undo for archive and delete | Yes | Yes | None |
| Members / team page with assignments | Yes, static | Yes | None |
| Short first-visit hint | Helpful | Full onboarding | None |
| Inbox / notifications | No; current popover is enough | Yes | One canned notice |
| Sign-in, accounts, workspace setup | No | Yes | None |
| Permission / "no access" | No | Yes | None |
| Offline and sync conflict | No | Yes | None |
| Loading and server error | No (nothing is fetched) | Yes | Fake loader only |
| Billing and plans | No | Only if sold | None |
| Privacy and terms | Short demo note | Yes | None |
| Data export and import | Helpful | Yes | None |

## 5. Scope judgement

Inferred, and the owner's call, since they asked to build up the whole product surface. My recommendation is that surface should grow **down** (detail pages, states, the team model) before it grows **out**.

| Module | Decision | Reason |
| --- | --- | --- |
| Issues | Deepen first | Everything else hangs off this model, and it has the worst structural gap. |
| Projects | Deepen | Needs pages and create/edit to be believable. |
| Timeline | Deepen lightly, simplify | Already the best screen; remove duplicate controls before adding more. |
| Overview | Deepen lightly | Should be computed from issues only. |
| Notes | Deepen lightly | Delete, keyboard flow and links to issues. Do not try to build a full block editor. |
| Settings | Keep | Add reset; hide the developer control. |
| Search | Deepen | Cheap, and makes the app feel fast. |
| Chat | Defer: keep simulated, label it | Real chat needs accounts and a server. Issue comments give more value. |
| Meetings | Merge into Timeline as a filter | It is already a filter. Remove the fake room. |
| Mail | **Cut** | Furthest from the core, needs a mail provider to be real, and invites the reader to think messages were sent. |
| Activity | Cut, or derive from completed issues | Invented hours that never change damage trust in the other numbers. |

Cutting Mail, Meetings and Activity leaves Overview, Projects, Issues, Timeline, Notes (and a labelled Chat, if wanted), with Settings. If all must stay for the demo, group the simulated ones under a "Preview" label.

## 6. Work orders

Size: S small, M medium, L large (relative, not time). No P0 is a crash; the P0s are things that are wrong or block honest showing.

### P0 — broken or blocking
| ID | Title | Area | Size | Depends | Acceptance check |
| --- | --- | --- | --- | --- | --- |
| WO-01 | Stop counting future days as logged time | Overview, Activity | S | — | On the demo "today", no total includes a later day. |
| WO-02 | Let issues be unscheduled (backlog) | Data, Issues, Timeline | M | — | Create an issue with no date; it appears in Issues, not on the calendar; existing saved data still loads. |
| WO-03 | Remove the artificial loading delay | Navigation | S | — | Every route paints its content on click with default settings. |
| WO-04 | Guard unsaved input in dialogs | Overlays | S | — | Outside click or Escape on an edited form keeps it or asks first. |
| WO-05 | Say it is a demo on the landing page | Landing | S | — | Visible without interaction: sample data, stored in this browser, what is simulated. |

### P1 — needed for a credible demo
| ID | Title | Area | Size | Depends | Acceptance check |
| --- | --- | --- | --- | --- | --- |
| WO-06 | Seed data and schema with members and a version | Data | M | WO-02 | One versioned source for projects, members, issues, notes; old saves migrate. |
| WO-07 | Choose the demo "today" and keep dates relative | Data | S | WO-06 | A first visit shows the current week (or the fixed date is clearly labelled); saved edits keep their dates. |
| WO-08 | Report storage failures and sync tabs | Data | S | — | Blocked storage shows a message; an edit in one tab is not overwritten by another. |
| WO-09 | Reset demo data | Settings | S | WO-06 | One confirmed action restores the seed. |
| WO-10 | Issue page/panel with its own URL | Issues | M | WO-06 | Reload and Back work; a copied link opens that issue. |
| WO-11 | Project page with URL, issues, notes, people | Projects | M | WO-06 | Each project has a linkable page; sidebar pins open it. |
| WO-12 | Create, edit, archive projects | Projects | M | WO-11 | A new project appears in every project picker. |
| WO-13 | Assignee, plus "My issues" filter | Issues | M | WO-06 | Set, show and filter by assignee. |
| WO-14 | One word: "issue" (or "task") everywhere | Copy | S | — | No screen mixes the two for one object. |
| WO-15 | Delete for issues, notes and blocks, with Undo | Core | M | — | Each can be removed and restored from the toast. |
| WO-16 | Search by issue key and note text; "no results" offers create | Search | S | — | `DL-101` and a phrase from a note both match. |
| WO-17 | Branded 404 | Site | S | — | An unknown URL on the deployed build shows Daymark with a way back. |
| WO-18 | Rebuild the landing page to section order in §3 | Landing | M | WO-05, WO-20 | All sections present; nav links move the page; no invented proof. |
| WO-19 | Metadata and share assets | Landing | S | — | Accurate title and description, canonical, OG/Twitter image, icons, `robots.txt`. |
| WO-20 | Decide scope for Mail, Meetings, Activity, Chat | Product | S | — | Written decision; navigation and landing tiles match it. |
| WO-21 | Apply the scope decision | Navigation | M | WO-20 | Cut routes redirect; simulated ones are labelled; no dead links. |
| WO-22 | Notes keyboard flow and one save model | Notes | M | — | Enter adds a block, Backspace removes an empty one, no redundant Save button. |
| WO-23 | Confirm provenance of photos, portraits and product art | Assets | S | — | Source and licence recorded, or assets replaced. |

### P2 — improves it
| ID | Title | Area | Size | Depends | Acceptance check |
| --- | --- | --- | --- | --- | --- |
| WO-24 | In-progress tab, sort and group | Issues | M | WO-13 | Group by status, project, assignee; choice persists. |
| WO-25 | Comments on issues | Issues | M | WO-10 | Add, show and delete comments. |
| WO-26 | Edit checklist items | Issues | S | — | Add, rename, remove. |
| WO-27 | Overdue, unscheduled and recent on Overview | Overview | M | WO-02 | Each list matches the Issues data. |
| WO-28 | Consolidate Timeline controls | Timeline | M | — | Each action has one home. |
| WO-29 | Click or drag an empty slot to create | Timeline | M | — | Form opens with that date and time; keyboard equivalent exists. |
| WO-30 | Day view on phones | Timeline | M | — | At 390 px one full day is readable without sideways scroll. |
| WO-31 | Remove or relabel "copy timeline link" | Timeline | S | — | Label does not imply shared data. |
| WO-32 | Right-click menu matching the "…" menu | Interaction | M | WO-15 | Same actions on issue rows and cards; keyboard accessible. |
| WO-33 | Members page | Team | M | WO-13 | Each person with their open issues. |
| WO-34 | Link a note or issue from a note or message | Linking | M | WO-10 | A user can create a link, not only follow seeded ones. |
| WO-35 | Keyboard shortcuts and a help list | Interaction | S | — | New issue and navigation shortcuts listed and working. |
| WO-36 | One avatar treatment | Design | S | WO-06 | A person looks the same everywhere. |
| WO-37 | Move "Replay load" out of user settings | Settings | S | WO-03 | No developer controls in Settings. |
| WO-38 | Export and import workspace data | Data | S | WO-06 | A round trip restores the same state. |
| WO-39 | Check overview contrast on the phone over the artwork | Accessibility | S | — | Text over the grass meets WCAG AA. |
| WO-40 | Keyboard, screen-reader and light-mode pass | Accessibility | M | P1 screens | Findings logged and blocking ones fixed. |

### P3 — later, only for a real product
| ID | Title | Area | Size | Depends | Acceptance check |
| --- | --- | --- | --- | --- | --- |
| WO-41 | Server, database and sync | Platform | L | WO-06 | Two devices see the same data; offline and error states exist. |
| WO-42 | Accounts, sign-in, invitations, onboarding | Platform | L | WO-41 | A new user creates a workspace and invites another. |
| WO-43 | Roles and permission states | Platform | M | WO-42 | Restricted actions are refused with an explanation. |
| WO-44 | Inbox and notifications | Product | M | WO-42 | Assignment and mention produce an item. |
| WO-45 | Real-time chat or calendar integration | Product | L | WO-42 | Chosen on evidence from users, which does not exist yet. |
| WO-46 | Privacy, terms and, if sold, billing | Business | M | WO-42 | Published before real accounts open. |
