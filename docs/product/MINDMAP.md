# Mind maps

Planned, not built. Asked for by the owner on 2026-12-26. Work order **DM-21**.

A place to think before there is a plan: start from one idea, branch out as fast as you can type, then turn the branches worth keeping into tasks and notes.

## How it differs from what exists

| Surface | Who arranges it | For |
| --- | --- | --- |
| Map | Draws itself from links | Seeing what is connected |
| Board | You place every card | Laying out a plan and giving it days |
| **Mind map** | You type; it arranges itself | Getting ideas out, before they have a place |

If it ends up needing free placement, it should become part of the board.

## First version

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

| Need | Already here |
| --- | --- |
| Branch | `card()` size xs, with a tone |
| Lines | `edgePath()` from `board.js` |
| Zoom, scroll, phone layout | The board's surface |
| Changes and Undo | `commit()` |
| Reading and writing the file | `data/format.js`, beside notes |

New: a tidy tree layout (about 100 lines, no library), a `mindmaps` table, and one screen module.

## Done when

- Twenty ideas can be entered without touching the mouse.
- A map of 300 branches redraws within 50 ms.
- A screen reader hears it as a tree, with level and position.
- Editing the file in another app updates the open map.
- The branch, in every state, is in the component lab.

## Order

1. File format, table, layout, and tests.
2. Keyboard editing.
3. Dragging and folding.
4. Tasks, notes, and board.

Build it after two weeks of real use (DM-01), which will show whether thinking happens in Daymark or on paper.
