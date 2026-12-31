# Packages

Four packages reach the browser or the build. The team server has none. A test fails when something is added here or there and not both.

## In the app

| Package | Version | Licence | Why it is here | Without it |
| --- | --- | --- | --- | --- |
| [astro](https://astro.build) | 7.5 | MIT | Builds every page once, so the first picture needs no script | A build script of our own |
| [idiomorph](https://github.com/bigskysoftware/idiomorph) | 0.8 | 0BSD | Changes only the parts of a page that differ, so focus and typing survive | Focus and scroll kept by hand |
| [ical.js](https://github.com/kewisch/ical.js) | 2.2 | MPL-2.0 | Reads calendar files, with repeats and time zones. Loaded only when one is read | Wrong times twice a year |
| [fflate](https://github.com/101arrowz/fflate) | 0.8 | MIT | Reads and writes Solo ZIP backups on demand | A separate export for every file |

## In the desktop app

| Crate | Licence | Why it is here |
| --- | --- | --- |
| [tauri](https://tauri.app), tauri-build | Apache-2.0 or MIT | The window, using the system's own browser. The installer stays small |
| tauri-plugin-dialog, tauri-plugin-opener | Apache-2.0 or MIT | Choosing a folder; opening a file in its own app |
| serde, serde_json | Apache-2.0 or MIT | Passing records between the page and the disk |
| notify | CC0-1.0 | Notices edits made in other apps |
| ureq | Apache-2.0 or MIT | Reads one calendar address, and only that |

## Only while building and testing

| Package | Licence | Why it is here |
| --- | --- | --- |
| @tauri-apps/cli | Apache-2.0 or MIT | Builds the installers |
| playwright-core | Apache-2.0 | Drives real browsers |
| axe-core | MPL-2.0 | Finds accessibility faults |
| tempfile | Apache-2.0 or MIT | A throwaway folder for each file test |

### SVG tooling

For [issue #34](https://github.com/MooketsiMagwaza/daymark/issues/34), `package.json` overrides only SVGO’s `css-select` and `css-what`. The lockfile resolves the updated `domutils` through that branch. These versions are outside SVGO 4.1’s declared ranges. All 11 public SVGs and a separate selector test produced identical output with the updated optimizer. At the next Astro or SVGO upgrade, try removing the overrides in a clean checkout, then rerun the audit, build and asset comparison.

## Built in, so not installed

| Need | Used instead |
| --- | --- |
| Web server, database, passwords | `node:http`, `node:sqlite`, `node:crypto` |
| Live changes | Server-sent events, which every browser has |
| Tests | `node:test` |
| Styles, state, components | CSS variables and plain functions |

## What we publish

| Package | Where | Made by |
| --- | --- | --- |
| Team server, as a container | The repository's packages (`ghcr.io`) | Pushing a version tag |
| Installers: `.deb`, `.rpm`, AppImage, Windows, macOS | A draft release | Pushing a version tag, or `scripts/release/build.sh` |
