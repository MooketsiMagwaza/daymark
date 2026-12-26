// Saves the workspace in this browser. The desktop app uses desktop-store.js, which has the same three functions.
import { newId } from '../core.js';
import { createSample } from './seed.js';
import { repair } from './workspace.js';

export const storageKey = 'daymark.workspace';
const oldKey = 'daymark.demo.v1';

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

export function createBrowserStore(storage = globalThis.localStorage) {
  const parse = key => { try { return JSON.parse(storage.getItem(key)); } catch { return null; } };
  return {
    kind: 'browser',
    load() {
      const saved = parse(storageKey);
      if (saved) return repair(saved);
      const old = parse(oldKey);
      return old ? importOld(old, createSample()) : createSample();
    },
    save(db) { storage.setItem(storageKey, JSON.stringify(db)); },
    watch(onChange) { addEventListener('storage', event => { if (event.key === storageKey && event.newValue) onChange(this.load()); }); },
  };
}
