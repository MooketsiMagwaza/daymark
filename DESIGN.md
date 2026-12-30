# Daymark design language

The living sheet is at `/design/`. This page explains the thinking behind it. Exact values are in [docs/design/TOKENS.md](docs/design/TOKENS.md), components in [docs/design/COMPONENTS.md](docs/design/COMPONENTS.md), and behaviour in [docs/design/INTERACTIONS.md](docs/design/INTERACTIONS.md).

## The idea

A daymark is a landmark sailors steer by in daylight. Three materials follow from that:

| Material | Use | Context class |
| --- | --- | --- |
| Daylight | Arriving: Today and the product home | `.on-daylight` |
| Ink | Working: lists, projects, files | default |
| Paper | Writing and scheduling: notes, boards, and the calendar | `.on-paper` |

The original three references still show: the scenic dashboard gave daylight and white agenda cards, the rental cards gave saturated project cards with objects, and the calendar gave the paper schedule beside a dark queue. The images are kept out of the repository because their rights are unknown; [the prompts](docs/design/ARTWORK_PROMPTS.md) describe them.

The product home may use what no other screen does: type up to 208 px, whole screens in a project's color, and an evening palette. It tells the idea as one day, from morning sky to the same hills at night. The reasons are in [the landing page research](docs/research/LANDING.md).

A fourth came with 0.6: **the place**. The app is a window standing in a landscape. The light outside follows the clock, places are a white bar on top, and projects are objects on a yellow rail.

## Principles

1. **One next thing.** A screen opens on what to do and lets you do it there. Statistics come last.
2. **Objects, not boxes.** A call, a poster, and a checklist look different before you read them. Colour is the last difference, not the only one.
3. **The basics are borrowed.** Places on top, projects on the left, main action top right, search on Ctrl+K, details from the right. Character comes from colour, type, and artwork.
4. **Colour means something.** One hue, one meaning, on every screen.
5. **It answers at once.** Local data never waits. Actions apply first and can be undone.
6. **Everything moves one way.** Fade in over a short distance; leave immediately.
7. **Nothing jumps.** Messages, scrollbars, and fonts have their space reserved.
8. **Numbers open.** A total leads to the records behind it.
9. **Files are the person's.** Originals are never touched, and the interface says so where it matters.

## How each rule from the brief is met

| Rule | In Daymark |
| --- | --- |
| Feels fast | Route changes render in the click itself. The measured script and layout time is in the dev log. |
| Labour illusion | Only for real waits. The "Long task" template names the step. Local work is instant, so nothing pretends to be slow. |
| 10-second rule | Past ten seconds: progress, and a way to leave. |
| Uncertain wait | Saved state is always shown. Storage failures are reported. |
| Skeletons | `skeleton()` matches content size and appears only after 150 ms. |
| Inline validation | Checked on leaving a field, cleared while fixing it, in a reserved line. |
| Postel's law | `2pm`, `14:00`, and `930` all work; so do `45m`, `1.5h`, and `1h 30m`. |
| Default effect | New tasks start with today, a free time, one hour, and the current project. |
| Progressive disclosure | Title, project, type, date, and time first; the rest under "More options". |
| Recognition over recall | Search shows choices before typing. Every shortcut has a visible control. |

## Layout

Top bar 56 px, project rail 88 px, and 12 px of landscape around the window. Gutter 16 to 32 px. Text no wider than 68 characters. Breakpoints: 560 (phone), 860 (bar and rail become one drawer), 1140 (two columns). Container queries use the same three.
