# Direction

2026-12-28. Set by the owner. Replaces the [0.5 direction](DIRECTION-0.5.md).

Daymark is a **portfolio project**. It is not for sale. It has to show three things to someone who gives it two minutes: a point of view on design, a product that works end to end, and the engineering behind it.

## Problem and solution

| | |
| --- | --- |
| **Who** | Two to six people making something together: a zine, a site, a piece of hardware |
| **Problem** | The plan is in a calendar, the files are in a drive, and who is doing what is in a chat. Everyone opens three apps and still asks "what should I do now?" |
| **Solution** | Open Daymark and it answers with **one thing**, shows the real object, and lets you do it there. The week is made of things you recognise, with the faces of the people on them |
| **We know it works when** | Someone new can say what is next, who is on it, and what is late within ten seconds of opening it |

## The look

The owner chose it on 2026-12-30, after several looks of our own (the docks, the bezel, the tilted cards) did not hold up. It follows two references, one for each kind of screen: a project board by Bogdan Falin for QClay on a computer, and the Trantor wallet on a phone.

- **A computer shows a board.** One window in Figma's neutral greys on a darker ground. A column with you, the places, and the projects as a tree; the week beside it in cards of full colour; the last canvases and the hours under it.
- **A phone shows less.** Pale grey, pastel blocks, one large number, the week as bars, the next two tasks in a black block, and home standing in a notch of the bar.
- **Colour is for the work.** Each kind of work has one colour, on every screen. Blue is only for where you are and for the main action.
- **Nothing moves by itself.** Cards hold still under the pointer, and no dock opens or closes.
- **Finished work steps back** to the colour of the screen, so what is left stands out.

## What it brings together

| Known from | In Daymark | Where |
| --- | --- | --- |
| Notion Calendar | The week as cards, with what is next beside it | Calendar |
| Figma | An endless canvas with frames, shapes, ink, and live pointers | Canvas |
| Notion | Pages made of blocks | Pages |
| Obsidian | Links that go both ways, a map that draws itself, and plain files on the desktop | Pages, Map |
| A file manager | Every folder, page, canvas, and file | Library |

They are one app because the same record appears in all of them. A task on a canvas or a page is the task, not a copy.

## What we are optimising for

1. **One fixed screen.** Every screen fits the window. Its frame never scrolls; only a list inside it does.
2. **Each thing in one place.** Numbers about people are on People. The day is on Today. Nothing is shown twice to fill space.
3. **One next thing.** Today opens on an action, never on statistics.
4. **Objects, not boxes.** A call has faces. A design has a picture. A folder looks like a folder.
5. **Desktop first.** Pointer, right-click, keyboard, and drag everywhere. A phone gets a shorter Today of its own.
6. **Real underneath.** Accounts, roles, and live changes, on a server anyone can run with one command.

## What was wrong in 0.5

Compared on 2026-12-28 with the three reference images and with another of the owner's projects.

| Seen | Why it failed | Change |
| --- | --- | --- |
| Calendar cards were one coloured box repeated | In the reference every card is a different object | Five kinds of calendar card, each with its own content |
| A dark sidebar around grey lists | It is the default layout of every admin template | The week itself, in colour, beside a tree of projects |
| Overview opened on "25%" | A number asks for nothing | One next thing, with the action beside it |
| Every record belonged to one invisible person | No faces, so no life | People on tasks, on cards, and in the rail |
| "No server" | Nothing to show for backend work | A small server with accounts, roles, and live sync |

## Three ways to run it, one interface

| | Saves in | For |
| --- | --- | --- |
| Demo | The browser | Looking around |
| Team | SQLite, through the server | Working together |
| Desktop | Ordinary files in a folder | Working alone, offline |

## Not planned

Selling it, billing, mail, video calls, chat. A call is a link.
