# Token values

Generated from `src/styles/tokens.css` by `npm run docs:tokens`. Do not edit by hand.

## `:root`

Daymark tokens. Every visual value in the product comes from this file. `npm run check:design` fails if another stylesheet introduces its own.

| Token | Value |
| --- | --- |
| `--font-ui` | `"Inter Daymark", Inter, system-ui, -apple-system, "Segoe UI", sans-serif` |
| `--font-display` | `"Newsreader Daymark", Newsreader, Georgia, "Times New Roman", serif` |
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
| `--text-greeting` | `clamp(40px, 4.4vw, 64px)` |
| `--text-giant` | `clamp(40px, 6.4vw, 104px)` |
| `--text-hero` | `clamp(56px, 12.4vw, 208px)` |
| `--text-band` | `clamp(52px, 9.2vw, 156px)` |
| `--text-piece` | `clamp(14px, 2.6cqw, 22px)` |
| `--text-piece-sm` | `clamp(11px, 1.8cqw, 14px)` |
| `--leading-tight` | `1.1` |
| `--leading-snug` | `1.3` |
| `--leading-body` | `1.5` |
| `--leading-read` | `1.65` |
| `--track-display` | `-.04em` |
| `--track-giant` | `-.055em` |
| `--track-heading` | `-.025em` |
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
| `--radius-control` | `6px` |
| `--radius-sm` | `8px` |
| `--radius-md` | `12px` |
| `--radius-lg` | `16px` |
| `--radius-xl` | `24px` |
| `--radius-band` | `clamp(28px, 5vw, 72px)` |
| `--radius-full` | `999px` |
| `--radius-event` | `18px` |
| `--hatch` | `repeating-linear-gradient(-58deg, currentColor 0 2px, transparent 2px 5px)` |
| `--gauge` | `var(--success)` |
| `--state-late` | `#ffd43f` |
| `--state-review` | `#8fdcff` |
| `--inset` | `#1b1a21` |
| `--inset-text` | `#f7f5fa` |
| `--inset-muted` | `#b4afc1` |
| `--inset-hover` | `#34323d` |
| `--inset-line` | `#4b4855` |
| `--inset-glass` | `#1b1a21e8` |
| `--card-paper` | `#ffffff` |
| `--today` | `#f3efff` |
| `--faint` | `#8e8998` |
| `--card-arrow` | `36px` |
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
| `--rail-width` | `88px` |
| `--side-width` | `224px` |
| `--topbar-height` | `56px` |
| `--window-gap` | `12px` |
| `--mobilebar-height` | `56px` |
| `--gutter` | `clamp(16px, 2.4vw, 32px)` |
| `--measure` | `68ch` |
| `--panel-width` | `440px` |
| `--dialog-width` | `520px` |
| `--menu-width` | `224px` |
| `--node-width` | `208px` |
| `--node-height` | `96px` |
| `--tree-indent` | `20px` |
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
| `--next-glow` | `#8fc9ff` |
| `--done` | `#a6f0ba` |
| `--float` | `#fffffff2` |
| `--content-width` | `1200px` |
| `--scene-clear` | `180px` |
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
| `--z-drag` | `40` |
| `--z-toast` | `50` |

## `:root`

Colour roles: dark is the default mode.

| Token | Value |
| --- | --- |
| `--bg` | `#141318` |
| `--sidebar` | `#17161c` |
| `--panel` | `#1e1d25` |
| `--raised` | `#25232d` |
| `--hover` | `#2b2934` |
| `--line` | `#34313e` |
| `--control-line` | `#787287` |
| `--text` | `#f7f5fa` |
| `--muted` | `#b4afc1` |
| `--quiet` | `#a39eb1` |
| `--focus` | `#d7bfff` |
| `--link` | `#cbb6fb` |
| `--current` | `#302844` |
| `--current-text` | `#e5d7ff` |
| `--skeleton` | `#252330` |
| `--sheen` | `#a198bd22` |
| `--scrim` | `#0d0914a3` |
| `--danger` | `#ff9f8f` |
| `--success` | `#8fdcae` |
| `--inverse` | `#f7f5fa` |
| `--inverse-text` | `#19171f` |
| `--shadow-1` | `0 1px 2px #0003, 0 4px 12px #0003` |
| `--shadow-2` | `0 8px 24px #0006` |
| `--shadow-3` | `0 16px 56px #0008` |

## `:root[data-theme="light"], .on-paper, .on-daylight`

| Token | Value |
| --- | --- |
| `--bg` | `#f5f3fa` |
| `--sidebar` | `#fcfbff` |
| `--panel` | `#fff` |
| `--raised` | `#f6f3fb` |
| `--hover` | `#eee8f7` |
| `--line` | `#ded8e8` |
| `--control-line` | `#857d92` |
| `--text` | `#211c2d` |
| `--muted` | `#5f586b` |
| `--quiet` | `#635970` |
| `--focus` | `#69509d` |
| `--link` | `#5f488c` |
| `--current` | `#eadffb` |
| `--current-text` | `#443064` |
| `--skeleton` | `#e8e1f1` |
| `--sheen` | `#ffffffa0` |
| `--danger` | `#9f332b` |
| `--success` | `#1c6b43` |
| `--chart-1` | `var(--chart-1-paper)` |
| `--chart-2` | `var(--chart-2-paper)` |
| `--inverse` | `#211c2d` |
| `--inverse-text` | `#fff` |
| `--shadow-1` | `0 1px 2px #2b26391a, 0 4px 12px #2b263914` |
| `--shadow-2` | `0 8px 24px #2b263929` |
| `--shadow-3` | `0 16px 56px #2b26393d` |

## `.on-paper`

Paper: where content is written or scheduled.

| Token | Value |
| --- | --- |
| `--bg` | `#fbfaf8` |
| `--panel` | `#fffefb` |
| `--sidebar` | `#f7f5f2` |
| `--raised` | `#f5f2ef` |
| `--hover` | `#eeeae8` |
| `--line` | `#e6e1e1` |

## `.on-daylight`

Daylight: the sky and hills behind Overview and the product home.

| Token | Value |
| --- | --- |
| `--bg` | `#c0e5f9` |
| `--panel` | `#f8fcff` |
| `--sidebar` | `#f8fbfe` |
| `--raised` | `#ecf8fd` |
| `--hover` | `#ddecf5` |
| `--line` | `#8fbbd083` |
| `--text` | `#101a20` |
| `--muted` | `#385465` |
| `--quiet` | `#3d5a6b` |
| `--link` | `#284d65` |
| `--focus` | `#174f70` |
| `--current` | `#152027` |
| `--current-text` | `#fff` |
| `--inverse` | `#142027` |
| `--skeleton` | `#edfaff9c` |
| `--glass` | `#edfaffb8` |
| `--shadow-1` | `0 1px 2px #386e881f, 0 8px 20px #386e8824` |

## `.topbar`

The bar of places keeps one look in every mode and under every sky.

| Token | Value |
| --- | --- |
| `--text` | `#101a20` |
| `--muted` | `#45525b` |
| `--quiet` | `#45525b` |
| `--hover` | `#e9eef2` |
| `--line` | `#d8dfe4` |
| `--panel` | `#fff` |
| `--sidebar` | `#f3f6f8` |
| `--focus` | `#174f70` |
| `--inverse` | `var(--inset)` |
| `--inverse-text` | `var(--inset-text)` |

## `.shell[data-sky="dusk"] .on-sky`

The same screen at the two other times of day. Its colours follow the sky, not the colour mode.

| Token | Value |
| --- | --- |
| `--bg` | `#ffc793` |
| `--panel` | `#fffaf6` |
| `--sidebar` | `#fff6ef` |
| `--raised` | `#ffefe3` |
| `--hover` | `#fde4d3` |
| `--line` | `#e2b79c` |
| `--text` | `#2a1020` |
| `--muted` | `#5e3a4a` |
| `--quiet` | `#643e4e` |
| `--link` | `#6d2f49` |
| `--focus` | `#6d2f49` |

## `.shell[data-sky="night"] .on-sky`

| Token | Value |
| --- | --- |
| `--bg` | `#15122a` |
| `--panel` | `#211c3d` |
| `--sidebar` | `#1c1836` |
| `--raised` | `#2a2449` |
| `--hover` | `#322b56` |
| `--line` | `#453d6b` |
| `--control-line` | `#8279a6` |
| `--text` | `#f7f5fa` |
| `--muted` | `#bdb5d2` |
| `--quiet` | `#b0a7c8` |
| `--link` | `#d7bfff` |
| `--focus` | `#d7bfff` |
| `--current` | `#f7f5fa` |
| `--current-text` | `#211c3d` |
| `--inverse` | `#f7f5fa` |
| `--inverse-text` | `#211c3d` |
| `--danger` | `#ff9f8f` |
| `--success` | `#8fdcae` |

## `:root, [data-palette="daymark"]`

Accent palettes.

| Token | Value |
| --- | --- |
| `--accent` | `#ffec81` |
| `--accent-ink` | `#211e11` |
| `--accent-hover` | `#fff5a4` |
| `--accent-border` | `#b39a40` |
| `--chart-1` | `#b6a2f0` |
| `--chart-2` | `#79baa6` |
| `--chart-1-paper` | `#6f56b8` |
| `--chart-2-paper` | `#3e8a74` |

## `[data-palette="orchid"]`

| Token | Value |
| --- | --- |
| `--accent` | `#d8bcff` |
| `--accent-ink` | `#2d1846` |
| `--accent-hover` | `#ebd9ff` |
| `--accent-border` | `#a482c8` |
| `--chart-1` | `#bc9bf4` |
| `--chart-2` | `#8faadd` |
| `--chart-1-paper` | `#7a52bd` |
| `--chart-2-paper` | `#4a6fb0` |

## `[data-palette="lagoon"]`

| Token | Value |
| --- | --- |
| `--accent` | `#a9edd8` |
| `--accent-ink` | `#103629` |
| `--accent-hover` | `#c7f7e7` |
| `--accent-border` | `#629e8c` |
| `--chart-1` | `#72cfba` |
| `--chart-2` | `#93bce8` |
| `--chart-1-paper` | `#237f6b` |
| `--chart-2-paper` | `#3d72ab` |

## `.lilac`

Tones: one hue, one meaning, on every screen. yellow = meeting, peach = design, mint = focus, lilac = task, sky = information.

| Token | Value |
| --- | --- |
| `--tone` | `#b899ff` |
| `--tone-ink` | `#1d1033` |
| `--tone-line` | `#8a67d6` |

## `.peach`

| Token | Value |
| --- | --- |
| `--tone` | `#ff9380` |
| `--tone-ink` | `#33130c` |
| `--tone-line` | `#c96652` |

## `.mint`

| Token | Value |
| --- | --- |
| `--tone` | `#8df0a8` |
| `--tone-ink` | `#0b2a18` |
| `--tone-line` | `#52a96d` |

## `.yellow`

| Token | Value |
| --- | --- |
| `--tone` | `#ffe55c` |
| `--tone-ink` | `#2b2406` |
| `--tone-line` | `#b89e2a` |

## `.sky`

| Token | Value |
| --- | --- |
| `--tone` | `#8fdcff` |
| `--tone-ink` | `#0c2c3e` |
| `--tone-line` | `#4e9cc0` |
