# Team server

One Node process, one SQLite file, no packages. It serves the same site as the demo and adds accounts, roles, and live changes.

```mermaid
flowchart LR
  A["Ada's browser"] -- "POST /api/changes<br/>only the fields that changed" --> S["server/app.js<br/>who is this, may they?"]
  S --> W["server/store.js<br/>clean, check, save"]
  W --> D[("daymark.db")]
  W -- "revision 42" --> S
  S -- "live stream" --> A
  S -- "live stream" --> B["Mo's browser"]
```

## Run it

```sh
docker compose up -d
docker compose logs daymark     # shows the setup code
```

Open `http://localhost:4330/signin/`, enter the setup code, and name your team. Then invite people from Settings.

Without a container: `npm ci && npm run build && npm run server`.

## Put it online

Put it behind something that adds HTTPS, and say what the address is. With [Caddy](https://caddyserver.com) that is one line, `daymark.example.com { reverse_proxy localhost:4330 }`, and:

```sh
DAYMARK_URL=https://daymark.example.com DAYMARK_PROXY=1 docker compose up -d
```

| Setting | Default | Meaning |
| --- | --- | --- |
| `PORT`, `HOST` | `4330`, `127.0.0.1` (`0.0.0.0` in the container) | Where it listens |
| `DAYMARK_DATA` | `data` (`/data`) | The folder with the database |
| `DAYMARK_URL` | | The address people open. With `https:` it turns on secure cookies |
| `DAYMARK_PROXY` | | Set to `1` behind a proxy, so limits count people and not the proxy. Leave it out otherwise: without a proxy anyone could fake their address |
| `DAYMARK_SETUP_CODE` | made at each start | The code that makes the first owner |

## Look after it

```sh
docker compose exec daymark node server/main.js backup /data/copy.db    # safe while it runs
docker compose exec daymark node server/main.js reset ada@example.com   # a link for a new password
curl localhost:4330/api/health
```

A copy of the database is a full backup. To restore, stop the server, put the copy in place as `daymark.db`, remove `daymark.db-wal` and `daymark.db-shm`, and start it.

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
- The same field at the same moment: the later save wins. The text of one note is one field.
- Each change is saved whole or not at all, and gets the next revision number. A browser that missed one asks for everything again.
- Offline, changes wait in the browser and are sent later. Each has an id, so a repeated one is done once.
- Undo puts back only the fields you changed.
- Settings and calendars belong to the account, and nobody else sees them.

## What keeps it safe

- Passwords are kept as scrypt hashes. Sessions, invitations, and reset links are kept only as fingerprints, so a stolen copy of the database opens nothing.
- The session cookie cannot be read by scripts. Every change must come from the same site and be JSON.
- After 8 wrong tries, that address waits 15 minutes for that account.
- Links in the address use the part after `#`, which browsers never send, so they are in no log.
- Pages run only the scripts they were built with. Records are cleaned on the server before anyone else gets them.
- The container runs without root, on a read-only disk, with no extra rights.

## Files

| File | Owns |
| --- | --- |
| `server/main.js` | Settings, starting, `backup`, `reset` |
| `server/app.js` | Requests, roles, live streams, pages |
| `server/store.js` | Everything in the database |
| `server/auth.js` | Passwords, tokens, limits |
| `src/scripts/data/patch.js` | The difference between two versions. The server, the browser, and Undo share it |
| `src/scripts/data/team-store.js` | The browser's half: outbox, echo, offline |
| `src/scripts/team.js` | Signing in, who is here, roles |

## Limits

One team per server. No email is sent: you pass on invitation and reset links yourself. Real files stay in the desktop app; a team shares web links.
