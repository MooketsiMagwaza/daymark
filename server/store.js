// The team's data in one SQLite file. Every change goes through write(), one at a time, and gets the next revision number.
import { DatabaseSync } from 'node:sqlite';
import { newId, tones } from '../src/scripts/core.js';
import { apply, diff } from '../src/scripts/data/patch.js';
import { cleanRecord, inProject } from '../src/scripts/data/workspace.js';
import { fingerprint, newToken } from './auth.js';
import { openPageSearch } from './search.js';

// Calendars and settings belong to one person, so they are kept with the account.
export const sharedTables = ['projects', 'tasks', 'notes', 'files', 'boards', 'mindmaps', 'designs', 'log', 'people'];
export const roles = ['owner', 'member', 'viewer'];
const month = 30 * 864e5;
const isId = value => typeof value === 'string' && /^[\w:.-]{1,80}$/.test(value);

export class Refused extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

// Entries are append-only. A new database follows the same path as one from a previous release.
const migrations = [
  `
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS records (seq INTEGER PRIMARY KEY, kind TEXT NOT NULL, id TEXT NOT NULL, project TEXT, data TEXT, rev INTEGER NOT NULL, UNIQUE (kind, id)) STRICT;
    CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, role TEXT NOT NULL, password TEXT NOT NULL, personal TEXT NOT NULL DEFAULT '{}', created INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS invites (token TEXT PRIMARY KEY, id TEXT NOT NULL UNIQUE, role TEXT NOT NULL, user TEXT REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS batches (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, at INTEGER NOT NULL) STRICT;`,
  `CREATE INDEX batches_by_age ON batches(at);
   CREATE INDEX sessions_by_expiry ON sessions(expires);
   CREATE INDEX invites_by_expiry ON invites(expires);`,
  `CREATE INDEX records_by_rev ON records(rev);
   CREATE TABLE page_versions (id TEXT NOT NULL, rev INTEGER NOT NULL, author TEXT, at INTEGER NOT NULL, data TEXT NOT NULL, PRIMARY KEY (id, rev)) STRICT;
   CREATE INDEX versions_by_age ON page_versions(at);
   INSERT INTO page_versions SELECT id, rev, NULL, unixepoch() * 1000, data FROM records WHERE kind = 'notes' AND data IS NOT NULL;`,
];

export function migrate(sql) {
  sql.exec('BEGIN IMMEDIATE');
  try {
    const exists = sql.prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'meta'").get();
    const current = exists ? Number(sql.prepare("SELECT value FROM meta WHERE key = 'schema'").get()?.value ?? 0) : 0;
    if (!Number.isSafeInteger(current) || current < 0) throw new Error('Invalid Daymark schema version.');
    if (current > migrations.length) throw new Error('This data was written by a newer Daymark. Update the server first.');
    for (let version = current; version < migrations.length; version++) {
      sql.exec(migrations[version]);
      sql.prepare("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema', ?)").run(String(version + 1));
    }
    sql.exec('COMMIT');
  } catch (error) { sql.exec('ROLLBACK'); throw error; }
}

export function openStore(path, { now = Date.now } = {}) {
  const sql = new DatabaseSync(path);
  let searchPages;
  try {
    sql.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
    // Keep the previous database intact alongside the upgrade. Immutable file bytes are unchanged.
    if (path !== ':memory:' && sql.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='meta'").get()) {
      const version = Number(sql.prepare("SELECT value FROM meta WHERE key='schema'").get()?.value);
      if (Number.isSafeInteger(version) && version > 0 && version < migrations.length) {
        sql.prepare('VACUUM INTO ?').run(`${path}.before-v${version + 1}-${newId()}`);
      }
    }
    migrate(sql);
    searchPages = openPageSearch(sql);
  } catch (error) { sql.close(); throw error; }
  const prepared = new Map();
  const query = text => { if (!prepared.has(text)) prepared.set(text, sql.prepare(text)); return prepared.get(text); };
  const all = (text, ...values) => query(text).all(...values);
  const one = (text, ...values) => query(text).get(...values);
  const run = (text, ...values) => query(text).run(...values);
  // Everything in `work` is saved, or none of it is.
  const together = work => {
    sql.exec('BEGIN IMMEDIATE');
    try { const result = work(); sql.exec('COMMIT'); return result; }
    catch (error) { sql.exec('ROLLBACK'); throw error; }
  };
  const meta = key => one('SELECT value FROM meta WHERE key = ?', key)?.value;
  const setMeta = (key, value) => run('INSERT INTO meta VALUES (?, ?) ON CONFLICT DO UPDATE SET value = excluded.value', key, String(value));
  const rev = () => Number(meta('rev') || 0);
  const row = (kind, id) => one('SELECT * FROM records WHERE kind = ? AND id = ?', kind, id);
  const record = (kind, id) => { const found = row(kind, id); return found?.data ? JSON.parse(found.data) : null; };
  const put = (kind, item, next) => run('INSERT INTO records (kind, id, project, data, rev) VALUES (?, ?, ?, ?, ?) ON CONFLICT (kind, id) DO UPDATE SET project = excluded.project, data = excluded.data, rev = excluded.rev', kind, item.id, item.project ?? null, JSON.stringify(item), next);
  // The words are erased; only the id stays, so a late change cannot bring half a record back.
  const erase = (kind, id, next) => {
    if (kind === 'notes') run('DELETE FROM page_versions WHERE id = ?', id);
    run('UPDATE records SET data = NULL, project = NULL, rev = ? WHERE kind = ? AND id = ?', next, kind, id);
  };
  const user = id => one('SELECT * FROM users WHERE id = ?', id);

  // `patches` are { table, id, isNew, set, unset, lists } or { table, id, gone: true }.
  // Returns what was done, and `fixes`: what the sender must also be told because it came out differently.
  function write(patches, { by, batch } = {}) {
    const known = batch && one('SELECT rev FROM batches WHERE id = ?', batch);
    if (known) return { rev: known.rev, patches: [], fixes: [], repeated: true };
    return together(() => {
      const next = rev() + 1;
      const at = now();
      run('DELETE FROM page_versions WHERE at < ?', at - 3 * month);
      const done = [];
      const fixes = [];
      // A project comes before what is in it.
      const order = patch => patch.gone ? 2 : patch.table === 'projects' || patch.table === 'people' ? 0 : 1;
      for (const patch of [...patches].sort((left, right) => order(left) - order(right))) {
        const { table, id, gone, isNew, set, unset, lists } = patch;
        const change = { set, unset, lists };
        if (!sharedTables.includes(table) || !isId(id)) throw new Refused('That change could not be read.');
        const before = record(table, id);
        if (table === 'people' && user(id) && by !== id && user(by)?.role !== 'owner') throw new Refused('Only they or an owner can change this person.', 403);
        if (gone) {
          if (table === 'people' && user(id)) throw new Refused('This person has an account. Remove the account instead.');
          if (!before) continue;
          erase(table, id, next);
          done.push({ table, id, gone: true });
          if (table !== 'projects') continue;
          // Something may have been added to it a moment ago by someone else.
          for (const kind of [...inProject, 'boards']) for (const item of kind === 'boards' ? [{ id }] : all('SELECT id FROM records WHERE kind = ? AND project = ? AND data IS NOT NULL', kind, id)) {
            if (!record(kind, item.id)) continue;
            erase(kind, item.id, next);
            const extra = { table: kind, id: item.id, gone: true };
            if (!patches.some(other => other.gone && other.table === kind && other.id === item.id)) fixes.push(extra);
            done.push(extra);
          }
          continue;
        }
        if (!before && !isNew) { fixes.push({ table, id, gone: true }); continue; }
        const item = cleanRecord(table, { ...apply(before || {}, change), id });
        if (![...(item.nodes || []), ...(item.edges || []), ...(item.items || []), ...(item.blocks || [])].every(part => isId(part.id))) throw new Refused('That change could not be read.');
        if (inProject.includes(table) && !record('projects', item.project)) {
          // Its project was deleted meanwhile. A new record goes; an old one stays where it was.
          if (!before || !record('projects', before.project)) { fixes.push({ table, id, gone: true }); continue; }
          item.project = before.project;
          fixes.push({ table, id, set: { project: item.project } });
        }
        if (table === 'boards' && !record('projects', id)) { fixes.push({ table, id, gone: true }); continue; }
        if (table === 'tasks' && (!before || before.project !== item.project)) {
          const numbers = all('SELECT id, data ->> \'$.number\' AS number FROM records WHERE kind = \'tasks\' AND project = ? AND data IS NOT NULL', item.project).filter(other => other.id !== id).map(other => Number(other.number));
          if (!item.number || numbers.includes(item.number)) { item.number = Math.max(0, ...numbers) + 1; fixes.push({ table, id, set: { number: item.number } }); }
        }
        // What others are told is worked out from the cleaned record, never copied from what was sent.
        const result = before ? diff(before, item) : { isNew: true, set: item };
        if (!result) continue;
        if (table === 'notes') {
          run('INSERT OR REPLACE INTO page_versions VALUES (?, ?, ?, ?, ?)', id, next, by ?? null, at, JSON.stringify(item));
        }
        put(table, item, next);
        done.push({ table, id, ...result });
      }
      setMeta('rev', next);
      if (batch) { run('INSERT INTO batches VALUES (?, ?, ?)', batch, next, now()); run('DELETE FROM batches WHERE at < ?', now() - 864e5); }
      return { rev: next, patches: done, fixes };
    });
  }

  const issue = (role, userId, span) => {
    const token = newToken();
    run('DELETE FROM invites WHERE expires < ?', now());
    run('INSERT INTO invites VALUES (?, ?, ?, ?, ?)', fingerprint(token), newId(), role, userId, now() + span);
    return token;
  };
  const invite = token => one('SELECT * FROM invites WHERE token = ? AND expires > ?', fingerprint(token), now());
  const owners = () => one('SELECT count(*) AS count FROM users WHERE role = \'owner\'').count;

  return {
    rev, write, invite, searchPages,
    history(id, version, before) {
      const current = row('notes', id);
      if (!current?.data) throw new Refused('This page is no longer here.', 404);
      const since = now() - 3 * month;
      if (version) {
        const found = one('SELECT data FROM page_versions WHERE id = ? AND rev = ? AND at >= ?', id, version, since);
        if (!found) throw new Refused('This version is no longer available.', 404);
        return { page: JSON.parse(found.data), current: current.rev };
      }
      const versions = all(`SELECT rev, author, at, data ->> '$.title' AS title FROM page_versions
        WHERE id = ? AND at >= ? AND rev < ? ORDER BY rev DESC LIMIT 51`, id, since, before || Number.MAX_SAFE_INTEGER);
      return { versions: versions.slice(0, 50), more: versions.length > 50, current: current.rev };
    },
    close: () => sql.close(),
    backup: file => { run('VACUUM INTO ?', file); },
    schema: () => Number(meta('schema')),
    healthy: () => Number(meta('schema')) === migrations.length,
    isNew: () => !one('SELECT id FROM users LIMIT 1'),
    team: () => meta('team') || 'Daymark',
    workspace: sequence => Object.fromEntries(sharedTables.map(kind => {
      const rows = all('SELECT seq, data FROM records WHERE kind = ? AND data IS NOT NULL ORDER BY seq', kind);
      if (sequence) sequence[kind] = rows.map(row => row.seq);
      return [kind, rows.map(row => JSON.parse(row.data))];
    })),
    // A deleted row keeps its sequence number. Undo can then restore it at
    // the original position, even across several missed revisions.
    changedSince: since => all('SELECT seq, kind, data FROM records WHERE rev > ? ORDER BY seq', since)
      .map(({ seq, kind, data }) => ({ seq, table: kind, record: data === null ? null : JSON.parse(data) })),
    filesInUse: () => new Set(all("SELECT data ->> '$.store' AS store FROM records WHERE kind = 'files' AND data IS NOT NULL").map(item => item.store)),
    members: () => all('SELECT id, email, role FROM users ORDER BY created, id'),
    user,
    userByEmail: email => one('SELECT * FROM users WHERE email = ?', email),
    personal: id => JSON.parse(user(id)?.personal || '{}'),
    savePersonal: (id, value) => run('UPDATE users SET personal = ? WHERE id = ?', JSON.stringify(value), id),

    // An account is also a person on the team, with the same id. `invite` is used up in the same step.
    addUser({ name, email, password, role, token, team }) {
      return together(() => {
        if (token) {
          const found = invite(token);
          if (!found || found.user) throw new Refused('This invitation has been used or has expired. Ask for a new one.', 410);
          role = found.role;
          run('DELETE FROM invites WHERE token = ?', found.token);
        } else if (one('SELECT id FROM users LIMIT 1')) throw new Refused('This server already has an owner.', 409);
        if (one('SELECT id FROM users WHERE email = ?', email)) throw new Refused('There is already an account with this email. Sign in instead.', 409);
        const id = newId();
        run('INSERT INTO users (id, email, role, password, created) VALUES (?, ?, ?, ?, ?)', id, email, role, password, now());
        if (team) setMeta('team', team);
        const next = rev() + 1;
        const tone = tones[(one('SELECT count(*) AS count FROM users').count - 1) % tones.length][0];
        const person = cleanRecord('people', { id, name, tone });
        put('people', person, next);
        setMeta('rev', next);
        return { id, event: { rev: next, patches: [{ table: 'people', id, isNew: true, set: person }], fixes: [] } };
      });
    },
    setPassword(id, password) { together(() => { run('UPDATE users SET password = ? WHERE id = ?', password, id); run('DELETE FROM sessions WHERE user = ?', id); run('DELETE FROM invites WHERE user = ?', id); }); },
    setRole(id, role) {
      if (!roles.includes(role)) throw new Refused('Choose owner, member, or viewer.');
      const found = user(id);
      if (!found) throw new Refused('This person has no account.', 404);
      if (found.role === 'owner' && role !== 'owner' && owners() === 1) throw new Refused('A team needs an owner. Make someone else an owner first.', 409);
      run('UPDATE users SET role = ? WHERE id = ?', role, id);
    },
    // The person stays on the tasks they did.
    removeUser(id) {
      const found = user(id);
      if (!found) throw new Refused('This person has no account.', 404);
      if (found.role === 'owner' && owners() === 1) throw new Refused('A team needs an owner. Make someone else an owner first.', 409);
      run('DELETE FROM users WHERE id = ?', id);
    },

    createInvite: role => { if (!roles.includes(role)) throw new Refused('Choose owner, member, or viewer.'); return issue(role, null, 7 * 864e5); },
    createReset: id => { if (!user(id)) throw new Refused('This person has no account.', 404); run('DELETE FROM invites WHERE user = ?', id); return issue('', id, 864e5); },
    invites: () => all('SELECT id, role, expires FROM invites WHERE user IS NULL AND expires > ? ORDER BY expires', now()),
    removeInvite: id => run('DELETE FROM invites WHERE id = ?', id),

    startSession(id) {
      const token = newToken();
      run('DELETE FROM sessions WHERE expires < ?', now());
      run('INSERT INTO sessions VALUES (?, ?, ?)', fingerprint(token), id, now() + month);
      return token;
    },
    session(token) {
      const found = token && one('SELECT users.id, users.role, users.email, sessions.expires FROM sessions JOIN users ON users.id = sessions.user WHERE sessions.token = ? AND sessions.expires > ?', fingerprint(token), now());
      if (!found) return null;
      const extend = found.expires < now() + month / 2;
      if (extend) run('UPDATE sessions SET expires = ? WHERE token = ?', now() + month, fingerprint(token));
      return { id: found.id, role: found.role, email: found.email, extend };
    },
    endSession: token => run('DELETE FROM sessions WHERE token = ?', fingerprint(token || '')),
    endOthers: (id, token) => run('DELETE FROM sessions WHERE user = ? AND token != ?', id, fingerprint(token)),
  };
}
