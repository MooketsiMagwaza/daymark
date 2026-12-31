// Opening, selecting, moving, and dragging in the library.
import { safe } from './core.js';
import { activeProjects, find, projectOf } from './data/workspace.js';
import { ignoreNextClick } from './drag.js';
import { announce, closeDialog, isDialogOpen, openDialog, toast } from './overlays.js';
import { projectDot } from './records.js';
import { commit, navigate, render, selectFile, setView, state } from './runtime.js';
import { desktop } from './desktop.js';
import { icon, row } from './ui.js';

const tables = { note: 'notes', design: 'designs', mindmap: 'mindmaps', file: 'files' };
const read = ref => { const at = ref.indexOf(':'); const kind = ref.slice(0, at); const id = ref.slice(at + 1); return { kind, id, table: tables[kind], item: tables[kind] && find(state.db, tables[kind], id) }; };
const holder = kind => kind === 'file' ? 'parent' : 'folder';
const pathOf = id => id.startsWith('disk:') ? id.slice(5) : find(state.db, 'files', id)?.path || '';

export async function openShelf(project, folder = '') {
  const path = folder && pathOf(folder);
  if (path && state.desktop) state.folders[path] = await desktop.list(path);
  Object.assign(state.shelf, { project, folder, query: '' });
  state.lastProject = project;
  for (let at = find(state.db, 'files', folder); at; at = find(state.db, 'files', at.parent)) state.openFolders[at.id] = true;
  if (project) state.openFolders[project] = true;
  state.fileId = '';
  if (state.route === 'project' && state.projectId === project && state.view === 'files') render();
  else navigate('library', { record: folder && !folder.startsWith('disk:') ? folder : project, focus: false });
}
export function openDoc(ref, source) {
  const { kind, id } = read(ref);
  if (kind === 'note') navigate('notes', { record: id });
  else if (kind === 'design') navigate('canvas', { record: id });
  else if (kind === 'mindmap') { navigate('project', { record: find(state.db, 'mindmaps', id).project, view: 'mindmap' }); setView({ mindId: id, branch: '' }); }
  else source?.click();
}
// What a double-click or Enter does to something on the shelf.
function openEntry(control) {
  const { shelf: id, kind } = control.dataset;
  if (kind === 'folder') { openShelf(state.route === 'project' ? state.projectId : find(state.db, 'files', id)?.project || state.shelf.project, id); return; }
  if (/^(note|design|mindmap):/.test(id)) { openDoc(id); return; }
  selectFile(id);
  const file = find(state.db, 'files', id);
  if (file?.kind === 'link') { if (state.desktop) desktop.openUrl(file.url); else globalThis.open(file.url, '_blank', 'noreferrer'); }
  else if (state.desktop && (control.dataset.path || file?.path)) desktop.open(control.dataset.path || file?.path);
}
// Folders of a project, deepest last, with how deep each is.
const foldersOf = (project, skip) => { const list = state.db.files.filter(file => file.project === project && file.kind === 'folder'); const out = []; const walk = (parent, depth) => list.filter(file => parent ? file.parent === parent : !list.some(other => other.id === file.parent)).sort((a, b) => a.name.localeCompare(b.name)).forEach(file => { if (file.id === skip) return; out.push({ file, depth }); walk(file.id, depth + 1); }); walk('', 1); return out; };

export function moveDoc(ref, project, folder) {
  const { kind, id, table, item } = read(ref);
  if (!item || !projectOf(state.db, project)) return;
  for (let at = folder; at; at = find(state.db, 'files', at)?.parent) if (at === id) { toast('A folder cannot go inside itself'); return; }
  if (item.project === project && (item[holder(kind)] || '') === folder) return;
  const where = folder ? find(state.db, 'files', folder).name : projectOf(state.db, project).name;
  commit(`Moved to ${where}`, db => {
    const record = find(db, table, id);
    if (kind === 'file' && record.kind === 'folder' && record.project !== project) {
      // Everything in a folder goes to the new project with it.
      const inside = new Set([id]);
      for (let size = 0; size !== inside.size;) { size = inside.size; for (const file of db.files) if (inside.has(file.parent)) inside.add(file.id); }
      for (const file of db.files) if (inside.has(file.id)) file.project = project;
      for (const name of ['notes', 'designs', 'mindmaps']) for (const entry of db[name]) if (inside.has(entry.folder)) entry.project = project;
    }
    Object.assign(record, { project, [holder(kind)]: folder });
  });
}
export const shelfCommands = {
  'shelf-open': (control, value, id) => openShelf(id, value || ''),
  'shelf-top': () => { Object.assign(state.shelf, { project: '', folder: '', query: '' }); state.fileId = ''; navigate('library'); render(); },
  'shelf-fold'(control, value, id) { state.openFolders[id] = control.getAttribute('aria-expanded') !== 'true'; render(); },
  'shelf-view': (control, value) => { state.shelf.view = value; render(); },
  'shelf-clear': () => { state.shelf.query = ''; render(); },
  'shelf-none': () => setView({ fileId: '' }),
  'doc-open': (control, value) => openDoc(value),
  'move-doc'(control, value, id, source) {
    const { item, kind } = read(value);
    const target = (project, folder, label, depth, lead) => row({ title: safe(label), lead, attrs: `data-action="move-to" data-value="${safe(value)}" data-project="${safe(project)}" data-id="${safe(folder)}"`, current: item.project === project && (item[holder(kind)] || '') === folder, style: `--depth:${depth}`, className: 'tree-row' });
    openDialog({ title: `Move ${safe(item.title || item.name || 'this')}`, kicker: 'Choose where it goes.', body: `<div class="list list-plain tree move-list">${activeProjects(state.db).map(project => target(project.id, '', project.name, 0, projectDot(project)) + foldersOf(project.id, item.id).map(({ file, depth }) => target(project.id, file.id, file.name, depth, icon('folder', 16))).join('')).join('')}</div>` }, source);
  },
  'move-to'(control, value, id) { const { project } = control.dataset; if (isDialogOpen()) closeDialog({ returnFocus: false }); moveDoc(value, project, id); },
};

// One click selects, two open, as in the file manager of a computer. A key opens at once.
// What the first click changed may have put something else under the pointer, so the second one opens what the first one was on.
let pressed = '';
document.addEventListener('click', event => {
  const control = event.target.closest?.('[data-shelf]');
  if (event.detail < 2) pressed = control?.dataset.shelf || '';
  if (!control) return;
  if (event.detail === 0 || matchMedia('(pointer: coarse)').matches) openEntry(control);
  else if (event.detail === 1) selectFile(pressed);
  else if (event.detail === 2 && pressed) { const first = document.querySelector(`[data-shelf="${CSS.escape(pressed)}"]`); if (first) openEntry(first); }
});
document.addEventListener('input', event => { if (event.target.id === 'shelf-find') { state.shelf.query = event.target.value; render(); } });

let hold = null;
const under = (x, y) => document.elementsFromPoint(x, y).map(element => element.closest('[data-into]')).find(target => target && target !== hold.source && !hold.source.contains(target));
document.addEventListener('pointerdown', event => {
  const source = event.target.closest?.('.shelf [data-doc]');
  if (source && event.button === 0 && event.pointerType !== 'touch' && !event.target.closest('[data-popover]')) hold = { source, ref: source.dataset.doc, pointer: event.pointerId, x: event.clientX, y: event.clientY };
});
document.addEventListener('pointermove', event => {
  if (hold?.pointer !== event.pointerId) return;
  if (!hold.active) {
    if (Math.hypot(event.clientX - hold.x, event.clientY - hold.y) < 6) return;
    hold.active = true;
    document.body.classList.add('is-dragging');
    hold.source.classList.add('drag-source');
    hold.preview = Object.assign(document.createElement('div'), { className: 'card drag-preview', innerHTML: '<strong class="card-title"></strong>' });
    Object.assign(hold.preview.dataset, { surface: 'panel', size: 'sm' });
    hold.preview.firstChild.textContent = hold.source.querySelector('.card-title, .row-text strong')?.textContent || '';
    document.body.append(hold.preview);
  }
  hold.preview.style.transform = `translate3d(${event.clientX + 12}px, ${event.clientY + 12}px, 0)`;
  const target = under(event.clientX, event.clientY);
  if (target !== hold.target) { hold.target?.classList.remove('is-target'); target?.classList.add('is-target'); hold.target = target; }
});
const release = keep => event => {
  if (hold?.pointer !== event.pointerId) return;
  const { active, target, ref, preview, source } = hold;
  hold = null;
  if (!active) return;
  ignoreNextClick();
  document.body.classList.remove('is-dragging');
  source.classList.remove('drag-source');
  preview.remove();
  target?.classList.remove('is-target');
  if (keep && target) moveDoc(ref, ...target.dataset.into.split('|')); else announce('Move canceled');
};
document.addEventListener('pointerup', release(true));
document.addEventListener('pointercancel', release(false));
document.addEventListener('dragstart', event => { if (event.target.closest?.('.shelf')) event.preventDefault(); });
