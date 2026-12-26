# Component catalogue

Every component, its variants, and what it replaced. See them on `/design/`. Source: `src/scripts/ui.js` (generic) and `src/scripts/records.js` (issues and projects).

| Component | Variants | Use | Replaced |
| --- | --- | --- | --- |
| `card` | surface: panel, paper, tone, glass · size: xs, sm, md, lg · any tone | One object worth recognising | Separate agenda, queue, calendar, project, statistic, meeting, and landing cards |
| `taskCard` | density: agenda, queue, board, event | An issue as a card | Four unrelated card designs with different colours for the same issue |
| `projectCard` | project tone and artwork | A project | A project card plus a separate landing tile |
| `row` | link or button · lead · trailing facts · current · context menu | A record in a list | Separate issue, note, channel, mail, search, and quick-action rows |
| `taskRow` | with or without checkbox | An issue in a list | Three issue rows |
| `button` | primary, secondary, ghost, inverse, danger · sm, md, lg · icon either side | Actions | Per-screen buttons |
| `iconButton` | same sizes and variants; the label is required | Actions with a familiar icon | |
| `segments` | 2 to 4 options | Exclusive view or filter | Tab strips and toggles |
| `filterChip` | pressed, tone | Filters that combine | |
| `chip` | neutral, any tone, icon | Status or type. Not pressable | Badges, tags, pills |
| `emblem` | sm, md · tone | Icon tile | |
| `avatar`, `people` | sm, md, lg | A person, a team | Three treatments of the same user |
| `progress` | any percent | Completion | |
| `pageHeader`, `sectionHeader`, `toolbar` | caption, actions | Top of a page, region, or list | |
| `panel` | title, action, caption | A framed region | |
| `field` with `input`, `select`, `textarea` | optional, help, invalid | Forms | |
| `toggle`, `checkControl` | on, off | A setting; done or not | |
| `menu` | items, separators, danger | ⋯ and right-click | |
| `empty` | icon, action | Nothing here yet, no match, error, 404 | |
| `skeleton`, `skeletonList` | text, block, row count | Real waits only | A full-screen fake loader |
| `kbd`, `textLink`, `icon` | | Shortcut, inline navigation, symbol | |

## Overlays (`overlays.js`)

| Surface | Use | Size |
| --- | --- | --- |
| Side panel | Read a record | 440 px; bottom sheet on phones |
| Dialog | One short form, or search | 520 px; bottom sheet on phones |
| Popover, menu | Options for one control | 224 px menu |
| Toast | What changed, with Undo | 8 seconds with Undo |

## Templates

`src/scripts/templates.js`, shown at `/design/#templates`: list, cards, list and record, record page, project page, summary, form, settings, people, first run, sign in, empty, loading, long task, error, not found.

## Screens and what they are made of

| Screen | Parts |
| --- | --- |
| Product home | `card` paper/md, `taskCard` agenda, `projectCard`, `row`, `button` |
| Overview | `taskCard` agenda, `card` tone and glass, `row`, `segments` |
| Projects | `projectCard` |
| Issues | `taskRow` or `taskCard` board, `segments`, `select` |
| Timeline | `taskCard` event and queue, `filterChip`, `segments`, `panel` |
| Notes, Chat, Mail | list and record template, `row` |
| Meetings, Activity | `card`, `row`, `segments` |
| Settings | `panel`, `toggle`, `select` |

The full audit of the 142 older items and where each went is in [../audit/UI_INVENTORY.md](../audit/UI_INVENTORY.md).
