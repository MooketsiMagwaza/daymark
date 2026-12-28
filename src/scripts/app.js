// Starts the app and turns clicks, keys, and typing into actions. The contract is docs/design/INTERACTIONS.md.
import { addDays, localDate, timelineEnd, timelineStart, today, toTime } from './core.js';
import { find } from './data/workspace.js';
import { timelineRecords } from './timeline.js';
import { continueList } from './markdown.js';
import { boardPoint } from './board-drag.js';
import { setupDrop } from './drop.js';
import { checkField, checkForm, tidyField } from './forms.js';
import { finishDrag, isDragging, keyboardSlot, setupDrag } from './drag.js';
import { finishBoardDrag, isBoardDragging, setupBoardDrag } from './board-drag.js';
import { grid } from './board.js';
import { sizeOf } from './data/format.js';
import { announce, closeDialog, closePopover, dialogOpener, isDialogOpen, popoverAnchor } from './overlays.js';
import { app, base, currentRoute, navigate, openAddress, openFile, persist, render, selectFile, setView, showRoute, state, store, undoLast, whenSelected, whenShown } from './runtime.js';
import { draftKey, formValues, openEvent, openFor, openMapItem, openMetric, openSearch, openShortcuts, openTask, openTaskForm, searchResults } from './dialogs.js';
import { actions, addBlock, addFiles, connect, currentBoard, moveNode, moveTask, patchTask, place, preference, previewBlock, saveNote, schedule, submit, toggleMark, typeText } from './actions.js';
import { desktop } from './desktop.js';
import { team } from './team.js';
import { centerMap, mindKey, setupMindmap } from './mind-edit.js';
import { tourSteps } from './help.js';
import { moveLanding } from './landing-motion.js';

const task = id => find(state.db, 'tasks', id);

/* ---------- Click ---------- */

document.addEventListener('click', event => {
  const control = event.target.closest('button, a, [data-map]');
  if (!control) {
    const edge = event.target.closest('[data-edge]');
    if (edge) openFor('edge', edge, edge.dataset.edge, { x: event.clientX, y: event.clientY });
    // An empty time slot starts a task there.
    else if (event.target.classList.contains('day-column')) {
      const box = event.target.getBoundingClientRect();
      const at = Math.floor((timelineStart + (event.clientY - box.top) / box.height * (timelineEnd - timelineStart)) / 30) * 30;
      openTaskForm(null, document.querySelector('#calendar'), { date: event.target.dataset.date, time: toTime(Math.min(at, timelineEnd - 60)) });
    }
    return;
  }
  // The second click of a double-click never acts twice.
  if (event.detail > 1 && /^(new|status|undo|place|add-)/.test(control.dataset.action || '')) return;
  if (control.classList.contains('skip-link')) { event.preventDefault(); app.querySelector('#main')?.focus(); return; }
  const { action, value, id, route, record, view, metric, task: taskId, file, tree, drag, map } = control.dataset;
  if (route) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (['tasks', 'timeline'].includes(route)) Object.assign(state, { project: '', filter: 'all' });
    navigate(route, { record, view });
    return;
  }
  if (control.target === '_blank' && desktop.available) { event.preventDefault(); desktop.openUrl(control.href); return; }
  const inPopover = control.closest('#popover');
  const source = inPopover ? popoverAnchor() || control : control.closest('#dialog') ? dialogOpener() || control : control;
  if (control.dataset.popover) { openFor(control.dataset.popover, control, id); return; }
  if (inPopover) closePopover(false);
  if (control.dataset.mindmap) { event.preventDefault(); closeDialog({ returnFocus: false }); navigate('project', { record, view: 'mindmap' }); setView({ mindId: control.dataset.mindmap, branch: '' }); centerMap(); return; }
  if (metric) openMetric(metric, value, source);
  else if (map) { if (openMapItem(map, control) === 'file') openFile(map); }
  else if (tree) selectFile(tree);
  else if (control.dataset.event) openEvent(control.dataset.event, source);
  else if (file) openFile(file);
  else if (taskId && task(taskId)) openTask(task(taskId), source);
  else if (drag && !isDragging()) openTask(task(drag), source);
  else if (action) actions[action]?.(control, value, id, source);
});

/* ---------- Right-click, Shift+F10, and long-press ---------- */

document.addEventListener('contextmenu', event => {
  const target = event.target.closest('[data-context], [data-edge]');
  if (!target || event.target.closest('input, textarea') || String(getSelection()).trim()) return;
  event.preventDefault();
  finishDrag(false);
  finishBoardDrag(false);
  const trigger = target.matches('button, a') ? target : target.querySelector('.card-open, .row-main, button') || target;
  const keyboard = event.clientX === 0 && event.clientY === 0;
  openFor(target.dataset.context || 'edge', trigger, target.dataset.id || target.dataset.edge, keyboard ? undefined : { x: event.clientX, y: event.clientY });
});

// Resting on the map shows what an item is connected to.
const trace = id => app.querySelectorAll('#map [data-ends], #map [data-map]').forEach(item => {
  const near = !id || item.dataset.map === id || item.dataset.ends?.split(' ').includes(id) || (item.dataset.map && app.querySelector(`#map [data-ends="${CSS.escape(id)} ${CSS.escape(item.dataset.map)}"], #map [data-ends="${CSS.escape(item.dataset.map)} ${CSS.escape(id)}"]`));
  item.toggleAttribute('data-dim', !near);
});
for (const type of ['pointerover', 'focusin']) document.addEventListener(type, event => { if (state.route === 'map') trace(event.target.closest?.('[data-map]')?.dataset.map); });

/* ---------- Typing ---------- */

document.addEventListener('input', event => {
  const { target } = event;
  if (target.id === 'search-input') document.querySelector('#search-results').innerHTML = searchResults(target.value);
  if (target.id === 'timeline-search') setView({ timelineQuery: target.value });
  if (target.form?.id === 'note-form') saveNote(target.form);
  if (target.dataset.block) previewBlock(target);
  if (['log-form', 'profile-form'].includes(target.form?.id)) state.drafts[draftKey(target.form)] = formValues(target.form);
  if (target.getAttribute('aria-invalid') === 'true') checkField(target);
});
document.addEventListener('focusout', event => {
  const { target } = event;
  if (!target.form || !target.name || event.relatedTarget?.closest?.('[data-action="dismiss"], [data-action="discard"]')) return;
  // An untouched field is not an error yet.
  if (target.value !== target.defaultValue || target.getAttribute('aria-invalid') === 'true') { checkField(target); tidyField(target); }
});
document.addEventListener('change', event => {
  const { target } = event;
  if (target.form?.id === 'note-form') { saveNote(target.form); render(); }
  if (target.form?.id === 'task-form' && target.name === 'date') checkField(target.form.elements.time);
  if (target.dataset.change === 'project') setView({ project: target.value });
  if (target.dataset.change === 'mindmap') { setView({ mindId: target.value, branch: '', folded: {} }); centerMap(); }
  if (target.dataset.change === 'role') team.act('POST', '/api/members/role', { id: target.dataset.id, role: target.value }, 'Role changed').then(render);
  if (target.dataset.change === 'setting') preference(target.name, target.checked);
  if (target.dataset.change === 'checklist') {
    const checklist = structuredClone(task(target.dataset.id).checklist);
    checklist[target.dataset.index].done = target.checked;
    patchTask(target.dataset.id, { checklist });
    announce(target.checked ? 'Step done' : 'Step reopened');
  }
});
document.addEventListener('submit', event => {
  event.preventDefault();
  const form = event.target;
  if (!checkForm(form)) return;
  delete state.drafts[draftKey(form)];
  submit[form.id]?.(form, formValues(form));
});

/* ---------- Keyboard ---------- */

const goTo = { o: 'dashboard', p: 'projects', t: 'timeline', a: 'tasks', n: 'notes', m: 'map', l: 'log', s: 'settings', h: 'help' };
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
let goUntil = 0;
document.addEventListener('keydown', event => {
  const { target, key } = event;
  const command = event.metaKey || event.ctrlKey;
  const typing = target.closest('input:not([type="checkbox"]), textarea, select');
  if (command && key.toLowerCase() === 'k') { event.preventDefault(); openSearch(document.activeElement); return; }
  if (command && key === 'Enter' && target.form) { event.preventDefault(); target.form.requestSubmit(); return; }
  if (command && key.toLowerCase() === 'z' && !event.shiftKey && !typing) { event.preventDefault(); undoLast(); return; }
  if (mindKey(event)) return;
  if (key === 'Escape') {
    if (isDragging()) finishDrag(false);
    else if (isBoardDragging()) finishBoardDrag(false);
    else if (popoverAnchor()) { event.preventDefault(); closePopover(true); }
    // WebKit gives Escape to a search box first, so the dialog would never hear about it.
    else if (isDialogOpen()) { event.preventDefault(); actions.dismiss(); }
    else if (state.mobileNav) actions.menu();
    else if (state.tour >= 0) actions['tour-end']();
    return;
  }
  if (target.id === 'search-input' && ['ArrowDown', 'Enter'].includes(key)) {
    const first = document.querySelector('#search-results .row-main');
    event.preventDefault();
    if (key === 'Enter') first?.click(); else first?.focus();
    return;
  }
  if (target.closest('#search-results') && ['ArrowDown', 'ArrowUp'].includes(key)) {
    event.preventDefault();
    const rows = [...document.querySelectorAll('#search-results .row-main')];
    (rows[rows.indexOf(target) + (key === 'ArrowDown' ? 1 : -1)] || document.querySelector('#search-input')).focus();
    return;
  }
  if (target.dataset.block && command && ['b', 'i'].includes(key.toLowerCase())) { event.preventDefault(); toggleMark(target, key.toLowerCase() === 'b' ? '**' : '*'); return; }
  if (target.dataset.block && !command && !event.shiftKey && !event.isComposing) {
    const index = Number(target.dataset.block);
    const note = find(state.db, 'notes', target.form.dataset.id);
    const block = note.blocks[index];
    const list = key === 'Enter' && block.type === 'text' && target.selectionStart === target.selectionEnd && continueList(target.value, target.selectionStart);
    if (list?.insert) { event.preventDefault(); typeText(target, list.insert); return; }
    if (list?.end) {
      event.preventDefault();
      target.setSelectionRange(Math.max(0, list.start - 1), target.selectionStart);
      typeText(target, '');
      if (list.text.trim()) addBlock(target.form, 'text', index + 1);
      return;
    }
    if (key === 'Enter') { event.preventDefault(); addBlock(target.form, block.type === 'check' ? 'check' : 'text', index + 1); }
    if (key === 'Backspace' && !target.value && note.blocks.length > 1) {
      event.preventDefault();
      note.blocks.splice(index, 1);
      persist();
      target.blur();
      render();
      app.querySelector(`[data-block="${Math.max(0, index - 1)}"]`)?.focus();
    }
    return;
  }
  if (target.dataset.map && ['Enter', ' '].includes(key)) { event.preventDefault(); if (openMapItem(target.dataset.map, target) === 'file') openFile(target.dataset.map); return; }
  if (target.dataset.drag && arrows[key]) {
    event.preventDefault();
    const item = task(target.dataset.drag);
    const date = addDays(item.date, arrows[key][0]);
    if (!timelineRecords(state).dates.includes(date)) { announce('That is the edge of what is shown'); return; }
    moveTask(item, date, keyboardSlot(item, key));
    return;
  }
  const node = target.closest('[data-node]');
  if (node && arrows[key]) {
    event.preventDefault();
    const entry = currentBoard().nodes.find(item => item.id === node.dataset.node);
    const { x, y } = entry;
    if (event.shiftKey) { const { w, h } = sizeOf(entry); moveNode(entry.id, { w: Math.max(8 * grid, w + arrows[key][0] * grid), h: Math.max(4 * grid, h + arrows[key][1] * grid) }); return; }
    moveNode(node.dataset.node, { x: Math.max(0, x + arrows[key][0] * grid), y: Math.max(0, y + arrows[key][1] * grid) });
    return;
  }
  // In the file tree, arrows move through rows and open or close folders.
  const branch = target.closest('.tree-row');
  if (branch && arrows[key]) {
    event.preventDefault();
    const twist = branch.querySelector('[aria-expanded]');
    if (key === 'ArrowRight' && twist?.getAttribute('aria-expanded') === 'false' || key === 'ArrowLeft' && twist?.getAttribute('aria-expanded') === 'true') { twist.click(); return; }
    const rows = [...document.querySelectorAll('.tree-row .row-main')];
    rows[rows.indexOf(branch.querySelector('.row-main')) + ({ ArrowDown: 1, ArrowUp: -1 }[key] || 0)]?.focus();
    return;
  }
  if (!state.db.settings.letters || typing || command || event.altKey || isDialogOpen() || popoverAnchor() || ['home', 'welcome', 'signin'].includes(state.route)) return;
  if (performance.now() < goUntil && goTo[key]) { event.preventDefault(); goUntil = 0; navigate(goTo[key]); }
  else if (key === 'g') goUntil = performance.now() + 1200;
  else if (key === 'c') { event.preventDefault(); openTaskForm(null, document.activeElement); }
  else if (key === '/') { event.preventDefault(); openSearch(document.activeElement); }
  else if (key === '?') openShortcuts(document.activeElement);
});

/* ---------- Start ---------- */

setupDrag({ findTask: task, onMove: moveTask });
setupMindmap();
state.served = team.served;
setupBoardDrag(currentBoard, { move: moveNode, connect, schedule, place, cancel: render });
whenShown(({ route, record }) => {
  if (route === 'home') moveLanding();
  if (state.view === 'mindmap') centerMap();
  team.here();
  if (team.served && !state.team && !state.door && route !== 'home') team.stayInDemo();
  if (route === 'tasks' && record && task(record)) openTask(task(record)); });
matchMedia('(max-width: 860px)').addEventListener('change', () => { if (state.mobileNav) setView({ mobileNav: false }); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) store.flush?.();
  // A new day started while the app was open.
  else if (localDate() !== today && !isDialogOpen()) Promise.resolve(store.flush?.()).then(() => location.reload());
});
addEventListener('pagehide', () => store.flush?.());

// A phone has room for one day at a time.
if (matchMedia('(max-width: 560px)').matches) state.scheduleView = 'day';
whenSelected(id => desktop.preview(id));
setupDrop({ add: (entries, project, point) => addFiles(entries, project, { spot: point && boardPoint(point.x, point.y) }), listen: desktop.available ? desktop.onDrop : null });
// Changes on disk wait until nobody is in the middle of something.
if (desktop.available) for (const type of ['focusout', 'pointerup', 'close']) document.addEventListener(type, () => setTimeout(desktop.catchUp), true);

const ready = () => delete document.documentElement.dataset.loading;
if (desktop.available) {
  desktop.start().then(route => {
    if (route === 'welcome' || ['home', 'welcome'].includes(state.route) || location.pathname === base) { history.replaceState({}, '', `${base}${route}/`); showRoute(route, { focus: false }); }
    else openAddress({ focus: false });
  }).finally(ready);
  addEventListener('focus', () => desktop.refresh());
} else if (team.available && currentRoute() !== 'home') {
  for (const type of ['focusout', 'pointerup', 'close']) document.addEventListener(type, () => setTimeout(team.catchUp), true);
  addEventListener('online', () => store.retry?.());
  team.start(currentRoute()).then(inside => { if (!inside) return; if (['welcome', 'signin'].includes(currentRoute())) navigate('dashboard'); else openAddress({ focus: false }); }).finally(ready);
} else {
  state.db = store.load();
  openAddress({ focus: false });
  if (['welcome', 'signin'].includes(state.route)) navigate('dashboard');
  // The landing page links straight into the tour.
  if (new URLSearchParams(location.search).has('tour')) { history.replaceState({}, '', location.pathname); actions[tourSteps(state.db).length ? 'tour' : 'sample-tour'](null, 'start'); }
  ready();
  // Another tab saved: take its version unless this one is mid-edit.
  store.watch(db => { if (isDialogOpen() || document.activeElement?.closest('textarea, input')) return; state.db = db; render(); });
}
