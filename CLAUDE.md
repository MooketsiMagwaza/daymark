# Daymark

A home for a small team and its projects. A portfolio project. Astro static site, plain JavaScript renderers, plain CSS, no framework. `server/` is the team server (Node and SQLite, no packages). `src-tauri/` is the desktop app, which saves the same data as files.

- Before changing anything visible, use the `daymark-design` skill. Do not design one-off screens or components.
- `npm run check` runs the design lock and unit tests. `npm run build && npm run test:browser` drives the built site. `npm run test:team` drives two people on one server. `npm run test:desktop` tests file handling.
- Why it looks like this: `docs/product/DIRECTION.md`. Code map: `docs/ARCHITECTURE.md`. What to do next: `docs/WORK_ORDERS.md`.
- Record finished work in `CHANGELOG.md`; record reasons and checks in `DEVLOG.md`.
- Work on a branch, open a pull request, merge it when the checks pass. Commits and pull requests carry no AI attribution.
