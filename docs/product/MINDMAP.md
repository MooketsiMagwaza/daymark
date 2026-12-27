# Mind maps

Built on 2026-12-27, under **Mind map** in each project. Asked for by the owner on 2026-12-26. Work order **DM-21**.

A place to think before there is a plan: start from one idea, branch out as fast as you can type, then turn the branches worth keeping into tasks and notes.

## How it differs from what exists

| Surface | Who arranges it | For |
| --- | --- | --- |
| Map | Draws itself from links | Seeing what is connected |
| Board | You place every card | Laying out a plan and giving it days |
| **Mind map** | You type; it arranges itself | Getting ideas out, before they have a place |

If it ends up needing free placement, it should become part of the board.

## First version

All of this is built, except what is under [Left for later](#left-for-later).

- Each project gets a **Mind map** tab beside Board, with as many maps as you like.
- One idea in the middle. Branches go left and right and arrange themselves.
- The keys people know from other mind map tools:

  | Key | Result |
  | --- | --- |
  | Tab | New branch under this one |
  | Enter | New branch beside this one |
  | Arrows | Move between branches |
  | Space | Fold or open a branch |
  | F2, or just type | Edit the text |
  | Delete | Remove, with Undo |

- Drag a branch onto another to move it with everything under it.
- **Make it real:** turn a branch into a task, note, or project. Branches under a task become its steps. The branch stays and shows whether the task is done.
- Drop a file or link on a branch to connect it.
- Each main branch takes one of the five tones. The rest of its branches follow it.
- "Put on board" places the open branches as cards, already connected.

Not in the first version: pictures in branches, free placement, themes, presenting, or working with others.

## Saved as

One Markdown file for each map, `<project>/mindmaps/<name>.md`, as a nested list:

```md
# Autumn zine
- Pages
  - Cover [task:6f2c…]
  - Back page
- Printing
```

It stays readable without Daymark, works as an outline in any editor, and is what other mind map tools can usually import. Folding is view state, so it goes in `.daymark/`.

## Built from

| Part | File |
| --- | --- |
| Records, moving, layout, and the Markdown file | `src/scripts/data/mindmap.js` |
| Drawing | `src/scripts/mindmap.js`, with `branch()` from `records.js` |
| Keys, writing, dragging | `src/scripts/mind-edit.js` |
| Tests | `tests/mindmap.test.mjs`, and three in `tests/browser.mjs` |

## Choices

- **A side is saved, so nothing jumps.** A new main branch goes to the side with fewer. The file separates the two sides with a line, `---`.
- **Colors are saved** in the file's first lines as `tones`. Otherwise adding a branch in the middle would recolor the rest.
- **Enter means two things.** After a new idea it starts the next one, so a list can be typed at full speed. After editing an old one it only saves.
- **Tab is taken inside the map**, so Shift+Tab leaves it. The help topic says so.
- **Sizes are worked out from the text**, not measured, so the map can be drawn before the page is shown and laid out in a test.

## Left for later

- Turning a branch into a whole project.
- Dropping a file from the desktop onto a branch. Use **Link to…** in its menu.
- Remembering which branches were folded after closing.
