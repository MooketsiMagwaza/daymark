# Set up

You need Node 22.23.4 or newer. The desktop app also needs [Rust and the Tauri system packages](https://v2.tauri.app/start/prerequisites/).

## Run it

```sh
npm ci
npm run dev -- --port 4327                # http://127.0.0.1:4327
git config core.hooksPath .githooks       # run the quick check before each commit
```

`npm run desktop` opens the desktop app with the same interface.

## Where to look first

| You want to | Open |
| --- | --- |
| Try the product | `/dashboard/?tour=1` |
| See every component, live | `/design/` |
| Find the file that owns something | [Architecture](../ARCHITECTURE.md) |
| Change something common | [Recipes](RECIPES.md) |
| Know what comes next | [Work orders](../WORK_ORDERS.md) |

## Commands

| Command | Does |
| --- | --- |
| `npm run dev` | Runs the site and reloads it when a file changes |
| `npm run build` | Checks the design rules, then writes `dist/` |
| `npm run check` | Design rules, generated documents, and unit tests |
| `npm run test:browser` | Drives the built site |
| `npm run test:desktop` | Tests file handling in Rust |
| `npm run docs:tokens`, `npm run docs:guide` | Rewrites the token list and the help pages |
| `npm run samples` | Makes the sample documents again. Needs Chromium, `pdftoppm`, and `ffmpeg` |
| `npm run measure` | How the team server behaves with a large workspace and 25 people |
| `npm run shots` | Photographs the app for the landing page |
| `npm run demo` | Films one project from start to finish |

## What we depend on

Three packages ship: Astro, which writes the HTML; Idiomorph, which changes only the parts of a page that differ; and ical.js, which reads calendar files and loads only when one is read. There is no interface framework, state library, or CSS framework. Before adding a package, write down in the dev log why the platform cannot do it.
