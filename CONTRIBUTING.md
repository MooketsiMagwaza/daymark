# Contributing

Daymark is a place for the things a small team is making. It is a portfolio project. Before starting something large, open an issue so we can agree on it. These will not be added: billing, mail, chat, and calls. [The direction](docs/product/DIRECTION.md) says why.

## Set up

```sh
npm ci
npm run dev -- --port 4327
git config core.hooksPath .githooks
```

For the desktop app, also install [Rust and the Tauri system packages](https://v2.tauri.app/start/prerequisites/), then run `npm run desktop`.

## Make a change

1. Find your way with the [code map](docs/ARCHITECTURE.md) and the [recipes](docs/build/RECIPES.md). Open work is in [work orders](docs/WORK_ORDERS.md).
2. For anything people see, follow [the design skill](.claude/skills/daymark-design/SKILL.md). New screens are built from existing parts, and the design check enforces it.
3. Change records only through `commit()` in `runtime.js`, so Undo works.
4. Add a test that fails without your change.
5. Run the checks:

   ```sh
   npm run check
   npm run build && npm run test:browser
   npm run test:desktop
   ```

6. Add a line to `CHANGELOG.md`, and your reasons to `DEVLOG.md`.

## Promises to keep

- Linked files are never moved, renamed, or deleted.
- The app writes only inside the chosen folder, and keeps a copy of anything it replaces or removes.
- Nothing is sent anywhere except a team's own server. The desktop app uses the network only to read a calendar address someone entered.
- The server has no packages.
- Changes are sent as the fields that differ, so nobody overwrites a teammate.
- A folder written by an older version still opens.

## Licence

Contributions are accepted under [AGPL-3.0-or-later](LICENSE), the licence of the project.

## Release

See [releasing](docs/build/RELEASING.md).
