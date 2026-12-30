---
name: daymark-design
description: Use before adding or changing anything a person sees in Daymark - a screen, component, card, dialog, menu, form, animation, colour, spacing, copy, or landing section. Holds the locked design system, the steps for building with it, and the only way to extend it.
---

# Building in Daymark

Every screen comes from one set of tokens and components. A new screen is a new arrangement of existing parts, never a new look.

The living reference is `/design/` (`src/pages/design.astro`). It renders the real components.

## Steps

1. **Pick a template.** `src/scripts/templates.js` has 14. Choose the closest: list, cards, list and record, record page, record with its own work, summary, form, settings, first run, empty, loading, long task, error, not found.
2. **Call components.** Use `ui.js` for generic parts and `records.js` for tasks, projects, and files. Do not write `class="card"`, `class="row"`, or `class="button"` markup yourself.
3. **Arrange with tokens.** Layout CSS goes in `src/styles/screens.css` (or `timeline.css`, `board.css`, `mindmap.css`, `studio.css`, `landing.css`, `docs.css`) and uses only `var(--…)` values.
4. **Change records only through `commit()`** in `runtime.js`, so Undo works. Refer to records by id.
5. **Follow the interaction contract** in `docs/design/INTERACTIONS.md`. Each input already has a meaning.
6. **Say what to do.** An empty place uses `empty()` with up to three steps and a help topic. A new feature gets a topic in `src/scripts/help-content.js`, then `npm run docs:guide`.
7. **Cover the states:** no records, no projects, empty, filtered to nothing, long text, invalid input, phone width, light mode, keyboard only.
8. **Check.** `npm run check`, then `npm run build && npm run test:browser`. Add the address to `screens` in `tests/tools.mjs`, which checks that it fits. Look at the screen at 1440 and 390 px in both modes.

## Before anything else

Read the problem and solution in `docs/product/DIRECTION.md`. Then ask of the screen: does it open on **one next thing**? Would you know each object **without reading it**? Can you **see its state**? If a screen could belong to any admin panel, it is not finished.

## Rules that decide most questions

| Question | Answer |
| --- | --- |
| How tall is a screen? | Exactly the window, on a desktop. Put a long list in `.screen-scroll`; the frame never scrolls. On a phone it stacks and flows. |
| Can two screens show the same thing? | No. Give it one home and link to it. |
| Which card? | `card()`. Set `surface` (panel, paper, tone, glass), `size` (xs, sm, md, lg), and `tone`. Tasks use `taskCard(db, task, density)`. |
| Card or row? | Rows by default. Cards when colour or a picture helps people recognise the item. |
| Which colour? | A role (`--text`, `--panel`, `--line`). A tone only for its meaning: yellow meeting, peach design, mint focus, lilac task, sky review. A project keeps its one tone. |
| Which radius? | 8 controls and rows, 12 calendar cards and menus, 16 small cards, panels and dialogs, 24 task, agenda and project cards. Buttons and chips on a card are full pills. |
| Which gap? | 8 related, 16 between groups, 24 or more between sections. |
| Where does the main action go? | Top right of its page or region. One primary button per region; the small plus beside your name is secondary. In dialogs: bottom right, Cancel to its left. |
| What starts a screen? | `pageHeader()` with a caption, on every screen. Title 24 px from the top, content at 104 px. A test checks it. |
| Segment, chip, or switch? | `segments()` picks one of a few. `filterChip()` turns kinds on and off. `toggle()` is an on or off setting. `select()` is for a list that grows, such as projects. |
| How is progress shown? | `stageChip(task)`: outline to do, filled in progress, a tick when done. |
| Panel, dialog, menu, or toast? | Read in a side panel. Create in a dialog. Act from a menu. Confirm with a toast that has Undo. |
| Ask before deleting? | No. Do it and offer Undo. |
| What does a phone show? | A shorter version, not the same screen stacked: `state.phone` picks it (`home.js`). One number, one list, the black bar at the bottom. |
| How does it move? | Fade in over a short distance with `--ease`. 100 ms feedback, 160 ms entering, 240 ms panels. Leaving is immediate. |
| Loading state? | None for local data. For real waits: nothing until 150 ms, then a skeleton the size of the content; past 1 s name the step; past 10 s show progress and a way out. Never fake a wait. |
| Form field? | `field()` with `input()`. Fill in the likely answer. Accept loose input, tidy on blur, put the message in the reserved line. |
| Board or mind map? | Someone places things on the board. The mind map arranges itself. Never mix the two. |
| Too many options? | Show the first four or five. Put the rest under "More options". |
| Something new and clever? | No. Use the pattern people know from Linear, Notion, Google Calendar, or Slack. See `docs/research/PATTERNS.md`. |

## Words

Sentence case. Short. Buttons name the result ("Create task"). One word per thing: *task*, never issue or ticket; *board* for what you arrange, *map* for what draws itself. Say plainly when the person's own files are untouched. Errors say what to do. Anything simulated says so.

## Extending the system

Extend only when no variant fits and at least two places need the change.

1. Add a **variant** to an existing function in `ui.js` before considering a new function.
2. A new value goes in `src/styles/tokens.css`, then run `npm run docs:tokens`.
3. Show it on `/design/` in every state.
4. Record it in `CHANGELOG.md`, with the reason in `DEVLOG.md`.

`scripts/check-design.mjs` rejects raw colours, sizes, radii, shadows, durations, easings, spacing, layers, breakpoints other than 560, 860 and 1140, undefined tokens, and component markup outside `ui.js`, `records.js`, `frame.js`, and `templates.js`. If it fails, fix the code. Do not add an exception to make it pass.

## Commits

No AI attribution: no `Co-Authored-By`, no "Generated with" line.
