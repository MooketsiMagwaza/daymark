// What the running app is: its state, how it draws, saves, undoes, and moves between screens.
import { updatePointer } from './appearance.js';
import { Idiomorph } from 'idiomorph';
import { routeLabels } from './core.js';
import { createState, createViews } from './frame.js';
import { createBrowserStore } from './data/browser-store.js';
import { createSample } from './data/seed.js';
import { find, logChange, projectOf, revert, transact } from './data/workspace.js';
import { tourSteps } from './help.js';
import { announce, closeDialog, closePopover, hideToast, isDialogOpen, toast } from './overlays.js';

export const base = document.body.dataset.base;
export const app = document.querySelector('#app');
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const phone = matchMedia('(max-width: 860px)');
const undoStack = [];
let saveFailed = false;
const warnBeforeLeaving = event => { event.preventDefault(); event.returnValue = true; };

export const state = createState(createSample());
// Navigation density is local to this device, independent of the workspace and exports.
const sidebarKey = 'daymark.sidebarCompact';
try { state.sidebarCompact = localStorage.getItem(sidebarKey) === '1'; } catch { /* Storage may be unavailable. */ }
export function toggleSidebar() {
  const compact = state.route === 'timeline' ? state.calendarExpanded : !state.sidebarCompact;
  try { localStorage.setItem(sidebarKey, compact ? '1' : '0'); } catch { /* The choice still lasts for this tab. */ }
  setView({ sidebarCompact: compact, calendarExpanded: !compact });
}
export const { pathFor, projectHref, renderPage } = createViews(state, base);
export let store = createBrowserStore();
export const useStore = next => { store = next; };
export const forgetUndo = () => { undoStack.length = 0; };

export function saveProblem(message) {
  if (!saveFailed) toast(message || 'Your changes are not being saved. They last until you close Daymark.');
  saveFailed = true;
}
export function persist() {
  state.fresh = false;
  try {
    store.save(state.db);
    if (store.kind === 'browser' && state.saveIssue) {
      state.saveIssue = '';
      saveFailed = false;
      removeEventListener('beforeunload', warnBeforeLeaving);
      render();
      toast('Saved in this browser');
    }
    return true;
  } catch (error) {
    if (store.kind !== 'browser') { saveProblem(); return false; }
    addEventListener('beforeunload', warnBeforeLeaving);
    const message = store.issue || (error.name === 'Error' ? error.message : 'Your changes are not being saved. Export in Settings before closing this tab.');
    const changed = state.saveIssue !== message;
    state.saveIssue = message;
    if (changed) render();
    saveProblem(message);
    return false;
  }
}

export const isViewer = () => state.team?.user.role === 'viewer';

export function applyPreferences() {
  const { theme, palette, motion, artwork, compact } = state.db.settings;
  Object.assign(document.documentElement.dataset, {
    theme: theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme === 'auto' ? (phone.matches ? 'light' : 'dark') : theme, palette,
    motion: motion ? 'on' : 'off', artwork: artwork ? 'on' : 'off', compact: compact ? 'on' : 'off',
  });
  updatePointer(state.db.settings);
}
systemTheme.addEventListener('change', () => {
  if (state.db.settings.theme !== 'system') return;
  applyPreferences();
  for (const button of app.querySelectorAll('.look button')) {
    button.setAttribute('aria-pressed', String(button.dataset.value === document.documentElement.dataset.theme));
  }
});
state.phone = phone.matches;
phone.addEventListener('change', () => { Object.assign(state, { phone: phone.matches, mobileNav: false }); render(); });

// Patch the page in place. Focus, scroll, caret, and running transitions survive because their elements do.
export function render() {
  closePopover(false);
  applyPreferences();
  state.canUndo = undoStack.length > 0;
  const name = state.route === 'project' ? projectOf(state.db, state.projectId)?.name || (state.projectId === 'form-01' ? 'Form 01' : 'Project') : state.route === 'canvas' && state.studio.id ? find(state.db, 'designs', state.studio.id)?.title || 'Untitled canvas' : routeLabels[state.route];
  document.title = state.route === 'home' ? 'Daymark · A place for work to land' : `${name} · Daymark`;
  const focused = document.activeElement;
  // The option skips everything inside the focused element, so it is only for a field being typed in.
  Idiomorph.morph(app, renderPage(), { morphStyle: 'innerHTML', ignoreActiveValue: Boolean(focused?.matches('input, textarea, select')) });
  // WebKit lets go of focus when an element changes place, which would stop a second arrow key from working.
  if (focused !== document.activeElement && focused?.isConnected && app.contains(focused)) focused.focus({ preventScroll: true });
  const { target } = tourSteps(state.db)[state.tour] || {};
  if (target) app.querySelector(target)?.setAttribute('data-spotlight', '');
  else if (state.tour >= 0) state.tour = -1;
  if (isViewer()) for (const control of app.querySelectorAll('#note-form textarea, #log-form textarea')) control.readOnly = true;
}
export const setView = patch => { Object.assign(state, patch); render(); };

// Every change to a record goes through here, so every change can be undone.
export function commit(message, change, { log, project } = {}) {
  const changes = transact(state.db, db => { change(db); if (log) logChange(db, project, log); });
  if (!changes.length) return;
  // Someone who may only look can still change their own settings and calendars.
  if (isViewer() && changes.some(({ table }) => !['settings', 'calendars'].includes(table))) { revert(state.db, changes); render(); toast('You can look at everything here, but not change it. An owner can give you more.'); return; }
  undoStack.push(changes);
  if (undoStack.length > 50) undoStack.shift();
  const saved = persist();
  render();
  if (!saved && state.saveIssue) toast(state.saveIssue, { undo: true });
  else if (message) toast(message, { undo: true });
  else hideToast();
}
export function undoLast() {
  const changes = undoStack.pop();
  if (!changes) { announce('Nothing to undo'); return; }
  revert(state.db, changes);
  persist();
  if (isDialogOpen()) closeDialog({ returnFocus: false });
  render();
  toast(state.saveIssue || 'Undone');
}

/* ---------- Navigation: the screen is ready in the same frame as the click ---------- */

export function currentRoute() {
  const requested = location.pathname.slice(base.length).replace(/(index\.html)?\/?$/, '');
  return Object.hasOwn(routeLabels, requested) ? requested : state.desktop ? 'dashboard' : 'home';
}
const query = () => { const params = new URLSearchParams(location.search); return { record: params.get('id') || undefined, view: params.get('view') || undefined, map: params.get('map') || undefined }; };
const views = ['tasks', 'files', 'board', 'mindmap', 'notes', 'log'];
let shown = false;
// The calendar opens on the first thing still to do, not on an empty early morning.
function showHours() {
  const calendar = app.querySelector('#calendar');
  const hour = calendar?.querySelector('.time-rail div')?.offsetHeight;
  if (!hour) return;
  const tops = [...calendar.querySelectorAll('.event')].map(card => [card.offsetTop, card.hasAttribute('data-done')]);
  const open = tops.filter(([, done]) => !done);
  const first = Math.min(...(open.length ? open : tops).map(([top]) => top));
  calendar.scrollTop = Number.isFinite(first) ? Math.max(0, first - hour / 4) : hour;
}
let onShow = () => {};
export const whenShown = callback => { onShow = callback; };

export function showRoute(route, { focus = true, record, view, map, scroll = 0 } = {}) {
  if (route === 'home') { location.assign(base); return; }
  // Nobody is signed in: every screen of the team is the front door.
  if (state.door) route = 'signin';
  const placeNow = () => `${state.route}|${state.projectId}|${state.view}|${state.route === 'canvas' ? state.studio.id : ''}`;
  const before = placeNow();
  if (isDialogOpen()) closeDialog({ returnFocus: false, dismissed: true });
  if (route === 'timeline' && state.route !== route) Object.assign(state, { calendarExpanded: false, phoneQueue: false });
  Object.assign(state, { route, mobileNav: false, pageList: false });
  if (route === 'notes' && record) state.noteId = record;
  if (route === 'canvas') { if ((record || '') !== state.studio.id) Object.assign(state.studio, { picked: [], inside: '', tool: 'select', placed: '' }); Object.assign(state.studio, { id: record || '', editing: '', show: -1 }); }
  if (route === 'library') {
    const folder = find(state.db, 'files', record);
    const project = folder?.project || (projectOf(state.db, record) ? record : '');
    // A folder on the disk has no address of its own, so it stays open when its project is asked for.
    if (!(state.shelf.project === project && !folder && state.shelf.folder.startsWith('disk:'))) { if (state.shelf.project !== project || state.shelf.folder !== (folder?.id || '')) state.fileId = ''; Object.assign(state.shelf, { project, folder: folder?.id || '' }); }
  }
  if (route === 'project' && record && state.shelf.project !== record) Object.assign(state.shelf, { project: record, folder: '', query: '' });
  if (route === 'help') state.topic = record || '';
  if (route === 'project') { if (record !== state.projectId) Object.assign(state, { fileId: '', branch: '', mindId: '' }); state.mindEdit = null; state.mapTool = ''; Object.assign(state, { projectId: record || state.projectId, view: views.includes(view) ? view : 'tasks' }); }
  if (route === 'project' && view === 'mindmap' && map) Object.assign(state, { mindId: map, branch: '' });
  render();
  const main = app.querySelector('#main');
  if (before !== placeNow()) {
    const list = main.querySelector('.screen-scroll');
    if (list && getComputedStyle(list).overflowY === 'auto') { list.scrollTop = scroll; scrollTo(0, 0); } else scrollTo(0, scroll);
    main.classList.remove('page-enter');
    void main.offsetWidth;
    main.classList.add('page-enter');
  }
  if (before !== placeNow() || !shown) showHours();
  shown = true;
  // The heading, so a screen reader says where it is. Keyboard order carries on from there.
  if (focus) { (main.querySelector('h1') || main).focus({ preventScroll: true }); announce(document.title.split(' · ')[0]); }
  if (route === 'help' && record) app.querySelector(`#help-${CSS.escape(record)}`)?.scrollIntoView({ block: 'start' });
  onShow({ route, record });
}
export function navigate(route, { record, view, focus, map } = {}) {
  const url = route === 'project' ? projectHref(record || state.projectId, view) + (map ? `&map=${encodeURIComponent(map)}` : '') : pathFor(route) + (record ? `?id=${encodeURIComponent(record)}` : '');
  history.replaceState({ scroll: app.querySelector('.screen-scroll')?.scrollTop || scrollY }, '');
  if (location.pathname + location.search !== url) history.pushState({ scroll: 0 }, '', url);
  showRoute(route, { record: route === 'project' ? record || state.projectId : record, view, focus, map });
}
history.scrollRestoration = 'manual';
addEventListener('popstate', event => showRoute(currentRoute(), { ...query(), scroll: event.state?.scroll || 0 }));
export const openAddress = options => showRoute(currentRoute(), { ...query(), ...options });

// Selecting a file also lets the desktop app read it for a preview.
let onSelect = () => {};
export const whenSelected = callback => { onSelect = callback; };
export function selectFile(id) { setView({ fileId: id }); onSelect(id); }

export function openFile(id) {
  const file = find(state.db, 'files', id);
  if (!file) return;
  for (let parent = file.parent; parent; parent = find(state.db, 'files', parent)?.parent) state.openFolders[parent] = true;
  navigate('project', { record: file.project, view: 'files' });
  Object.assign(state.shelf, { folder: find(state.db, 'files', file.parent) ? file.parent : '', query: '' });
  selectFile(id);
}
