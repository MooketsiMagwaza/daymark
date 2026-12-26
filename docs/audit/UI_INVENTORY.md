# Daymark UI inventory (baseline)

Source studied: the frozen read-only copy at `/tmp/claude-1000/s/854444189072/scratchpad/baseline`. That copy is in a scratch folder, so file:line references apply to the source as it was on 2026-12-26. Screens were captured from it (served at `http://127.0.0.1:4390`) with headless Chromium, dark theme, Daymark palette, default demo data.

"**Observed**" means seen in a screenshot, measured in the browser, or read directly in source. "**Inferred**" means a judgement about intent or a recommendation. Not exercised: light theme, Orchid and Lagoon palettes, drag and drop, hover states on screen (hover values below are read from CSS), and real devices.

Screen codes: H home, D dashboard, P projects, T tasks (Issues), L timeline, N notes, C chat, M mail, G meetings, A activity, S settings, O overlays.

Screenshots are in `docs/audit/screens/`: `baseline-<screen>-desktop.png` (1440x900) for all 11, `-phone.png` (390x844) for home, dashboard, projects, tasks, timeline, plus `baseline-projects-1024.png`, `baseline-project-detail-desktop.png`, `baseline-task-detail-desktop.png` and `baseline-task-form-desktop.png`.

## 1. Asset inventory

No PNG, JPG, GIF or design-tool files exist in the baseline (outside `node_modules`). **There are no reference photos.** `DESIGN.md:3-9` describes three reference designs in words only. All seven assets are finished artwork shipped by the app (`public/assets/`).

| Asset | Dimensions | Used by | Reference or artwork |
|---|---|---|---|
| `mark.svg` | 40x40 viewBox (hard-codes `#ffec81`, `#211e11`) | Favicon (`[...page].astro:34`); brand lockup (`workspace.js:27`) | Finished artwork. Does not follow the accent palette. |
| `daylight-hills.webp` | 1680x560 | Hills on home and dashboard (`daylight.css:32`) | Finished artwork |
| `focus-landscape.webp` | 1660x553 | **Nothing.** No reference in `src/` | Finished artwork, unused |
| `project-launch.webp` | 560x542, alpha | Studio Launch card and dialog (`suite.js:19`) | Finished artwork |
| `project-design.webp` | 560x428, alpha | Brand Systems card and dialog | Finished artwork |
| `project-ops.webp` | 534x582, alpha | Operations card and dialog | Finished artwork |
| `team-portraits.webp` | 256x256, 2x2 sprite | `.person-chip` (`components.css:44-50`), `.queue-team i` (`timeline.css:240-247`) | Finished artwork |

Also visual assets, drawn in code: 35 line icons (`data.js`, `drawings`; 24px grid, 1.65 stroke, rendered at 12 to 23px), the morphing arrow (`timeline.js:11`), a CSS-gradient "card artwork" for focus events (`timeline.css:119-123`), and CSS wind streaks (`daylight.css`).

## 2. Component catalogue (142 entries)

The tables are generated from the CSS. Radius, padding and shadow are the values from top-level (non-media-query) rules for the selector(s) shown, later rules winning. Where two selectors are listed (for example a group and its button), one merged value is shown, with the later one winning. It is not full cascade resolution. Font sizes list every size declared on the component or its descendants. Responsive overrides are not repeated here. "—" means not declared. Values from two selectors are separated by "·". "Inherited" means no size was found on the listed selector or its descendant selectors.

### Cards

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Agenda card `.agenda-card` | workspace.js:73 | overview.css:59 | H D | 20px | 13px 16px 14px | clamp(17px, 1.65vw, 23px) | 0 7px 17px #386e8822 | transform: translateY(-3px) rotate(-.75deg); border-radius: 23px 14px 23px 14px; box-shadow: 0 12px 25px #386e883b // .agenda-arrow → background: #162229; color: white; transform: rotate(7deg) |
| Metric card `.metric` | workspace.js:86 | components.css:23, components.css:25 | A | 14px | 12px | 11px, 32px, 10px | — | .metric-head > .icon → transform: translate(2px, -2px) // transform: translateY(-3px); border-color: var(--lavender); border-radius: 19px; background: var(--raised) |
| Landing feature tile `.landing-feature, .panel` | workspace.js:238 | components.css:23, landing.css:50 | H | 14px | 12px | 16px | — | > .icon:last-child → transform: translate(2px, -2px) // border-radius: 20px; background: var(--raised) |
| Project product card `.project-product` | suite.js:32 | projects.css:2 | P | 26px | 17px | 11px, clamp(21px, 2.32vw, 32px), 10px, 22px | — | transform: translateY(-3px); border-radius: 31px 31px 22px 22px // .project-object → transform: translate(-5px, -4px) rotate(-4deg) scale(1.07) // .product-foot i → border-radius: 10px; color: #211f27; background: var(--tone) |
| Issue card (Cards mode) `.task-list[data-mode="cards"] .task-row` | workspace.js:172 | issues.css:26 | T | 22px | 0 | 14px, 11px, 10px, clamp(17px, 1.6vw, 22px), 12px | — | border-radius: 27px 17px 27px 17px; transform: translateY(-3px) |
| Calendar event card `.timeline-card` | timeline.js:40 | timeline.css:77 | L | 11px | — | 9px, 11px, 5px, 8px | — | z-index: 6; border-radius: 14px; box-shadow: 0 5px 14px #27345426 |
| Queue card `.queue-card` | timeline.js:129 | timeline.css:215 | L | 15px | — | 9px, 8px, 17px, 10px | — | border-radius: 19px 12px 19px 12px; filter: brightness(1.035) |
| Timeline stat card `.timeline-stat` | timeline.js:113,117,118 | timeline.css:162 | L | 9px 9px 0 0 | 10px 10px 8px | 13px, 10px, 28px, 9px, 12px, 25px | — | none |
| Workspace pulse card `.pulse-card` | workspace.js:136 | overview.css:46 | D | 19px | 13px | 14px | 0 8px 21px #8f73172b | none |
| Focus report card `.focus-report` | workspace.js:154 | overview.css:98, timeline.css:333 | D | 19px | 13px | 12px, 400 42px/.98, 10px | — | background: #ebf9ff; border-radius: 24px |
| Featured project pick `.project-pick` | workspace.js:128 | overview.css:26 | D | 16px | 10px | 14px, 11px | — | background: #f4fbff; border-radius: 21px |
| Landing agenda container `.landing-agenda` | workspace.js:231 | landing.css:30 | H | 24px | 15px | 19px, 11px, clamp(16px, 1.63vw, 22px) | 0 15px 40px #38637823 | none |
| Meeting stage `.meeting-stage` | demo.js:649 | collaboration.css:101 | O (meeting room) | 13px | 14px | 11px | — | none |
| Room participant tile `.room-team > div` | demo.js:650 | collaboration.css:104 | O (meeting room) | 7px | 5px | 10px | — | none |
| Project dialog hero `.project-detail-hero` | demo.js:406 | projects.css:37 | O (project) | 17px | bottom 15px | 12px, 39px, 10px | — | none |
| Drag preview `.drag-preview` | demo.js:928 | timeline.css:325 | L | 12px | 9px | 11px, 10px | 0 10px 26px #0007 | none |

### Rows and list items

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Issue row `.task-row` | workspace.js:174 | issues.css:3 | T | — | 0 13px | 11px | — | background: var(--raised) |
| Issue row body `.task-row-main` | workspace.js:175 | issues.css:6, issues.css:14 | T | — | 13px 0 | inherited | — | none |
| Meeting row `.meeting-row` | suite.js:103 | collaboration.css:73 | G | — | 12px | 12px | — | none |
| Suite list row (notes/chat/mail) `.suite-list-row` | suite.js:48,70,89 | collaboration.css:12 | N C M | 9px | 7px 6px | 13px, 11px | — | background: var(--hover) |
| Chat message `.chat-message` | suite.js:74 | collaboration.css:57 | C | 9px | 8px 4px | 13px, 10px | — | background: var(--raised) |
| Thread reply row `.thread-row` | demo.js:490 | collaboration.css:98 | O (thread) | — | — | 12px, 10px | — | none |
| Quick action row `.quick-link` | workspace.js:153 | overview.css:88 | D | — | 9px 4px | 13px, 11px | — | background: #effaff86; padding-inline: 7px |
| Setting row `.setting-row` | workspace.js:197,204,205 | settings.css:5 | S | — | — | 13px, 11px | — | none |
| Search result `.search-result` | demo.js:225,226,227 | overlays.css:33 | O (search) | 8px | 7px | 13px, 11px | — | background: var(--raised) |
| Record link `.record-link` | suite.js:23,24; demo.js:397,411 | overlays.css:52 | C M, O | 8px | 5px 8px | 12px, 10px | — | background: var(--hover) |
| Detail definition row `.detail-body dl div` | timeline.js:97; demo.js:210,409,441,492 | overlays.css:18 | O (details) | — | bottom 9px | 13px | — | none |
| Table (timeline records) `.timeline-records table, .timeline-records :is(td, th)` | timeline.js:76 | timeline.css:126, timeline.css:128 | L | — | 8px 12px | 12px | — | none |
| Table (data source) `.source-table, .source-table :is(td,th)` | demo.js:418 | overlays.css:64, overlays.css:65 | O (source) | — | 7px 3px | 12px | — | none |
| Event menu item `.event-menu button` | demo.js:243 | timeline.css:285 | L popover | 6px | 4px 5px | 12px | — | background: var(--hover) |

### Buttons and links

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Button base `.button` | workspace.js:36,68,167,212…; suite.js:47,53,58,73…; timeline.js:81,170,191; demo.js:200,214,215,245… | components.css:1 | all | 9px | 8px 12px | 12px | — | border-radius: 13px |
| Primary `.primary` | workspace.js:36,167,230; suite.js:47,58,76,85…; demo.js:200,215,412,474… | components.css:10 | all | — | — | inherited | — | background: var(--accent-hover) |
| Secondary `.secondary` | workspace.js:68,212,216,226; suite.js:53,58,73,75…; timeline.js:81,170,191; demo.js:200,214,215,245… | components.css:7 | all | — | — | inherited | — | background: var(--hover) |
| Icon button `.icon-button` | workspace.js:33,53,55; timeline.js:45,170,194,195…; demo.js:182,246,252; data.js:168 | components.css:1, components.css:7, components.css:12 | all | 9px | 0 | 12px | — | background: var(--hover) |
| Landing CTA override `.landing-copy .button` | workspace.js:230 | landing.css:27 | H | 32px | inline 15px | inherited | — | background: #324751 |
| Landing header button `.landing-header > .button` | workspace.js:224 | landing.css:8 | H | 23px | — | inherited | — | none |
| Week control buttons `.week-controls :is(.button, .icon-button), .week-controls .button, .week-controls .icon-button` | timeline.js:170 | timeline.css:28, timeline.css:29, timeline.css:30 | L | 28px | inline 8px | 10px | — | none |
| Timeline rail button `.timeline-tools .icon-button` | timeline.js:193 | timeline.css:277 | L | 23px | 0 | inherited | — | background: var(--hover) |
| Dock option `.timeline-option` | timeline.js:164,180,182 | timeline.css:143 | L | 7px | 4px 6px | 10px | — | background: #4b4e52 |
| Queue Priority button `.queue-header button` | timeline.js:190 | timeline.css:212 | L | 15px | 2px 6px | 10px | — | background: #fff095; color: #2c210b |
| Meeting strip button `.meeting-strip button` | timeline.js:138 | timeline.css:266, timeline.css:267 | L | 13px | 4px 6px | 9px | — | background: white |
| Meeting title button `.meeting-title` | suite.js:103 | collaboration.css:75 | G | — | 0 | 16px | — | text-decoration: underline |
| Text link `.text-link` | workspace.js:146,148,234; suite.js:105 | components.css:20 | H D G | — | — | 11px | — | .icon → transform: translate(2px, -2px) |
| Morphing arrow action `.morph-action` | timeline.js:12 | timeline.css:251 | L | 50% | — | inherited | — | on .queue-open hover/focus: translate(1px,-1px) rotate(-5deg), radius 10px, filled with tone ink, arrow path straightens |
| Event "more" button `.calendar-event-menu` | timeline.js:45 | timeline.css:108 | L | 5px | — | inherited | — | background: #fffb |
| Drag handle `.drag-handle` | timeline.js:44 | timeline.css:91, timeline.css:101 | L | 8px | 0 | inherited | — | background: #2212331b // .icon → transform: rotate(90deg) |
| Task check `.task-check, .task-check::before` | workspace.js:174 | issues.css:6, issues.css:7, issues.css:8 | T | 8px · 7px | — | inherited | — | .icon → opacity: .6 |
| Card arrow (agenda) `.agenda-arrow` | workspace.js:81 | overview.css:79 | H D | 50% | — | inherited | — | none |
| Card arrow (project foot) `.product-foot i` | suite.js:37 | projects.css:35 | P | 50% | — | inherited | — | none |
| Card arrow (issue card) `.task-list[data-mode="cards"] .task-row-main .row-arrow` | workspace.js:177 | issues.css:47 | T | 50% | — | inherited | — | none |

### Chips, pills, badges, dots

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Agenda type chip `.agenda-type` | workspace.js:74 | overview.css:70 | H D | 16px | 4px 9px | 11px | — | none |
| Issue status pill `.type-pill, .task-list[data-mode="list"] .type-pill` | workspace.js:176 | issues.css:19, issues.css:62 | T | 8px | 4px 7px | 10px | — | none |
| Queue filter pill `.timeline-filter` | timeline.js:143 | timeline.css:202 | L | 14px | 4px 6px | 9px | — | background: #56585c |
| Priority badge `.queue-priority` | timeline.js:131 | timeline.css:230 | L | 11px | 2px 5px | 8px | — | none |
| Progress state pill `.queue-progress > span` | timeline.js:136 | timeline.css:261 | L | 11px | 3px 5px | 8px | — | none |
| Record status `.record-status` | timeline.js:81 | timeline.css:134 | L table | 7px | 3px 6px | inherited | — | none |
| Queue count bubble `.queue-header h2 span` | timeline.js:190 | timeline.css:211 | L | 22px | 0 4px | 11px | — | none |
| Type colour swatch `.dock-colors button` | timeline.js:179 | timeline.css:150 | L | 50% | 0 | inherited | — | transform: scale(1.15); box-shadow: 0 0 0 2px #242426, 0 0 0 3px #d7d7d7 |
| Project dot `.project-dot` | workspace.js:42 | shell.css:46 | all (sidebar) | 50% | — | inherited | — | none |
| Unread dot (bell) `.unread::after` | workspace.js:33; suite.js:95 | shell.css:26 | all | 50% | — | inherited | 0 0 0 2px var(--panel) | none |
| Unread dot (mail) `.mail-unread > span:last-child > strong::before` | suite.js:89 | collaboration.css:67 | M | 50% | — | inherited | — | none |
| Meeting strip `.meeting-strip` | timeline.js:138 | timeline.css:265 | L | 18px | 3px 4px 3px 7px | 9px | — | none |

### Tabs, segments, option groups

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Segmented control `.segments, .segments button` | workspace.js:22,23,124,169…; timeline.js:169,174; demo.js:248 | components.css:13, components.css:14 | D T L A S | 10px · 7px | 3px · 5px 12px | 11px | — | background: var(--hover); color: var(--text) |
| Overview override `.overview-heading .segments, .overview-heading .segments button` | workspace.js:122,246 | overview.css:16, overview.css:17 | D | 25px · 20px | 4px · inline 15px | 12px | — | none |
| Issues override `.shell[data-page="tasks"] .segments, .shell[data-page="tasks"] .segments button` | workspace.js:170; demo.js:531 | issues.css:23, issues.css:24 | T | 23px · 21px | 2px · 5px 14px | inherited | — | none |
| Timeline toolbar override `.timeline-toolbar .segments, .timeline-toolbar .segments button` | timeline.js:167 | timeline.css:23, timeline.css:24 | L | 30px · 24px | 2px · inline 11px | inherited | — | background: #33343a |
| Calendar subbar override `.calendar-subbar-end .segments, .calendar-subbar-end .segments button` | timeline.js:174 | timeline.css:43, timeline.css:44 | L | 25px | 2px · 3px 8px | 10px | — | none |
| Palette options `.palette-options button` | workspace.js:206 | settings.css:20 | S | 9px | 5px 8px | 11px | — | border-color: var(--focus); background: var(--raised) |
| Mail folder buttons `.mail-folders .button[aria-pressed="true"]` | suite.js:87 | collaboration.css:66 | M | — | — | inherited | — | none |
| Product nav `.product-nav a` | workspace.js:225 | landing.css:10 | H | 20px | 8px 12px | 13px | — | background: var(--hover); color: var(--text) |

### Panels and containers

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Panel `.panel` | workspace.js:95,168,203,211…; suite.js:103 | components.css:23 | H T G A S | 14px | — | inherited | — | none |
| Settings panel `.settings-panel, .panel` | workspace.js:203,211,214 | components.css:23, settings.css:2 | S | 14px | 15px | 18px | — | none |
| Chart panel `.chart, .panel` | workspace.js:95 | activity.css:1, components.css:23 | A | 14px | 15px 16px 12px | 16px | — | none |
| Task panel `.task-panel, .shell[data-page="tasks"] .task-panel` | workspace.js:168 | issues.css:1, issues.css:21 | T | — | — | inherited | — | none |
| Split view `.suite-split` | suite.js:46,68,86 | collaboration.css:4 | N C M | 17px | — | inherited | — | none |
| Split sidebar `.suite-list` | suite.js:47,69,87 | collaboration.css:8 | N C M | — | 10px | inherited | — | none |
| Split main `.suite-main` | suite.js:50,72,91 | collaboration.css:21 | N C M | — | clamp(12px, 2vw, 27px) | inherited | — | none |
| Note paper (light island) `.note-paper` | suite.js:50 | collaboration.css:30 | N | — | — | clamp(26px, 4vw, 49px) | — | none |
| Timeline studio frame `.timeline-studio` | timeline.js:165 | timeline.css:3 | L | 21px | — | inherited | 0 26px 56px #25243947, 0 3px 7px #25243924 | none |
| Timeline sheet `.timeline-panel` | timeline.js:166 | timeline.css:10 | L | 13px 13px 0 0 | — | inherited | — | none |
| Calendar dock `.calendar-dock` | timeline.js:177 | timeline.css:139 | L | — | 3px 10px | inherited | — | none |
| Queue column `.timeline-queue` | timeline.js:186 | timeline.css:193 | L | — | 13px 10px 8px | inherited | — | none |
| Tool rail `.timeline-tools` | timeline.js:193 | timeline.css:272 | L | 13px | 10px 0 | inherited | — | none |

### Dialogs, popovers, toast

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Centered dialog `dialog` | demo.js:143,188,209,233… | overlays.css:1 | all | 18px | 17px | inherited | 0 18px 66px #0005 | none |
| Side detail sheet `.detail-dialog` | demo.js:209,405,476,492 | overlays.css:7 | all | — | — | inherited | — | none |
| Dialog header `.dialog-header, .detail-dialog .dialog-header` | demo.js:182 | overlays.css:8, overlays.css:13 | all | 12px | 15px | 26px | — | none |
| Dialog footer `.dialog-footer` | demo.js:200,213,412,476… | overlays.css:23 | all | — | — | inherited | — | none |
| Popover (event, chart, plan, profile, settings, notifications) `.popover` | workspace.js:33,46,102; timeline.js:45,119,164,196; demo.js:266,579,626,631… | overlays.css:37 | all | 12px | 13px | 13px, 12px | 0 9px 26px #0004 | none |
| Toast `#toast` | demo.js:89 | overlays.css:49 | all | 11px | 9px 12px | 12px | 0 9px 26px #0004 | none |
| Nav scrim `.nav-scrim` | workspace.js:265 | shell.css:60 | phone | — | — | inherited | — | none |

### Form controls

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Text input / select / textarea `select, input:not([type="checkbox"]), textarea` | workspace.js:171,197,212; suite.js:52,54,56,57…; timeline.js:173; demo.js:190,191,192,193… | base.css:5, base.css:8, base.css:16 | T N C M S O | 8px | 8px 10px | 13px | — | none |
| Note title input `.note-paper input.note-title` | suite.js:54 | collaboration.css:37 | N | 0 | 2px 0 9px | clamp(26px, 4vw, 49px) | — | none |
| Note block textarea `.note-block textarea` | suite.js:55 | collaboration.css:43 | N | 6px | 6px | 15px | — | background: #f0ecea |
| Timeline search `.timeline-search input[type="search"]` | timeline.js:173 | timeline.css:39 | L | — | 5px 4px | 12px | — | none |
| Search dialog field `.search-field` | demo.js:234,372 | overlays.css:30 | O | — | — | inherited | — | none |
| Toggle switch `.switch` | workspace.js:197 | settings.css:9 | S | 20px | — | inherited | — | none |
| Checklist fieldset `.detail-checklist` | demo.js:212 | overlays.css:77 | O | 10px | 7px 10px | 13px | — | none |
| Form error `.form-error` | demo.js:199 | overlays.css:28 | O (task form) | — | — | 12px | — | none |

### Avatars

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| User avatar (initials) `.avatar` | workspace.js:18,46,123 | shell.css:58 | all | 50% | — | 11px | — | none |
| Greeting avatar `.greeting .avatar` | workspace.js:123,246 | overview.css:6 | D | 50% | — | 15px | — | none |
| Person chip (portrait) `.person-chip` | suite.js:4,15,74,89; demo.js:8,490,650 | components.css:38, components.css:40 | P C M G O | 50% | — | 9px | — | none |
| Queue team mini avatar `.queue-team i` | timeline.js:34 | timeline.css:236 | L | 50% | — | 700 6px/1 | — | none |
| Calendar card mini avatar `.calendar-card-footer .queue-team i` | timeline.js:42 | timeline.css:118 | L | — | — | 5px | — | none |

### Icon containers

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Metric icon `.metric-icon` | workspace.js:87,238 | components.css:28 | H A | 9px | — | inherited | — | none |
| Empty icon `.empty-icon` | workspace.js:68 | components.css:34 | D T | 12px | — | inherited | — | none |
| Agenda icon `.agenda-icon` | workspace.js:74 | overview.css:69 | H D | 9px | — | inherited | — | none |
| Project emblem (pick) `.project-emblem` | workspace.js:129 | overview.css:36 | D | 12px | — | inherited | — | none |
| Product emblem `.product-emblem` | suite.js:33 | projects.css:9 | P | 50% | — | inherited | — | none |
| Quick icon `.quick-icon` | workspace.js:153 | overview.css:94 | D | 50% | — | inherited | — | none |
| Landing agenda icon `.landing-agenda-icon` | workspace.js:232 | landing.css:36 | H | 11px | — | inherited | — | none |
| Meeting symbol `.meeting-symbol` | suite.js:103 | collaboration.css:74 | G | 11px | — | inherited | — | none |
| Toast check `.toast-check` | demo.js:89 | overlays.css:50 | all | 50% | — | inherited | — | none |

### Charts and data marks

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Activity bar chart `.chart-day, .chart-day i` | workspace.js:102 | activity.css:14, activity.css:16 | A | 8px · 4px 4px 2px 2px | 0 2px | 9px | — | i → filter: brightness(1.22); transform: scaleX(1.14) |
| Chart legend swatch `.chart-legend i` | workspace.js:98 | activity.css:7 | A | 2px | — | inherited | — | none |
| Mini chart `.mini-chart i::before, .mini-chart i::after` | workspace.js:157 | overview.css:110, overview.css:111, overview.css:112 | D | 3px | — | inherited | — | none |
| Completion gauge `.completion-gauge` | timeline.js:114 | timeline.css:166 | L | — | — | 28px, 9px | — | none |
| Mix ring `.mix-ring, .mix-ring span` | timeline.js:96 | timeline.css:178, timeline.css:179 | L | 50% | — | 25px, 9px | — | none |
| Daily plan bar `.daily-plan-bar, .daily-plan-bar i` | timeline.js:119 | timeline.css:188, timeline.css:189 | L | 5px 5px 2px 2px · inherit | — | inherited | — | none |
| Queue progress bar `.queue-progress > i` | timeline.js:136 | timeline.css:262 | L | 2px | — | inherited | — | none |
| Focus score numeral `.focus-score` | workspace.js:131 | overview.css:37, timeline.css:332 | D | — | 25px 0 19px | clamp(64px, 7.6vw, 125px), .64em, 12px | — | .focus-caption → text-decoration: underline; text-underline-offset: 3px |

### Empty and loading states

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Empty state (icon + title + copy + button) `.empty-state` | workspace.js:67,68,147,179 | components.css:33 | D T | — | 32px 15px | 16px, 12px | — | none |
| Suite empty `.suite-empty` | suite.js:96,104 | collaboration.css:26 | M G | — | 20px 5px | 19px, 13px | — | none |
| Timeline empty `.timeline-empty` | timeline.js:77 | timeline.css:136 | L | — | 28px 14px | 12px | — | none |
| Queue empty `.queue-empty` | timeline.js:191 | timeline.css:269 | L | — | 13px 4px | 12px | — | none |
| Search empty `.search-empty` | demo.js:228 | overlays.css:36 | O | — | 6px | 12px | — | none |
| Source caption (also used as empty) `.detail-body .source-caption` | demo.js:397,431,438,441… | overlays.css:62 | O | — | 7px 0 | inherited | — | none |
| Skeleton `.skeleton` | workspace.js:246,248,249,250 | motion.css:4 | D only | 10px | — | inherited | — | none |
| Load track `.load-track` | workspace.js:267 | motion.css:15 | D only | — | — | inherited | — | none |

### Navigation and page chrome

| Component (selector) | Markup | CSS | Screens | Radius | Padding | Font sizes (incl. children) | Shadow | Hover |
|---|---|---|---|---|---|---|---|---|
| Sidebar `.sidebar` | workspace.js:32 | shell.css:13 | all workspace | — | 18px 12px 12px | inherited | — | none |
| Side link `.side-link` | workspace.js:31,35,42 | shell.css:36 | all workspace | 8px | 0 9px | 13px | — | background: var(--raised); color: var(--text); border-radius: 11px |
| Sidebar profile button `.profile` | workspace.js:46 | shell.css:49 | all workspace | — | 10px 6px 2px | 12px, 10px | — | strong → color: var(--lavender) |
| Brand lockup `.brand` | workspace.js:26,33,224 | shell.css:18 | all | — | — | 700 28px/.9 | — | none |
| Mobile top bar `.workspace-mobile-bar` | workspace.js:52 | shell.css:60 | ≤860px | — | — | inherited | — | none |
| Landing header `.landing-header` | workspace.js:224 | landing.css:2 | H | — | 0 var(--gutter) | inherited | — | none |
| Page heading `.page-heading` | workspace.js:167,187,201; suite.js:29,45,67,85… | shell.css:61 | P T N C M G A S | — | — | clamp(31px, 3.45vw, 52px) | — | none |
| Eyebrow `.eyebrow` | workspace.js:64,123; timeline.js:168; demo.js:182 | shell.css:63 | most | — | — | 10px | — | none |
| Overview greeting header `.overview-heading` | workspace.js:122,246 | overview.css:4 | D | — | bottom 21px | 12px | — | none |
| Section header `.section-header` | workspace.js:146,151 | components.css:18 | D | — | — | 20px | — | none |
| Timeline toolbar `.timeline-toolbar` | timeline.js:167 | timeline.css:17 | L | — | 12px 15px 5px | 9px, clamp(23px, 2.6vw, 39px) | — | none |
| Issue toolbar `.task-toolbar` | workspace.js:169 | issues.css:2 | T | — | 14px | inherited | — | none |
| Split list head `.suite-list-head` | suite.js:47,69,87 | collaboration.css:9 | N C M | — | 5px 2px 10px | 14px | — | none |
| Split detail head `.suite-detail-head` | suite.js:73,91 | collaboration.css:22 | C M | — | bottom 12px | clamp(18px, 2.1vw, 27px), 12px | — | none |

## 3. Families: what differs, and whether it means anything

There are **12 families**. "Meaningful" differences are ones a user can read; "drift" ones are not (this split is **inferred**).

### F1. Content cards (agenda, metric, feature tile, project, issue card, calendar event, queue card, stat, pulse, report, pick)
- **Drift:** resting radius is 9, 11, 14, 15, 16, 19, 20, 22 or 26px. Six different hover gestures: lift with tilt (agenda), lift with rounder corners (metric, project), asymmetric "leaf" corners (issue card `27px 17px`, queue card `19px 12px`, agenda `23px 14px`), corners only (pick, feature, report, calendar event), brightness (queue), none (stat, pulse). Padding 9 to 17px in many combinations. Title size 14 to 32px with letter-spacing from -.035em to -.065em.
- **Drift:** the same task is drawn four ways (agenda card, issue card, calendar event, queue card) with different metadata order, date format position, team avatars (31px, 18px, 14px) and arrow style.
- **Meaningful:** type or project tone as background; a calendar event's height encodes duration; the project card's artwork and progress foot; completed state (opacity .68).

### F2. Type and status colour (cross-cutting, the largest semantic problem)
Observed, three systems colour the same task type:
1. `types` → `.yellow/.peach/.mint/.lilac` (`data.js`, `tokens.css:107-110`): agenda cards, dock swatches, filter pills, work-mix ring.
2. `calendarTones` by **task id** → `.calendar-yellow/blue/violet/pink/green` (`timeline.js:9`, `timeline.css:80-84`).
3. `.queue-<type>` overrides (`timeline.css:204-208`), which beat the type class on the same element.

Result, visible in `baseline-timeline-desktop.png`: "Weekly team sync" (a meeting) is yellow in the calendar and violet in the queue; "Prototype walkthrough" (also a meeting) is blue in the calendar; the dock swatch for Meeting is yellow. `DESIGN.md:11` says the wider calendar set is intentional, but the dock swatches then work as a legend that does not match the cards. New tasks have no calendar tone and fall back to the type tone.

### F3. List rows (issue, meeting, suite list, chat message, quick link, setting, search result, record link, detail row, tables, event menu)
- **Drift:** radius 0, 6, 8 or 9px; min-height 30, 33, 34, 37, 39, 57, 65 or 66px; hover background is `--raised`, `--hover` or a hard-coded tint; title 12 to 16px; subtitle 10 or 11px. Meeting rows are separate bordered cards while issue rows are a divided list with square outer corners.
- **Meaningful:** leading slot (check, icon, avatar, `#`), trailing actions, selected state (`aria-current`), unread dot.

### F4. Buttons
- **Drift:** base radius 9px, but 28px (week controls), 23px (timeline rail, landing header), 32px (landing CTA), 50% (sidebar bell, dock swatch), 15px (queue Priority), 13px (meeting strip), 7px (dock option). Heights 26, 27, 28, 29, 30, 32, 35, 37, 44px. Icon button is 37px, 35, 32, 29, 28, 27 or 19x16px by context. `.button:hover` changes the radius to 13px, so pill-shaped overrides are affected differently from the rest.
- **Meaningful:** primary, secondary, ghost, icon-only, pressed (`aria-pressed`).

### F5. Chips, pills, badges
- **Drift:** radius 7, 8, 11, 14, 16, 22px; font 8, 9, 10, 11px; padding `4px 7px`, `4px 9px`, `4px 6px`, `3px 5px`, `2px 5px`, `3px 6px`.
- **Meaningful:** category (tone), status (neutral or current), filter (interactive), count.

### F6. Segmented controls and option groups
One base component plus four context overrides (track radius 10, 23, 25, 30px; button radius 7, 20, 21, 24, 25px; button height 24, 29, 30, 34px; selected style violet, near-black, white-on-black, or pale lilac). Palette options, mail folders and queue filter pills are three further single-select groups built separately. **Drift**, except that a compact size is justified.

### F7. Panels and containers
Radius 13, 14, 17, 18, 19, 21, 24px. Padding 10, 13, 15px and `15px 16px 12px`. **Meaningful:** split view, note paper (light writing surface), timeline frame (its own dark-framed theme).

### F8. Overlays (dialog, side sheet, popover, toast, drag preview, event menu)
Radius 18 (dialog), 19 (phone sheet), 12 (popover), 11 (toast), 12 (drag preview). Five shadow recipes. Entry is animated two ways: JS (240ms / 330ms, `demo.js:143-166`) and CSS `pop-in` 180ms. Popover has a role of `region`. Overlays have no exit animation. **Meaningful:** modal centred, modal side sheet, anchored non-modal, transient.

### F9. Avatars and icon containers
Avatar sizes 14, 18, 31, 34, 40, 53px across three implementations (`.avatar`, `.person-chip`, `.queue-team i`); the signed-in user is pink in the sidebar and navy on the dashboard, and never uses a portrait although `AM` has one. Icon containers: nine classes, 23 to 42px, radius 8, 9, 11, 12px or 50%. **Drift.** The sprite rules are written twice.

### F10. Empty and loading states
Six empty treatments (full `.empty-state`, `.suite-empty`, `.timeline-empty`, `.queue-empty`, `.search-empty`, plain paragraph) with differing structure and action. Skeletons exist **only for the dashboard**, on a simulated 420ms or 850ms delay (`demo.js`, `enterRoute`). `navigate` passes the load flag to every route but `enterRoute` honours it only for the dashboard (`state.loading = route === 'dashboard' && load`), so other tabs render at once.

### F11. Data marks
Four bar or progress styles (activity bars, mini chart, daily plan, queue stripes), two radial charts (gauge, ring). Bar radius 2, 3, 4px or 5px. Activity uses `--chart-focus/--chart-collaboration`; the timeline and mini chart use hard-coded colours, so they ignore the palette setting.

### F12. Navigation and page chrome
Three header systems: page heading (eyebrow + h1 up to 52px), dashboard greeting (serif up to 80px), timeline toolbar (h1 up to 39px). Primary action placement varies: header right on Issues, Mail, Meetings; inside the list head on Notes; none on Projects; the sidebar always shows "New issue" as a second primary button (`baseline-tasks-desktop.png`).

## 4. Interaction as built (observed in source)
- **Click:** one delegated handler (`demo.js:682-720`) keyed on `data-route`, `data-action`, `data-popover`, `data-task`, `data-project-detail`, `data-record-detail`, `data-metric`. Most state changes replace the whole `#app` innerHTML (`render`, `demo.js:58`), so CSS transitions on changed controls (for example the switch thumb or segment fill) cannot play after a click (**inferred** from the re-render).
- **Right click:** no `contextmenu` handler. The browser menu appears.
- **Keyboard:** Ctrl/Cmd+K search, Escape, arrows in search results and on drag handles.
- **Scroll:** native; inner scrollers on timeline, queue and chat log. Popovers reposition on scroll. No scroll-driven effects.
- **Pointer:** drag to reschedule with a 6px threshold.
- **Motion tokens:** `--fast` 150ms, `--medium` 220ms, `--scene` 280ms, one curve; plus literal 180, 240, 320, 330, 800ms and 1.15s.

## 5. Proposed merge map (**inferred**, a proposal)

| Old | Generic component + variant |
|---|---|
| `.button`, `.landing-copy .button`, `.week-controls .button`, `.timeline-option`, `.queue-header button`, `.meeting-strip button` | `Button` variant primary / secondary / ghost / inverse; size sm / md / lg; shape default / pill |
| `.icon-button`, `.timeline-tools .icon-button`, `.calendar-event-menu`, `.task-check` (shell only) | `IconButton` size xs / sm / md; variant outline / ghost |
| `.text-link` | `Button` variant link |
| `.agenda-arrow`, `.product-foot i`, `.row-arrow`, `.morph-action`, `.quick-link` chevron | `CardAction` (one morphing arrow) |
| `.segments` + 4 overrides, `.palette-options`, `.mail-folders .button`, `.product-nav a` (style only) | `SegmentedControl` size sm / md; tone default / inverse |
| `.timeline-filter`, `.dock-colors button` | `FilterChip` (keep one; drop the duplicate filter) |
| `.agenda-type`, `.type-pill`, `.queue-priority`, `.record-status`, `.queue-progress > span`, count bubble | `Badge` variant tone / neutral / count; size sm / md |
| `.project-dot`, `.unread::after`, `.mail-unread` dot, `.record-title i` | `Dot` |
| `.agenda-card`, `.queue-card`, `.task-list[data-mode=cards] .task-row`, `.timeline-card` | `TaskCard` variant agenda / queue / tile / event, sharing header, title, meta and tone |
| `.project-product`, `.project-detail-hero` | `ProjectCard` variant card / hero |
| `.metric`, `.timeline-stat`, `.pulse-card`, `.focus-report` | `StatCard` variant metric / chart / group |
| `.landing-feature`, `.project-pick` | `LinkCard` |
| `.task-row`, `.meeting-row`, `.suite-list-row`, `.quick-link`, `.search-result`, `.record-link`, `.thread-row`, `.chat-message`, `.event-menu button` | `ListRow` with leading / title / meta / trailing slots; density compact / default |
| `.setting-row`, `.detail-body dl div` | `FieldRow` |
| `.panel`, `.settings-panel`, `.chart`, `.task-panel`, `.suite-split`, `.landing-agenda` | `Panel` variant plain / raised / glass / split |
| `dialog`, `.detail-dialog`, phone sheet | `Dialog` placement center / side / bottom |
| `.popover`, `.event-menu` | `Popover` and `Menu` |
| `#toast`, `.drag-preview` | `Toast`; drag preview becomes `TaskCard` state dragging |
| `select`, `input`, `textarea`, `.timeline-search`, `.search-field` | `Field` variant boxed / bare / search |
| `.avatar`, `.person-chip`, `.queue-team i` | `Avatar` size xs / sm / md / lg + `AvatarStack` |
| nine icon containers | `IconTile` size sm / md / lg; shape square / circle; tone |
| six empty treatments | `EmptyState` size page / inline |
| `.skeleton`, `.sk-*` | `Skeleton` presets per component, not per page |
| `.page-heading`, `.overview-heading`, `.timeline-toolbar`; `.section-header`, `.suite-list-head`, `.suite-detail-head`, `.stat-heading` | `PageHeader` and `SectionHeader` |

Strongest candidates, by duplicated code and visible inconsistency: the task cards with one tone source (F1, F2), `ListRow` (F3), `SegmentedControl` (F6), `Avatar` (F9), `Badge` (F5).

## 6. Value drift

Commands were run in `src/styles` with this helper:

```sh
d(){ grep -ohP "(?<![-\w])($1)\s*:\s*[^;{}]+" *.css | sed -E 's/^[^:]+:\s*//; s/\s+$//' > /tmp/v
     echo "total $(wc -l </tmp/v) distinct $(sort -u /tmp/v | wc -l)"; }
```

| Property | Command | Declarations | Distinct |
|---|---|---|---|
| Radius | `d 'border(-(top\|bottom)-(left\|right))?-radius'` | 139 | 42 |
| Font size (longhand) | `d font-size` (the `font:` shorthand adds 5 more sizes) | 188 | 41 |
| Font weight | `d font-weight` | 61 | 21 |
| Letter spacing | `d letter-spacing` | 35 | 27 |
| Gap | `d 'gap\|row-gap\|column-gap'` | 158 | 25 |
| Padding | `d 'padding(-(top\|bottom\|left\|right\|inline\|block))?'` | 171 | 96 |
| Box shadow | `d box-shadow` | 12 | 11 |
| Breakpoint widths | `grep -ohP '@(media\|container)[^{]*\((max\|min)-width:\s*\K\d+' *.css \| sort -n \| uniq -c` | 27 | 15 (10 media, 7 container, 2 shared) |
| Hex colours, all files | `grep -ohE '#[0-9a-fA-F]{3,8}\b' *.css \| tr A-F a-f \| sort -u \| wc -l` | 360 | 320 |
| Hex colours outside `tokens.css` | same, over `$(ls *.css \| grep -v tokens)` | 272 | 234 |

Most used radii: 50% (23), 8px (14), 9 / 11 / 12px (7 each), 20px (6). Most used font sizes: 10px (37), 12px (33), 11px (25), 9px (20), 13px (19); 8px appears 4 times, and 5px and 6px are used for avatar initials. Breakpoints: 360, 365, 455, 520, 530, 540, 560, 680, 760, 850, 860, 880, 925, 940, 1140px. `timeline.css` alone holds 163 of the hex literals. `rgb()`/`hsl()` are never used. There is no spacing, radius or type-size token in `tokens.css`.

## 7. Visual defects

### Confirmed

1. **Project artwork is not positioned, and is distorted** (`projects.css:21-25`). The base rule is `.project-people .project-object`, but the `<img>` is a direct child of the card (`suite.js:36`), never inside `.project-people`. Measured: `position: static`, `filter: none`, no transition. So it loses absolute placement, `width: min(54%, 270px)`, `height:auto`, `object-fit`, the shadow and the hover easing. The HTML attributes `width="360" height="290"` take over:
   - 1440px: 360x290 in a 367px card; all three source ratios (1.03, 1.31, 0.92) are forced to 1.24 (`baseline-projects-desktop.png`).
   - 1024px: 360px image in a 246px card, cropped on the right (`baseline-projects-1024.png`).
   - 390px: 169x290, visibly squashed (`baseline-projects-phone.png`), because `projects.css:53` shrinks only the width.
   - Dialog: 172x290, squashed, stacked above the summary rather than bottom right, since `projects.css:42` sets `right`/`bottom` on a static element (`baseline-project-detail-desktop.png`).
   - **Inferred:** the hover transform at `projects.css:26` is unscoped, so it still applies but snaps with no transition. The fix is to scope the base rule to `.project-object`.
2. **Activity axis labels drift off the gridlines** (`activity.css:10`). Label centres vs lines: 414/414, 542/544, 669/674, 797/803, 924/933 (measured); error grows to 9px at 0h (`baseline-activity-desktop.png`).
3. **Task type changes colour between calendar, queue and legend** (F2, `baseline-timeline-desktop.png`).
4. **Work mix ring label overflows its hole on phone:** ring 58px, hole 37px, "tasks" runs onto the coloured band (`baseline-timeline-phone.png`).
5. **Settings right column has an uneven gap:** 50px between Profile and Loading states against a 14px grid gap, caused by `grid-row: span 2` (`settings.css:3`) (`baseline-settings-desktop.png`).
6. **Settings rows have no vertical padding:** the "Interface motion" text touches both dividers (`baseline-settings-desktop.png`).
7. **Issues list has square corners** while every other surface is rounded, because `issues.css:21` removes the panel border and background (`baseline-tasks-desktop.png`).
8. **Dashboard phone: "Quick actions" heading sits on the grass artwork** at the fold, low contrast (`baseline-dashboard-phone.png`). The hills are `position: fixed` behind content.
9. **Dark dialogs over the light dashboard:** task form and detail sheet do not inherit `daylight-palette` (`baseline-task-detail-desktop.png`, `baseline-task-form-desktop.png`). Whether intended is a design call; it is inconsistent chrome.

### Observed, may be intentional
- The second agenda card is permanently rotated -1.35deg (`overview.css`, `.agenda-card:nth-child(2)`), reading as misaligned (`baseline-home-desktop.png`, `baseline-dashboard-desktop.png`, both phone versions).
- Very tight display tracking: "80%" digits touch and the serif headlines crowd (`baseline-dashboard-desktop.png`, `baseline-home-desktop.png`).
- 8 to 10px text throughout the timeline, hard to read, especially checklist step counts and queue metadata (`baseline-timeline-desktop.png`, `-phone.png`).
- Note blocks each show a browser resize handle, five stacked down the page (`baseline-notes-desktop.png`).
- Two primary yellow buttons for the same kind of action (`baseline-tasks-desktop.png`).
- Calendar is clipped at about 5 PM above the dock (inner scroll), and the stats run to the frame's bottom edge (`baseline-timeline-desktop.png`).

### No defect seen
Chat, Mail and Meetings desktop render without overlap. No page scrolls horizontally at 390px.

### Code defects found on the way (not necessarily visible)
- `components.css:38` sets `.person-chip` to 22px; `components.css:40` immediately overrides it to 31px.
- `timeline.css:332-337` redeclares dashboard styles (`.focus-score`, `.focus-report`, `.pulse-metrics button`). The later `.pulse-metrics button:hover { #fff5ba80 }` overrides the palette-aware hover in `overview.css`, so Orchid and Lagoon get a yellow hover (from cascade order; not viewed).
- `focus-landscape.webp` is shipped and unused.
