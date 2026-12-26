# Daymark

A local-first home for one person's projects. Astro static site, plain JavaScript renderers, plain CSS, no framework. `src-tauri/` is the desktop app, which saves the same data as files.

- Before changing anything visible, use the `daymark-design` skill. Do not design one-off screens or components.
- `npm run check` runs the design lock and unit tests. `npm run build && npm run test:browser` drives the built site. `npm run test:desktop` tests file handling.
- Code map: `docs/ARCHITECTURE.md`. What to do next: `docs/WORK_ORDERS.md`.
- Record finished work in `CHANGELOG.md`; record reasons and checks in `DEVLOG.md`.
- Commits and pull requests carry no AI attribution.
