// Writing, moving, and folding branches: the keys people know from other mind map tools, and dragging.
import { newId } from './core.js';
import { confirmChange } from './confirm.js';
import { find } from './data/workspace.js';
import { cut, endOf, indexOf, insert, moveTo, parentOf, shift, spotFor } from './data/mindmap.js';
import { openMap } from './mindmap.js';
import { announce, toast } from './overlays.js';
import { app, commit, render, setView, state } from './runtime.js';

export const current = () => openMap(state);
export const change = (message, edit, id = current().id) => commit(message, db => edit(find(db, 'mindmaps', id), db));
const element = id => document.getElementById(`branch-${id || 'root'}`);
let serial = 0;

export function focusBranch(id = state.branch) {
  if (state.branch !== id) setView({ branch: id });
  const target = element(id);
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
export function centerMap() {
  const [frame, root] = [app.querySelector('#mind'), element('')];
  if (!frame || !root) return;
  const [outer, inner] = [frame.getBoundingClientRect(), root.getBoundingClientRect()];
  frame.scrollLeft += inner.left + inner.width / 2 - outer.left - outer.width / 2;
  frame.scrollTop += inner.top + inner.height / 2 - outer.top - outer.height / 2;
}
function write(edit) {
  state.mindEdit = { ...edit, map: current().id, key: serial += 1 };
  render();
  const input = app.querySelector('#mind input');
  input.focus({ preventScroll: true });
  if (edit.typed === undefined) input.select();
  input.closest('.branch').scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
export function addBranch(beside = false, from = state.branch) {
  const map = current();
  if (state.folded[from]) delete state.folded[from];
  const known = indexOf(map, from) >= 0 ? from : '';
  write({ id: `draft-${serial}`, spot: spotFor(map, known, beside && known), from: known, text: '' });
}
export const editBranch = (id = state.branch, typed) => write({ id, root: !id, text: typed ?? (id ? current().items[indexOf(current(), id)].text : current().title), typed });

// Saves what is being written. Returns its id, or null when nothing was written.
export function finishWriting({ keep = true, focus = true } = {}) {
  const edit = state.mindEdit;
  if (!edit) return null;
  const words = app.querySelector('#mind input')?.value.replace(/\s+/g, ' ').trim() || '';
  state.mindEdit = null;
  let id = edit.spot ? edit.from : edit.id;
  const save = keep && words;
  if (save && edit.spot) {
    id = newId();
    state.branch = id;
    change(null, map => insert(map, edit.spot, { id, text: words }), edit.map);
  } else if (save) change(null, map => { if (id) map.items[indexOf(map, id)].text = words; else map.title = words; }, edit.map);
  render();
  if (focus) focusBranch(id);
  return save ? id : null;
}
export async function removeBranch(id = state.branch) {
  const map = current();
  const at = indexOf(map, id);
  if (at < 0) return;
  const { items } = map;
  const end = endOf(items, at);
  if (end > at + 1 && !await confirmChange({ label: 'Delete branch', name: items[at].text, detail: `This removes ${end - at} branches, including any folded beneath this one. Linked items stay in the project.` }, element(id))) return;
  const next = items[end];
  const parent = parentOf(items, at);
  state.branch = next && next.depth === items[at].depth && Boolean(next.left) === Boolean(items[at].left) ? next.id : items[parent]?.id || '';
  change('Branch removed', entry => cut(entry, id));
  focusBranch();
}
export function shiftBranch(way, id = state.branch) {
  let moved = false;
  change(null, map => { moved = shift(map, id, way); });
  if (!moved) announce('It cannot move further');
  focusBranch(id);
}
export const foldBranch = (id = state.branch) => { if (id && current().items[indexOf(current(), id) + 1]?.depth > current().items[indexOf(current(), id)].depth) { state.folded[id] = !state.folded[id]; render(); focusBranch(id); } };

function step(key) {
  const at = element(state.branch);
  const all = [...app.querySelectorAll('.branch')];
  const level = Number(at.dataset.level);
  const side = at.dataset.side;
  const place = item => item.getBoundingClientRect();
  const near = list => list.sort((left, right) => Math.abs(place(left).top - place(at).top) - Math.abs(place(right).top - place(at).top))[0];
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const way = key === 'ArrowUp' ? -1 : 1;
    const ahead = all.filter(item => item !== at && item.dataset.side === side && (place(item).top - place(at).top) * way > 0);
    return near(ahead.filter(item => Number(item.dataset.level) === level)) || (side === 'middle' ? null : near(ahead));
  }
  const away = side === 'middle' ? (key === 'ArrowLeft' ? 'left' : 'right') : side;
  const outward = (key === 'ArrowLeft') === (away === 'left');
  if (!outward) { const map = current(); const parent = parentOf(map.items, indexOf(map, state.branch)); return element(map.items[parent]?.id || ''); }
  return near(all.filter(item => item.dataset.side === away && Number(item.dataset.level) === level + 1 && (item.dataset.parent || '') === state.branch));
}

// Returns true when the key was for the mind map.
export function mindKey(event) {
  const { target, key } = event;
  if (event.isComposing || !target.closest?.('#mind')) return false;
  const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
  if (target.matches('input')) {
    const fresh = Boolean(state.mindEdit?.spot);
    // Escape keeps a new idea, and takes back a change to an old one.
    if (key === 'Escape') finishWriting({ keep: fresh });
    else if (key === 'Enter' && plain) { const id = finishWriting(); if (fresh && id) addBranch(true, id); }
    else if (key === 'Tab' && !event.shiftKey) { const id = finishWriting(); if (id !== null) addBranch(false, id); }
    else return false;
    event.preventDefault();
    return true;
  }
  if (!target.matches('.branch')) return false;
  const way = event.altKey && { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: target.dataset.side === 'left' ? 'in' : 'out', ArrowRight: target.dataset.side === 'left' ? 'out' : 'in' }[key];
  if (way) shiftBranch(way);
  else if (!plain) return false;
  else if (key === 'Tab' && !event.shiftKey) addBranch();
  else if (key === 'Enter') addBranch(true);
  else if (key === ' ') foldBranch();
  else if (key === 'F2') editBranch();
  else if (['Delete', 'Backspace'].includes(key)) removeBranch();
  else if (key === 'Home') focusBranch('');
  else if (/^Arrow/.test(key)) { const next = step(key); if (next) focusBranch(next.dataset.branch); }
  else if (key.length === 1) editBranch(state.branch, key);
  else return false;
  event.preventDefault();
  return true;
}

/* ---------- Dragging a branch onto another ---------- */

export function setupMindmap() {
  setupPencil();
  let drag = null;
  const over = event => document.elementsFromPoint(event.clientX, event.clientY).map(item => item.closest('.branch')).find(item => item && item !== drag.item);
  const end = drop => {
    const { item, target, id, moving } = drag;
    drag = null;
    item.style.translate = '';
    item.classList.remove('drag-source');
    target?.classList.remove('is-target');
    if (!moving || !drop || !target) return;
    let moved = false;
    change('Branch moved', map => { moved = moveTo(map, id, target.dataset.branch); });
    if (!moved) announce('A branch cannot go inside itself');
    // WebKit keeps counting Tab stops from where the mouse went down, and Shift+Tab would never leave.
    element(id)?.blur();
    focusBranch(id);
  };
  // On a touch screen a finger scrolls the map, and the branch's menu moves it.
  document.addEventListener('pointerdown', event => {
    const item = event.target.closest('.branch');
    if (!item?.dataset.branch || event.button || event.pointerType === 'touch' || event.target.closest('input, button')) return;
    drag = { item, id: item.dataset.branch, x: event.clientX, y: event.clientY };
  });
  document.addEventListener('pointermove', event => {
    if (!drag) return;
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    if (!drag.moving && Math.hypot(dx, dy) < 5) return;
    drag.moving = true;
    drag.item.classList.add('drag-source');
    drag.item.style.translate = `${dx / state.zoom}px ${dy / state.zoom}px`;
    const target = over(event);
    if (target !== drag.target) { drag.target?.classList.remove('is-target'); target?.classList.add('is-target'); drag.target = target; }
  });
  document.addEventListener('pointerup', () => drag && end(true));
  document.addEventListener('pointercancel', () => drag && end(false));
  document.addEventListener('keydown', event => { if (drag?.moving && event.key === 'Escape') { event.stopImmediatePropagation(); end(false); } }, true);
  document.addEventListener('dblclick', event => { const item = event.target.closest('.branch'); if (item && !event.target.closest('input, button')) editBranch(item.dataset.branch); });
  document.addEventListener('focusin', event => { const item = event.target.closest?.('.branch'); if (item && !state.mindEdit && item.dataset.branch !== state.branch) { setView({ branch: item.dataset.branch }); } });
  document.addEventListener('focusout', event => { if (state.mindEdit && event.target.matches?.('#mind input') && event.target.isConnected) finishWriting({ focus: false }); });
}

// Keep pointer samples out of workspace history until the whole stroke is ready.
function setupPencil() {
  let drawing;
  document.addEventListener('pointerdown', event => {
    const svg = event.target.closest('.mind-ink');
    if (!svg || !state.mapTool || event.button || drawing || state.team?.user.role === 'viewer') return;
    event.preventDefault();
    if (state.mapTool === 'eraser') {
      const id = event.target.dataset.stroke;
      if (id) change('Stroke erased', map => { map.ink = map.ink.filter(line => line.id !== id); });
      return;
    }
    if (current().ink?.length >= 256) { toast('This map is full. Erase a stroke to draw another.'); return; }
    const line = document.createElementNS(svg.namespaceURI, 'polyline');
    svg.append(line);
    svg.setPointerCapture(event.pointerId);
    drawing = { svg, line, points: [], rect: svg.getBoundingClientRect(), pointer: event.pointerId, map: current().id };
    sample(event);
  });
  function sample(event) {
    if (!drawing || event.pointerId !== drawing.pointer) return;
    const { rect, points, line } = drawing;
    const scaled = n => Math.max(0, Math.min(1000, Math.round(n * 1000)));
    const x = scaled((event.clientX - rect.left) / rect.width);
    const y = scaled((event.clientY - rect.top) / rect.height);
    if (points.length >= 2048 || (points.at(-2) === x && points.at(-1) === y)) return;
    points.push(x, y);
    line.setAttribute('points', points.join(' '));
  }
  document.addEventListener('pointermove', sample);
  document.addEventListener('pointerup', event => {
    if (!drawing || event.pointerId !== drawing.pointer) return;
    sample(event);
    const { svg, line, map, points } = drawing;
    drawing = null;
    line.remove();
    if (!svg.isConnected || current()?.id !== map || points.length < 4) return;
    change('Stroke added', entry => (entry.ink ||= []).push({ id: newId(), points }), map);
  });
  const cancel = event => {
    if (!drawing || (event.pointerId != null && drawing.pointer !== event.pointerId)) return;
    drawing.line.remove();
    drawing = null;
  };
  document.addEventListener('pointercancel', cancel);
  document.addEventListener('lostpointercapture', cancel);
  window.addEventListener('blur', cancel);
}
