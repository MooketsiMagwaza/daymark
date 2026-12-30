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
| `--radius-window` | `28px` |
| `--radius-nav` | `12px` |
| `--radius-event` | `16px` |
| `--hatch` | `repeating-linear-gradient(-58deg, currentColor 0 2px, transparent 2px 5px)` |
| `--gauge` | `var(--success)` |
| `--state-late` | `#ffc84a` |
| `--state-review` | `#8fdcff` |
| `--inset` | `#16151a` |
| `--inset-text` | `#ffffff` |
| `--inset-muted` | `#b4b3bd` |
| `--inset-hover` | `#2e2f36` |
| `--inset-line` | `#3a3b44` |
| `--card-paper` | `#ffffff` |
| `--card-arrow` | `36px` |
| `--ring-sm` | `40px` |
| `--ring-md` | `48px` |
| `--ring-lg` | `64px` |
| `--control-sm` | `28px` |
| `--control-md` | `36px` |
| `--control-lg` | `44px` |
| `--control-nav` | `40px` |
| `--control-xl` | `56px` |
| `--row` | `48px` |
| `--row-compact` | `36px` |
| `--day-head` | `64px` |
| `--icon-sm` | `14px` |
| `--icon-md` | `16px` |
| `--icon-lg` | `20px` |
| `--rail-width` | `252px` |
| `--window-gap` | `clamp(8px, 1.3vw, 20px)` |
| `--pocket-nav` | `76px` |
| `--pocket-home` | `68px` |
| `--board-foot` | `176px` |
| `--side-width` | `224px` |
| `--topbar-height` | `64px` |
| `--mobilebar-height` | `56px` |
| `--gutter` | `clamp(16px, 1.9vw, 28px)` |
| `--measure` | `68ch` |
| `--panel-width` | `440px` |
| `--dialog-width` | `520px` |
| `--menu-width` | `224px` |
| `--node-width` | `208px` |
| `--node-height` | `96px` |
| `--tree-indent` | `20px` |
| `--connector` | `#5fb873` |
| `--canvas-dot` | `#d9d9de` |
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

Colour roles. Light is what a phone shows: pale grey, pastel blocks, black for what you press.

| Token | Value |
| --- | --- |
| `--ground` | `#d5d7da` |
| `--bg` | `#f2f2f3` |
| `--sidebar` | `#ffffff` |
| `--well` | `#f2f2f3` |
| `--panel` | `#ffffff` |
| `--raised` | `#e9e9ec` |
| `--hover` | `#e3e3e7` |
| `--line` | `#dedee2` |
| `--control-line` | `#7f7f88` |
| `--text` | `#121214` |
| `--muted` | `#55555d` |
| `--quiet` | `#5a5a62` |
| `--faint` | `#6a6a72` |
| `--today` | `#ffffff` |
| `--focus` | `#5a55e6` |
| `--link` | `#4a45cf` |
| `--current` | `#121214` |
| `--current-text` | `#ffffff` |
| `--primary` | `#121214` |
| `--primary-text` | `#ffffff` |
| `--primary-hover` | `#33333a` |
| `--pressed` | `#121214` |
| `--pressed-text` | `#ffffff` |
| `--frame` | `#121214` |
| `--skeleton` | `#e0e0e4` |
| `--sheen` | `#ffffffa0` |
| `--scrim` | `#1212147a` |
| `--danger` | `#a8322a` |
| `--success` | `#17653d` |
| `--chart-soft` | `#dcdce1` |
| `--chart-1` | `var(--chart-1-paper)` |
| `--chart-2` | `var(--chart-2-paper)` |
| `--inverse` | `#121214` |
| `--inverse-text` | `#ffffff` |
| `--radius-button` | `999px` |
| `--shadow-1` | `0 1px 2px #1212140a, 0 6px 20px #1212140a` |
| `--shadow-2` | `0 10px 30px #1212141f` |
| `--shadow-3` | `0 20px 60px #12121433` |
| `--shadow-window` | `0 30px 80px #12121426` |
| `--select-arrow` | `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%235c5966' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E")` |
| `--shadow-object` | `0 18px 18px #12121426` |

## `:root[data-theme="dark"]`

Dark is what a computer shows: near-black, one violet, and cards in full colour.

| Token | Value |
| --- | --- |
| `--ground` | `#3e3c4a` |
| `--bg` | `#16151a` |
| `--sidebar` | `#1f2025` |
| `--well` | `#15141a` |
| `--panel` | `#1f2025` |
| `--raised` | `#282930` |
| `--hover` | `#2e2f36` |
| `--line` | `#2a2b31` |
| `--control-line` | `#85848f` |
| `--text` | `#f5f5f7` |
| `--muted` | `#a5a5af` |
| `--quiet` | `#a0a0aa` |
| `--faint` | `#868691` |
| `--today` | `#1b1a20` |
| `--focus` | `#918dff` |
| `--link` | `#a5a2ff` |
| `--current` | `#635efb` |
| `--current-text` | `#ffffff` |
| `--primary` | `var(--accent)` |
| `--primary-text` | `var(--accent-ink)` |
| `--primary-hover` | `var(--accent-hover)` |
| `--pressed` | `#0f0e12` |
| `--pressed-text` | `#ffffff` |
| `--frame` | `#1f2025` |
| `--skeleton` | `#282930` |
| `--sheen` | `#a5a5af22` |
| `--scrim` | `#08080ba3` |
| `--danger` | `#ff8f85` |
| `--success` | `#70dd98` |
| `--inverse` | `#f5f5f7` |
| `--inverse-text` | `#16151a` |
| `--radius-button` | `12px` |
| `--canvas-dot` | `#34353d` |
| `--chart-soft` | `#34353d` |
| `--shadow-1` | `0 1px 2px #0003, 0 6px 20px #0002` |
| `--shadow-2` | `0 10px 30px #0006` |
| `--shadow-3` | `0 20px 60px #0008` |
| `--shadow-window` | `0 30px 80px #0006` |
| `--select-arrow` | `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23a5a5af' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E")` |
| `--shadow-object` | `0 18px 18px #0008` |

## `.shell`

| Token | Value |
| --- | --- |
| `--canvas-edge` | `var(--bg)` |

## `.on-frame, .pocket-list, .pocket-nav`

A black block is black in every mode.

| Token | Value |
| --- | --- |
| `--panel` | `var(--frame)` |
| `--sidebar` | `var(--frame)` |
| `--raised` | `var(--inset-hover)` |
| `--hover` | `var(--inset-hover)` |
| `--line` | `var(--inset-line)` |
| `--control-line` | `#8a8993` |
| `--text` | `var(--inset-text)` |
| `--muted` | `var(--inset-muted)` |
| `--quiet` | `var(--inset-muted)` |
| `--focus` | `#918dff` |
| `--inverse` | `#ffffff` |
| `--inverse-text` | `#16151a` |
| `--pressed` | `var(--accent)` |
| `--pressed-text` | `var(--accent-ink)` |

## `:root, [data-palette="daymark"]`

Accent palettes: what is switched on, and the main action on a dark screen.

| Token | Value |
| --- | --- |
| `--accent` | `#635efb` |
| `--accent-ink` | `#ffffff` |
| `--accent-hover` | `#746fff` |
| `--accent-border` | `#8b87ff` |
| `--chart-1` | `#817df9` |
| `--chart-2` | `#70dd98` |
| `--chart-1-paper` | `#5a55e6` |
| `--chart-2-paper` | `#2f8455` |

## `[data-palette="orchid"]`

| Token | Value |
| --- | --- |
| `--accent` | `#c2347f` |
| `--accent-ink` | `#ffffff` |
| `--accent-hover` | `#d4468f` |
| `--accent-border` | `#ee8abf` |
| `--chart-1` | `#fd7fda` |
| `--chart-2` | `#7ea9fe` |
| `--chart-1-paper` | `#b04a7c` |
| `--chart-2-paper` | `#4a6fb0` |

## `[data-palette="lagoon"]`

| Token | Value |
| --- | --- |
| `--accent` | `#14784d` |
| `--accent-ink` | `#ffffff` |
| `--accent-hover` | `#1b8d5c` |
| `--accent-border` | `#70dd98` |
| `--chart-1` | `#70dd98` |
| `--chart-2` | `#7ea9fe` |
| `--chart-1-paper` | `#2a7f52` |
| `--chart-2-paper` | `#3d72ab` |

## `:root[data-theme="dark"]:is([data-palette="orchid"], [data-palette="lagoon"])`

| Token | Value |
| --- | --- |
| `--current` | `var(--accent)` |

## `.lilac`

Tones: one hue, one meaning, on every screen. yellow = meeting, peach = design, mint = focus, lilac = task, sky = information. Pastel on a light screen, in full colour on a dark one.

| Token | Value |
| --- | --- |
| `--tone` | `#e6d2f8` |
| `--tone-ink` | `#16151a` |
| `--tone-line` | `#9a72d6` |

## `.peach`

| Token | Value |
| --- | --- |
| `--tone` | `#fbdcb2` |
| `--tone-ink` | `#16151a` |
| `--tone-line` | `#d1904a` |

## `.mint`

| Token | Value |
| --- | --- |
| `--tone` | `#c9e6e1` |
| `--tone-ink` | `#16151a` |
| `--tone-line` | `#55a598` |

## `.yellow`

| Token | Value |
| --- | --- |
| `--tone` | `#f7ecae` |
| `--tone-ink` | `#16151a` |
| `--tone-line` | `#bfa53a` |

## `.sky`

| Token | Value |
| --- | --- |
| `--tone` | `#cfe0f7` |
| `--tone-ink` | `#16151a` |
| `--tone-line` | `#5f8fcb` |

## `:root[data-theme="dark"] .lilac:not(.on-daylight *)`

| Token | Value |
| --- | --- |
| `--tone` | `#8a86fb` |
| `--tone-line` | `#6b66e8` |

## `:root[data-theme="dark"] .peach:not(.on-daylight *)`

| Token | Value |
| --- | --- |
| `--tone` | `#fd7fda` |
| `--tone-line` | `#d95bb7` |

## `:root[data-theme="dark"] .mint:not(.on-daylight *)`

| Token | Value |
| --- | --- |
| `--tone` | `#70dd98` |
| `--tone-line` | `#44b56f` |

## `:root[data-theme="dark"] .yellow:not(.on-daylight *)`

| Token | Value |
| --- | --- |
| `--tone` | `#f9e47f` |
| `--tone-line` | `#d6bc45` |

## `:root[data-theme="dark"] .sky:not(.on-daylight *)`

| Token | Value |
| --- | --- |
| `--tone` | `#7ea9fe` |
| `--tone-line` | `#5583df` |
