# Testing

![Tests written for each part](../images/tests.svg)

A change is finished when a test would fail without it.

| Suite | Command | Covers |
| --- | --- | --- |
| Design check | `npm run check:design` | Raw values, component markup in the wrong place, generated documents that are out of date |
| Unit | `npm test` | Records, the server and its files, file format, repair, parsing, contrast, escaping, drawing with no data |
| Browser | `npm run build && npm run test:browser` | The built site, clicked and typed through, and an accessibility audit |
| Tools | `node tests/tools.mjs`, part of the browser suite | Canvas, pages, and library driven by pointer and keys, and that every screen fits its window |
| Interactions | `npm run test:interactions` | Runs isolated Solo sessions against the production content policy. Tests context menus, deletion decisions, calendar gestures, mobile sheets, focus and visual preferences. |
| Desktop | `npm run test:desktop` | Reading, writing, refusing, and keeping files |

## Browser tests

They run against `dist/`, so build first. Chromium comes from the system. Firefox and WebKit are Playwright's own copies.

```sh
npx playwright-core install firefox webkit
ENGINE=firefox WORKERS=2 npm run test:browser
FULL=1 npm run test:browser      # full messages for failures
npm run test:team                # two people, two browsers, one server
TIMES=1 npm run test:browser     # the slowest checks
```

- Chromium also sends continuous touch events for swipes, holds and cancellation. Firefox and WebKit run the tap, pointer and keyboard cases. Linux WebKit does not certify iOS Safari.
- Run Firefox with `WORKERS=2` at most. With three pages at once, Playwright's Firefox sometimes closes itself partway through.
- Run Firefox alone. Its tests have timed out when other work shared the machine, then passed by themselves.
- The desktop tests here use a stand-in for the Rust side. The real file handling is tested in Rust.
- `settled(page)` waits for entrances to finish. Use it before measuring where something is.
- Scrolling closes a menu, so bring an item into view before opening its menu.

### WebKit on shared runners

[Issue #33](https://github.com/MooketsiMagwaza/daymark/issues/33) reported 12 timeouts while Playwright waited for controls to stop moving. In [run 52878757565](https://github.com/MooketsiMagwaza/daymark/actions/runs/52878757565), all 87 WebKit browser checks passed in 132 seconds, followed by 37 tools checks in 53 seconds. Chromium took 111 seconds for both suites. WebKit ran one worker and Chromium ran three. This comparison cannot establish whether software rendering, shadows or Safari itself caused the original timeouts.

CI splits the browser checks between two WebKit machines. Each keeps one worker and the existing shared-runner timeout allowance. The first also runs the team suite. The second runs the tools suite once. Only `tests/browser.mjs` reads `SHARD`, so running `npm run test:browser` on both machines would repeat the tools suite.

To reproduce the split after building, run these commands separately. On one machine run them in sequence.

```sh
ENGINE=webkit WORKERS=1 PACE=3 TIMES=1 SHARD=1/2 node tests/browser.mjs
ENGINE=webkit PACE=3 npm run test:team
ENGINE=webkit WORKERS=1 PACE=3 TIMES=1 SHARD=2/2 node tests/browser.mjs
ENGINE=webkit WORKERS=1 PACE=3 node tests/tools.mjs
ENGINE=webkit PACE=3 npm run test:interactions
```

For a normal-timeout comparison, run `ENGINE=webkit WORKERS=1 TIMES=1 npm run test:browser` on an idle host. Compare the slowest checks and record any Playwright stability waits with `FULL=1`. A real Mac with Safari is still needed for the device check.

## Interaction coverage

Use `BUILD_DIR` for another Astro output directory and `ONLY` for part of an interaction test name. Each scenario starts with its own browser profile. A page exception, external request or call to a team endpoint fails the scenario. Chromium handles recorded touch sequences through the browser input protocol. Firefox and WebKit use supported taps, keyboard and pointer operations. Run on physical hardware as well to evaluate virtual keyboards, assistive input, haptics and browser gestures.

## The journey

`tests/journey.mjs` follows one project from the landing page to a restored backup. The browser suite runs it at full speed. `npm run demo` films the same steps.

## Look at it

Tests do not see an ugly page. Before finishing anything visible, look at 1440 and 390 px in both color modes, and at the screen with nothing in it.
