// The canvas commands named in the markup, its menus, and the dialogs it opens.
import { icon, newId, safe } from '../core.js';
import { afterConfirmation } from '../confirm.js';
import { activeProjects, activeTasks, find, nextNumber, projectOf, removeRecord, resolveRef } from '../data/workspace.js';
import { closeDialog, isDialogOpen, openDialog, toast } from '../overlays.js';
import { refGlyph, refTitle } from '../records.js';
import { commit, navigate, render, setView, state } from '../runtime.js';
import { row } from '../ui.js';
import { fitted, isBox, relinkAll } from './geometry.js';
import { cleanDesign, cleanItem, copies, makePiece, pieces, shapes } from './model.js';
import { addPicture, design, fit, patchPicked, save, setTool, studioActions, zoomTo } from './edit.js';

const studio = () => state.studio;
const chosen = () => design()?.items.filter(item => studio().picked.includes(item.id)) || [];
const split = value => { const at = value.indexOf(':'); return [value.slice(0, at), value.slice(at + 1)]; };
// The things that can be put into a canvas or a page, best match first.
export function findRecords(db, query = '', { skip = '' } = {}) {
  const term = query.trim().toLowerCase();
  const visible = new Set(activeProjects(db).map(project => project.id));
  const lists = [['note', db.notes], ['design', db.designs], ['task', activeTasks(db)], ['file', db.files]];
  return lists.flatMap(([kind, list]) => list.filter(item => visible.has(item.project) && `${kind}:${item.id}` !== skip && refTitle(item).toLowerCase().includes(term)).slice(0, term ? 6 : 4).map(item => ({ kind, item, ref: `${kind}:${item.id}` })))
    .sort((a, b) => Number(refTitle(b.item).toLowerCase().startsWith(term)) - Number(refTitle(a.item).toLowerCase().startsWith(term)));
}
export const recordRows = (db, query, action, options) => { const list = findRecords(db, query, options); return list.length ? `<div class="list list-plain">${list.map(({ kind, item, ref }) => row({ title: safe(refTitle(item)), caption: `${{ note: 'Page', design: 'Canvas', task: 'Task', file: 'File' }[kind]} · ${safe(projectOf(db, item.project)?.name || '')}`, lead: icon(refGlyph(kind, item), 16), attrs: `data-action="${action}" data-value="${safe(ref)}"` })).join('')}</div>` : '<p class="studio-hint">Nothing has that name.</p>'; };
export function openRecordPicker(source, action, title, options = {}) {
  openDialog({ kind: 'search', bare: true, body: `<h2 class="sr-only" id="dialog-title">${title}</h2><div class="search-head"><label class="search-box">${icon('search', 20)}<input id="record-search" type="search" aria-label="${title}" placeholder="Find a task, page, canvas, or file" autocomplete="off" data-pick="${action}" data-skip="${safe(options.skip || '')}"></label></div><div id="record-results" class="search-results">${recordRows(state.db, '', action, options)}</div>` }, source);
  document.querySelector('#record-search').focus();
}
document.addEventListener('input', event => { if (event.target.id === 'record-search') document.querySelector('#record-results').innerHTML = recordRows(state.db, event.target.value, event.target.dataset.pick, { skip: event.target.dataset.skip }); });

function choosePicture(use) {
  const field = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif' });
  field.addEventListener('change', () => { if (field.files[0]) use(field.files[0]); });
  field.click();
}
export { choosePicture };

export function newDesign(project, start = '', title = '', folder = '') {
  const items = start ? makePiece(start, newId, 0, 0) : [];
  const entry = cleanDesign({ id: newId(), project, folder, title: title || (start ? pieces[start].name : ''), paper: 'dots', edited: new Date().toISOString(), items });
  commit(null, db => db.designs.unshift(entry));
  navigate('canvas', { record: entry.id, focus: false });
  if (!start) document.querySelector('#studio-title')?.focus();
  return entry;
}

// A number, colour, or slider in the settings panel.
export function studioChange(control) {
  const { name } = control;
  if (/^(pen|pencil|marker)\./.test(name)) { const [tool, key] = name.split('.'); studio().style[tool][key] = Number(control.value); render(); return; }
  const list = chosen();
  if (['fill', 'stroke', 'color'].includes(name)) { patchPicked({ [name]: control.value }); return; }
  const value = Number(control.value);
  if (!Number.isFinite(value) || control.value === '') { render(); return; }
  if (name === 'opacity') { patchPicked({ opacity: value / 100 }); return; }
  if (['x', 'y', 'w', 'h'].includes(name) && list.length) {
    const one = list.length === 1 && isBox(list[0]) ? list[0] : null;
    if (['w', 'h'].includes(name)) { if (one) save(relinkAll(design().items.map(item => item.id !== one.id ? item : ['stroke'].includes(item.kind) ? fitted(item, one, { ...one, [name]: Math.max(1, value) }) : { ...item, [name]: Math.max(1, value) }))); return; }
    studioActions.place(name, value);
    return;
  }
  patchPicked({ [name]: value });
}

export const studioCommands = {
  'new-design'(control, value, id, source) {
    const project = control?.dataset.project || (state.route === 'project' && state.projectId) || state.lastProject || activeProjects(state.db)[0]?.id;
    if (!project || !projectOf(state.db, project)) { toast('A canvas belongs to a project. Start with one.'); return; }
    newDesign(project, value || '', '', control?.dataset.folder || '');
  },
  'delete-design': afterConfirmation('designs', id => { if (state.route === 'canvas' && studio().id === id) navigate('canvas'); commit('Canvas deleted', db => removeRecord(db, 'designs', id)); }),
  'copy-design'(control, value, id) { const from = find(state.db, 'designs', id); const copy = { ...structuredClone(from), id: newId(), title: `${from.title || 'Untitled'} copy`, edited: new Date().toISOString(), items: copies(from.items, newId, 0, 0) }; commit('Canvas copied', db => db.designs.unshift(copy)); },
  'studio-tool': (control, value) => setTool(value, ['pen', 'pencil', 'marker', 'eraser', 'lasso'].includes(value) ? { ink: value } : {}),
  'studio-shape': (control, value) => setTool('shape', { shape: value }),
  'studio-side': (control, value) => { studio().side = value; render(); },
  'studio-panels': () => { studio().side = studio().side ? '' : 'layers'; render(); },
  'studio-zoom'(control, value) { if (value === 'fit') fit(); else zoomTo(studio().zoom * (value === 'in' ? 1.25 : .8)); },
  'studio-pick'(control, value, id) { const { picked } = studio(); const now = globalThis.event; studio().tool = 'select'; studio().picked = now?.shiftKey || now?.ctrlKey ? picked.includes(id) ? picked.filter(entry => entry !== id) : [...picked, id] : [id]; render(); },
  'studio-flag'(control, value, id) { save(design().items.map(item => { if (item.id !== id) return item; const { [value]: was, ...rest } = item; return was ? rest : { ...rest, [value]: true }; })); },
  'studio-set'(control, value) {
    const [key, next] = split(value);
    const { style } = studio();
    if (key === 'paper') { commit(null, db => { find(db, 'designs', studio().id).paper = next; }); return; }
    if (/^(pen|pencil|marker)\./.test(key)) { const [tool, part] = key.split('.'); style[tool][part] = next; render(); return; }
    // What was chosen for one thing is what the next one starts with.
    if (key in style && typeof style[key] === 'string') style[key] = next;
    if (key === 'stroke' && chosen().every(item => item.kind === 'line') && chosen().length) style.line = next;
    if (['route', 'dash', 'shape'].includes(key)) studio()[key] = next;
    if (key === 'sticky') { render(); return; }
    if (chosen().length) patchPicked({ [key]: key === 'weight' ? Number(next) : next }); else render();
  },
  'studio-align': (control, value) => studioActions.align(value),
  'studio-distribute': (control, value) => studioActions.distribute(value),
  'studio-order': (control, value) => studioActions.order(value),
  'studio-tidy': (control, value) => studioActions.tidy(value),
  'studio-do': (control, value) => studioActions[value]?.(),
  'studio-present': (control, value) => studioActions.present(value),
  'studio-export': (control, value) => studioActions.export(value),
  'studio-piece': (control, value) => studioActions.piece(value),
  'studio-frame': (control, value) => studioActions.frameSize(value),
  'studio-picture': () => choosePicture(file => addPicture(file)),
  // The note becomes the task: the same words in the same place, now with a day and a state.
  'studio-task'() {
    const [from] = chosen();
    const { id: canvas, project } = design();
    const id = newId();
    const title = from.text.split('\n').find(line => line.trim())?.trim().slice(0, 90) || 'New task';
    commit('Made a task of it', db => {
      db.tasks.push({ type: 'task', people: [], date: '', time: '09:00', duration: 60, status: 'open', stage: 'todo', doneOn: '', priority: 'normal', description: from.text.includes('\n') ? from.text : '', url: '', archived: false, checklist: [], links: [], tags: [], repeat: '', repeatDay: 0, id, project, number: nextNumber(db, project), title });
      const entry = find(db, 'designs', canvas);
      entry.items = entry.items.map(item => item.id === from.id ? cleanItem({ id: item.id, kind: 'record', ref: `task:${id}`, x: item.x, y: item.y, w: Math.max(220, item.w), h: 120, ...(item.group ? { group: item.group } : {}) }) : item);
    });
  },
  'studio-insert': (control, value, id, source) => openRecordPicker(source, 'studio-put', 'Put something on the canvas'),
  'studio-put'(control, value) { if (isDialogOpen()) closeDialog({ returnFocus: false }); studioActions.record(value); },
};

const act = (label, glyph, action, value = '', extra = {}) => ({ label, glyph, attrs: `data-action="${action}" data-value="${safe(value)}" data-id="${safe(extra.id || '')}"`, keys: extra.keys, danger: extra.danger });
export const studioMenus = {
  design: id => { const entry = find(state.db, 'designs', id); return entry && [...(state.route === 'canvas' && studio().id === id ? ['png', 'svg', 'pdf'].map(kind => act(`Export as ${kind.toUpperCase()}`, 'download', 'studio-export', kind)).concat('-') : [{ label: 'Open', glyph: 'upRight', attrs: `data-route="canvas" data-record="${safe(id)}"` }]), act('Make a copy', 'copy', 'copy-design', '', { id }), act('Move to…', 'folder', 'move-doc', `design:${id}`), '-', act('Delete canvas', 'trash', 'delete-design', '', { id, danger: true })]; },
  'studio-shapes': () => shapes.map(([key, label, glyph]) => act(label, glyph, 'studio-shape', key)),
  'studio-inks': () => [['pen', 'Pen', 'P'], ['pencil', 'Pencil', 'B'], ['marker', 'Highlighter', 'M'], ['eraser', 'Eraser', 'E'], ['lasso', 'Lasso', 'Q']].map(([key, label, letter]) => act(label, key, 'studio-tool', key, { keys: [letter] })).concat(act('Line', 'line', 'studio-tool', 'line', { keys: ['L'] })),
  'studio-item': () => {
    const list = chosen();
    if (!list.length) return [act('Select everything', 'grid', 'studio-do', 'all', { keys: ['Ctrl', 'A'] }), act('See it all', 'focus', 'studio-do', 'fit', { keys: ['Shift', '1'] }), act('Add something from Daymark', 'link', 'studio-insert')];
    const many = list.length > 1;
    const record = !many && list[0].kind === 'record' && resolveRef(state.db, list[0].ref);
    return [...(record ? [act('Open', 'upRight', 'open-ref', list[0].ref)] : []), ...(!many && ['shape', 'text', 'sticky', 'line', 'frame'].includes(list[0].kind) ? [act(list[0].kind === 'frame' ? 'Rename' : 'Write in it', 'text', 'studio-do', 'edit', { keys: ['Enter'] })] : []),
      act('Copy', 'copy', 'studio-do', 'copy', { keys: ['Ctrl', 'C'] }), act('Duplicate', 'copy', 'studio-do', 'duplicate', { keys: ['Ctrl', 'D'] }), act('Frame it', 'frame', 'studio-do', 'frame'), '-',
      act('Bring to front', 'toFront', 'studio-order', 'front'), act('Send to back', 'toBack', 'studio-order', 'back'), ...(many ? [act('Group', 'layers', 'studio-do', 'group', { keys: ['Ctrl', 'G'] }), act('Line up in a row', 'alignMiddle', 'studio-tidy', 'row'), act('Stack in a column', 'alignCenter', 'studio-tidy', 'column'), act('Lay out as a grid', 'grid', 'studio-tidy', 'grid')] : []), ...(list.some(item => item.group) ? [act('Ungroup', 'layers', 'studio-do', 'ungroup')] : []), '-',
      ...(many || !['text', 'sticky', 'shape'].includes(list[0].kind) || !list[0].text ? [] : [act('Make a task of it', 'task', 'studio-task')]), act('Export as PNG', 'download', 'studio-export', 'png'), act('Delete', 'trash', 'studio-do', 'delete', { danger: true, keys: ['Del'] })];
  },
};
export { setView };
