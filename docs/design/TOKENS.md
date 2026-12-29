# Token values

Generated from `src/styles/tokens.css` by `npm run docs:tokens`. Do not edit by hand.

## `:root`

Daymark tokens. Every visual value in the product comes from this file. `npm run check:design` fails if another stylesheet introduces its own.

| Token | Value |
| --- | --- |
| `--font-ui` | `"Figtree Daymark", Figtree, system-ui, -apple-system, "Segoe UI", sans-serif` |
| `--font-code` | `ui-monospace, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace` |
| `--text-2xs` | `11px` |
| `--text-xs` | `12px` |
| `--text-sm` | `13px` |
| `--text-md` | `14px` |
| `--text-lg` | `16px` |
| `--text-xl` | `20px` |
| `--text-2xl` | `28px` |
| `--text-3xl` | `40px` |
| `--text-display` | `clamp(48px, 6vw, 88px)` |
| `--text-greeting` | `clamp(28px, 2.6vw, 38px)` |
| `--text-figure` | `clamp(32px, 3vw, 44px)` |
| `--text-giant` | `clamp(40px, 6.4vw, 104px)` |
| `--text-hero` | `clamp(56px, 12.4vw, 208px)` |
| `--text-band` | `clamp(52px, 9.2vw, 156px)` |
| `--text-piece` | `clamp(14px, 2.6cqw, 22px)` |
| `--text-piece-sm` | `clamp(11px, 1.8cqw, 14px)` |
| `--leading-tight` | `1.1` |
| `--leading-snug` | `1.3` |
| `--leading-body` | `1.5` |
| `--leading-read` | `1.65` |
| `--track-display` | `-.03em` |
| `--track-giant` | `-.045em` |
| `--track-heading` | `-.015em` |
| `--track-caps` | `.08em` |
| `--weight-body` | `400` |
| `--weight-medium` | `500` |
| `--weight-strong` | `600` |
| `--weight-heavy` | `700` |
| `--space-0` | `2px` |
| `--space-1` | `4px` |
| `--space-2` | `8px` |
| `--space-3` | `12px` |
| `--space-4` | `16px` |
| `--space-5` | `20px` |
| `--space-6` | `24px` |
| `--space-8` | `32px` |
| `--space-10` | `40px` |
| `--space-12` | `48px` |
| `--space-16` | `64px` |
| `--space-24` | `96px` |
| `--space-section` | `clamp(88px, 13vw, 200px)` |
| `--space-piece` | `clamp(12px, 2cqw, 20px)` |
| `--space-field` | `clamp(220px, 30vw, 460px)` |
| `--edge` | `max(var(--gutter), calc((100vw - 1360px) / 2))` |
| `--radius-xs` | `4px` |
| `--radius-control` | `8px` |
| `--radius-sm` | `10px` |
| `--radius-md` | `14px` |
| `--radius-lg` | `20px` |
| `--radius-xl` | `24px` |
| `--radius-band` | `clamp(28px, 5vw, 72px)` |
| `--radius-full` | `999px` |
| `--radius-blob` | `46% 54% 52% 48% / 52% 46% 54% 48%` |
| `--radius-frame` | `32px` |
| `--radius-event` | `16px` |
| `--hatch` | `repeating-linear-gradient(-58deg, currentColor 0 2px, transparent 2px 5px)` |
| `--gauge` | `var(--success)` |
| `--state-late` | `#ffc84a` |
| `--state-review` | `#8fdcff` |
| `--inset` | `#17161b` |
| `--inset-text` | `#ffffff` |
| `--inset-muted` | `#b4afc1` |
| `--inset-hover` | `#34323d` |
| `--inset-line` | `#4b4855` |
| `--inset-glass` | `#17161bf2` |
| `--card-paper` | `#ffffff` |
| `--today` | `#f6f2ff` |
| `--faint` | `#878291` |
| `--card-arrow` | `36px` |
| `--next-go` | `104px` |
| `--ring-sm` | `40px` |
| `--ring-md` | `48px` |
| `--ring-lg` | `64px` |
| `--control-sm` | `28px` |
| `--control-md` | `36px` |
| `--control-lg` | `44px` |
| `--control-xl` | `56px` |
| `--row` | `48px` |
| `--row-compact` | `36px` |
| `--day-head` | `64px` |
| `--icon-sm` | `14px` |
| `--icon-md` | `16px` |
| `--icon-lg` | `20px` |
| `--rail-width` | `76px` |
| `--side-width` | `224px` |
| `--topbar-height` | `64px` |
| `--window-gap` | `clamp(8px, 1.4vw, 20px)` |
| `--frame-edge` | `8px` |
| `--frame-top` | `calc(var(--window-gap) + var(--topbar-height))` |
| `--mobilebar-height` | `56px` |
| `--gutter` | `clamp(16px, 1.9vw, 28px)` |
| `--measure` | `68ch` |
| `--panel-width` | `440px` |
| `--dialog-width` | `520px` |
| `--menu-width` | `224px` |
| `--node-width` | `208px` |
| `--node-height` | `96px` |
| `--tree-indent` | `20px` |
| `--backdrop-day` | `#dbf4fc` |
| `--backdrop-dusk` | `#ffe3d3` |
| `--backdrop-night` | `#cfc6ee` |
| `--backdrop-dark` | `#26242e` |
| `--connector` | `#5fb873` |
| `--canvas-dot` | `#d9d9de` |
| `--tilt` | `-3deg` |
| `--paint-paper` | `#f0f0f2` |
| `--paint-dots` | `#cfcfd6` |
| `--paint-ink` | `#17161b` |
| `--paint-grey` | `#85838f` |
| `--paint-silver` | `#dcdbe2` |
| `--paint-white` | `#ffffff` |
| `--paint-lilac` | `#e6d2fd` |
| `--paint-peach` | `#ffd0df` |
| `--paint-yellow` | `#fdeab0` |
| `--paint-mint` | `#c9f6d0` |
| `--paint-sky` | `#c9f0fc` |
| `--paint-violet` | `#7a5fc9` |
| `--paint-rose` | `#dd5f8c` |
| `--paint-amber` | `#f0a92b` |
| `--paint-green` | `#2f9b5c` |
| `--paint-blue` | `#3b7fd9` |
| `--studio-side` | `248px` |
| `--library-side` | `264px` |
| `--page-width` | `720px` |
| `--swatch-size` | `22px` |
| `--text-page` | `38px` |
| `--sky-top` | `#d0ecfc` |
| `--sky` | `#c0e5f9` |
| `--sky-clear` | `#c0e5f900` |
| `--wind` | `#f5fcffb0` |
| `--sun` | `#fff8d6` |
| `--ground` | `#12300f99` |
| `--grass` | `#5f9a2f` |
| `--dusk-top` | `#ffd9a0` |
| `--dusk` | `#ff9f86` |
| `--dusk-text` | `#2a1020` |
| `--evening` | `#3a2759` |
| `--night` | `#15122a` |
| `--night-text` | `#f7f5fa` |
| `--night-muted` | `#bdb5d2` |
| `--night-line` | `#ffffff2e` |
| `--moon` | `#fff3cf` |
| `--done` | `#a6f0ba` |
| `--content-width` | `1200px` |
| `--ease` | `cubic-bezier(.2, .8, .2, 1)` |
| `--dur-feedback` | `100ms` |
| `--dur-enter` | `160ms` |
| `--dur-sheet` | `240ms` |
| `--dur-scene` | `700ms` |
| `--enter-distance` | `8px` |
| `--lift` | `-2px` |
| `--press` | `.98` |
| `--z-raised` | `1` |
| `--z-sticky` | `10` |
| `--z-scrim` | `20` |
| `--z-drawer` | `21` |
| `--z-popover` | `30` |
| `--z-frame` | `12` |
| `--z-drag` | `40` |
| `--z-toast` | `50` |

## `:root, .on-daylight`

Colour roles: light is the default mode. A pale canvas, white cards, black for what you press.

| Token | Value |
| --- | --- |
| `--bg` | `#f0f0f2` |
| `--sidebar` | `#f7f7f8` |
| `--panel` | `#ffffff` |
| `--raised` | `#f5f5f7` |
| `--hover` | `#ececef` |
| `--line` | `#e4e4e9` |
| `--control-line` | `#85838f` |
| `--text` | `#17161b` |
| `--muted` | `#5b5965` |
| `--quiet` | `#62606c` |
| `--focus` | `#6a4fc4` |
| `--link` | `#5a41ae` |
| `--current` | `#e2d8fb` |
| `--current-text` | `#2a1c57` |
| `--skeleton` | `#e6e6ea` |
| `--sheen` | `#ffffffa0` |
| `--scrim` | `#17161b7a` |
| `--danger` | `#a8322a` |
| `--success` | `#1c6b43` |
| `--chart-soft` | `#ece6fb` |
| `--chart-1` | `var(--chart-1-paper)` |
| `--chart-2` | `var(--chart-2-paper)` |
| `--inverse` | `#17161b` |
| `--inverse-text` | `#ffffff` |
| `--shadow-canvas` | `0 0 0 100vmax var(--inset)` |
| `--shadow-1` | `0 1px 2px #17161b0a, 0 6px 20px #17161b0a` |
| `--shadow-2` | `0 10px 30px #17161b1f` |
| `--shadow-3` | `0 20px 60px #17161b33` |

## `:root`

| Token | Value |
| --- | --- |
| `--backdrop` | `var(--backdrop-day)` |

## `:root[data-theme="dark"]`

| Token | Value |
| --- | --- |
| `--backdrop` | `var(--backdrop-dark)` |
| `--bg` | `#1f1e25` |
| `--sidebar` | `#24232b` |
| `--panel` | `#2b2a33` |
| `--raised` | `#34323e` |
| `--hover` | `#3c3a47` |
| `--line` | `#413f4c` |
| `--control-line` | `#8a8796` |
| `--text` | `#f6f5f9` |
| `--muted` | `#bab7c6` |
| `--quiet` | `#afacbb` |
| `--focus` | `#d3c0ff` |
| `--link` | `#cbb8fb` |
| `--current` | `#453b66` |
| `--current-text` | `#efe7ff` |
| `--skeleton` | `#34323e` |
| `--sheen` | `#a198bd22` |
| `--scrim` | `#0b0a0fa3` |
| `--danger` | `#ff9f8f` |
| `--success` | `#8fdcae` |
| `--inverse` | `#f6f5f9` |
| `--inverse-text` | `#17161b` |
| `--canvas-dot` | `#45434f` |
| `--chart-soft` | `#46405c` |
| `--today` | `#312d40` |
| `--faint` | `#918e9e` |
| `--shadow-1` | `0 1px 2px #0003, 0 6px 20px #0002` |
| `--shadow-2` | `0 10px 30px #0006` |
| `--shadow-3` | `0 20px 60px #0008` |

## `.shell`

Outside the frame. It follows the time of day in light mode.

| Token | Value |
| --- | --- |
| `--canvas-edge` | `var(--bg)` |
| `--shadow-backdrop` | `0 0 0 100vmax var(--backdrop)` |

## `:root:not([data-theme="dark"]) .shell[data-sky="dusk"]`

| Token | Value |
| --- | --- |
| `--backdrop` | `var(--backdrop-dusk)` |

## `:root:not([data-theme="dark"]) .shell[data-sky="night"]`

| Token | Value |
| --- | --- |
| `--backdrop` | `var(--backdrop-night)` |

## `.on-frame`

The top of the frame is black in every mode, and so is anything docked in it.

| Token | Value |
| --- | --- |
| `--panel` | `var(--inset)` |
| `--sidebar` | `var(--inset)` |
| `--raised` | `var(--inset-hover)` |
| `--hover` | `var(--inset-hover)` |
| `--line` | `var(--inset-line)` |
| `--control-line` | `#8a8796` |
| `--text` | `var(--inset-text)` |
| `--muted` | `var(--inset-muted)` |
| `--quiet` | `var(--inset-muted)` |
| `--focus` | `var(--accent)` |
| `--current` | `var(--accent)` |
| `--current-text` | `var(--accent-ink)` |
| `--inverse` | `#ffffff` |
| `--inverse-text` | `#17161b` |

## `:root, [data-palette="daymark"]`

Accent palettes: where you are, and what is switched on.

| Token | Value |
| --- | --- |
| `--accent` | `#dccffa` |
| `--accent-ink` | `#231942` |
| `--accent-hover` | `#e9e0fd` |
| `--accent-border` | `#9a83d6` |
| `--chart-1` | `#c3aef7` |
| `--chart-2` | `#8fd3a4` |
| `--chart-1-paper` | `#7a5fc9` |
| `--chart-2-paper` | `#2f8455` |

## `[data-palette="orchid"]`

| Token | Value |
| --- | --- |
| `--accent` | `#fbcbe2` |
| `--accent-ink` | `#43122c` |
| `--accent-hover` | `#fddcec` |
| `--accent-border` | `#cf7ba3` |
| `--chart-1` | `#f3a5c9` |
| `--chart-2` | `#9fc1ee` |
| `--chart-1-paper` | `#b04a7c` |
| `--chart-2-paper` | `#4a6fb0` |

## `[data-palette="lagoon"]`

| Token | Value |
| --- | --- |
| `--accent` | `#c4f3d3` |
| `--accent-ink` | `#0f3521` |
| `--accent-hover` | `#d8f8e2` |
| `--accent-border` | `#63ab80` |
| `--chart-1` | `#86d6a4` |
| `--chart-2` | `#93bce8` |
| `--chart-1-paper` | `#2a7f52` |
| `--chart-2-paper` | `#3d72ab` |

## `.lilac`

Tones: one hue, one meaning, on every screen. yellow = meeting, peach = design, mint = focus, lilac = task, sky = information.

| Token | Value |
| --- | --- |
| `--tone` | `#e6d2fd` |
| `--tone-ink` | `#1f1533` |
| `--tone-line` | `#a37fe0` |

## `.peach`

| Token | Value |
| --- | --- |
| `--tone` | `#ffd0df` |
| `--tone-ink` | `#36101f` |
| `--tone-line` | `#dd7fa1` |

## `.mint`

| Token | Value |
| --- | --- |
| `--tone` | `#c9f6d0` |
| `--tone-ink` | `#0e2c17` |
| `--tone-line` | `#5fb873` |

## `.yellow`

| Token | Value |
| --- | --- |
| `--tone` | `#fdeab0` |
| `--tone-ink` | `#2e2405` |
| `--tone-line` | `#cfa83c` |

## `.sky`

| Token | Value |
| --- | --- |
| `--tone` | `#c9f0fc` |
| `--tone-ink` | `#0b2a36` |
| `--tone-line` | `#57a9c6` |
