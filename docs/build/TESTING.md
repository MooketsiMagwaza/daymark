# Testing

![Tests written for each part](../images/tests.svg)

A change is finished when a test would fail without it.

| Suite | Command | Covers |
| --- | --- | --- |
| Design check | `npm run check:design` | Raw values, component markup in the wrong place, generated documents that are out of date |
| Unit | `npm test` | Records, the server and its files, file format, repair, parsing, contrast, escaping, drawing with no data |
| Browser | `npm run build && npm run test:browser` | The built site, clicked and typed through, and an accessibility audit |
| Tools | `node tests/tools.mjs`, part of the browser suite | Canvas, pages, and library driven by pointer and keys, and that every screen fits its window |
| Desktop | `npm run test:desktop` | Reading, writing, refusing, and keeping files |

## Browser tests

They run against `dist/`, so build first. Chromium comes from the system. Firefox and WebKit are Playwright's own copies.

```sh
npx playwright-core install firefox webkit
ENGINE=firefox WORKERS=3 npm run test:browser
FULL=1 npm run test:browser      # full messages for failures
npm run test:team                # two people, two browsers, one server
TIMES=1 npm run test:browser     # the slowest checks
SHARD=1/2 WORKERS=3 npm run test:browser & SHARD=2/2 WORKERS=3 npm run test:browser   # two halves at once
```

- Run Firefox with `WORKERS=2` at most. With three pages at once, Playwright's Firefox sometimes closes itself partway through.
- Run Firefox alone. Its tests have timed out when other work shared the machine, then passed by themselves.
- The desktop tests here use a stand-in for the Rust side. The real file handling is tested in Rust.
- `settled(page)` waits for entrances to finish. Use it before measuring where something is.
- Scrolling closes a menu, so bring an item into view before opening its menu.

## The journey

`tests/journey.mjs` follows one project from the landing page to a restored backup. The browser suite runs it at full speed. `npm run demo` films the same steps.

## Look at it

Tests do not see an ugly page. Before finishing anything visible, look at 1440 and 390 px in both color modes, and at the screen with nothing in it.
