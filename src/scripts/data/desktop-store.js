// Saves the workspace as files through the desktop shell (src-tauri). Same shape as browser-store.js.
import { fromFiles, planWrites, toFiles } from './format.js';

export function createDesktopStore(invoke, { onProblem = () => {}, delay = 400, root = '' } = {}) {
  let last = new Map();   // what the workspace looked like when it was last saved
  let disk = new Map();   // the exact text on disk, to notice edits made in other apps
  let broken = new Set(); // files that could not be read; a copy is kept if one is ever replaced
  let reserved = [];      // folders whose project file could not be read; never reuse their names
  let pending = null;
  let timer;
  let queue = Promise.resolve();

  // A Solo ZIP can be unpacked anywhere. Resolve its stored copies against
  // the chosen folder for desktop commands, but keep portable paths on disk.
  const separator = root.includes('\\') ? '\\' : '/';
  const prefix = root.replace(/[\\/]$/, '') + separator;
  const portable = path => /^[\p{L}\p{N} _-]+\/files\/\d+-[\p{L}\p{N} _-]+(?:\.[a-z0-9]{1,5})?$/u.test(path);
  const asFiles = db => {
    if (!root) return toFiles(db, reserved);
    const files = db.files.map(file => {
      if (file.mode !== 'kept' || !file.path.startsWith(prefix)) return file;
      const path = file.path.slice(prefix.length).replaceAll(separator, '/');
      return portable(path) ? { ...file, path } : file;
    });
    return toFiles({ ...db, files }, reserved);
  };
  const adopt = entries => {
    disk = new Map(entries.map(entry => [entry.path, entry.text]));
    const { db, unreadable } = fromFiles(entries);
    if (root) for (const file of db.files) {
      if (file.mode === 'kept' && portable(file.path)) file.path = prefix + file.path.replaceAll('/', separator);
    }
    broken = new Set(unreadable);
    reserved = unreadable.filter(path => path.endsWith('/project.json')).map(path => path.split('/')[0].toLowerCase());
    last = asFiles(db);
    return { db, unreadable };
  };
  const write = async () => {
    const db = pending;
    pending = null;
    if (!db) return;
    const next = asFiles(db);
    const operations = planWrites(last, next).map(step => step.kind === 'write' ? { ...step, was: broken.has(step.path) ? null : disk.get(step.path) ?? disk.get([...last].find(([, entry]) => entry.id === next.get(step.path).id)?.[0]) ?? null } : step);
    if (!operations.length) return;
    try {
      await invoke('apply', { operations });
      for (const step of operations) {
        if (step.kind === 'move') { disk.set(step.path, disk.get(step.from)); disk.delete(step.from); }
        if (step.kind === 'trash') disk.delete(step.path);
        if (step.kind === 'write') { disk.set(step.path, step.text); broken.delete(step.path); }
      }
      last = next;
    } catch (error) { onProblem(`Not saved: ${error}`); }
  };
  const flush = () => { clearTimeout(timer); queue = queue.then(write); return queue; };

  return {
    kind: 'desktop',
    async load() { return adopt(await invoke('read_workspace')); },
    // The workspace is copied to text only when typing pauses.
    save(db) { pending = db; clearTimeout(timer); timer = setTimeout(flush, delay); },
    flush,
    // Returns the new workspace when something changed on disk, otherwise null.
    async refresh() {
      await flush();
      const entries = await invoke('read_workspace');
      if (pending || (entries.length === disk.size && entries.every(entry => disk.get(entry.path) === entry.text))) return null;
      return adopt(entries);
    },
  };
}
