// Saves the workspace in this browser. The desktop app uses desktop-store.js, which has the same three functions.
import { newId } from '../core.js';
import { createSample } from './seed.js';
import { repair, SCHEMA, tables } from './workspace.js';
import { apply, diff, same } from './patch.js';

export const storageKey = 'daymark.workspace';
const oldKey = 'daymark.demo.v1';
// Choosing a look shouldn't turn the sample into a saved project or age its dates.
const appearanceKey = 'daymark.appearance';
const appearance = ['theme', 'palette', 'motion', 'accentPointer', 'compact', 'artwork', 'letters'];
function readAppearance(storage, db) {
  try {
    const values = JSON.parse(storage.getItem(appearanceKey));
    if (!values) return db;
    const settings = { ...db.settings };
    for (const key of appearance) if (typeof values[key] === typeof settings[key]) settings[key] = values[key];
    return repair({ ...db, settings });
  } catch { return db; }
}

// 0.3 and earlier: bring over what the person wrote themselves. The old copy is left untouched.
export function importOld(old, db) {
  const mine = list => (Array.isArray(list) ? list : []).filter(item => item?.origin);
  const tasks = mine(old?.tasks);
  const notes = mine(old?.suite?.notes);
  const messages = mine(old?.suite?.messages);
  if (!tasks.length && !notes.length && !messages.length) return db;
  const project = 'imported';
  return repair({
    ...db, settings: { ...db.settings, ...old.preferences },
    projects: [...db.projects, { id: project, name: 'From the earlier version', key: 'EV', tone: 'sky', art: '', summary: 'Tasks, notes, and messages you wrote before Daymark changed.' }],
    tasks: [...db.tasks, ...tasks.map(({ origin, issueNumber, ...task }) => ({ ...task, project }))],
    notes: [...db.notes, ...notes.map(({ origin, ...note }) => ({ ...note, project }))],
    log: [...db.log, ...messages.map(message => ({ id: message.id || newId(), project, kind: 'note', at: new Date().toISOString(), text: message.text }))],
  });
}

// Another tab can save before its storage event reaches this one. Carry independent
// edits across, but leave both copies intact when the same field changed twice.
const conflict = () => { throw new Error('Another tab changed this work. Export this copy in Settings before reloading.'); };
function mergeTabs(before, local, remote) {
  const combine = (old, mine, theirs) => {
    if (same(old, mine)) return theirs;
    if (same(old, theirs) || same(mine, theirs)) return mine;
    if (!old || !mine || !theirs) conflict();
    const patch = diff(old, mine);
    for (const key of Object.keys(old).concat(Object.keys(mine))) {
      if (!same(old[key], mine[key]) && !same(old[key], theirs[key]) && !same(mine[key], theirs[key])) conflict();
    }
    return patch ? apply(theirs, patch) : theirs;
  };
  const merged = { settings: combine(before.settings, local.settings, remote.settings) };
  for (const table of tables) {
    const records = db => new Map(db[table].map(item => [item.id, item]));
    const previous = records(before), mine = records(local), theirs = records(remote);
    const ids = new Set([...theirs.keys(), ...mine.keys()]);
    merged[table] = Array.from(ids, id => combine(previous.get(id), mine.get(id), theirs.get(id))).filter(Boolean);
  }
  return repair(merged);
}

// Even accessing window.localStorage can throw when a browser blocks storage.
export function createBrowserStore(storage) {
  const disk = () => storage ?? globalThis.localStorage;
  let seen, baseline, issue = '', fresh = false;
  const read = text => {
    const raw = JSON.parse(text);
    if (raw?.schema > SCHEMA) throw new Error('newer');
    if (!Array.isArray(raw?.projects)) throw new Error('damaged');
    return repair(raw);
  };
  return {
    kind: 'browser',
    get fresh() { return fresh; },
    // The watcher waits while a dialog is open. Don't approve a deletion on stale data.
    get changed() {
      try { return disk().getItem(storageKey) !== seen; } catch { return false; }
    },
    get issue() { return issue; },
    load() {
      issue = '';
      fresh = false;
      try {
        seen = disk().getItem(storageKey);
        const old = seen === null ? disk().getItem(oldKey) : null;
        const db = seen !== null ? read(seen) : old !== null ? importOld(JSON.parse(old), createSample()) : readAppearance(disk(), createSample());
        baseline = JSON.stringify(db);
        fresh = seen === null && old === null;
        return db;
      } catch (error) {
        issue = error.message === 'newer' ? 'This workspace needs a newer Daymark. Changes here will not be saved.'
          : error.name === 'SecurityError' ? 'Browser storage is blocked. Export in Settings before closing this tab.'
          : 'Your saved copy could not be read. It was left untouched. Export new work in Settings.';
        return createSample();
      }
    },
    saveAppearance(key, settings) {
      if (!appearance.includes(key) || !fresh) return false;
      disk().setItem(appearanceKey, JSON.stringify(Object.fromEntries(appearance.map(name => [name, settings[name]]))));
      return true;
    },
    save(db) {
      fresh = false;
      if (issue) throw new Error(issue);
      const latest = disk().getItem(storageKey);
      let next = db;
      if (baseline && latest !== seen) {
        if (!latest) conflict();
        try { next = mergeTabs(JSON.parse(baseline), db, read(latest)); }
        catch { conflict(); }
      }
      const text = JSON.stringify(next);
      disk().setItem(storageKey, text);
      if (next !== db) Object.assign(db, next);
      seen = baseline = text;
    },
    watch(onChange, busy = () => false) {
      let waiting = false;
      const catchUp = () => {
        if (!waiting || busy()) return;
        waiting = false;
        try {
          const latest = disk().getItem(storageKey);
          if (latest === seen || !latest) return;
          const db = read(latest);
          seen = latest;
          baseline = JSON.stringify(db);
          issue = '';
          onChange(db);
        } catch { /* Never replace current work with an unreadable copy. */ }
      };
      addEventListener('storage', event => {
        if (event.key !== storageKey || !event.newValue) return;
        waiting = true;
        fresh = false;
        catchUp();
      });
      for (const name of ['focusout', 'close', 'pointerup']) document.addEventListener(name, () => { if (waiting) setTimeout(catchUp); }, true);
    },
  };
}
