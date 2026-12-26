# Daymark

Daymark is a full-viewport studio workspace prototype built with Astro. The product home introduces the workspace. Inside, projects, issues, calendar events, notes, and conversations link to the records behind them.

## Run locally

Use Node 22.23.4 or newer.

```sh
npm ci
npm run dev -- --port 4327
```

Open the URL printed by Astro. The product home is at `/` and the workspace overview is at `/dashboard/`.

```sh
npm run build
npm run preview
```

Astro generates static HTML in `dist/`. Deploy that directory to a static host that serves directory indexes.

## Explore the workspace

| Route | Screen | Try |
| --- | --- | --- |
| `/` | Product home | Preview the agenda over the landscape, open the workspace, or jump to an app page. |
| `/dashboard/` | Overview | Switch Today and This week. Select the focus goal or an issue count to inspect its calculation. |
| `/projects/` | Projects | Open an illustrated project card to see its issues, notes, owner, and completion calculation. |
| `/tasks/` | Issues | Create an issue, switch List and Cards, or filter by project and status. |
| `/timeline/` | Timeline | Switch Cards, Blocks, and Table. Drag an event, open an analytics panel, or archive and restore an issue. |
| `/notes/` | Notes | Add paragraphs, headings, and checklist blocks to a page. |
| `/chat/` | Chat | Post in a demo channel, reply in a thread, or open a linked note or issue. |
| `/mail/` | Mail | Read or reply to a demo message and save a message to the local outbox. |
| `/meetings/` | Meetings | Inspect a scheduled issue or open a demo room. |
| `/activity/` | Activity | Compare sample weeks and inspect the time entries behind a bar or total. |
| `/settings/` | Settings | Change color mode and accent palette, toggle motion and artwork, or replay the overview loader. |

The `/home/` route also opens the product home. The product home has a top navbar. Every workspace page uses the sidebar, including the **Connect** group for Chat, Mail, Meetings, and Activity. At smaller widths, that sidebar opens from the menu button. Open global search with **Command/Ctrl+K**.

Changes persist in the current browser. The initial schedule starts May 19, 2025. Activity uses a separate, fixed demo log. The overview and home share the grass and wind scene. Turn artwork or motion off in Settings. Chat, Mail, and meeting rooms simulate those workflows locally.

## Documentation

- [Design and interaction guide](DESIGN.md) covers reference choices, screen behavior, responsive layout, and motion.
- [Architecture and data](docs/ARCHITECTURE.md) covers rendering, routes, state, persistence, and metric calculations.
- [CSS and theming](docs/THEMING.md) covers the stylesheet map, tokens, palettes, and theme verification.
- [Changelog](CHANGELOG.md) records changes by version.
- [Dev log](DEVLOG.md) records implementation decisions and verification.
