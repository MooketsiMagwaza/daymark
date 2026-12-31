# Interface conventions for Daymark

Researched 2026-12-26. All text is paraphrased. No screenshots or proprietary text are copied.

**How to read the evidence**

- A link means the claim was read on that page, unless it is tagged otherwise.
- **[S]** = seen only in a search-result excerpt. The page itself did not load or was not opened. Check before relying on it.
- **[U]** = general knowledge, unverified.
- "**Daymark:**" lines are recommendations. They are our decisions to make, not facts about other apps.

Help-centre pages change often and describe the product on the day they were read.

## 1. Convention matrix

### Sidebar

| App | What it does |
| --- | --- |
| Linear | Left sidebar with search beside a New Issue button ([search](https://linear.app/docs/search.md)); personal Favorites section above teams ([favorites](https://linear.app/docs/favorites.md)). Redesigns grouped sidebar, headers and panels as one "chrome" ([2024](https://linear.app/now/how-we-redesigned-the-linear-ui)) and later dimmed the sidebar so content leads ([2026](https://linear.app/now/behind-the-latest-design-refresh)). |
| Notion | Collapsible sidebar (Cmd/Ctrl+\\) with tabs, Search, Inbox, a new-item menu, workspace switcher and collapsible sections; users can reorder and hide ([sidebar](https://www.notion.com/help/navigate-with-the-sidebar)). |
| Slack | Narrow rail (Home, DMs, Activity, Later, More) plus a channel list; narrow windows fold items into More ([Stanford summary](https://uit.stanford.edu/service/slack/redesign2023/sidebar), [Engadget](https://www.engadget.com/slacks-latest-redesign-has-a-dedicated-dm-tab-and-a-discord-style-activity-view-130032154.html)) [S]. |
| ClickUp | Show/hide with Cmd/Ctrl+\\ ([shortcuts](https://help.clickup.com/hc/en-us/articles/6309030550167)). |

**Daymark:** one left sidebar, always in the same order. Top: workspace name, Search, New. Then Overview, Activity/Inbox; then work (Projects, Issues, Timeline, Notes); then communication (Chat, Mail, Meetings); Settings at the bottom. Collapsible with Cmd/Ctrl+\\. Keep it visually quieter than the content.

### Page header

| App | What it does |
| --- | --- |
| Linear | View name in a top bar with a favorite star ([favorites](https://linear.app/docs/favorites.md)); Display options at top right ([display options](https://linear.app/docs/display-options.md)). Its 2026 refresh made header actions sit in predictable places ([refresh](https://linear.app/now/behind-the-latest-design-refresh)). |
| Notion | View tabs beside the database name, settings menu at top right ([views](https://www.notion.com/help/views-filters-and-sorts)). |

**Daymark:** one header component on every tab. Left: title, then view tabs. Right: Filter, Display, then the one primary button. Never move these between tabs.

### Primary action placement

| App | What it does |
| --- | --- |
| Linear | New Issue button at the top of the sidebar; `C` opens the composer; `+` on a board column creates in that column ([issues](https://linear.app/docs/creating-issues.md), [search](https://linear.app/docs/search.md), [board](https://linear.app/docs/board-layout.md)). |
| Notion | New-item menu at the top of the sidebar, plus per-tab create buttons ([sidebar](https://www.notion.com/help/navigate-with-the-sidebar)). |
| Slack | A Create button in the navigation ([Engadget](https://www.engadget.com/slacks-latest-redesign-has-a-dedicated-dm-tab-and-a-discord-style-activity-view-130032154.html)) [S]. |
| Google Calendar | `c` creates an event ([shortcuts](https://support.google.com/calendar/answer/37034)). A Create button at top left [U]. |

**Daymark:** a global New at the top of the sidebar, a contextual "New <thing>" at the header's right, `C` for both, and `+` inside board columns and empty calendar slots.

### View switcher

| App | What it does |
| --- | --- |
| Linear | List/board toggle beside Display options, or Cmd/Ctrl+B ([board](https://linear.app/docs/board-layout.md)). Display preferences persist per user and can be set as the workspace default or reset ([display options](https://linear.app/docs/display-options.md)). |
| Notion | Named view tabs; `+` adds a view; each view keeps its own settings ([views](https://www.notion.com/help/views-filters-and-sorts)). |
| Google Calendar | Keys `d w m x a` or `1`-`5` switch day, week, month, custom, agenda ([shortcuts](https://support.google.com/calendar/answer/37034)). |

**Daymark:** tabs or a segmented control in the header, remembered per page, mirrored in the URL. Issues: List, Board. Timeline: Week, Day, Month, Table.

### Filters

| App | What it does |
| --- | --- |
| Linear | `F` opens the filter menu; several filters combine; main filters are written to the URL so the view can be shared ([filters](https://linear.app/docs/filters.md)). Cmd/Ctrl+F filters the current view by title; Esc clears ([search](https://linear.app/docs/search.md)). |
| Notion | Filter and Sort live in view settings; a filter can be personal or saved for everyone ([views](https://www.notion.com/help/views-filters-and-sorts)). |

**Daymark:** `F` opens one filter menu; active filters show as removable chips under the header; state goes in the URL; "Clear all" is always visible when a filter is on.

### List row

| App | What it does |
| --- | --- |
| Linear | Grouped rows with sticky group headers and counts; which properties show is configurable; rows can be dragged between groups ([display options](https://linear.app/docs/display-options.md)). Hover a row and press `A` to assign; `X` selects; click the avatar to reassign ([assigning](https://linear.app/docs/assigning-issues.md), [board](https://linear.app/docs/board-layout.md)). |

**Daymark:** one row component: status control, ID, title (takes the slack, truncates), then labels, project, date, assignee right-aligned. The whole row opens; inner controls edit in place. Hover and keyboard focus look the same.

### Detail opening

| App | What it does |
| --- | --- |
| Linear | Space peeks at the highlighted item without leaving the list ([peek](https://linear.app/docs/peek)) [S]; the full issue page has a properties sidebar ([assigning](https://linear.app/docs/assigning-issues.md)). |
| Notion | Each view chooses side peek (list stays interactive), center peek (modal) or full page ([views](https://www.notion.com/help/views-filters-and-sorts)). |
| Asana | Task details open in a pane, with assignee and due date fixed at the top ([task pane redesign](https://asana.com/inside-asana/task-pane-redesign)). This is an old article about an earlier design. |

**Daymark:** click or Enter opens a right side panel; the list stays usable and J/K moves through it. An expand button (or Cmd/Ctrl+click) gives the full page with its own URL. Center modals are for creating and confirming only. On phones the panel is full screen.

### Command menu

| App | What it does |
| --- | --- |
| Linear | Cmd/Ctrl+K runs commands, including on the current selection ([issues](https://linear.app/docs/creating-issues.md)); type prefixes narrow results by kind ([search](https://linear.app/docs/search.md)). |
| Superhuman | Cmd+K reaches every action and shows its shortcut, so it teaches as you go. Its guidance: one palette for everything, available on every screen, typo-tolerant ([command palette](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/)). |
| Notion | Cmd/Ctrl+K or P opens search and recents ([shortcuts](https://www.notion.com/help/keyboard-shortcuts)). |
| Slack | Cmd/Ctrl+K jumps to a conversation or search ([shortcuts](https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts)). |
| ClickUp | Cmd/Ctrl+K opens search and commands ([shortcuts](https://help.clickup.com/hc/en-us/articles/6309030550167)). |

**Daymark:** Cmd/Ctrl+K everywhere, the only palette. Recents first, then navigation, then actions for the current item, each with its shortcut shown.

### Context menu

| App | What it does |
| --- | --- |
| Linear | Right-click on issues, selections, inbox items and projects opens the same actions available by keyboard and Cmd+K ([issues](https://linear.app/docs/creating-issues.md), [inbox](https://linear.app/docs/inbox.md), [projects](https://linear.app/docs/projects.md)). |
| Notion | A `•••` button on sidebar items and notifications ([sidebar](https://www.notion.com/help/navigate-with-the-sidebar)). |

[NN/g guidance](https://www.nngroup.com/articles/contextual-menus/): keep the list short (under about 10-12), order by frequency, disable rather than hide, give a visible signifier, and make every command reachable another way.

**Daymark:** right-click and a visible `⋯` button open the identical menu. Order: Open, Edit status/assignee/date, Copy link, then Delete last, separated. Never right-click only. Leave the browser menu alone inside text fields.

### Create flow

| App | What it does |
| --- | --- |
| Linear | `C` opens a modal; title and status are the required fields; templates via Alt+C; URL parameters can prefill ([issues](https://linear.app/docs/creating-issues.md), [templates](https://linear.app/docs/issue-templates.md)). A "Create more" toggle exists ([preferences](https://linear.app/docs/account-preferences.md)). |
| Google Calendar | `c` new event, Cmd/Ctrl+S saves from the details page, Esc returns, `z` undoes ([shortcuts](https://support.google.com/calendar/answer/37034)). |
| Asana | Tab then Q for quick add ([help](https://help.asana.com/s/article/keyboard-shortcuts)) [S]. |

**Daymark:** a small modal with the title focused, everything else prefilled from context (project, column, date). Cmd/Ctrl+Enter creates. Confirm with a toast that offers Open and Undo.

### Settings

| App | What it does |
| --- | --- |
| Linear | Separate account, team and workspace settings; preferences include default home view, first day of week, font size, theme with system option ([preferences](https://linear.app/docs/account-preferences.md)). |
| Notion | Opened from the workspace switcher ([sidebar](https://www.notion.com/help/navigate-with-the-sidebar)). |
| Slack | Cmd/Ctrl+, opens preferences (desktop app) ([shortcuts](https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts)). |

**Daymark:** a full page with a left list of sections (Profile, Appearance, Notifications, Workspace). Changes apply immediately, with no Save button, except for text identity fields.

### Empty states

NN/g recommends that an empty area states what is going on, teaches, and offers a direct path to the main task; it also warns against showing "no items" while data is still loading ([empty states](https://www.nngroup.com/articles/empty-state-interface-design/)). No per-app empty-state behaviour was verified.

**Daymark:** one component with three variants: first use (one sentence plus the create button), no results (plus Clear filters), and all done (no button needed). Never render it before loading finishes.

### Notifications

| App | What it does |
| --- | --- |
| Linear | An Inbox in the sidebar (`G` `I`), with Priority/Other tabs, J/K movement, `U` read/unread, `H` snooze, right-click actions ([inbox](https://linear.app/docs/inbox.md)); grouped notification types and per-channel settings; no alerts for your own actions ([notifications](https://linear.app/docs/notifications.md)). |
| Notion | Inbox icon at the sidebar top with an unread badge, filters and bulk read/archive ([sidebar](https://www.notion.com/help/navigate-with-the-sidebar)). |
| Slack | A dedicated Activity view ([Engadget](https://www.engadget.com/slacks-latest-redesign-has-a-dedicated-dm-tab-and-a-discord-style-activity-view-130032154.html)) [S]; Esc marks a conversation read ([shortcuts](https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts)). |

**Daymark:** make Activity the inbox (unread count in the sidebar, J/K, `U`, `H`, mark all read), opening items in the same side panel. Toasts are only for the result of your own action.

### Mobile navigation

| App | What it does |
| --- | --- |
| Linear | Native apps use tabs for Home, Inbox, Create (centre), Search and Settings; a PWA is also offered ([get the app](https://linear.app/docs/get-the-app.md)). |
| Slack, Notion | Bottom tab bars [U]. |

**Daymark:** below the tablet breakpoint, a bottom bar with Overview, Activity, Create (centre), Search, More. "More" holds the rest. This replaces a hamburger-only drawer as the main route.

### Where the other listed apps stand

- **Height** is not a model to copy: it announced it would close on 24 September 2025 ([AlternativeTo](https://alternativeto.net/news/2025/3/height-project-management-tool-to-shut-down-by-september-2025/)) [S].
- **Asana:** its help centre renders only with JavaScript, so current behaviour is largely unverified here.
- **Notion Calendar:** `?` lists all shortcuts; the public page does not enumerate them ([shortcuts](https://www.notion.com/help/notion-calendar-keyboard-shortcuts)).

## 2. Keyboard shortcuts

### What the apps do

| Action | Linear | Notion | Slack | Google Calendar | ClickUp | Superhuman |
| --- | --- | --- | --- | --- | --- | --- |
| Command menu / jump | Cmd+K | Cmd+K or P | Cmd+K (or G) | not listed | Cmd+K, S | Cmd+K |
| Search | `/` | Cmd+K | Cmd+K | `/` | Cmd+K | `/` [U] |
| Create | `C` | Cmd+N | Cmd+N | `c` | `T` | `C` [U] |
| Move in list | `J`/`K`, arrows (inbox) | in peek: Ctrl+Shift+J/K (Mac), Ctrl+J/K (Windows) | Alt+↑/↓ | `j`/`n` next range | - | `J`/`K` [U] |
| Close / back | Esc clears search | Cmd+[ | Cmd+[ / Alt+← | Esc | Esc | Esc |
| Toggle sidebar | - | Cmd+\ | - | - | Cmd+\ | - |
| Go to | `G` then `I` (inbox) | - | Ctrl+number (Mac) | `t` today, `g` date | `H`, `I`, `D` | `G` then key [U] |
| Shortcut help | `?` [U] | - | Cmd+/ | `?` | menu | Cmd+K |

Cmd means Ctrl on Windows and Linux. Sources: [Linear search](https://linear.app/docs/search.md), [Linear inbox](https://linear.app/docs/inbox.md), [Linear issues](https://linear.app/docs/creating-issues.md), [Notion](https://www.notion.com/help/keyboard-shortcuts), [Notion sidebar](https://www.notion.com/help/navigate-with-the-sidebar), [Slack](https://slack.com/help/articles/201374536-Slack-keyboard-shortcuts), [Google Calendar](https://support.google.com/calendar/answer/37034) (shortcuts must be switched on), [ClickUp](https://help.clickup.com/hc/en-us/articles/6309030550167) (also off by default), [Superhuman](https://blog.superhuman.com/how-to-build-a-remarkable-command-palette/).

### Proposed Daymark set

| Keys | Action |
| --- | --- |
| Cmd/Ctrl+K | Command menu (already in Daymark) |
| `/` | Search |
| `C` | Create in the current context |
| `F` | Filter |
| `J` / `K`, `↓` / `↑` | Next / previous row |
| Enter | Open |
| Space | Peek |
| `X` | Select |
| `E` | Edit |
| `S`, `A`, `P` | Status, assignee, priority |
| `U`, `H` | Read/unread, snooze (Activity, Mail) |
| Esc | Close the top layer, then clear selection |
| Cmd/Ctrl+Enter | Submit or send |
| Cmd/Ctrl+\ | Toggle sidebar |
| `G` then `O P I T N C M E A S` | Overview, Projects, Issues, Timeline, Notes, Chat, Mail, mEetings, Activity, Settings |
| `T`, `D`, `W`, `M` | Timeline only: today, day, week, month |
| `?` | Shortcut sheet |

Rules: single-letter keys do nothing while typing in a field; show the key in tooltips and menus (Asana reported large usage gains for some shortcuts after adding tooltip hints, [article](https://asana.com/inside-asana/task-pane-redesign)); offer a setting to turn single-key shortcuts off (WCAG 2.1.4 asks for this kind of control [U]). Do not bind Cmd+N, Cmd+T or Cmd+W, which browsers reserve [U]. Avoid Cmd+B for list/board: it means bold in editors.

## 3. Open-source sources and licences

Licences were read from the LICENSE file on each repository's default branch. Re-check at the version you copy, keep the notices, and check subfolders for separate terms.

| Source | Borrow | Licence | URL |
| --- | --- | --- | --- |
| shadcn/ui | Component anatomy: sidebar, command, sheet, dialog, menu, skeleton; token and radius scheme. React code, so for Astro we copy structure and values, not components | MIT | <https://github.com/shadcn-ui/ui/blob/main/LICENSE.md> |
| cmdk | Command-menu behaviour (React) | MIT | <https://github.com/pacocoursey/cmdk> |
| Radix Primitives / Themes / Colors | Keyboard and focus behaviour; type and radius scales; 12-step colour scales usable as plain CSS | MIT | <https://github.com/radix-ui/primitives>, <https://github.com/radix-ui/themes>, <https://github.com/radix-ui/colors> |
| Primer (React, primitives) | Motion, size and breakpoint tokens | MIT | <https://github.com/primer/primitives> |
| Carbon | Data table row sizes, side nav, motion tokens | Apache-2.0 | <https://github.com/carbon-design-system/carbon> |
| Geist font | Typeface, if wanted | SIL OFL 1.1 | <https://github.com/vercel/geist-font> |
| Tremor | Chart and dashboard blocks | Apache-2.0 | <https://github.com/tremorlabs/tremor> |
| Lucide | Icons | ISC (some icons carry other notices; read the file) | <https://github.com/lucide-icons/lucide/blob/main/LICENSE> |
| Cal.com / Cal.diy | Scheduling and availability UI | The LICENSE files fetched said MIT. I recall an earlier AGPL licence [U], so confirm for the exact files | <https://github.com/calcom/cal.diy/blob/main/LICENSE> |
| Plane | Issue/project layouts | **AGPL-3.0** | <https://github.com/makeplane/plane/blob/preview/LICENSE.txt> |
| WAI-ARIA Authoring Practices | Combobox, menu and dialog keyboard patterns | W3C Software and Document License | <https://www.w3.org/WAI/ARIA/apg/> |

**Inspiration only (do not copy code, assets or screenshots):**

- **Linear, Notion, Slack, Google Calendar, Asana, ClickUp, Superhuman.** Proprietary products. Copy conventions (placement, behaviour), not their look, icons, illustrations, wording or brand.
- **Plane**, unless we accept AGPL obligations. Treat it as look-don't-copy.
- **Geist design system website** (vercel.com/geist): only the font's licence was verified; treat the documentation and components as reference.
- **Mobbin.** A commercial screenshot library, not open source. Public pages include [terms](https://mobbin.com/terms), [acceptable use](https://mobbin.com/acceptable-use), [copyright](https://mobbin.com/copyright) and marketing/explore pages; how much of the library is browsable without paying was not checked. The terms (effective 16 May 2026 as read) bar re-hosting or caching its content, bar scraping, and bar using AI tools to make derivative works of its materials or to train or benchmark models without permission. Screenshots remain subject to their owners' rights; fair use is preserved. **Recommendation:** a person may browse it for ideas under their own account. Do not feed its screenshots to an agent, commit them, or ship them.

## 4. UX principles

| Principle | What the source says | Daymark rule |
| --- | --- | --- |
| Response limits 0.1 / 1 / 10 s | 0.1 s feels instant; 1 s keeps the flow of thought; 10 s is the edge of attention, past which show progress and a way to cancel ([NN/g](https://www.nngroup.com/articles/response-times-3-important-limits/)). Superhuman aims under 100 ms ([post](https://blog.superhuman.com/superhuman-is-built-for-speed/)). | Every click and tab switch shows its result within 100 ms; local data renders with no artificial loading delay. |
| Progress indicators ("10-second rule", uncertain waits) | Indicate anything over about 1 s; looped animation suits 2-10 s; percent-done for 10 s or more ([NN/g](https://www.nngroup.com/articles/progress-indicators/)). | Under 1 s: nothing. 1-10 s: skeleton or labelled spinner. Over 10 s: real percentage, step names and Cancel. |
| Labour illusion | Showing the work being done can make people value a slower result, even over an identical instant one ([Buell and Norton, 2011](https://pubsonline.informs.org/doi/10.1287/mnsc.1110.1376)) [S]. | Name real steps only for work that really takes time (import, report). Never add a delay; this conflicts with "feel fast" otherwise. |
| Skeleton screens | Placeholders that mimic the layout, for full-page loads; they reduce perceived wait ([NN/g](https://www.nngroup.com/articles/skeleton-screens/)). | Skeletons match final dimensions so nothing jumps. The current fixed 420/850 ms preview in [DESIGN.md](../../DESIGN.md) should not delay ready content. |
| Inline validation | Validate near the field once the user finishes it, not while typing; some cases such as password rules benefit from live feedback ([NN/g](https://www.nngroup.com/articles/errors-forms-design-guidelines/)). A 22-person test found better success, errors and speed than validate-on-submit ([A List Apart](https://alistapart.com/article/inline-validation-in-web-forms/)). | Validate on blur; once a field has errored, re-check as the user types; keep input on error. |
| Postel's law | Be conservative in what you send, liberal in what you accept; written for TCP ([RFC 761 §2.10](https://www.rfc-editor.org/rfc/rfc761.txt)). The IETF later warned that over-tolerance harms protocols ([RFC 9413](https://www.rfc-editor.org/rfc/rfc9413.txt)). Applying it to forms is a UX convention [U]. | Accept "tmrw", "3pm", "15:00", pasted spaces; show the parsed value back before saving; store one format. |
| Default effect | People tend to take the default or top option ([NN/g](https://www.nngroup.com/articles/the-power-of-defaults/)). | Prefill project, status, assignee and date from context; the safe choice is the default and destructive ones never are. |
| Progressive disclosure | Show the few common options first and reveal advanced ones on request ([NN/g](https://www.nngroup.com/articles/progressive-disclosure/)). | Create dialog shows title plus property chips; everything else under "More". One level of disclosure. |
| Recognition over recall | Choosing from visible cues is easier than remembering ([NN/g](https://www.nngroup.com/articles/recognition-and-recall/)). | Pickers list options and recents; icons have labels or tooltips; the palette shows shortcuts. |
| Motion | Most UI animation 100-500 ms; about 100 ms for toggles, 200-300 ms for modals; exits slightly shorter ([NN/g](https://www.nngroup.com/articles/animation-duration/)). | Three durations and one easing, shared by every transition; honour reduced motion. |

"Label illusion" in the request is read here as the labour illusion.

## 5. Published numbers

| Item | Value | Source |
| --- | --- | --- |
| Sidebar width | 16rem (256px at a 16px root); mobile 18rem; icon-only 3rem | [shadcn sidebar.tsx](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/sidebar.tsx) |
| Sidebar width | 32 mini-units (256px at Carbon's 8px unit [U]); collapsed rail 6 (48px) | [Carbon side nav SCSS](https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/components/ui-shell/side-nav/_side-nav.scss) |
| Sidebar item height | default 32px, small 28px, large 48px (Tailwind h-8/7/12); text 14px/12px by default scale | [shadcn sidebar.tsx](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/sidebar.tsx) |
| Table row height | 24, 32, 40, 48, 64px (xs to xl) | [Carbon data table SCSS](https://github.com/carbon-design-system/carbon/blob/main/packages/styles/scss/components/data-table/_data-table.scss) |
| Type scale | 12/16, 14/20, 16/24, 18/26, 20/28, 24/30, 28/36, 35/40, 60/60 (size/line, px) | [Radix Themes typography](https://www.radix-ui.com/themes/docs/theme/typography) |
| Common UI text | 14px styles described as the most common | [Geist typography](https://vercel.com/geist/typography) |
| Radius | 3, 4, 6, 8, 12, 16px | [Radix radius.css](https://github.com/radix-ui/themes/blob/main/packages/radix-ui-themes/src/styles/tokens/radius.css) |
| Radius | base 0.625rem; sm 0.6×, md 0.8×, lg 1×, xl 1.4× | [shadcn theming](https://ui.shadcn.com/docs/theming) |
| Radius | surfaces 6px; menus and modals 12px; fullscreen 16px | [Geist materials](https://vercel.com/geist/materials) |
| Motion | 70, 110, 150, 240, 400, 700ms | [Carbon motion](https://carbondesignsystem.com/elements/motion/overview/) |
| Motion | semantic steps referencing 100, 200, 300, 500ms; guidance keeps interactions to 300ms or less | [Primer motion](https://github.com/primer/primitives/blob/main/src/tokens/functional/motion/motion.json5), [timing](https://github.com/primer/primitives/blob/main/src/tokens/base/motion/timing.json5) |
| Sidebar motion | 200ms linear | [shadcn sidebar.tsx](https://github.com/shadcn-ui/ui/blob/main/apps/v4/registry/new-york-v4/ui/sidebar.tsx) |
| Breakpoints | 320, 544, 768, 1012, 1280, 1400px; single column below 768 | [Primer layout](https://primer.style/product/getting-started/foundations/layout/) |
| Content max width | 1280px typical | [Primer layout](https://primer.style/product/getting-started/foundations/layout/) |
| Pointer target | at least 24×24 CSS px, with exceptions (WCAG 2.2 AA) | [W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) |

**Not published or not found:** row height, sidebar width, type size, radius and motion durations for Linear, Notion, Slack, Asana, ClickUp, Superhuman and Google Calendar. None were found in the pages read (Linear names Inter and Inter Display as its fonts, [redesign post](https://linear.app/now/how-we-redesigned-the-linear-ui)). Side-peek panel width: not found. Mobile bottom-bar height: Material and Apple pages did not render, so no figure is given.

### Suggested Daymark tokens (our choice, informed by the above)

| Token | Value |
| --- | --- |
| Sidebar | 256px; rail 48px |
| Row | 40px default, 32px compact; touch 48px |
| Text | 14/20 UI, 12/16 meta, 16/24 reading, 20/28 and 24/30 headings |
| Radius | 6px controls, 8px rows and cards, 12px menus and dialogs, pill for chips |
| Motion | 100ms feedback, 200ms popover/dialog/panel in, 150ms out, 300ms largest movement; one ease-out curve |

DESIGN.md currently lists 150, 180, 220, 240, 280 and 330ms; collapsing these to the set above is what makes transitions feel alike.

## Release interaction review · 2026-12-31

We consulted author and publisher material for the following books. The applications and checks are Daymark design decisions. The scores in the [development log](../../DEVLOG.md) are engineering judgments.

| Source | Question for the product | What we changed and tested |
| --- | --- | --- |
| Don Norman, [The Design of Everyday Things](https://jnd.org/preface-design-of-everyday-things-revised-edition/) | Can someone tell what a gesture will do before committing? | Show the destination, start and end times, snap interval and cancellation state during a move. Confirm that a release outside the grid leaves the task intact. |
| Jeff Johnson, [Designing with the Mind in Mind](https://www.sciencedirect.com/book/monograph/9780128182024/designing-with-the-mind-in-mind), chapters on attention and memory | What would a distracted user have to remember? | Keep the record name and consequences visible through deletion. Make Undo available from the phone menu even after a temporary message expires. |
| Jon Yablonski, [Laws of UX](https://lawsofux.com/book/) and [Fitts’s law](https://lawsofux.com/fittss-law/) | Can a thumb land on the intended target? | Use the task surface for touch pickup, enlarge View all and appearance choices, and separate the narrow calendar header controls. Test edge scrolling and the area occupied by the dock. |
| Steve Krug, [Don’t Make Me Think](https://sensible.com/dont-make-me-think/) | Can a new visitor work out the next action without reading the guide? | Pair desktop context menus with visible action buttons. Add a search close button, mark Settings, and shorten the project header so the first task fits a short phone. |

We compared immediate drag, a dedicated grip and a short hold. The grip is useful with a mouse or keyboard. On touch, an ordinary swipe should scroll, so a stationary hold picks up the task. A tap followed by Edit also works without dragging. This is the alternative described by [WCAG 2.2 on dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements).

We chose an explicit confirmation with Cancel focused for deletion. A hold-only delete would require another path for keyboard and assistive input. Ordinary reversible actions still give immediate feedback with Undo. A system cursor remains the default. The optional accent cursor uses the device pointer directly, so no decorative follower lags behind the hand.
