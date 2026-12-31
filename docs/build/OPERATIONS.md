# Launch and operations

Solo is the public trial. Teams is a local development build. The public homepage never asks for a server, payment or credentials. There is no hosted team signup.

## Pick a runtime

| Entry point | Data home | What to tell a tester |
| --- | --- | --- |
| `/` and `/dashboard/` | This browser profile and origin | Try it solo opens Today. Sample work is editable. Clearing site storage removes it. |
| `/project/?id=form-01` | The same Solo workspace | Try Form 01 adds the zine once. It does not replace other projects. |
| `/downloads/` | Versioned files copied into the site when available | Windows uses a folder. The offline Android preview has its own private browser storage. |
| `/docs/` and `/docs/api/` | Static pages with local search | The API reference describes the development server. |
| Local Node service at `127.0.0.1:4330` | SQLite and a sibling files directory | Owner setup, invites, sign-in and access control are local experiments. |

For a web trial run `npm ci`, `npm run build` and `npm run preview`. Serve the contents of `dist/` over HTTPS when publishing. Preserve directory indexes, the base path and content types. Never publish a data folder, credentials or the setup URL. A static host requires no database. Help and Settings explain how to export work. Use a Solo ZIP to move projects with attached files. The browser archive limit is 128 MB. The Android export bridge accepts up to 25 MB. Reopen an attachment after importing. A JSON export is not a server backup.

## Keep phones light

Astro renders the public home at build time. Its scroll helper runs without importing the editor. The film waits for Play, the screen gallery loads lazily, and calendar parsing loads separately. A phone opens a day. The task list replaces the grid when tapped. A larger tablet fits the week and the side queue in landscape. Use the sidebar button to expand labels. Scrolling and drawing have separate modes on a mind map.

Solo keeps records in local storage and browser file blobs separately. Storage can fill up or be evicted. Avoid parsing a second SQLite database in the browser for a small personal workspace. A credible next step for larger workspaces is to measure serialization and move changed records to IndexedDB in a worker. Retain the original snapshot until a readback matches it. Consider SQLite in a worker only if local queries justify the extra download, memory and migration work.

Test at 320, 390, 768, 820 and 1024 CSS pixels in both orientations. Also try a real low-memory device with a current browser. Check cold load, keyboard open, long titles, increased text size, back, undo, airplane mode, storage failure, reload and export/import. Measure responsiveness with a large workspace. Emulation alone cannot certify an inexpensive phone. A browser trial needs a host to load after a cold start. Only the APK bundles the site for offline startup.

## Build the previews

Use a root-path build. The Windows cross-build uses Podman, the release image and the Rust dependency cache. Android uses a JDK, the Android SDK build tools and platform, zip and an Android debug keystore. See the environment variables in the two preview scripts.

```sh
npm ci
npm run build
scripts/release/windows-preview.sh
scripts/release/android-preview.sh
node scripts/release/check-android.mjs
npm run build
node scripts/release/verify-solo.mjs --browser
```

For a clean static build without installers, use `node scripts/release/verify-solo.mjs --web-only --browser`. Pass the build’s `BASE_PATH` and `SITE_URL` environment again if applicable. Both packaging scripts take a snapshot of the Astro build. They exclude prior installers. The last build includes the new files and computes their SHA-256 values for the downloads page. The binaries under `public/downloads/` are local build outputs, excluded from Git. A clean deployment must generate or supply both files first. Missing files have no download button.

These are previews. Windows is unsigned. Android is debug-signed and has no network permission. Check a clean Windows install and upgrade, Android rotation, Back, file picker, export, uninstall and reinstall before sharing widely. Use a protected release signing key and a supported update path for production. Do not assume an app update will preserve a debug install.

## Local collaboration and monitoring

Use [the API quickstart](API.md) and [team setup](SERVER.md) in a disposable folder. Test with an owner, a member and a read-only viewer. Apply simultaneous changes, then drop a connection, retry a batch and revoke a session. Test full storage, slow uploads, a stale tab, conflicting edits and recovery from backup. Text currently resolves at field level. A future shared text editor needs explicit concurrent editing semantics.

Poll `GET /api/health` for readiness. An owner can read `GET /api/metrics` with the same session. The endpoint returns process-lifetime counters for completed requests, rejected 4xx responses, failed 5xx responses, aborted responses and requests taking at least a second. `p95UpperMs` is a histogram bucket ceiling, null before any completions, or `>5000`. It includes file transfers. The stream endpoint is excluded from latency. `streams` counts live connections, including multiple tabs. `schema` and `revision` describe the database. `storageBytes` and `capacityBytes` refer to uploads. Counters restart with the service. No user or document identifiers enter these metrics.

## Optional Prometheus and Grafana

A static Solo build has no collector and makes no telemetry requests. To measure traffic at a Node server, enable the Compose overlay in a fresh checkout. Use the Team default or set `DAYMARK_DEMO=1` for a Solo trial. Keep the same Compose project, environment and profiles on every command. Use a separate project and volume for experiments with an existing installation.

```sh
node deploy/monitoring/init.mjs
export DAYMARK_BIND=127.0.0.1
export COMPOSE_FILE=compose.yaml:compose.monitoring.yaml
docker compose config --quiet
docker compose up -d --build
docker compose ps
```

Wait for Grafana to finish its first startup and at least two successful 15-second scrapes. Run `node deploy/monitoring/check.mjs`. It checks the live target, evaluates all dashboard queries through Grafana and checks the six alert rules. For a local session, sign in to Grafana at `http://127.0.0.1:3000` as `admin` with the initial password in `.env.monitoring/grafana_password`. Keep this folder private. If you change the admin password, update the local password file used by the smoke check. Grafana reads the initial password only on first startup. Prometheus targets and alerts are at `http://127.0.0.1:9090/targets` and `/alerts` on the same host. Prometheus has no login. Keep both ports on trusted loopback interfaces. Change ports with `GRAFANA_PORT` and `PROMETHEUS_PORT` in the shell if necessary.

- **Traffic and health** shows the runtime, scrape status, uptime, firing alerts, process memory, CPU, and aggregate requests for Home, Today, projects, docs, downloads and installer files. Counts are successful full GET responses or cache validations. Reloads, bots and direct links count. Range downloads, partial responses and in-app route changes without a request do not. Use the trends to spot drop-offs. They cannot establish unique visitors, conversions or installs.
- **Team operations** shows API traffic and latency, active tabs and people, upload volume, capacity, disk space, backup age, accepted and repeated batches, changes by record type and overlapping page edits. This board needs the Team runtime. Empty intervals can have no latency samples. Backup age stays blank until a daily copy is observed. With two destinations it uses the older timestamp.
- **DM-55** compares consecutive committed text edits to the same existing block by different accounts within ten seconds. It excludes new blocks and replayed batches. Only the latest timestamp and per-process keyed fingerprints are held in memory for comparison, with a one-second cleanup timer and a 20,000-block limit. The collector receives totals. Check `increase(daymark_block_overlaps_total[14d])` alongside `increase(daymark_block_edits_total[14d])`. Evictions, process restarts and missing scrapes can undercount. Overlap alone cannot establish a conflict or lost work.

Prometheus stores 21 days locally. No owner session is needed. The `GET /metrics` listener requires a separate bearer credential, accepts no query string and has no published Compose port. To run it directly with Node after initialization, set `DAYMARK_METRICS_TOKEN_FILE=.env.monitoring/daymark_metrics` before starting the server. The listener defaults to `127.0.0.1:9464`. Use `DAYMARK_METRICS_HOST` and `DAYMARK_METRICS_PORT` only on a trusted network. Keep the listener behind a private tunnel or TLS across hosts. Rotate the token by replacing the file with a new random base64url token and recreating both Daymark and Prometheus. Leave the variable unset to disable the listener and optional analytics.

Prometheus evaluates local alerts for missing scrapes or schema readiness, sustained API failures and slow responses, upload capacity above 80%, disk availability below 10%, and overdue daily backups. Backup checks allow the initial six-hour job interval and flag observed copies older than 36 hours. No external notifications are configured. Before hosting, connect a notification channel and add an independent probe for the public URL. A successful scrape cannot detect a broken public proxy. Use `docker compose down` with the same overlay to stop this stack and retain its volumes.

## Database changes and recovery

Stop writes before an upgrade. With the old version, run `node server/main.js backup /path/to/new-backup` using the same DAYMARK_DATA as the running service. Confirm the backup contains daymark.db and files. Use the [restore command](SERVER.md) with a new destination that does not yet exist. Test the new binary against that copy first. Verify a login, expected revision, item counts, an attachment and a new write.

Server schema versions are separate from the Solo export format. See `server/store.js`. Version 1 creates the tables. Version 2 adds indexes for batch cleanup and session and invitation expiry. Version 3 adds page history. Startup runs pending steps and the version updates in one immediate transaction. Invalid or future versions stop startup. A failed step rolls back the transaction. Add changes only at the end of the migration list. Test a new database, an old one, reopening, failed DDL and a newer version.

If the upgrade fails, keep the failed directory intact, stop the service and run the prior binary with a separate restored copy of the pre-upgrade backup. Reconcile any newer work before switching traffic. Never edit the version to force a downgrade.

## Release gates

Run `npm run check`, `npm run build`, `npm run test:browser`, `npm run test:team` and `npm run test:desktop`. Check keyboard use, screen readers, reduced motion and contrast. Open both download links from the built site and compare digests. Keep Teams in development until hosting, transport, operational access, backup restores and incident ownership are in place.
