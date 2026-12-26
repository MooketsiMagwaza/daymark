# Contributing

Daymark is a home for one person's projects. Before starting something large, open an issue so we can agree on it. These will not be added: accounts, teams, a server, mail, and calls. [The direction](docs/product/DIRECTION.md) says why.

## Set up

```sh
npm ci
npm run dev -- --port 4327
git config core.hooksPath .githooks
```

For the desktop app, also install [Rust and the Tauri system packages](https://v2.tauri.app/start/prerequisites/), then run `npm run desktop`.

## Make a change

1. Find your way with the [code map](docs/ARCHITECTURE.md). Open work is in [work orders](docs/WORK_ORDERS.md).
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
- Nothing is sent anywhere. The one use of the network is reading a calendar address someone entered.
- A folder written by an older version still opens.

## Licence

Contributions are accepted under [AGPL-3.0-or-later](LICENSE), the licence of the project.

## Release

1. Set the version in `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`. `npm test` checks that they agree.
2. Run every check above, then `npm run desktop:build` on each system you are releasing for.
3. Linux packages need a system library at least as new as the machine that built them. Build on the oldest system you want to support.
