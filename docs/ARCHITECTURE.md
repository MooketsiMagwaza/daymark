# Architecture

Astro builds static HTML. The same functions render that HTML and every later update in the browser. There is no server and no framework.

## Code map

| File in `src/` | Owns |
| --- | --- |
| `styles/tokens.css` | Every visual value |
| `styles/` base, controls, surfaces, shell, overlays, motion | The components' appearance |
| `styles/` screens, timeline, landing, design | Layout only |
| `scripts/ui.js` | Component functions |
| `scripts/records.js` | Issues and projects drawn with those components |
| `scripts/screens.js`, `timeline.js`, `landing.js` | One function per screen |
| `scripts/workspace.js` | Sidebar, page frame, choice of screen |
| `scripts/templates.js` | Starting points for new screens |
| `scripts/data.js`, `suite-data.js` | Sample records, dates, icons, navigation |
| `scripts/parse.js`, `forms.js` | Loose input, validation |
| `scripts/overlays.js`, `drag.js` | Dialogs, menus, toasts; calendar dragging |
| `scripts/app.js` | State, navigation, actions, saving |
| `pages/[...page].astro` | All product routes |
| `pages/design.astro`, `404.astro` | Design sheet, not found |

Dependencies point one way: `app` → screens → records → `ui` → `data`. `ui.js` never knows about a screen.

## An update

1. A click finds its `data-action` and runs the function of that name in `app.js`.
2. The function changes `state` and pushes the reverse change for Undo.
3. The page is rendered to a string and Idiomorph changes only the parts of the document that differ. Focus, scroll, and the sidebar survive.
4. State is saved to `localStorage`.

## Saved data

Key `daymark.demo.v1`: `tasks`, `suite.notes`, `suite.messages`, `suite.mail`, `preferences`, `notificationsRead`. Damaged records are skipped on load. Other tabs pick up changes. The planned replacement, with versions and migration, is in [architecture/DEMO_DATABASE.md](architecture/DEMO_DATABASE.md).

## Where numbers come from

| Number | Source |
| --- | --- |
| Issue counts, project completion, timeline totals | Active issues, done divided by all |
| Planned time | Sum of issue durations |
| Focus and activity hours | A fixed sample log, separate from the schedule |

Each opens a panel with its records.

## Safety

Text from people goes through `safe()` before it becomes HTML; a test covers issues and projects.

## Checks

| Command | Covers |
| --- | --- |
| `npm run check:design` | Raw values, stray component markup, out-of-date token reference |
| `npm test` | Parsers, contrast, tone consistency, escaping, empty data |
| `npm run test:browser` | The built site in Chromium. Set `CHROMIUM` if it is not at `/usr/bin/chromium` |

`npm run build` runs the design check first. To run `npm run check` before each commit: `git config core.hooksPath .githooks`.

## Known limit

`app.js` is the largest file and mixes state, routing, and forms. Splitting it belongs with the data work, since both touch every action.
