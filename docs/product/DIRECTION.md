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

The owner chose Frame on 2026-12-28 from six in the [design lab](../../lab/index.html), and on 2026-12-29 asked for it to be full screen, with a proper sidebar and less going on. What is left of it is the part that worked: soft coloured cards and real objects. Later that day the owner asked for something of its own: a floating dock, a screen set into a thick bezel, and cards that move with the pointer.

- **One soft slab.** The app fills the window as an object does: a dock stands on it, and the screen is sunk into it behind a thick round bezel, as on a phone.
- **Two docks that open when you reach for them.** On the left: New task, Search, places, projects, you. In the lower bezel: things to make. They glide open over the screen, and the screen does not move.
- **A drop marks where you are.** It falls to the next place, stretches on the way, and settles in a hollow.
- **A few cards rest a little askew** and turn toward the pointer: the next task, today's plan, projects, people, and project folders. Never a list, a calendar, or anything that is dragged.
- **White paper and thin lines.** Colour is for the work: what kind it is, and which project it belongs to.
- **One loud thing per screen.** On Today it is the next task.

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
5. **Desktop first.** Pointer, right-click, keyboard, and drag everywhere. A phone gets the same screens, stacked.
6. **Real underneath.** Accounts, roles, and live changes, on a server anyone can run with one command.

## What was wrong in 0.5

Compared on 2026-12-28 with the three reference images and with another of the owner's projects.

| Seen | Why it failed | Change |
| --- | --- | --- |
| Calendar cards were one coloured box repeated | In the reference every card is a different object | Five kinds of calendar card, each with its own content |
| A dark sidebar around lists | It is the default layout of every admin template | A window in a landscape, a pill of places on top, a yellow rail of projects |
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
