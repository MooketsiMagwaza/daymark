# Team API

The public Astro site runs Solo in the browser. Teams is in development. These routes exist only on the Node team server. There is no hosted service, API key or cross-origin client. The version shipped with the server is its reference client.

## Start a local instance

Use a fresh directory. Keep the setup URL private. The first person to use it becomes the owner.

```sh
npm ci
npm run build
DAYMARK_DATA="$(mktemp -d)" HOST=127.0.0.1 PORT=4330 npm run server
```

Open the printed setup link. After signing in, run this from the same origin in the browser console. The browser supplies the session cookie and the Origin header.

```js
async function api(path, method = 'GET', payload) {
  const res = await fetch('/api/' + path, {
    method, credentials: 'same-origin',
    ...(payload === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
  });
  const body = await res.json();
  if (!res.ok) throw new Error(res.status + ' ' + body.error);
  return body;
}

const { user } = await api('session');
if (user) console.log((await api('workspace')).rev);
if (user?.role === 'owner') console.table(await api('metrics'));
```

Send a JSON object even for an empty POST or DELETE. Writes require the matching Origin. Requests use a 30-day HttpOnly session cookie. An HTTPS deployment sets the Secure flag and uses the host-only cookie name. Bodies are limited to 16 KiB, except for changes and personal settings at 8 MiB and binary uploads at their configured limit. Never log bodies, invitation tokens or session cookies.

## Public routes

| Method and path | Input | Result |
| --- | --- | --- |
| GET /api/health | none | `{ok:true}` when the database schema matches |
| GET /api/session | none | `user` or null, `setup` and `team` |
| POST /api/setup | code, team, name, email, password | Creates the first owner and starts a session |
| POST /api/sign-in | email, password | Starts a session |
| POST /api/invitation | token | team, role, reset and email, without consuming the link |
| POST /api/join | token, name, email, password | Consumes an invitation and starts a session |
| POST /api/reset | token, password | Consumes a reset, ends old sessions and signs in |

A session starts with `{id,email,role}`. Passwords are 10 to 200 characters. Team and person names are at most 42 characters. The team owner sends invitation links privately.

## Signed-in users

| Method and path | Input and result |
| --- | --- |
| GET /api/workspace | Returns rev, team, user, records, personal, members, here and storage. Storage fields used, each and all are bytes. |
| GET /api/history?id=PAGE | Read up to 50 versions newest first with `rev`, `author`, `at` and `title`. The response includes `current` and `more`. Add `&before=REV` to page backwards or `&rev=REV` for one snapshot. Restores use the normal write path. |
| POST /api/search | Send `{"query":"paper proof"}` for up to 12 active page IDs in `{"ids":[...]}`. The first eight words must all occur in the title, tags or text blocks. Use 1 to 120 characters. |
| PUT /api/personal | settings, calendars. Replaces this person's preferences. |
| POST /api/password | current, password. Ends old sessions and issues a new one. |
| POST /api/sign-out | Empty object. Clears the cookie and closes this session's live streams. |
| GET /api/events?client=ID | EventSource stream for this window. Limit of 20 open streams per account. |
| POST /api/here | client, place. Updates presence for this session and window. |
| POST /api/cursor | place, x, y. Finite canvas coordinates sent only to others on the same `canvas:ID`. |
| GET or HEAD /api/files/ID?name=NAME | Use the upload's store ID. Supports a single byte range. Pass a URL-encoded file name with its extension. |

Viewers can use these routes. Ok responses from changes to presence, preferences or signing out contain `{ok:true}`. For a stream, expect `hello` with rev and members, then `change`, `presence`, `cursor` and `members`. Use a different client ID per window. Reload the workspace after a missed revision, including on reconnect. The stream carries live updates and has no historical replay endpoint.

Search is available to viewers too. It ignores punctuation, case and common Latin accents. Search terms stay out of URLs and request logs. SQLite rebuilds the temporary FTS5 index on startup and updates it in the same transaction as page edits. Run `node scripts/measure-search.mjs` to time 50 authenticated requests against 50,000 synthetic pages.

### Incremental workspace loads

`GET /api/workspace?cache=1` also returns `sequence` arrays parallel to each record table, and a `cache` object with an opaque `scope` and a private `key`. The browser uses Web Crypto to encrypt only the shared records and their sequence numbers in IndexedDB. The key stays in memory. Never log the response or put its key in a URL.

For the next request, send `GET /api/workspace?cache=1&since=REV&scope=SCOPE` using the saved revision and scope. Each request requires a valid session. A matching scope returns `since` and `changes` in place of `records`. Each change has a table name, a stable `seq` number and the entire new `record`. A null record removes that row. Apply each change once, sort each affected table by sequence number and keep the new revision. Personal settings, members and presence always come from the current response.

A different session, role, server restart or restored backup requires a full copy. The browser retries with a full request if the snapshot cannot be read. Sign-out clears it. With storage blocked or Web Crypto unavailable the app can still use the ordinary full response.

## Owners and members

`POST /api/files` takes the raw bytes with `Content-Type: application/octet-stream`. The result is `{store,size}`. Save those values with a file record using `POST /api/changes`. Uploading alone does not create a visible document.

`POST /api/changes` accepts client, batch and up to 5,000 patches. Use a unique batch ID per logical write and reuse it on a transport retry. IDs for client and batch are truncated to 80 characters. Saved batch IDs are eligible for cleanup after 24 hours. A successful write returns `{rev}`. Here is an example for a disposable workspace.

```js
const id = crypto.randomUUID();
const change = {
  client: crypto.randomUUID(), batch: crypto.randomUUID(),
  patches: [{table: 'projects', id, isNew: true, set: {name: 'Print test'}}]
};
await api('changes', 'POST', change);
const { records } = await api('workspace');
console.log(records.projects.find(project => project.id === id));
```

The shared tables are projects, tasks, notes, files, boards, mindmaps, designs, log and people. Existing records use `set`, `unset` or `lists`. List entries have IDs. A list change can set entries, remove IDs or specify order. Deletions use `gone: true`. Read `src/scripts/data/patch.js` and `server/store.js` before adding record kinds. The server validates a batch together. The change event includes server corrections. Concurrent edits to different fields can coexist. The last accepted change to one field wins. This is not character-level collaborative text editing.

## Owner access

| Method and path | Input and result |
| --- | --- |
| GET /api/metrics | Aggregate latency, request counts, active streams, schema, revision and file usage |
| GET /api/team | Members and outstanding invitations |
| POST /api/invites | role of owner, member or viewer. Returns a single-use token valid for seven days. |
| DELETE /api/invites | id of the invitation to revoke |
| POST /api/members/role | id, role. A team must retain an owner. |
| POST /api/members/reset | id. Returns a single-use reset token valid for one day. |
| DELETE /api/members | id. Removes access and closes active streams. |

## Error handling

Read `{error}` on failure. Resolve bad input (400), missing session (401), origin or role refusal (403), missing resource (404), conflict (409), expired link (410), body too large (413), wrong media (415) and invalid range (416) before retrying. Back off for 429. Investigate 500 or 503 with [operations](OPERATIONS.md). Free storage or adjust limits on 507. Confirm the revision after an uncertain write before retrying with the same batch ID.
