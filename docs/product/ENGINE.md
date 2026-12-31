# The engine

The plan for everything under the screens: what runs today, what is missing, and the order to build it in. The interface is described in [Architecture](../ARCHITECTURE.md); running a server in [Team server](../build/SERVER.md).

![The parts of the engine: what is built is filled, what is planned has a dashed edge](../images/engine.svg)

## Two versions

| | Demo | Actual version |
| --- | --- | --- |
| For | Looking around | Working |
| Starts with | Three sample projects, with real documents | An empty workspace. The sample can be added, and undone |
| Accounts | None | Yes: owner, member, viewer |
| Saved in | The visitor's browser | SQLite and a folder of files, on your server |
| Files | Kept in the browser, up to 25 MB each | Kept on the server, up to 50 MB each, 5 GB in all. Both can be changed |
| `/` opens | The product page | The team's work |
| Set up | `./setup.sh --demo`, or put `dist/` on any static host | `./setup.sh`, then name the team |

Both are one build and one image. The server adds a mark to each page that says "there is a team here"; without it the page never looks for a server.

## Rules that do not change

1. **One command, one machine, no other services.** Anything that needs a second service has to be optional.
2. **Every change goes through one door.** `write()` checks it, cleans it, numbers it, and tells the others. Nothing else writes to the database.
3. **Send what differs, never the record.** That is what lets two people work on one thing.
4. **A stored file never changes.** It is named after its contents, so copies, caches, and backups are simple.
5. **The team can leave with everything**, in formats other programs read.

## What it carries today

Measured with `npm run measure` on one laptop (Core i7-13620H, Node 26), 25 people online. Compare runs, not machines.

| Pages | Sent when opening | Time to get it | Change heard by all, middle | Slowest 5% | Changes at once | On disk |
| --- | --- | --- | --- | --- | --- | --- |
| 1,000 | 0.5 MB | 61 ms | 2.2 ms | 5.0 ms | 470 a second | 1 MB |
| 10,000 | 4.8 MB | 78 ms | 1.8 ms | 5.0 ms | 590 a second | 5 MB |
| 50,000 | 23.9 MB | 435 ms | 1.6 ms | 5.0 ms | 633 a second | 27 MB |

This was without a network in between, and it does not count the time the browser needs to read what it gets.

These are baseline figures for a full response. First visits still need all records. Repeat visits with an eligible encrypted snapshot can ask for changes since its revision.

For the separate search measurement, run `node scripts/measure-search.mjs`. In 50 authenticated localhost requests over 50,000 synthetic pages, median response time was 1.42 ms, p95 was 4.10 ms and the slowest request took 32.29 ms. This excludes startup indexing, the 160 ms browser debounce, network transit to a remote host and rendering.

## The parts

| Part | Today | Missing |
| --- | --- | --- |
| **Records** | SQLite revisions, schema 3, a pre-upgrade copy and transactional migrations | Exercise upgrades on production-sized copies |
| **Changes** | Merged by field, by card, and by block. Offline changes wait and are sent once | Two people typing in the same block: the later save wins |
| **History** | Undo, project log and 90 days of team page versions | Versions of other record types |
| **Files** | Stored once, limits, ranges, safe headers, removed a week after the last use | Pictures of PDF pages, small copies of large photos |
| **Loading** | Full initial load, then changes for an eligible snapshot | Project by project |
| **Search** | Local results plus SQLite FTS5 for current team pages | Text inside attachments |
| **Jobs** | One timer: daily copy, unused files | A queue that survives a restart |
| **Live** | Server-sent events, who is here, pointers | Enough for this plan |
| **People** | Invitations, roles for the whole team, limits on guessing | Roles for one project, links for guests, signing in with an existing account |
| **Copies** | Daily copies, optional mounted destination and verified restore | Object storage |
| **Connections** | Reads calendar files | A calendar address other apps can follow, access keys, calls to other services |
| **Desktop** | Its own folder, alone | Joining a team, with files on disk |

## Phases

Each phase can be released on its own. Order follows what hurts first: losing work, then waiting, then finding, then everything else.

### 1. Nothing gets lost

| Work | How | Done when |
| --- | --- | --- |
| **DM-46** Data versions | Numbered steps in `server/store.js`, each run once inside a transaction, after a copy is made | Data from 0.7 opens in the next version, and a step that fails leaves the old data as it was |
| **DM-47** History | The `page_versions` table stores the revision, author, time and page snapshot in the same transaction for up to 90 days | A page shows who changed it and when, and an earlier version can be brought back as a new change |
| **DM-48** Copies elsewhere | `restore <folder>`, and a second place for the daily copy: a mounted folder first, S3-style storage second | A server is rebuilt on an empty machine from the copy alone, in a test |
| **DM-49** Leave with everything | Export as a zip: the desktop folder format with the files in it | The zip opens in the desktop app with nothing missing |

### 2. Opens at once

| Work | How | Done when |
| --- | --- | --- |
| **DM-50** Only what changed | The browser keeps its copy in IndexedDB with a revision, and asks for `/api/workspace?since=812`. Each record already has a revision, and deleted ones keep an empty row, so the server can answer today | Opening a workspace of 50,000 pages for the second time sends under 50 KB |
| **DM-51** Project by project | First titles, dates, and people for everything; the blocks of a page and the items of a canvas when it opens | The first visit to the same workspace shows Today in under a second at 20 Mbit/s |

### 3. Find anything

| Work | How | Done when |
| --- | --- | --- |
| **DM-52** Job queue | A `jobs` table and one worker thread. Each job can run twice without harm, is tried again later, and is given up after five times | The server is stopped in the middle of a job, and the job still finishes |
| **DM-53** Search on the server | SQLite's own full-text search (FTS5), updated by `write()`. The browser keeps answering first from what it has | A word deep in one of 50,000 pages is found in under 100 ms |
| **DM-54** Look inside files | Jobs that read the words of a PDF and make its first page a picture. This needs a program outside Node, so it runs apart: no network, a time limit, and a memory limit | An uploaded PDF looks like the sample ones, its words are found, and a broken one harms nothing |

### 4. Write in the same sentence

| Work | How | Done when |
| --- | --- | --- |
| **DM-55** Is it needed? | Count, on the server, how often two people save the same block within ten seconds. No words are kept, only the number | There is a number from one real team over two weeks |
| **DM-56** Shared typing | Only if the count says so: [Yjs](https://github.com/yjs/yjs) for the text of the open block, saved as ordinary text through `write()` when it settles. Everything else keeps merging as it does | Two people type in one sentence, one of them offline for a minute, and no letter is lost |

### 5. Open to the outside

| Work | How | Done when |
| --- | --- | --- |
| **DM-57** Roles for one project | A list of people on a project; a project without one is open to the team. Checked in `write()`, in loading, in live news, in search, and for files | A test asks for a closed project in every way there is, and gets nothing |
| **DM-58** A guest link | Shows one page or canvas, read only. Can be ended, and ends by itself | The link opens in a private window, and nothing else does |
| **DM-59** Calendar address | A secret `.ics` address for each person | Google Calendar and Apple Calendar show the tasks |
| **DM-60** Access keys and calls out | Keys with one role; a signed call to an address when something changes. Addresses inside the server's own network are refused | A ten-line script adds a task, and another is told about it |
| **DM-61** Desktop joins a team | The desktop app signs in and keeps the team's work as files, using the same changes as the browser | A page edited in a text editor while offline reaches the team when the connection is back |

## Choices, and what would change them

| Choice | Why | Change it when |
| --- | --- | --- |
| SQLite, not Postgres | No second service, a copy is one file, and the numbers above | More than one server process is needed for one team |
| One team per server | Teams cannot see each other by mistake | Someone wants to host it for many teams. Then: one database file per team, not one shared one |
| Files on the disk, not in S3 | Works on any machine | The disk is the limit. `server/files.js` has six functions, so another kind of storage replaces only that file |
| Server-sent events, not WebSockets | Reconnects by itself and passes any proxy. Changes go up as ordinary requests | Shared typing (DM-56) needs less delay than a request gives |
| Merging by field, not a CRDT everywhere | Easy to read, check, and undo. Records stay plain JSON | DM-55 says people really do collide |
| No packages on the server | Nothing to update in a hurry | DM-54 and DM-56, each kept in one place |

## What could go wrong

| Risk | What stands against it |
| --- | --- |
| The machine is lost | Enable the independent mounted copy and rehearse restore (DM-48) |
| A bad update | Copies before each step (DM-46), and one image for each version |
| A closed project leaks through a side door, such as search or a file address | One function decides who may see what, and one test asks in every way (DM-57) |
| A harmful file | Only pictures, PDFs, and plain text open in the browser; the rest is downloaded. Reading them runs apart (DM-54) |
| History and files fill the disk | Limits, 90 days, and a warning in Settings at 80% |

## Not planned

Billing, mail, chat, calls, and a hosted service. AI features are not in this plan either; access keys (DM-60) would let someone connect their own.
