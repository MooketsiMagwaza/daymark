// The bridge to the desktop shell. In a browser `available` is false and nothing here runs.
import { readCalendar } from './data/calendar.js';
import { createDesktopStore } from './data/desktop-store.js';
import { find } from './data/workspace.js';
import { closePopover, isDialogOpen, popoverAnchor, toast } from './overlays.js';
import { forgetUndo, navigate, persist, render, saveProblem, setView, showRoute, state, store, useStore } from './runtime.js';

const invoke = (...args) => window.__TAURI__.core.invoke(...args);
const call = async (command, args, fallback) => { try { return await invoke(command, args); } catch (error) { toast(String(error)); return fallback; } };
const label = root => root.split(/[\\/]/).filter(Boolean).at(-1) || root;
const stale = 6 * 3600e3;
let waiting = false;
let reading = null;
const tried = new Map(); // when each calendar address was last asked, so a broken one is not asked again and again

const busy = () => isDialogOpen() || Boolean(popoverAnchor()) || document.body.classList.contains('is-dragging') || Boolean(document.activeElement?.closest('textarea, input'));

async function readRoot(root) {
  useStore(createDesktopStore(invoke, { onProblem: saveProblem }));
  const { db, unreadable } = await store.load();
  Object.assign(state, { db, desktop: { root, label: label(root) }, folders: {}, openFolders: {}, fileId: '', noteId: '', projectId: '', project: '', preview: null });
  forgetUndo();
  if (unreadable.length) toast(`Could not read ${unreadable[0]}. It was left as it is.`);
  await checkPaths();
  desktop.readCalendars();
}
// Notes what is missing, and today's size and date of what is there, so a file can still be recognised after it moves.
async function checkPaths() {
  const paths = [...new Set(state.db.files.map(file => file.path).filter(Boolean))];
  const found = paths.length ? await call('describe', { paths }, null) : [];
  if (!found) return;
  const known = new Map(paths.map((path, index) => [path, found[index]]));
  state.missing = new Set(paths.filter(path => !known.get(path)));
  for (const file of state.db.files) { const entry = known.get(file.path); if (entry) Object.assign(file, { size: entry.size, modified: entry.modified }); }
}

export const desktop = {
  available: Boolean(window.__TAURI__?.core),
  async start() {
    state.desktop = { root: '', label: 'Sample. Not saved' };
    window.__TAURI__.event?.listen('folder-changed', () => desktop.refresh());
    const root = await call('startup', {}, null);
    if (!root) return 'welcome';
    await readRoot(root);
    return 'dashboard';
  },
  async chooseRoot() {
    // Anything still being saved belongs to the folder that is open now.
    await store.flush?.();
    const root = await call('choose_root', {}, null);
    if (!root) return;
    await readRoot(root);
    showRoute('welcome');
    navigate(state.db.projects.length ? 'dashboard' : 'projects');
  },
  useSample() { useStore({ kind: 'sample', save() {} }); navigate('dashboard'); },
  pick: kind => call('pick', { kind }, []),
  keep: project => call('keep_copies', { project }, []),
  list: path => call('list_folder', { path }, null),
  open: path => call('open_path', { path }),
  reveal: path => call('reveal_path', { path }),
  openUrl: url => call('open_url', { url }),
  describe: async paths => (await call('describe', { paths }, [])).filter(Boolean),
  recheck: async () => { await checkPaths(); render(); },
  findMoved: file => call('find_moved', { path: file.path, folder: file.kind === 'folder', size: file.size, modified: file.modified, near: state.db.files.filter(item => item.kind === 'folder' && item.path && item.id !== file.id && !state.missing.has(item.path)).map(item => item.path) }, { exact: [], close: [] }),

  async preview(id) {
    const file = id.startsWith('disk:') ? { path: id.slice(5), kind: Object.values(state.folders).flatMap(list => list || []).find(item => item.path === id.slice(5))?.kind } : find(state.db, 'files', id);
    if (!file || state.preview?.path === file.path) return;
    if (state.preview?.url) URL.revokeObjectURL(state.preview.url);
    state.preview = null;
    if (!desktop.available || file.kind !== 'file' || !file.path) return;
    const { path } = file;
    try {
      const found = await invoke('preview', { path });
      if (found.kind === 'none' || state.fileId !== id) return;
      const url = found.kind === 'image' ? URL.createObjectURL(new Blob([await invoke('read_image', { path })], { type: found.mime })) : '';
      if (state.fileId === id) setView({ preview: { ...found, path, url, modified: file.modified } });
      else if (url) URL.revokeObjectURL(url);
    } catch { /* A file that cannot be read simply has no preview. */ }
  },

  // `drop(entries, x, y)` gets full details of what was dropped.
  onDrop({ over, leave, drop }) {
    const at = ({ x, y }) => [x / devicePixelRatio, y / devicePixelRatio];
    const { listen } = window.__TAURI__.event;
    for (const name of ['tauri://drag-enter', 'tauri://drag-over']) listen(name, ({ payload }) => over(...at(payload.position)));
    listen('tauri://drag-leave', leave);
    listen('tauri://drag-drop', async ({ payload }) => drop(await desktop.describe(payload.paths), ...at(payload.position)));
  },

  async fetchCalendar(url) {
    const source = await call('fetch_calendar', { url }, null);
    if (source === null) return null;
    try { return await readCalendar(source); } catch { toast('That address did not return a calendar'); return null; }
  },
  // Calendars are not the person's own work, so refreshing one is not something to undo.
  async readCalendars(ids, aloud = false) {
    let changed = false;
    for (const { id, url } of state.db.calendars.filter(calendar => calendar.url && (ids ? ids.includes(calendar.id) : Date.now() - (Date.parse(calendar.updated) || 0) > stale))) {
      if (!aloud && Date.now() - (tried.get(id) || 0) < 1800e3) continue;
      tried.set(id, Date.now());
      const read = aloud ? await desktop.fetchCalendar(url) : await invoke('fetch_calendar', { url }).then(readCalendar).catch(() => null);
      const calendar = find(state.db, 'calendars', id);
      if (!read || !calendar) continue;
      Object.assign(calendar, { events: read.events, updated: new Date().toISOString() });
      changed = true;
    }
    if (changed) { persist(); if (!busy()) render(); }
    return changed;
  },

  // Picks up edits made in other apps: when the window gets focus, and while it is open.
  async refresh() {
    if (!store.refresh) return;
    if (busy()) { waiting = true; return; }
    if (reading) { waiting = true; return; }
    waiting = false;
    reading = (async () => {
      const next = await store.refresh();
      if (next) { state.db = next.db; forgetUndo(); toast('Updated from your folder'); }
      const seen = () => JSON.stringify([[...state.missing], state.folders]);
      const before = seen();
      await checkPaths();
      for (const path of Object.keys(state.folders)) state.folders[path] = await invoke('list_folder', { path }).catch(() => null);
      // The file on show was edited: read it again.
      const shown = state.preview && find(state.db, 'files', state.fileId);
      if (shown && shown.modified !== state.preview.modified) { state.preview.path = ''; desktop.preview(state.fileId); }
      if (next || before !== seen()) { closePopover(false); render(); }
    })().catch(error => saveProblem(`The Daymark folder could not be read: ${error}`));
    await reading;
    reading = null;
    desktop.readCalendars();
  },
  catchUp() { if (waiting && !busy()) desktop.refresh(); },
};
