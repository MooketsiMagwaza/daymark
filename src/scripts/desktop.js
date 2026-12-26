// The bridge to the desktop shell. In a browser `available` is false and nothing here runs.
import { createDesktopStore } from './data/desktop-store.js';
import { closePopover, isDialogOpen, toast } from './overlays.js';
import { forgetUndo, navigate, render, saveProblem, showRoute, state, store, useStore } from './runtime.js';

const invoke = (...args) => window.__TAURI__.core.invoke(...args);
const call = async (command, args, fallback) => { try { return await invoke(command, args); } catch (error) { toast(String(error)); return fallback; } };
const label = root => root.split(/[\\/]/).filter(Boolean).at(-1) || root;

async function readRoot(root) {
  useStore(createDesktopStore(invoke, { onProblem: saveProblem }));
  const { db, unreadable } = await store.load();
  Object.assign(state, { db, desktop: { root, label: label(root) }, folders: {}, openFolders: {}, fileId: '', noteId: '', projectId: '', project: '' });
  forgetUndo();
  if (unreadable.length) toast(`Could not read ${unreadable[0]}. It was left as it is.`);
  await checkPaths();
}
async function checkPaths() {
  const paths = [...new Set(state.db.files.map(file => file.path).filter(Boolean))];
  state.missing = new Set(paths.length ? await call('missing_paths', { paths }, []) : []);
}

export const desktop = {
  available: Boolean(window.__TAURI__?.core),
  async start() {
    state.desktop = { root: '', label: 'Sample. Not saved' };
    const root = await call('startup', {}, null);
    if (!root) return 'welcome';
    await readRoot(root);
    return 'dashboard';
  },
  async chooseRoot() {
    const root = await call('choose_root', {}, null);
    if (!root) return;
    await store.flush?.();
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
  // Coming back to the window: pick up edits made in other apps.
  async refresh() {
    if (!store.refresh || isDialogOpen() || document.activeElement?.closest('textarea, input')) return;
    try {
      const next = await store.refresh();
      const before = [...state.missing].join();
      await checkPaths();
      for (const path of Object.keys(state.folders)) state.folders[path] = await invoke('list_folder', { path }).catch(() => null);
      if (next) { state.db = next.db; forgetUndo(); toast('Updated from your folder'); }
      if (next || before !== [...state.missing].join() || state.view === 'files') { closePopover(false); render(); }
    } catch (error) { saveProblem(`The Daymark folder could not be read: ${error}`); }
  },
};
