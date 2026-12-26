// Saves the workspace as files through the desktop shell (src-tauri). Same shape as browser-store.js.
import { fromFiles, planWrites, toFiles } from './format.js';

export function createDesktopStore(invoke, { onProblem = () => {}, delay = 400 } = {}) {
  let last = new Map();   // what the workspace looked like when it was last saved
  let disk = new Map();   // the exact text on disk, to notice edits made in other apps
  let broken = new Set(); // files that could not be read; a copy is kept if one is ever replaced
  let reserved = [];      // folders whose project file could not be read; never reuse their names
  let pending = null;
  let timer;
  let queue = Promise.resolve();

  const adopt = entries => {
    disk = new Map(entries.map(entry => [entry.path, entry.text]));
    const { db, unreadable } = fromFiles(entries);
    broken = new Set(unreadable);
    reserved = unreadable.filter(path => path.endsWith('/project.json')).map(path => path.split('/')[0].toLowerCase());
    last = toFiles(db, reserved);
    return { db, unreadable };
  };
  const write = async () => {
    const db = pending;
    pending = null;
    if (!db) return;
    const next = toFiles(db, reserved);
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
