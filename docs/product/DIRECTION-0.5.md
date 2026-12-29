# Where Daymark was going (0.4 to 0.5)

> Replaced on 2026-12-28 by [DIRECTION.md](DIRECTION.md). Kept for its research.

2026-12-26. **Accepted by the owner the same day.** Version 0.4.0 builds stages 1 to 3 and the tags and map from stage 5. Three details changed while building: no search index was needed, the desktop app rereads the folder on focus instead of watching it, and the licence is AGPL-3.0-or-later. No users have been interviewed; market facts come from the sources at the end, several of them secondary.

## Recommendation

Make Daymark an **open-source, local-first home for personal projects**: your files, notes, plans, and schedule for each project, connected on one board. Do not build a replacement for Outlook, Teams, Meet, Figma, and Notion.

> Daymark shows everything a project is made of, and when you will work on it. It runs on your computer and leaves your files where they are.

## The three directions

| | A. Whole workplace | B. Local project home | C. Portfolio demo only |
| --- | --- | --- | --- |
| What | Mail, chat, calls, design, documents, calendar for teams | Files, notes, board, and timeline for one person | Today's site, polished |
| Competes with | Microsoft 365, Google Workspace, Notion; Nextcloud in open source | Obsidian, TagSpaces, Logseq | Nobody |
| Needs | Servers, accounts, calls, mail security, support, a team | A desktop app and good file handling | Little |
| One person can finish it | No | Yes, in stages | Yes |
| Useful to its maker | Only once others join | From the first version | No |
| As portfolio work | Reads as a mockup | Shows design, systems, and real engineering | Shows design |
| Verdict | **No** | **Yes** | The fallback; B includes it |

### Why not the whole workplace

- **It exists.** Nextcloud already offers open-source files, calls, chat, mail, and calendar, self-hosted [1]. Notion has added mail and calendar [2]. AFFiNE joins documents, whiteboards, and databases [3].
- **Each part is a product.** Reliable mail or video calls are years of work for teams. Google requires a yearly outside security assessment for apps that pass restricted Gmail data through a server [4].
- **It needs everyone at once.** Chat and calls are worthless until colleagues move too.

The useful wish inside it is *one place to see everything*. That can be met by **linking** to those tools instead of rebuilding them.

### Why the local project home

- It matches what the owner described wanting personally, so there is one real user from day one.
- No accounts, server, or running costs.
- The strongest existing screens (Timeline, Projects, Notes) are the ones it needs.

### The honest risk

Obsidian is close: free, local files, a graph, a canvas, and table views [5], with task and calendar plugins; one lists about 2.9 million downloads [6]. TagSpaces organises and tags local files, with calendar and mind-map views in its paid edition [7]. WorkTwill groups files without moving them [8].

In this search no tool was found that joins **real folders, a project board, and a schedule** as its main idea without plugins. That is a gap in a short search, not proof of demand. Daymark has to win on being ready and clear at once: open it, point it at a folder, see the project. If a week in Obsidian with a calendar plugin already satisfies the owner, that is worth knowing before building.

## What happens to each screen

| Now | Becomes | Why |
| --- | --- | --- |
| Overview | Stays: today, across projects | |
| Projects | **The centre.** Each has Files, Board, Timeline, Notes | |
| Timeline | Stays, per project and overall | The strongest screen |
| Issues | Stays. Call them Tasks if the product is for hobbyists | "Issue" is a software-team word |
| Notes | Stays, saved as Markdown files | |
| Chat | **Project log**: dated notes to yourself | One person has nobody to chat with; the message design is reused |
| Meetings | An event on the Timeline with a join link | Meet and Teams stay where they are |
| Activity | **History** made from real changes | The sample hours mean nothing |
| Mail | Cut. A mail can be linked by its web address | |
| Figma | Not rebuilt. Link a design to a board; sketch simple plans on it | |
| Google Calendar | Later: read a calendar file or subscription | |

## The file system

**Both ways of storing, with linking as the default.**

- **Linked:** Daymark remembers where a file or folder is. It never moves, renames, or deletes the original.
- **Kept in Daymark:** new notes, boards, and files dropped in with "Keep a copy" go into one ordinary folder you choose.

```
Daymark/
  Garden shed/
    project.json        name, tone, dates, tasks, links
    notes/plan.md       readable anywhere
    mindmaps/*.md       mind maps, as nested lists
    board.canvas        positions and connections
    files/              copies you asked to keep
  .daymark/index.db     search index; can be deleted and rebuilt
```

| Decision | Choice | Reason |
| --- | --- | --- |
| Links | A record in `project.json`, not a system symlink | Works the same on Linux, macOS, and Windows, and can carry tags and notes |
| File moved outside the app | Show "Missing", offer to find it by name and size | Never drop a link silently |
| Files as the truth | Markdown, JSON, and `.canvas` | Work outlives the app |
| Board format | JSON Canvas: open, MIT, with text, file, link, and group nodes [9] | Boards also open in Obsidian |

## Board, tree, and graph

They are three views of the same records.

| View | Answers | Notes |
| --- | --- | --- |
| **Tree** | Where is it? | Folders on the left, as people expect |
| **Board** | How does it fit together? | You place cards and draw connections. The main new screen |
| **Timeline** | When? | Drag a card from the board or tree to schedule it |
| **Graph** | What is connected that I forgot? | Drawn automatically from links and tags. Build last: impressive, but used less than the board |

This is the part to be known for: **drag a file onto the board, connect it to a task, drag the task onto a day.**

## How it runs

- **Desktop app with Tauri**, using the present interface. A website cannot do this well: folder access is missing in Firefox and Safari [10].
- **The website stays** as the demo, with sample data and the same interface.
- The planned repository layer ([DEMO_DATABASE.md](../architecture/DEMO_DATABASE.md)) still fits. The website uses the browser adapter; the desktop app gets one that reads and writes files.
- To test first: watching large folders, and links inside watched folders. The documentation found did not settle how Tauri handles the second [11].

## Order of work

Each stage is useful by itself. Stop after any of them and there is still something to show.

| Stage | Build | Move on when |
| --- | --- | --- |
| 0 | Use Obsidian with a calendar plugin for one real project for a week. Write down what annoys you | The list describes something Daymark would do better |
| 1 | Cut to the new shape; create and edit projects; project page; real data layer | You can run a project of your own in it |
| 2 | Desktop app: choose a folder, tree, linked files, notes as Markdown | You use it for two weeks without going back |
| 3 | Board, with drag to Timeline | The three-step drag above works |
| 4 | Release: licence, installers, short video, contributor guide | Someone else installs it unaided |
| 5 | Tags, graph, calendar subscription | People ask |

Not planned: accounts, teams, sync, mail, calls. Sync can be any folder service the user already has.

## Licence

**MIT** if the aim is portfolio and reach. **AGPL-3.0** if it matters more that nobody sells a closed version; AppFlowy and TagSpaces' core use it. MIT is recommended here. Bundled fonts (OFL) and Idiomorph (0BSD) allow either.

The artwork is AI-generated. Under US Copyright Office guidance, images made wholly by AI are not protected [12], so expect others to be free to reuse them. Say so beside the licence, and check the terms of the generator used. This is not legal advice.

## Sources

1. [Nextcloud Hub](https://nextcloud.com/blog/nextcloud-hub-european-microsoft-365-google-workspace-alternative/) (vendor)
2. [Notion 2.50, Mail](https://www.notion.com/releases/2025-04-15), [Mail and Calendar settings](https://www.notion.com/releases/2026-04-17)
3. [AFFiNE overview](https://betterstack.com/community/guides/tools/affine/)
4. [Google: restricted scope verification](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)
5. [Obsidian pricing](https://obsidian.md/pricing), [feature summary](https://www.eesel.ai/blog/obsidian-pricing)
6. [TaskNotes](https://community.obsidian.md/plugins/tasknotes), [Full Calendar](https://community.obsidian.md/plugins/obsidian-full-calendar)
7. [TagSpaces Pro](https://www.tagspaces.org/products/pro/), [source and licence](https://github.com/tagspaces/tagspaces)
8. [WorkTwill](https://github.com/milesnorthstar/worktwill)
9. [JSON Canvas 1.0](https://jsoncanvas.org/spec/1.0/)
10. [Folder picker support](https://caniuse.com/mdn-api_window_showdirectorypicker)
11. [Tauri file system plugin](https://v2.tauri.app/reference/javascript/fs/)
12. [Copyright Office guidance](https://www.copyright.gov/ai/ai_policy_guidance.pdf), [2025 report summary](https://datamatters.sidley.com/2025/02/07/u-s-copyright-office-issues-report-on-artificial-intelligence-and-copyrightability/)
