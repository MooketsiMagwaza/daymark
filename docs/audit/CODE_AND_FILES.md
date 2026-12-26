# Daymark: code and file organisation

Written 2026-12-26 from the frozen baseline snapshot (version 0.2.1). Line numbers refer to that snapshot and will drift as the live tree changes. Findings come from reading the source; nothing was run in a browser.

## Recommendation

**Stay on Astro static output and vanilla JS. Do not adopt a UI framework now.** The app is about 1,850 lines of script, has one runtime dependency, and its built script is about 26 KB gzipped. The problems below come from missing boundaries (no store, one whole-app render, one very large controller), and a framework would not fix those by itself. Add the boundaries, add `// @ts-check` with JSDoc types, and add tests.

Reconsider (Preact with signals is the obvious candidate) if either of these happens after step 6 below: region rendering still needs hand-written focus, scroll or draft restoration; or a real backend brings live updates to several regions at once.

## Module map

| File | Lines / bytes | Responsibility today |
| --- | --- | --- |
| `src/pages/[...page].astro` | 48 / 2.1 KB | All 12 static routes; document shell |
| `src/scripts/demo.js` | 1016 / 53 KB | Boot, storage, router, render, theme, toast, dialog, popover, forms, search, drilldowns, every action, every mutation, drag and drop, keyboard |
| `src/scripts/workspace.js` | 275 / 21 KB | `createViews`: sidebar, overview, issues, activity, settings, landing, skeleton, page dispatch |
| `src/scripts/timeline.js` | 201 / 16.5 KB | Timeline views and the schedule query (`timelineRecords`) |
| `src/scripts/suite.js` | 109 / 11 KB | Projects, notes, chat, mail, meetings views; `projectStats` |
| `src/scripts/data.js` | 180 / 10.5 KB | Icons, types, projects, issue seed, defaults, activity fixture, initial state, date/time and escaping helpers |
| `src/scripts/suite-data.js` | 61 / 4.4 KB | Channels, note/message/mail seed, project profiles, issue stage and key |
| `src/styles/` (16 files) | ~85 KB | Tokens, base, components, one file per area; `timeline.css` is 25 KB, almost 30% of the total |
| `public/assets/` | 288 KB on disk | Brand mark, landscape art, project cutouts, portrait sheet |

## Dependency direction

```
[...page].astro -> workspace.js, styles
demo.js      -> workspace.js, suite.js, timeline.js, data.js, suite-data.js
workspace.js -> timeline.js, suite.js, data.js, suite-data.js
suite.js     -> data.js, suite-data.js
timeline.js  -> data.js
data.js      -> suite-data.js
```

There are no cycles. The weak point is what sits where: `data.js` mixes fixtures, UI (icons, `iconButton`) and domain helpers, and domain queries live inside view files that the controller imports back (`demo.js:9-10`).

## What is good

- Views are string functions of `state`, and the same code prerenders at build time and renders in the browser (`[...page].astro:24`).
- Real URLs, real links, modified clicks left alone, back and forward handled (`demo.js:136-141`, `696`).
- User text is consistently passed through `safe()` (`data.js:137-139`).
- Native `<dialog>`, focus return (`demo.js:169-179`), skip link, live region, `inert` behind the mobile nav (`workspace.js:266`).
- Reduced motion is respected (`demo.js:46-48`). Drag has a keyboard equivalent (`demo.js:871-884`).
- Popover placement handles the visual viewport and scroll containers (`demo.js:273-312`).
- Metrics drill down to the records behind them (`demo.js:422-477`).
- Tokens and palettes are separated from component CSS; exact dependency pin and lockfile.

## Problems

Severity: **H** fix before building further, **M** fix during restructuring, **L** tidy.

### Rendering and speed

| Sev | Where | Problem |
| --- | --- | --- |
| H | `demo.js:58-81` | Every change replaces `app.innerHTML`, sidebar included. Scroll is restored for only two named containers. Unsubmitted input (chat composer, display name) is lost if anything re-renders. |
| H | `demo.js:63`, `73-77` | Focus is restored by finding an element with identical `outerHTML`. If the control's markup changed (pressed state, count, label), focus falls to `body`. Many call sites patch this by hand. |
| H | `demo.js:729-737` | Timeline search re-renders the whole app on every keystroke, then re-focuses and re-sets the selection. This breaks IME composition. |
| M | `demo.js:95`, `129-134`; `data.js:94` | The overview shows a 420 ms skeleton by default although its data is already in memory. This contradicts "every tab has to answer instantly". |
| M | `[...page].astro:28-41`, `tokens.css:2` | No pre-paint theme script. Static HTML is dark, so light-theme users see a flash before `render()` (`demo.js:1016`). |

### State and data

| Sev | Where | Problem |
| --- | --- | --- |
| H | `demo.js:20-23`; `data.js:113-120`; `suite-data.js:45-50` | Stored JSON is not validated. Unparseable data is silently replaced by the seed and overwritten on the next save. A parseable but wrong record (unknown `type`) makes `types[task.type].tone` throw (`workspace.js:72`, `timeline.js:38`), and there is no reset control to recover. |
| H | `demo.js:35-39` | Save failures (quota, blocked storage) are swallowed, so the user believes edits were saved. |
| H | `demo.js:35-39`, `737` | The whole state is serialised on every note keystroke. No multi-tab handling: the last tab to write erases the other's edits. |
| H | `demo.js:123`, `340`, `355`, `500-504`, `538`, `564`, `636`, `751`, `779`, `798`, `829-832`, `899-900` | Records are mutated directly all over the controller, each site responsible for remembering `persist()` and `render()`. |
| H | `data.js:47-51` and `suite-data.js:39-43` | Projects are defined twice (colour and team in one, key, tone, owner, art in the other) and the colours disagree for Studio Launch (`lilac` vs `yellow`). |
| H | `data.js:53-60`; `suite.js:9`; `demo.js:403-406`, `647`; `suite-data.js:58` | Project **name** is the foreign key from issues and notes. A rename orphans everything. |
| M | `data.js:48-50`; `demo.js:646`, `781`; `suite-data.js:27-36` | People are initials and name strings; no member entity. Renaming yourself does not update earlier messages. |
| M | `suite-data.js:57-61` | Issue keys come from a hardcoded id list or a slice of the UUID, and the prefix changes when the project changes. |
| M | `suite-data.js:27-36`; `demo.js:392-394` | Times are display strings ("9:14 AM", "Fri"), so records cannot be sorted or dated. |
| M | `data.js:95`; `demo.js:430-431`, `473`; `workspace.js:123`, `232` | The demo is pinned to May 2025, with date labels written into copy. |
| L | `timeline.js:9`, `129`; `workspace.js:128` | Styling and content keyed to particular seed records (`calendarTones`, `task.id === 'audit'`, hardcoded featured project). |

### Size and structure

| Sev | Where | Problem |
| --- | --- | --- |
| H | `demo.js:521-676` | `handleAction` is one switch of about 155 lines covering every feature. |
| M | `demo.js:765-839`, `682-720`, `422-477` | Submit handler (75 lines, five forms), click handler with seven overlapping `data-*` dispatch paths, and `openMetric` with nested string-key branching. |
| M | `workspace.js:9-270`, `suite.js:27-109` | Views are closures inside factories, so they cannot be imported or tested one by one. |
| M | e.g. `timeline.js:119` (656 chars), `demo.js:210` (530), `workspace.js:238` (496) | Very long template lines make diffs and review hard. |
| L | 16 stylesheets | 183 lines outside `tokens.css` contain hex colours. The design-system work should own this. |

### Accessibility and escaping

| Sev | Where | Problem |
| --- | --- | --- |
| M | `suite.js:55` | `block.type` from storage goes into a `class` attribute unescaped. Today only the same user can plant it; with import or a backend it becomes XSS. |
| M | `workspace.js:79`, `demo.js:649` | `task.duration` from storage is interpolated unescaped. Validate on load and escape. |
| L | `data.js:168-169`; `demo.js:190`, `410-413`; `workspace.js:42` | Escaping is the caller's job. Static values are safe now but stop being static once projects are editable. |
| M | `demo.js:58-81` | The focus loss above is an accessibility failure for keyboard and screen-reader users. |
| L | `demo.js:87-93` | Toasts vanish after 2.9 s and carry no undo. |

Contrast and screen-reader behaviour were not tested.

### Tooling

| Sev | Where | Problem |
| --- | --- | --- |
| H | `package.json:6-10` | No tests, lint, type check or format script. A restructure has no safety net. |
| M | `[...page].astro:6-7` | `/` and `/home/` are duplicate pages; there is no 404 page. |

## Target tree

```
src/
  pages/            [...page].astro, 404.astro
  app/              boot.js  router.js  render.js  actions.js   (name -> handler registry)
  data/             repository.js  store.js  validate.js
                    adapters/local-storage.js  adapters/memory.js
                    migrations/v1-to-v2.js
                    seed/  index.js  members.js  projects.js  issues.js  ...
  domain/           dates.js  issues.js  schedule.js  metrics.js  search.js   (pure, no DOM)
  ui/               html.js (auto-escaping tag)  icons.js
                    components/  button.js  card.js  row.js  segments.js  empty.js
                    overlays/    dialog.js  popover.js  toast.js
  features/         overview/ projects/ issues/ timeline/ notes/ chat/
                    mail/ meetings/ activity/ settings/ landing/
                      view.js  actions.js  (timeline also: drag.js)
  styles/           tokens.css base.css components.css shell.css features/*.css
tests/              unit/  e2e/
```

Direction rule: `features -> ui, domain, data`; `ui` and `domain` import nothing from `features`; `data` imports only `domain`; only `app` imports every feature.

## Migration path

Each step ships on its own and leaves the app working.

1. **Safety net.** Add Playwright smoke tests (every route renders with no console error; create, edit, drag, note, chat, mail, theme) and Vitest for date and metric helpers. *Check: `npm test` passes on unchanged behaviour.*
2. **Cheap fixes.** Inline theme script, default the fake skeleton off, escape the two attributes, validate on load with a visible reset. *Check: corrupt the stored key, the app still opens.*
3. **Extract pure code** into `domain/`, `ui/icons.js` and `ui/html.js`. Moves only. *Check: rendered HTML per route is identical.*
4. **One project and member source**, referenced by id. *Check: rename a project in the seed; all counts and links hold.*
5. **Repository** (see `../architecture/DEMO_DATABASE.md`); every mutation goes through it. *Check: no `localStorage` or record assignment outside `data/`.*
6. **Region rendering.** Shell renders once; a route change replaces only `<main>`; store changes replace only the affected region, keyed by `data-region`. *Check: typing in search or chat keeps focus and caret with no manual restore; the sidebar node survives navigation.*
7. **Split `demo.js`** feature by feature, one commit each, using the action registry. Timeline drag last. *Check: `demo.js` gone, no file over 300 lines.*
8. **Add ESLint, `checkJs` and CI** running lint, types, tests and build.

Use `git mv` for pure moves, and do not mix a move with a behaviour change.
