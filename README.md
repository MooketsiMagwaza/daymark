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

## Screens

| Route | Screen | Try |
| --- | --- | --- |
| `/` | Product home | Read what is real and what is simulated |
| `/dashboard/` | Overview | Switch Today and This week; select a number to see its records |
| `/projects/` | Projects | Open a card for its issues, notes, and people |
| `/tasks/` | Issues | Press C to create one; right-click a row |
| `/timeline/` | Timeline | Drag a card, then Undo |
| `/notes/` | Notes | Press Enter for a new block |
| `/chat/`, `/mail/`, `/meetings/`, `/activity/` | Simulated screens | Nothing is sent |
| `/settings/` | Settings | Change mode and accent, or reset the demo |
| `/design/` | Design system | Tokens, components, templates, and rules |

Press **?** for shortcuts and **Ctrl/Cmd+K** to search. Changes stay in the current browser. The sample week starts May 19, 2025.

## Checks

```sh
npm run check          # design lock and unit tests
npm run build && npm run test:browser   # the built site in Chromium
git config core.hooksPath .githooks     # run the first check before each commit
```

## Building something new

Start from [the design skill](.claude/skills/daymark-design/SKILL.md). Screens are arranged from existing components and tokens; the build fails if a stylesheet invents its own values.

## Documentation

- [Work orders](docs/WORK_ORDERS.md): what is done and what comes next
- [Design language](DESIGN.md) and [exact specifications](docs/design/)
- [Architecture](docs/ARCHITECTURE.md) and [theming](docs/THEMING.md)
- [Everything else](docs/README.md): audits, research, the original brief
- [Changelog](CHANGELOG.md) and [dev log](DEVLOG.md)
