# Component catalogue

Every component, its variants, and what it replaced. See them on `/design/`. Source: `src/scripts/ui.js` (generic) and `src/scripts/records.js` (tasks, projects, and files).

| Component | Variants | Use | Replaced |
| --- | --- | --- | --- |
| `card` | surface: panel, paper, tone, glass · size: xs, sm, md, lg · any tone | One object worth recognising | Separate agenda, queue, calendar, project, statistic, meeting, and landing cards |
| Card parts | `inline` title line · `inset` dark pill · `checks` · `tab` dark corner (lg) · `arrow` | What a card can hold, in a fixed order | |
| `taskCard` | density: agenda, queue, board, event | A task as a card | Four unrelated card designs with different colours for the same task |
| `projectCard` | project tone and artwork | A project | A project card plus a separate landing tile |
| `row` | link or button · lead · trailing facts · current · context menu | A record in a list | Separate issue, note, channel, mail, search, and quick-action rows |
| `taskRow` | with or without checkbox | A task in a list | Three issue rows |
| `anyRow` | task, page, canvas, file | Something connected to this record | |
| Board card (`board.js`) | panel for text, notes, files; tone for tasks | A `card` with a place on the board | |
| Board group (`board.js`) | none or any tone | A titled area that carries the cards inside it | |
| `branch` | middle, main (filled with its tone), other (outlined) · done, folded, being written | One idea on a mind map. A tree item, not a card, so arrows move between them | |
| `eventCard`, `eventRow` | with or without a time | Something from an added calendar. Read-only, so it has an outline and no grip | |
| Note text (`markdown.js`) | bold, italic, code, link, list | A paragraph while it is not being edited | |
| `tagList` | | Tags on a note, task, or file | |
| `toolDock` | tools in tones, gaps, extra parts | The dark dock at the foot of a surface: Today, a board, a canvas | |
| `swatches`, `measure`, `glyphs` | none, own colour; a letter and a number; icons that exclude each other | The settings of what is selected on a canvas | |
| `button` | primary, secondary, ghost, inverse, danger · sm, md, lg · icon either side | Actions | Per-screen buttons |
| `iconButton` | same sizes and variants; the label is required | Actions with a familiar icon | |
| `segments` | 2 to 4 options | Exclusive view or filter | Tab strips and toggles |
| `filterChip` | pressed, tone | Filters that combine | |
| `chip` | neutral, any tone, icon | Status or type. Not pressable | Badges, tags, pills |
| `faces`, `ring`, `track` | sm, md, lg · any tone; a picture, initials, or a percent in the middle | Who is on it, and how far it has come | |
| `nextUp` | with or without steps | The one next thing on Today: the task, itself as a card, and the place to act | |
| Calendar card (`eventBody`) | meeting: faces and a call badge · design, focus: `poster` · review: file · task: steps | What a card holds is decided by its kind and its height | |
| `poster` | shapes, rings | A picture for work that has none. The same task always draws the same one | |
| `emblem` | sm, md · tone | Icon tile | |
| `avatar` | sm, md, lg | The person using Daymark | Three treatments of the same user |
| `progress`, `steps` | any percent; up to six steps as pills | Completion. Stripes always mean finished | |
| `gauge`, `bubbles` | any percent; up to four parts | Progress of a period; shares of a whole. Exact counts sit beside them | |
| `pageHeader`, `sectionHeader`, `toolbar` | caption, actions | Top of a page, region, or list | |
| `panel` | title, action, caption | A framed region | |
| `field` with `input`, `select`, `textarea` | optional, help, invalid | Forms | |
| `toggle`, `checkControl` | on, off | A setting; done or not | |
| `menu` | items, separators, danger | ⋯ and right-click | |
| `empty` | icon, action, up to three steps, help topic | Nothing here yet, no match, error, 404. A place with nothing in it gets steps and a topic; no match only gets a way back | |
| `banner` | icon, tone, actions | Something true of the whole screen, with what to do about it | |
| `disclosure` | open | A question or help topic that opens in place | |
| `renderTour`, `renderFirstSteps` (`help.js`) | | The tour, and the first steps on Today. One of each exists | Any other onboarding |
| `skeleton`, `skeletonList` | text, block, row count | Real waits only | A full-screen fake loader |
| `kbd`, `textLink`, `icon` | | Shortcut, inline navigation, symbol | |

## Overlays (`overlays.js`)

| Surface | Use | Size |
| --- | --- | --- |
| Side panel | Read a record | 440 px; bottom sheet on phones |
| Dialog | One short form, or search | 520 px; bottom sheet on phones |
| Popover, menu | Options for one control | 224 px menu |
| Toast | What changed, with Undo | 8 seconds with Undo; 6 for a sentence; 3 for a word or two |

## Templates

`src/scripts/templates.js`, shown at `/design/#templates`: list, cards, list and record, record page, record with its own work, summary, form, settings, first run, empty, loading, long task, error, not found.

## Screens and what they are made of

| Screen | Parts |
| --- | --- |
| Product home | `card` paper/md, `taskCard` agenda, `projectCard`, `row`, `button` |
| Today | `taskCard` agenda, `card` tone and glass, `row`, `segments` |
| Projects | `projectCard` |
| Tasks | `taskRow` or `taskCard` board, `segments`, `select` |
| Project | `pageHeader` parts, `segments`, then one of Tasks, Files, Board, Notes, Log |
| Files | list and record template, `row` as a tree, `anyRow` |
| Board | `card` sm, `row` tray, seven-day strip |
| Map | `filterChip`, one drawing |
| Timeline | `taskCard` event and queue, `filterChip`, `segments`, `panel` |
| Notes | list and record template, `row` |
| Log | `segments`, `emblem`, dated entries |
| Welcome | `card` paper and glass |
| Settings | `panel`, `toggle`, `select` |

The full audit of the 142 older items and where each went is in [../audit/UI_INVENTORY.md](../audit/UI_INVENTORY.md).
