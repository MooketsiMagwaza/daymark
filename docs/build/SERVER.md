# Team server

Teams is in development. These instructions are for testing a server you control. The public trial runs Solo. Read [the API](API.md) and [launch checks](OPERATIONS.md) before sharing access.

One Node process, one SQLite file, one folder of files, no packages. It serves the same pages as the demo and adds accounts, roles, shared files, and live changes. What comes next is in [the engine](../product/ENGINE.md).

![The path of one change: Ada drags a card, only what differs is sent, the server checks and saves it, and Mo sees it move](../images/change.svg)

## Set it up

You need Docker or Podman, with Compose. Then:

```sh
./setup.sh
```

It asks who should be able to open it, starts it, and gives you a link to name the team and make your account. Then invite people from Settings. Run it again to update: your answers (in `.env`) and your data stay.

| Without questions | For |
| --- | --- |
| `./setup.sh --local` | This computer and the network around it |
| `./setup.sh --domain daymark.example.com` | The internet. Point the domain at the machine and open ports 80 and 443 first; [Caddy](https://caddyserver.com) gets the certificate and renews it |
| `./setup.sh --demo` | Only the demo: no accounts, and nothing saved on the server |

A new team starts empty. The sample projects can be added from Today or Settings, and undone.

Without a container: `npm ci && npm run build && npm run server`. Behind a proxy of your own: set `DAYMARK_URL` and `DAYMARK_PROXY=1`, and let the proxy pass answers on as they come.

The demo alone needs no server. `npm run build` writes it to `dist/`, for any static host.

## Settings

In `.env`, or in the environment.

| Setting | Usual | Meaning |
| --- | --- | --- |
| `DAYMARK_PORT`, `DAYMARK_BIND` | `4330`, `0.0.0.0` | Where the container can be reached. `127.0.0.1` means only from this machine |
| `DAYMARK_URL` | | The address people open. With `https:` it turns on secure cookies |
| `DAYMARK_PROXY` | | `1` behind a proxy, so limits count people and not the proxy. Leave it out otherwise: without a proxy anyone could fake their address |
| `DAYMARK_DOMAIN` | | The name Caddy gets a certificate for |
| `DAYMARK_DEMO` | | `1` serves only the demo |
| `DAYMARK_SETUP_CODE` | made by `setup.sh`, or at each start | The code that makes the first owner. It does nothing after that |
| `DAYMARK_FILE_MB`, `DAYMARK_STORAGE_GB` | `50`, `5` | The largest file, and all files together |
| `DAYMARK_BACKUPS` | `7` | How many daily copies to keep. `0` turns them off |
| `PORT`, `HOST`, `DAYMARK_DATA` | `4330`, `127.0.0.1`, `data` | Without a container: where it listens, and the folder with the data |

## Look after it

```sh
docker compose exec daymark node server/main.js backup /data/before-moving  # safe while it runs
docker compose cp daymark:/data/before-moving ./before-moving               # and off this machine
docker compose exec daymark node server/main.js reset ada@example.com       # a link for a new password
curl localhost:4330/api/health
```

Use `podman` in place of `docker` if that is what you have.

The server keeps seven daily copies in `/data/backups` by default. Set `DAYMARK_BACKUP_ROOT` to an existing writable mount on a separate disk to also keep independent copies in its `daymark-backups/YYYY-MM-DD` folders. In a container, pass the variable and bind the mount into the service. Verify that the mount is present. Keep the backup root private and outside the web root.

To rehearse recovery, choose a **new path that does not exist**. The source must be a completed backup containing `daymark.db` and `files/`. With Node and both paths accessible, run

```sh
DAYMARK_DATA=/srv/daymark-restored node server/main.js restore /mnt/archive/daymark-backups/2026-12-30
```

Recovery checks the database, applies upgrades on a copy and verifies the content digest of each required file before moving the prepared directory into place. Test the restored copy on an isolated port. Stop writes and reconcile later changes before switching over. Keep the old data until you have verified the new service.

## Who can do what

| | Look | Change work | Invite, change roles, remove people |
| --- | --- | --- | --- |
| Viewer | Yes | | |
| Member | Yes | Yes | |
| Owner | Yes | Yes | Yes |

A team always has at least one owner. Someone who is removed is signed out at once; their name stays on what they did.

## How changes meet

- A change is sent as the fields that differ, never as the whole record. Ada renames a task while Mo moves it: both stay.
- Cards on a board and branches of a mind map are compared one by one, so two people can work on the same board.
- The same field at the same moment: the later save wins. The text of one block on a page is one field.
- Each change is saved whole or not at all, and gets the next revision number. On reconnect the browser asks for changes since a valid cached revision or falls back to a full copy.
- Offline, changes wait in the browser and are sent later. Each has an id, so a repeated one is done once.
- Undo puts back only the fields you changed.
- Settings and calendars belong to the account, and nobody else sees them.

## What keeps it safe

- Passwords are kept as scrypt hashes. The database stores fingerprints of sessions, invitations and reset links. It contains private workspace content. Protect the database and every copy.
- The session cookie cannot be read by scripts. Every change must come from the same site and be JSON.
- After 8 wrong tries, that address waits 15 minutes for that account.
- Links in the address use the part after `#`, which browsers never send, so they are in no log.
- Pages run only the scripts they were built with. Records are cleaned on the server before anyone else gets them.
- Files people add open in the browser only if they are pictures, PDFs, or plain text. Anything else, web pages and SVG included, is downloaded.
- The container runs without root, on a read-only disk, with no extra rights.

## Files

| File | Owns |
| --- | --- |
| `server/main.js` | Settings, starting, the demo, daily copies, `backup`, `restore` and `reset` |
| `server/recovery.js` | Backup rotation, staging and integrity checks |
| `server/search.js` | SQLite FTS5 index for team pages |
| `server/metrics.js` | Owner metrics and optional Prometheus collector |
| `server/app.js` | Requests, roles, live streams, pages |
| `server/store.js` | Database upgrades, revisions, writes and page history |
| `server/files.js` | The files people add: storing, reading, limits, copies |
| `server/auth.js` | Passwords, tokens, limits |
| `src/scripts/data/patch.js` | The difference between two versions. The server, the browser, and Undo share it |
| `src/scripts/data/team-store.js` | The browser's half: outbox, echo, offline |
| `src/scripts/team.js` | Signing in, who is here, roles |

## Limits

One team per server. No email is sent: you pass on invitation and reset links yourself. “Export” saves what was written, not the files people added; those are in the backup. A file is removed from the server a week after the last record that used it is gone. A first load gets the whole workspace, which is felt from about 50,000 pages; see [the engine](../product/ENGINE.md).
