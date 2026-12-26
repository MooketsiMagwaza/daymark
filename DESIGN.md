# Daymark design language

The living sheet is at `/design/`. This page explains the thinking behind it. Exact values are in [docs/design/TOKENS.md](docs/design/TOKENS.md), components in [docs/design/COMPONENTS.md](docs/design/COMPONENTS.md), and behaviour in [docs/design/INTERACTIONS.md](docs/design/INTERACTIONS.md).

## The idea

A daymark is a landmark sailors steer by in daylight. Three materials follow from that:

| Material | Use | Context class |
| --- | --- | --- |
| Daylight | Arriving: Overview and the product home | `.on-daylight` |
| Ink | Working: lists, projects, conversations | default |
| Paper | Writing and scheduling: notes and the calendar | `.on-paper` |

The original three references still show: the scenic dashboard gave daylight and white agenda cards, the rental cards gave saturated project cards with objects, and the calendar gave the paper schedule beside a dark queue. The reference images themselves are not in the project; only their written breakdown was.

## Principles

1. **The basics are borrowed.** Sidebar on the left, main action top right, search on Ctrl+K, details from the right. Character comes from colour, type, and artwork.
2. **Colour means something.** One hue, one meaning, on every screen.
3. **It answers at once.** Local data never waits. Actions apply first and can be undone.
4. **Everything moves one way.** Fade in over a short distance; leave immediately.
5. **Nothing jumps.** Messages, scrollbars, and fonts have their space reserved.
6. **Numbers open.** A total leads to the records behind it.
7. **It says what is simulated.**

## How each rule from the brief is met

| Rule | In Daymark |
| --- | --- |
| Feels fast | Route changes render in the click itself. The measured script and layout time is in the dev log. |
| Labour illusion | Only for real waits. The "Long task" template names the step. There is nothing slow in the demo, so nothing pretends to be. |
| 10-second rule | Past ten seconds: progress, and a way to leave. |
| Uncertain wait | Saved state is always shown. Storage failures are reported. |
| Skeletons | `skeleton()` matches content size and appears only after 150 ms. |
| Inline validation | Checked on leaving a field, cleared while fixing it, in a reserved line. |
| Postel's law | `2pm`, `14:00`, and `930` all work; so do `45m`, `1.5h`, and `1h 30m`. |
| Default effect | New issues start with today, a free time, one hour, and the current project. |
| Progressive disclosure | Title, project, type, date, and time first; the rest under "More options". |
| Recognition over recall | Search shows choices before typing. Every shortcut has a visible control. |

## Layout

Sidebar 224 px. Gutter 16 to 32 px. Text no wider than 68 characters. Breakpoints: 560 (phone), 860 (sidebar becomes a drawer), 1140 (two columns). Container queries use the same three.
