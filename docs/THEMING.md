# CSS and theming

Astro imports [the stylesheet entry point](../src/styles/index.css) once from the static route. Vite bundles the imported styles. Each screen owns its visual layout and responsive selectors.

| Module | Responsibility |
| --- | --- |
| `tokens.css` | Shared color, spacing, layer, and motion variables. Color modes, accent palettes, and task category tones. |
| `base.css` | Element defaults, form controls, focus indicator, and skip link. |
| `components.css` | Buttons, segments, metrics, panels, avatars, and empty states. |
| `shell.css` | Workspace sidebar, mobile menu bar and drawer, page headings, and viewport padding. |
| `daylight.css` | Shared sky, grass, and animated wind scene used by the overview and product home. |
| `overview.css` | Workspace agenda, focus totals, and overview skeleton geometry. |
| `landing.css` | Product home hero, navigation, and feature links. |
| `issues.css` | Issue list, card deck, status controls, and compact rows. |
| `projects.css` | Illustrated project cards, progress rails, and project details. |
| `timeline.css` | Calendar, split-pane scrolling, queue, activity panels, utility rail, and drag preview. |
| `activity.css` | Activity chart, legend, scales, and responsive plot height. |
| `collaboration.css` | Notes, chat threads, inbox and outbox, meeting list, and demo room controls. |
| `settings.css` | Appearance and profile controls, switches, and palette previews. |
| `overlays.css` | Dialogs, detail sheets, popovers, search, source records, and toasts. |
| `motion.css` | Scene and loader keyframes and reduced-motion overrides. |

## Color mode and accent palette

Settings stores the two choices independently. The runtime resolves the color mode to `light` or `dark` on the root `data-theme` attribute. With **System**, it reads `prefers-color-scheme` and updates when the preference changes. The root `data-palette` selects **Daymark**, **Orchid**, or **Lagoon**.

Color mode sets `--bg`, `--sidebar`, `--panel`, `--raised`, `--hover`, `--text`, `--muted`, `--line`, and `--focus`. Accent palettes set the primary button pair and hover and border colors, the overview pulse colors, the chart series, and the timeline tool-rail colors. Preset previews use the same palette tokens as the workspace.

The overview, calendar, and notes editor define local surface tokens for their daylight or paper layouts. The dark timeline queue has its own label and focus colors. The `.yellow`, `.peach`, `.mint`, and `.lilac` classes carry category and product colors through cards and details.

## Add or revise a palette

1. Add the palette key and display name to `palettes` in [the workspace data module](../src/scripts/data.js). Settings renders its button from that list.
2. In [the token module](../src/styles/tokens.css), define a `[data-palette="your-key"]` preset. Set `--accent`, `--accent-ink`, `--accent-hover`, `--accent-border`, both chart colors, the four pulse tokens, and the six tool tokens.
3. Open Settings and check the palette preview. Check primary actions in both color modes, the overview pulse, the activity bars, and the calendar rail. Verify hover and focus on a button, chart bar, and rail action.

For a layout change, start with `--gutter`, `--sidebar-width`, or `--timeline-gutter`. The product header uses `--topbar-height`. The desktop timeline occupies the viewport beside the sidebar and scrolls the date grid and queue independently. When the workspace container is 880 px or narrower, the queue follows the calendar and the time grid gets a bounded height.

To change an interaction duration, update the shared motion token or the interaction timing in the browser runtime. Verify the resulting state with `prefers-reduced-motion` and the workspace motion switch.

The daylight scene anchors to the overview viewport and to the product hero. CSS animates the photo layer and the air trails independently. Turning off artwork hides both. Turning off motion, or selecting a reduced-motion preference at the system level, keeps the grass and removes the movement.
