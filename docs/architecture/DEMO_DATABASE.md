# Daymark demo database plan

> Superseded in 0.4.0. Kept for its reasoning. What was built is in [../ARCHITECTURE.md](../ARCHITECTURE.md).

Written 2026-12-26 against baseline 0.2.1. This is a plan; none of it is built.

## Decision

**Keep the data in the browser: an in-memory database as the thing screens read, saved behind the scenes to `localStorage` as one versioned snapshot, all behind a repository with a swappable adapter.** No server, no database engine.

The demo's data is small (estimated 150 to 250 KB with the seed below), it must render instantly, and the site is static. Screens never read storage, so the storage choice affects only the adapter.

| | localStorage | IndexedDB | SQLite WASM | Hosted database |
| --- | --- | --- | --- | --- |
| Capacity | 5 MiB per origin [1] | Large, a share of disk [1] | OPFS quota; kvvfs about 5 MB [2] | Plan limit |
| Read before first render | Synchronous | Asynchronous | Load engine and open | Network |
| Writes | Rewrite the snapshot | Per record, transactional | SQL, transactional | Network |
| Added weight | None | None (or the `idb` helper) | `sqlite3.wasm` 3.55.0 is 0.9 MB, about 415 KB gzipped, plus JS | Client SDK |
| Setup | None | Schema upgrade code | Worker; `opfs` needs COOP/COEP headers; `opfs-sahpool` does not but limits multiple connections [2] | Auth, abuse control, per-visitor isolation |
| Demo risk | Small quota | More code | Far more weight than the app (about 26 KB gzipped script) | Visitors see each other's data unless isolated; Supabase free projects pause after a week of inactivity [3] |

(WASM size measured from the npm package `@sqlite.org/sqlite-wasm@3.55.0-build1`.)

**Switch the adapter to IndexedDB** when the snapshot passes about 1 MB, a save takes more than about 8 ms on a mid-range phone, or attachments are added. Choose a hosted database only when people must share data, which makes it a product and no longer a demo.

Neither browser option is permanent. Safari, with cross-site tracking prevention on, deletes script-written data after 7 days of browser use without interaction with the site, and any best-effort origin can be evicted under storage pressure [1]. A returning visitor getting a fresh seed is acceptable for a demo; say so in the UI.

## Schema

Common to all records: `id: string`, `createdAt`, `updatedAt` (UTC ISO 8601), `rev: number` (0 = untouched seed). Dates are `YYYY-MM-DD` and clock times are minutes after midnight, both floating (studio time, no zone conversion). Seed ids are fixed slugs; existing ids (`sync`, `launch-brief`, `m1`) are kept so links and migration work. New ids are `<prefix>_<crypto.randomUUID()>`. `→` marks a foreign key.

| Entity (prefix) | Fields | Indexes |
| --- | --- | --- |
| workspace (`ws`) | name:string, issueCounter:int, weekStartsOn:0-6 | single row |
| member (`mem`) | workspaceId→workspace, name, initials, email (`@example.com` only), role:`owner`\|`member`, avatarKey, isViewer:bool | — |
| project (`prj`) | workspaceId→, name, key (unique, immutable), tone, art, ownerId→member, memberIds→member[], summary, archived:bool | key |
| issue (`iss`) | projectId→, number:int (unique, never reused), title ≤64, type:`meeting`\|`design`\|`focus`\|`task`, status:`todo`\|`progress`\|`done`, priority:`normal`\|`high`, assigneeId→member?, description ≤480, archived:bool, completedAt? | projectId, status, assigneeId |
| checklistItem (`chk`) | issueId→, label, done:bool, order:number | issueId |
| event (`evt`) | issueId→?, projectId→, title, kind (same set as issue type), date, startMin:int, durationMin:int, attendeeIds→member[] | date, issueId |
| note (`note`) | projectId→, title ≤90, authorId→member | projectId, updatedAt |
| block (`blk`) | noteId→, type:`heading`\|`text`\|`check`, text ≤2600, done:bool?, order:number | noteId |
| channel (`chn`) | workspaceId→, name (unique), topic | name |
| message (`msg`) | channelId→, authorId→member, text ≤1400, parentId→message?, issueId→?, noteId→?, sentAt | channelId+sentAt, parentId |
| mail (`mail`) | folder:`inbox`\|`outbox`, fromId→member?, toText, subject ≤110, body ≤2600, read:bool, issueId→?, noteId→?, sentAt | folder+sentAt |
| timeEntry (`te`) | memberId→, projectId→?, issueId→?, date, minutes:int, category:`focus`\|`collaboration` | date, memberId |
| notification (`ntf`) | memberId→, kind, text, targetType, targetId, readAt?, sentAt | memberId+readAt |
| preference (`pref`) | memberId→ (one each), theme:`dark`\|`light`\|`system`, palette:`daymark`\|`orchid`\|`lagoon`, motion, artwork, skeletons, compact: bool | memberId |

Rules:

- An issue's schedule lives in its event (`event.issueId`), at most one per issue. Unscheduled issues become possible; events without an issue (lunch, interview) add realism.
- Names, initials and project names are never used as references and never copied onto records.
- Counts, progress, focus totals and the activity chart are derived, never stored.
- Deleting a parent deletes its checklist items or blocks, and clears optional links. The UI archives rather than deletes where it can.
- Indexes are in-memory `Map`s rebuilt at load and updated on write; they are not persisted.

Stored shape: `{ schema: 2, seedVersion, anchorMonday, savedAt, tables: { member: [...], ... } }` under key `daymark.db`.

## Seed

- **Relative dates.** Seed rows say `week` and `day` offsets (`week: 0, day: 1` is Tuesday this week), resolved against the Monday of the visitor's current local week. "Today" is the real today. Put a couple of light events on Saturday and Sunday so weekend visitors do not see an empty overview.
- **Deterministic.** Hand-written rows for anything readable; a fixed-seed generator for time entries. No `Math.random()`, so tests can pin the clock.
- **Coherent.** Messages, mail and notifications refer to real issues and notes; nothing is completed in the future; overlapping events are deliberate and few.

| Entity | Volume |
| --- | --- |
| member / project / channel | 6 / 5 / 5 |
| issue / checklistItem | 80 / about 180, spread across statuses, 2 weeks back to 4 ahead |
| event | about 120; 4 to 7 per weekday this week |
| note / block | 18 / about 160 |
| message / mail | about 140 with 8 threads / 35 with 6 unread |
| timeEntry | 6 weeks, about 350 |
| notification | 8, 3 unread |

**Staying fresh.** On boot, if `anchorMonday` is older than this week, move every record with `rev: 0` forward by the whole number of weeks and save. Records the visitor created or edited keep their dates. If nothing has `rev > 0`, simply reseed. A new `seedVersion` adds new seed rows and never overwrites an edited one.

**Build output.** The build cannot know the visitor's date or theme. Prerender the shell and reserve space for data regions; let the client fill them from the repository before showing dates. No build-date content should be visible and then change.

## Repository interface

Screens call only this. Reads are synchronous from memory; writes update memory at once, then persist later.

```js
/**
 * @typedef {Object} Repository
 * @property {(type, id) => Readonly<Record>|undefined} get
 * @property {(type, {where?, index?, sort?, limit?}) => Readonly<Record>[]} list
 * @property {(type, data) => Record} create            // assigns id, timestamps, issue number
 * @property {(type, id, patch) => Record} update       // validates, bumps rev
 * @property {(type, id) => void} remove
 * @property {(fn) => void} batch                       // several writes, one notification
 * @property {(listener: (changes) => void) => () => void} subscribe
 * @property {() => Promise<void>} flush
 * @property {() => Promise<void>} reset
 * @property {() => {state: 'saved'|'pending'|'memory-only'|'full', error?}} status
 */
/** Adapter: load(): Promise<Snapshot|null>, commit(ops, snapshot): Promise<void>,
 *  clear(): Promise<void>, onExternalChange(cb): () => void */
```

`createRepository(adapter)` resolves after `load()`. The localStorage adapter does its work synchronously inside those promises; the memory adapter serves tests and blocked storage. A real backend later implements the same adapter: `load` fetches a snapshot and `commit` sends the operation list. That also needs pending, failed and conflict states, which the demo does not exercise, so expect UI work and not only a new file.

Domain operations (`completeIssue`, `moveEvent`, `postMessage`) are small functions over the repository, so rules live in one place.

## Persistence behaviour

**Write-behind.** Queue operations; save after 300 ms of quiet and at most 2 s after the first change. Flush on `visibilitychange` to hidden and on `pagehide`.

**Multi-tab.** Before writing, take a Web Lock, re-read the stored snapshot, apply this tab's queued operations to it, write. Other tabs get the `storage` event (or a `BroadcastChannel` message [4]), reload the snapshot, reapply their own queue and re-render affected regions. Conflicts are last-write-wins per field. Never overwrite a field the user is currently typing in. A reset bumps an `epoch` value so stale tabs discard their queue. A tab running older code that finds a newer `schema` goes read-only and asks for a reload.

**Failures.**

| Case | Behaviour |
| --- | --- |
| Storage blocked or unavailable | Memory adapter; persistent notice "Changes will be lost when you close this tab" |
| `QuotaExceededError` | Keep working in memory, show "Storage full" with Export and Reset; never report "Saved" |
| Unparseable or invalid snapshot | Copy the raw string to `daymark.db.corrupt` (keep one; skip if it does not fit), load the seed, tell the visitor, offer download |
| Some records invalid | Drop only those, keep the raw copy, report the count |
| Orphaned reference | Show "Unknown project"; never throw |

**Reset demo.** In Settings and the profile menu, with a confirmation naming what is lost. It removes `daymark.db`, `daymark.db.corrupt` and `daymark.demo.v1`, reseeds, and lands on the overview. Removing v1 matters: otherwise the next load would migrate the old data back.

## Migration from `daymark.demo.v1`

Runs once, when `daymark.db` is absent and v1 is present. Build the new seed, then lay v1 over it.

1. Parse and validate. On failure follow the corrupt path; leave v1 in place.
2. Compare each v1 record with the frozen v1 seed (including the checklist presets, `data.js:62-91`). Unchanged records take the new seed version; changed or user-created records keep their content and get `rev ≥ 1`.
3. `tasks[]` → `issue` + `event` + `checklistItem`. `status: done` → `done`; else `stage: progress` → `progress`; else `todo`. Keep id, priority, archived. Keep existing keys: set `number` from `issueNumber` or the old 101 to 108 mapping; for UUID-suffix keys assign the next number. Resolve number collisions with new seed rows by renumbering the seed rows.
4. Project name → `projectId` through a fixed table (keys stay `DL`, `BS`, `OP`).
5. Dates within a year of 2025-05-19 shift by the same whole number of weeks that maps it to this Monday, so weekdays hold. Dates outside that window were chosen deliberately and stay.
6. `suite.notes` → `note` + `block`. `suite.messages` → `message`; `suite.mail` → `mail`. v1 stores only display times, so date user-created items at migration time, preserving array order.
7. Author and recipient strings → `memberId` where they match; typed recipients stay in `toText`. The saved name becomes the viewer member's name.
8. `preferences` → `preference`. `notificationsRead: true` → `readAt` on seeded notifications.
9. Write v2, read it back, verify counts. Keep v1 untouched as a backup until reset or two releases later.

Later schema changes are pure functions `migrate[n](snapshot)`, run in order, each with a fixture test.

## What a visitor experiences

- **Entry.** Landing page → "Open the demo" → overview for today. No sign-up. Direct links to any route seed on first visit.
- **Label.** A small persistent "Demo" chip in the shell. Its panel says: sample studio and fictional people; your changes stay in this browser and may be cleared by it; Reset demo.
- **Guided path.** A dismissible five-item checklist, each ticked by doing it: open today's first item; complete an issue; drag an event; add a checklist line to the launch brief; reply in `#studio`. Never a blocking tour. Progress is stored with preferences.
- **Simulated, labelled where it happens.**

| Feature | Label |
| --- | --- |
| Mail | "Saved to demo outbox. Nothing is sent." |
| Chat | "Only you can see this. Teammates are sample data." No fake replies or typing indicators unless clearly marked |
| Meetings | "Demo room. No camera or microphone is used." |
| Activity and time | "Sample hours" |
| Notifications | "Sample" |
| Saving | "Saved in this browser" (never "Synced") |

- **No fake waits.** No skeleton or progress animation for data already in memory.

## Build phases

| Phase | Work | Accept when |
| --- | --- | --- |
| 1 | Entity types, validators, repository, memory and localStorage adapters; unit tests only, app unchanged | CRUD, indexes, validation, blocked, quota and corrupt cases pass |
| 2 | Relative-date seed with full volume | With the clock pinned to a Wednesday, a Sunday, a year end and a DST week: today is populated, no dangling ids, two runs are identical |
| 3 | v1 migration | Fixtures for untouched, heavily edited, partial and corrupt v1 keep every user edit; running twice changes nothing |
| 4 | Move screens to the repository, one feature at a time through a thin v1-shaped selector layer, then delete the layer. Switch the stored key only when all writes go through the repository | No direct `localStorage` use or record mutation outside `data/`; existing flows pass |
| 5 | Write-behind, multi-tab, failure notices, reset | Edits in two tabs both survive; reload right after typing loses nothing; reset in one tab updates the other |
| 6 | Demo chip, guided path, simulation labels | Each simulated action shows its label; checklist survives reload and can be dismissed |
| 7 | Performance check at three times seed volume | Route change paints within 100 ms on a throttled mid-range profile; a save is under 8 ms, otherwise move to the IndexedDB adapter |

## Open choices for the owner

- Keep "Alex Morgan" as the editable viewer (assumed).
- Offer JSON export and import (assumed export on failure only).

## Sources

1. MDN, storage quotas and eviction: https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
2. SQLite WASM persistence: https://sqlite.org/wasm/doc/trunk/persistence.md
3. Supabase pricing: https://supabase.com/pricing
4. MDN, Broadcast Channel API: https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API
