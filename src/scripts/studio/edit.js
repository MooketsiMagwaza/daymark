// Working on a canvas: every tool, handle, key, and paste. Records change only when a gesture ends; until then only the drawing does.
import { newId } from '../core.js';
import { confirmChange } from '../confirm.js';
import { ignoreNextClick } from '../drag.js';
import { find } from '../data/workspace.js';
import { announce, isDialogOpen, popoverAnchor, toast } from '../overlays.js';
import { app, commit, isViewer, render, setView, state } from '../runtime.js';
import { boundsOf, boundsOfAll, boxFrom, centreOf, fitted, guide, inLasso, inside, isBox, moved, nearestSide, overlaps, recognise, relinkAll, rotated, smoothPath, thinned, touches } from './geometry.js';
import { align, cleanItem, copies, distribute, frameSizes, labelOf, makePiece, onFrame, pieces, remove, reorder, shift, tidy, withCompany } from './model.js';
import { renderItem, textBox, textHeight, textWidth, wrapText } from './render.js';
import { handlesOf, overlay } from './overlay.js';
import { download, toPdf, toPng, toSvg } from './export.js';

const studio = () => state.studio;
export const isOpen = () => state.route === 'canvas' && Boolean(studio().id) && Boolean(stage());
const stage = () => document.querySelector('#studio-stage');
export const design = () => find(state.db, 'designs', studio().id);
const items = () => design()?.items || [];
const picked = () => new Set(studio().picked);
const byId = id => items().find(item => item.id === id);
const now = () => new Date().toISOString();

let session = null;
let shown = new Map(); // what the drawing shows for each thing touched by the gesture in hand
let space = false;
let clipboard = null;
let tellCursor = () => {};
export const whenPointing = callback => { tellCursor = callback; };
export const isWorking = () => Boolean(session?.active || studio().editing);

/* ---------- The view ---------- */

export function toCanvas(x, y) { const box = stage().getBoundingClientRect(); const view = studio(); return { x: (x - box.left - view.x) / view.zoom, y: (y - box.top - view.y) / view.zoom }; }
export function placeView() {
  const root = document.querySelector('#studio');
  if (!root) return;
  const { x, y, zoom } = studio();
  root.querySelector('#studio-view').setAttribute('transform', `translate(${x} ${y}) scale(${zoom})`);
  // Dots stay a useful distance apart at any zoom.
  let step = 24 * zoom;
  while (step < 14) step *= 2;
  while (step > 60) step /= 2;
  for (const [key, value] of [['--px', x], ['--py', y], ['--step', step]]) root.style.setProperty(key, `${value}px`);
  root.querySelectorAll('.studio-frame-name').forEach(name => { const frame = byId(name.closest('[data-item]')?.dataset.item); name.setAttribute('font-size', 13 / zoom); if (frame) name.setAttribute('y', (session?.items?.find(item => item.id === frame.id) || frame).y - 9 / zoom); });
  const label = root.querySelector('#studio-zoom');
  if (label) label.textContent = `${Math.round(zoom * 100)}%`;
  drawOver();
  placePeople();
}
export function zoomTo(zoom, cx, cy) {
  const view = studio();
  const box = stage().getBoundingClientRect();
  const [x, y] = [cx === undefined ? box.width / 2 : cx - box.left, cy === undefined ? box.height / 2 : cy - box.top];
  const next = Math.min(8, Math.max(.05, zoom));
  Object.assign(view, { x: x - (x - view.x) / view.zoom * next, y: y - (y - view.y) / view.zoom * next, zoom: next });
  placeView();
}
// Brings a box into the part of the canvas the panels leave free.
export function fit(box = boundsOfAll(items().filter(item => !item.hidden)), { most = 1.25, tight = false } = {}) {
  const at = stage()?.getBoundingClientRect();
  if (!at?.width) return;
  const wide = at.width > 860 && !tight;
  const [left, right, top, bottom] = tight ? [24, 24, 24, 76] : wide ? [studio().side ? 272 : 24, studio().side ? 272 : 24, 40, 92] : [16, 16, 64, 88];
  const [w, h] = [Math.max(80, at.width - left - right), Math.max(80, at.height - top - bottom)];
  const area = box || { x: -w / 2, y: -h / 2, w, h };
  const zoom = Math.min(most, Math.max(.05, Math.min(w / area.w, h / area.h)));
  Object.assign(studio(), { zoom, x: left + (w - area.w * zoom) / 2 - area.x * zoom, y: top + (h - area.h * zoom) / 2 - area.y * zoom });
  placeView();
}
export const middle = () => { const box = stage().getBoundingClientRect(); return toCanvas(box.left + box.width / 2, box.top + box.height / 2); };

function drawOver(extra = {}) {
  const over = document.querySelector('#studio-over');
  if (over) over.innerHTML = overlay(session?.items || items(), studio(), { ...extra, busy: Boolean(session?.active && session.kind !== 'marquee'), viewer: isViewer() });
}
// Redraws only what is different from what is on the screen.
function paint(next, extra) {
  const layer = document.querySelector('#studio-items');
  const options = { db: state.db, scale: studio().zoom };
  const old = new Map(items().map(item => [item.id, item]));
  const live = new Set();
  for (const item of next) {
    live.add(item.id);
    if ((shown.get(item.id) || old.get(item.id)) === item) continue;
    shown.set(item.id, item);
    const element = document.getElementById(`item-${item.id}`);
    if (element) { if (element.parentElement !== layer) element.parentElement.removeAttribute('clip-path'); element.outerHTML = renderItem(item, options); }
    else layer.insertAdjacentHTML('beforeend', renderItem(item, options));
  }
  for (const id of shown.keys()) if (!live.has(id)) { document.getElementById(`item-${id}`)?.remove(); shown.delete(id); }
  for (const id of old.keys()) if (!live.has(id)) document.getElementById(`item-${id}`)?.remove();
  session.items = next;
  drawOver(extra);
}

/* ---------- Saving ---------- */

export function save(next, message = null, ids) {
  if (ids) studio().picked = [...ids];
  const { id } = studio();
  commit(message, db => { const entry = find(db, 'designs', id); entry.items = next.map(cleanItem).filter(Boolean); entry.edited = now(); });
}
export function pick(ids, { quiet = false } = {}) {
  studio().picked = [...ids];
  render();
  if (!quiet) { const names = items().filter(item => studio().picked.includes(item.id)); announce(names.length === 1 ? `${labelOf(names[0])} selected` : names.length ? `${names.length} things selected` : 'Nothing selected'); }
}
export const setTool = (tool, more = {}) => { finishEditing(); Object.assign(studio(), { tool, ...more }); if (tool !== 'select') studio().picked = []; render(); };
export function put(list, message) {
  const next = [...items(), ...list];
  studio().tool = 'select';
  save(next, message, list.map(item => item.id));
}

/* ---------- Finding what is under the pointer ---------- */

function under(point, { box = false, reach = 5 } = {}) {
  const list = items();
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const item = list[i];
    if (item.hidden || item.locked || (box && (!isBox(item) || item.kind === 'frame')) || !touches(item, point.x, point.y, reach / studio().zoom)) continue;
    // A frame with things on it lets you through to them; take it by its name or its edge.
    if (item.kind === 'frame' && onFrame(list, item).length && inside({ x: item.x + 6 / studio().zoom, y: item.y + 6 / studio().zoom, w: item.w - 12 / studio().zoom, h: item.h - 12 / studio().zoom }, { ...point, w: 0, h: 0 })) continue;
    return item;
  }
  return null;
}
const wholeGroup = item => item.group && studio().inside !== item.group ? items().filter(entry => entry.group === item.group).map(entry => entry.id) : [item.id];

/* ---------- Gestures ---------- */

const styleOf = () => studio().style;
const makeLine = (from, x, y) => cleanItem({ id: newId(), kind: 'line', x1: x, y1: y, x2: x, y2: y, from: from?.id || '', route: studio().route, head: studio().tool === 'arrow' ? 'end' : 'none', stroke: styleOf().line, width: 2.5, dash: studio().dash });

const gestures = {
  pan: { move({ dx, dy }) { Object.assign(studio(), { x: session.view.x + dx, y: session.view.y + dy }); placeView(); }, end() {} },
  move: {
    move({ point, event }) {
      let [dx, dy] = [point.x - session.from.x, point.y - session.from.y];
      if (event.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
      const box = session.box;
      const found = event.ctrlKey || event.metaKey ? { dx: 0, dy: 0, marks: [] } : guide({ ...box, x: box.x + dx, y: box.y + dy }, session.others, 6 / studio().zoom);
      paint(shift(session.base, session.ids, dx + (event.shiftKey && !dx ? 0 : found.dx), dy + (event.shiftKey && !dy ? 0 : found.dy)), { marks: found.marks });
    },
    end() { save(session.items); },
  },
  resize: {
    move({ point, event }) { paint(resized(point, event)); },
    end() { save(session.items); },
  },
  rotate: {
    move({ point, event }) {
      const { x, y } = centreOf(session.item);
      let angle = Math.atan2(point.y - y, point.x - x) * 180 / Math.PI + 90;
      if (event.shiftKey) angle = Math.round(angle / 15) * 15; else for (const right of [0, 90, 180, 270, 360]) if (Math.abs((angle + 360) % 360 - right) < 3) angle = right;
      const rotate = Math.round((angle % 360 + 360) % 360);
      paint(relinkAll(session.base.map(item => item.id === session.item.id ? { ...item, rotate } : item)), { label: `${rotate}°` });
    },
    end() { save(session.items); },
  },
  marquee: {
    move({ point }) {
      const box = boxFrom(session.from.x, session.from.y, point.x, point.y);
      const ids = new Set(session.kept);
      for (const item of items()) if (!item.hidden && !item.locked && (item.kind === 'frame' ? inside(box, item) : overlaps(boundsOf(item), box))) for (const id of wholeGroup(item)) ids.add(id);
      studio().picked = [...ids];
      drawOver({ box });
    },
    end() { pick(studio().picked); },
  },
  lasso: {
    move({ point }) { session.loop.push(point.x, point.y); drawOver({ loop: session.loop }); },
    end() { studio().tool = 'select'; pick(items().filter(item => !item.hidden && !item.locked && inLasso(item, session.loop)).flatMap(wholeGroup)); },
  },
  box: { // a shape, frame, text, or note, drawn from corner to corner
    move({ point, event }) {
      let [w, h] = [point.x - session.from.x, point.y - session.from.y];
      if (event.shiftKey) { const side = Math.max(Math.abs(w), Math.abs(h)); [w, h] = [Math.sign(w) * side || side, Math.sign(h) * side || side]; }
      const box = boxFrom(session.from.x, session.from.y, session.from.x + w, session.from.y + h);
      session.item = { ...session.item, ...box, w: Math.max(4, box.w), h: Math.max(4, box.h) };
      paint([...session.base, session.item], { label: `${Math.round(box.w)} × ${Math.round(box.h)}` });
    },
    end() { finishBox(session.item, true); },
  },
  line: { // a new line, or one end of an old one
    move({ point, event }) {
      const { item, end } = session;
      const target = under(point, { box: true, reach: 10 });
      const holds = target && target.id !== item[end === 'to' ? 'from' : 'to'] ? target : null;
      let { x, y } = point;
      if (event.shiftKey && !holds) { const [ax, ay] = end === 'to' ? [item.x1, item.y1] : [item.x2, item.y2]; const turn = Math.round(Math.atan2(y - ay, x - ax) / (Math.PI / 12)) * Math.PI / 12; const long = Math.hypot(x - ax, y - ay); [x, y] = [ax + Math.cos(turn) * long, ay + Math.sin(turn) * long]; }
      const near = holds && nearestSide(holds, point.x, point.y);
      const close = holds && Math.min(...handlesOf(holds, 1).filter(([key]) => key.length === 1).map(([, hx, hy]) => Math.hypot(hx - point.x, hy - point.y))) < 18 / studio().zoom;
      session.item = { ...item, [end]: holds?.id || '', [`${end}Side`]: close ? near : undefined, ...(end === 'to' ? { x2: x, y2: y } : { x1: x, y1: y }) };
      delete session.item.axis;
      paint(relinkAll([...session.base.filter(entry => entry.id !== item.id), session.item]), { hold: holds });
    },
    end() { const { item } = session; if (Math.hypot(item.x2 - item.x1, item.y2 - item.y1) < 6 && !item.to) { render(); return; } studio().tool = 'select'; save(session.items, null, [item.id]); },
  },
  ink: {
    move({ event, point }) {
      const events = event.getCoalescedEvents?.() || [];
      for (const part of events.length ? events : [event]) { const at = toCanvas(part.clientX, part.clientY); session.pts.push(at.x, at.y, part.pointerType === 'pen' && part.pressure ? part.pressure : .5); }
      // Hold still at the end and a rough shape becomes a clean one.
      if (!session.rest || Math.hypot(point.x - session.rest.x, point.y - session.rest.y) > 3 / studio().zoom) { session.rest = point; clearTimeout(session.wait); session.wait = setTimeout(straighten, 550); }
      if (session.clean) return;
      session.item = { ...session.item, pts: smoothPath(session.pts, 4 / studio().zoom, 3 / studio().zoom) };
      paint([...session.base, session.item]);
    },
    end() {
      clearTimeout(session.wait);
      const item = session.clean || { ...session.item, pts: thinned(smoothPath(session.pts, 4 / studio().zoom, 3 / studio().zoom), 1.2 / studio().zoom) };
      save([...session.base, item]);
    },
  },
  rub: {
    move({ point }) {
      const reach = 9 / studio().zoom;
      const next = session.items.filter(item => item.locked || item.hidden || item.kind !== 'stroke' || !touches(item, point.x, point.y, reach));
      if (next.length !== session.items.length) paint(next);
      drawOver({ rub: { ...point, r: reach } });
    },
    end() { save(session.items); },
  },
};
function straighten() {
  if (session?.kind !== 'ink' || session.clean) return;
  const found = recognise(session.pts);
  if (!found) return;
  const { stroke, width } = session.item;
  session.clean = cleanItem({ ...found, id: session.item.id, stroke, width, ...(found.kind === 'shape' ? { fill: '', radius: 0 } : { head: 'none' }) });
  paint([...session.base, session.clean]);
  announce('Straightened');
}
const defaultsFor = { shape: [160, 110], frame: [390, 844], text: [220, 30], sticky: [180, 180] };
function finishBox(item, drawn) {
  const [w, h] = defaultsFor[item.kind];
  const small = !drawn || (item.w < 10 && item.h < 10);
  const size = small ? { w, h: item.kind === 'text' ? Math.ceil(item.size * 1.3) : h, x: item.x - (item.kind === 'text' ? 0 : w / 2), y: item.y - (item.kind === 'text' ? item.size * .65 : h / 2) } : item.kind === 'text' ? { h: Math.max(item.h, item.size * 1.3) } : {};
  const next = { ...item, ...size };
  // A frame goes behind what it was drawn around.
  const list = item.kind === 'frame' ? [next, ...session.base] : [...session.base, next];
  studio().tool = 'select';
  session = null;
  shown = new Map();
  save(list, null, [next.id]);
  if (['text', 'sticky'].includes(next.kind)) startEditing(next.id, { fresh: true });
}

// The new shape of what is selected, with the opposite side held still.
function resized(point, event) {
  const { box, handle, ids, base, item } = session;
  const [west, north] = [handle.includes('w'), handle.includes('n')];
  const [sideways, upright] = [/[ew]/.test(handle), /[ns]/.test(handle)];
  const keep = event.shiftKey || (item && ['image'].includes(item.kind)) ? sideways && upright : false;
  const turn = item?.rotate || 0;
  const centre = centreOf(box);
  const at = turn ? rotated(point.x, point.y, centre.x, centre.y, -turn) : point;
  let [x0, y0, x1, y1] = [box.x, box.y, box.x + box.w, box.y + box.h];
  if (sideways) { if (west) x0 = Math.min(at.x, x1 - 4); else x1 = Math.max(at.x, x0 + 4); }
  if (upright) { if (north) y0 = Math.min(at.y, y1 - 4); else y1 = Math.max(at.y, y0 + 4); }
  if (keep) { const scale = Math.max((x1 - x0) / box.w, (y1 - y0) / box.h); if (west) x0 = x1 - box.w * scale; else x1 = x0 + box.w * scale; if (north) y0 = y1 - box.h * scale; else y1 = y0 + box.h * scale; }
  let next = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  if (turn) {
    // The corner across from the hand stays where it was on the canvas.
    const still = (area) => [west ? area.x + area.w : area.x, north ? area.y + area.h : area.y];
    const was = rotated(...still(box), centre.x, centre.y, turn);
    const middleNow = centreOf(next);
    const is = rotated(...still(next), middleNow.x, middleNow.y, turn);
    next = { ...next, x: next.x + was.x - is.x, y: next.y + was.y - is.y };
  }
  return relinkAll(base.map(entry => {
    if (!ids.has(entry.id) || entry.locked) return entry;
    if (item && entry.id === item.id) return { ...entry, ...next, ...(entry.kind === 'text' ? { h: Math.max(next.h, textHeight(entry.text, next.w, entry.size, entry.weight)) } : {}) };
    // What lies on a frame stays where it is when the frame changes size.
    return item ? entry : fitted(entry, box, next);
  }));
}

function begin(kind, event, more = {}) {
  session = { kind, pointer: event.pointerId, start: { x: event.clientX, y: event.clientY }, from: toCanvas(event.clientX, event.clientY), base: items(), items: items(), view: { ...studio() }, active: false, ...more };
  shown = new Map();
}
function stop(keep) {
  if (!session) return;
  const done = session;
  clearTimeout(done.wait);
  document.body.classList.remove('is-dragging');
  if (done.active && keep) { ignoreNextClick(); gestures[done.kind].end(); }
  else if (done.active) { studio().picked = studio().picked.filter(byId); }
  else if (keep) done.tap?.();
  session = null;
  shown = new Map();
  if (done.active && !keep) { render(); announce('Canceled'); }
  drawOver();
}
export const cancelGesture = () => { if (!session) return false; stop(false); return true; };

function press(event) {
  if (!isOpen() || !event.target.closest('#studio-stage')) return;
  touchesNow.set(event.pointerId, event);
  if (event.pointerType === 'touch' && touchesNow.size === 2) { stop(false); startPinch(); return; }
  if (session || event.button === 2) return;
  if (studio().editing) finishEditing();
  document.activeElement?.closest('.studio-panel, #studio')?.blur?.();
  stage().focus({ preventScroll: true });
  const { tool } = studio();
  const point = toCanvas(event.clientX, event.clientY);
  if (event.button === 1 || space || tool === 'hand' || studio().show >= 0) { event.preventDefault(); begin('pan', event); return; }
  if (isViewer() && !['select', 'lasso'].includes(tool)) { begin('pan', event); return; }
  const handle = event.target.closest('[data-handle]')?.dataset.handle;
  if (handle && !isViewer()) { takeHandle(handle, event); return; }
  if (tool === 'select') { takeItem(event, point); return; }
  if (tool === 'lasso') { begin('lasso', event, { loop: [point.x, point.y] }); return; }
  if (tool === 'eraser') { begin('rub', event); session.active = true; gestures.rub.move({ point }); return; }
  if (['line', 'arrow'].includes(tool)) { const from = under(point, { box: true, reach: 10 }); begin('line', event, { item: makeLine(from, point.x, point.y), end: 'to' }); return; }
  if (['pen', 'pencil', 'marker'].includes(tool)) {
    const pressure = event.pointerType === 'pen' && event.pressure ? event.pressure : .5;
    const item = cleanItem({ id: newId(), kind: 'stroke', tool, ...styleOf()[tool], pts: [point.x, point.y, pressure] });
    begin('ink', event, { item, pts: [...item.pts] });
    // A single touch is a dot.
    session.active = true;
    document.body.classList.add('is-dragging');
    paint([...session.base, item]);
    return;
  }
  const looks = { shape: { shape: studio().shape, fill: styleOf().fill, stroke: styleOf().stroke, text: '' }, frame: { name: `Frame ${items().filter(item => item.kind === 'frame').length + 1}`, fill: 'white' }, text: { size: 20, text: '' }, sticky: { fill: styleOf().sticky, size: 18, text: '' } }[tool];
  const item = cleanItem({ id: newId(), kind: tool, ...looks, x: point.x, y: point.y, w: 4, h: 4 });
  begin('box', event, { item, tap: () => finishBox(item, false) });
}
function takeItem(event, point) {
  const named = event.target.closest('.studio-frame-name')?.closest('[data-item]')?.dataset.item;
  const hit = named ? byId(named) : under(point);
  if (!hit || hit.locked) { begin('marquee', event, { kept: event.shiftKey ? studio().picked : [], tap: () => { studio().inside = ''; if (!event.shiftKey) pick([], { quiet: true }); } }); if (!event.shiftKey) { studio().picked = []; } return; }
  const ids = wholeGroup(hit);
  const already = picked().has(hit.id);
  let next = already ? studio().picked : event.shiftKey ? [...studio().picked, ...ids] : ids;
  if (event.shiftKey && already) { begin('move', event, { tap: () => pick(studio().picked.filter(id => !ids.includes(id))) }); prepareMove(event); return; }
  if (!already) pick(next);
  begin('move', event, { tap: () => { if (already && !event.shiftKey && studio().picked.length > ids.length) pick(ids); } });
  prepareMove(event);
}
function prepareMove(event) {
  if (isViewer()) { begin('pan', event); return; }
  if (event.altKey) {
    const company = withCompany(items(), picked());
    const fresh = copies(items().filter(item => company.has(item.id)), newId, 0, 0);
    studio().picked = fresh.map(item => item.id);
    session.base = [...items(), ...fresh];
  }
  const ids = withCompany(session.base, picked());
  const moving = session.base.filter(item => ids.has(item.id));
  const area = (() => { const box = stage().getBoundingClientRect(); const [a, b] = [toCanvas(box.left, box.top), toCanvas(box.right, box.bottom)]; return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y }; })();
  Object.assign(session, { ids: picked(), box: boundsOfAll(moving.filter(item => item.kind !== 'line').length ? moving.filter(item => item.kind !== 'line') : moving), others: session.base.filter(item => !ids.has(item.id) && isBox(item) && !item.hidden && overlaps(boundsOf(item), area)).slice(0, 200).map(boundsOf) });
}
function takeHandle(handle, event) {
  const list = items().filter(item => picked().has(item.id));
  const item = list.length === 1 ? list[0] : null;
  if (handle === 'rotate') { begin('rotate', event, { item }); return; }
  if (handle === 'from' || handle === 'to') { begin('line', event, { item, end: handle }); return; }
  if (handle.startsWith('grow-')) {
    const side = handle.slice(5);
    const from = toCanvas(event.clientX, event.clientY);
    begin('line', event, { item: { ...cleanItem({ id: newId(), kind: 'line', from: item.id, x1: from.x, y1: from.y, x2: from.x, y2: from.y, route: studio().route, head: 'end', stroke: styleOf().line, width: 2.5 }), fromSide: side }, end: 'to', tap: () => grow(item, side) });
    return;
  }
  begin('resize', event, { handle, item: item && isBox(item) ? item : null, ids: item ? picked() : withCompany(items(), picked()), box: item && isBox(item) ? { x: item.x, y: item.y, w: item.w, h: item.h } : boundsOfAll(list) });
}
// One press on a side adds the next step of a flow, joined to this one.
function grow(item, side) {
  const [gap, across] = [72, { right: [1, 0], left: [-1, 0], top: [0, -1], bottom: [0, 1] }[side]];
  let copy = { ...moved(structuredClone(item), across[0] * (item.w + gap), across[1] * (item.h + gap)), id: newId(), ...('text' in item ? { text: '' } : {}) };
  delete copy.group;
  // Move aside until it lies on nothing.
  for (let i = 0; i < 12 && items().some(other => isBox(other) && other.kind !== 'frame' && overlaps(boundsOf(other), boundsOf(copy))); i += 1) copy = moved(copy, across[1] ? item.w + 24 : 0, across[0] ? item.h + 24 : 0);
  if (copy.kind === 'record') return;
  const line = { ...cleanItem({ id: newId(), kind: 'line', from: item.id, to: copy.id, route: studio().route, head: 'end', stroke: styleOf().line, width: 2.5 }), fromSide: side };
  save(relinkAll([...items(), copy, line]), null, [copy.id]);
  if ('text' in copy) startEditing(copy.id);
}

/* ---------- Two fingers ---------- */

const touchesNow = new Map();
let pinch = null;
const spread = () => { const [a, b] = [...touchesNow.values()]; return { x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2, far: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) || 1 }; };
function startPinch() { pinch = { at: spread(), view: { ...studio() } }; }
function movePinch() {
  const next = spread();
  Object.assign(studio(), { x: pinch.view.x + next.x - pinch.at.x, y: pinch.view.y + next.y - pinch.at.y, zoom: pinch.view.zoom });
  zoomTo(pinch.view.zoom * next.far / pinch.at.far, next.x, next.y);
}

/* ---------- Writing ---------- */

const writer = () => document.querySelector('#studio-write textarea');
export function startEditing(id, { fresh = false } = {}) {
  const item = byId(id);
  if (!item || !(['text', 'sticky', 'shape', 'line', 'frame'].includes(item.kind)) || isViewer()) return;
  Object.assign(studio(), { editing: id, fresh, picked: [id], tool: 'select' });
  render();
  const field = writer();
  field?.focus({ preventScroll: true });
  field?.select();
  sizeWriter();
}
export function sizeWriter() {
  const field = writer();
  const item = byId(studio().editing);
  if (!field || !item) return;
  if (!isBox(item) || item.kind === 'frame') { field.rows = 1; return; }
  field.rows = Math.max(1, wrapText(field.value || ' ', textBox(item).w, item.size, item.weight).length);
}
export function finishEditing() {
  const { editing, fresh } = studio();
  if (!editing) return false;
  const text = writer()?.value ?? '';
  const item = byId(editing);
  Object.assign(studio(), { editing: '', fresh: false });
  if (!item) { render(); return true; }
  // Text nobody wrote leaves nothing behind.
  if (item.kind === 'text' && !text.trim()) { save(items().filter(entry => entry.id !== editing), null, []); return true; }
  if (item.kind === 'frame') { if (text.trim() && text !== item.name) save(items().map(entry => entry.id === editing ? { ...entry, name: text.trim() } : entry)); else render(); return true; }
  const grown = item.kind === 'text' ? { w: fresh ? Math.min(item.w > 230 ? item.w : 640, Math.max(24, textWidth(text, item.size, item.weight))) : item.w } : {};
  if (item.kind === 'text') grown.h = textHeight(text, grown.w, item.size, item.weight);
  if (item.kind === 'sticky') grown.h = Math.max(item.h, textHeight(text, item.w - 32, item.size, item.weight) + 36);
  if (text !== item.text || fresh) save(relinkAll(items().map(entry => entry.id === editing ? { ...entry, text, ...grown } : entry))); else render();
  return true;
}

/* ---------- Actions, from the panels, menus, and keys ---------- */

const act = (message, change) => { const ids = picked(); if (!ids.size) { announce('Nothing is selected'); return; } save(change(items(), ids), message, studio().picked); };
export function patchPicked(patch) {
  act(null, (list, ids) => relinkAll(list.map(item => {
    if (!ids.has(item.id) || item.locked) return item;
    const next = { ...item, ...Object.fromEntries(Object.entries(patch).filter(([key]) => key in item || ['opacity', 'name', 'rotate'].includes(key))) };
    if (item.kind === 'text' && (patch.size || patch.weight || patch.w)) next.h = textHeight(next.text, next.w, next.size, next.weight);
    return next;
  })));
}
export const studioActions = {
  async delete({ cut = false } = {}) {
    const ids = withCompanyOfGroups(picked());
    const count = items().filter(item => ids.has(item.id) && !item.locked).length;
    if (!count) return;
    if (!cut && count > 1 && !await confirmChange({ label: 'Delete selection', name: design().title || 'Untitled canvas', detail: `This removes ${count} items from the canvas. Linked records stay in the project.` }, stage())) return;
    save(remove(items(), ids), count > 1 ? `Removed ${count} things` : 'Removed', []);
  },
  duplicate() { const ids = withCompany(items(), picked()); const fresh = copies(items().filter(item => ids.has(item.id)), newId); if (fresh.length) save([...items(), ...fresh], null, fresh.map(item => item.id)); },
  group() { if (studio().picked.length < 2) { toast('Select two or more things to group them'); return; } const group = newId(); act('Grouped', (list, ids) => { const taken = list.filter(item => ids.has(item.id)); const last = list.lastIndexOf(taken.at(-1)); return [...list.slice(0, last + 1).filter(item => !ids.has(item.id)), ...taken.map(item => ({ ...item, group })), ...list.slice(last + 1)]; }); },
  ungroup: () => act('Ungrouped', (list, ids) => list.map(item => { if (!ids.has(item.id)) return item; const { group, ...rest } = item; return rest; })),
  order: way => act(null, (list, ids) => reorder(list, ids, way)),
  align: edge => act(null, (list, ids) => align(list, ids, edge)),
  distribute: axis => act(null, (list, ids) => distribute(list, ids, axis)),
  // Moves the whole selection so that its left or top edge is here.
  place(axis, value) { const box = boundsOfAll(items().filter(item => picked().has(item.id))); const from = studio().picked.length === 1 && isBox(byId(studio().picked[0])) ? byId(studio().picked[0])[axis] : box[axis]; act(null, (list, ids) => shift(list, ids, axis === 'x' ? value - from : 0, axis === 'y' ? value - from : 0)); },
  tidy: way => act(null, (list, ids) => tidy(list, ids, way)),
  // A frame that fits around what is selected.
  frame() { const box = boundsOfAll(items().filter(item => picked().has(item.id))); if (!box) return; const frame = cleanItem({ id: newId(), kind: 'frame', name: `Frame ${items().filter(item => item.kind === 'frame').length + 1}`, x: box.x - 32, y: box.y - 32, w: box.w + 64, h: box.h + 64, fill: 'white', radius: 16 }); save([frame, ...items()], 'Framed', [frame.id]); },
  lock() { const all = items().filter(item => picked().has(item.id)); const locked = !all.every(item => item.locked); save(items().map(item => { if (!picked().has(item.id)) return item; const { locked: was, ...rest } = item; return locked ? { ...rest, locked } : rest; }), locked ? 'Locked' : 'Unlocked'); },
  all: () => pick(items().filter(item => !item.hidden && !item.locked).map(item => item.id)),
  none: () => pick([], { quiet: true }),
  fit: () => fit(),
  near: () => { const box = boundsOfAll(items().filter(item => picked().has(item.id))); if (box) fit(box, { most: 3 }); },
  edit: id => startEditing(id || studio().picked[0]),
  copy: () => document.execCommand('copy'), cut: () => document.execCommand('cut'),
  present(way) {
    const frames = items().filter(item => item.kind === 'frame' && !item.hidden);
    if (!frames.length) { toast('Presenting goes from frame to frame. Add a frame first.'); return; }
    const at = studio().show;
    const next = way === 'end' || (at >= 0 && way === undefined) ? -1 : way === 'next' ? Math.min(frames.length - 1, at + 1) : way === 'back' ? Math.max(0, at - 1) : 0;
    Object.assign(studio(), { show: next, picked: [], tool: 'select' });
    render();
    if (next < 0) fit(); else fit(frames[next], { most: 4, tight: true });
    announce(next < 0 ? 'Stopped presenting' : `${frames[next].name || 'Frame'}, ${next + 1} of ${frames.length}`);
  },
  async export(kind) {
    const entry = design();
    const ids = withCompany(items(), picked());
    const list = items().filter(item => !item.hidden && (!ids.size || ids.has(item.id)));
    if (!list.length) { toast('There is nothing to export yet'); return; }
    const name = (entry.title || 'Canvas').replace(/[\\/:*?"<>|]/g, ' ').trim() || 'Canvas';
    try {
      const one = ids.size && studio().picked.length === 1 && byId(studio().picked[0]).kind === 'frame' ? byId(studio().picked[0]) : null;
      const options = one ? { box: { x: one.x, y: one.y, w: one.w, h: one.h } } : {};
      const blob = kind === 'svg' ? new Blob([(await toSvg(state.db, list, options)).text], { type: 'image/svg+xml' }) : kind === 'png' ? await toPng(state.db, list, options) : await toPdf(state.db, list, name);
      download(blob, `${name}.${kind}`);
      toast(`Exported ${name}.${kind}`);
    } catch (error) { console.error(error); toast('That could not be exported. Try a smaller selection.'); }
  },
  piece(key) { const at = middle(); put(makePiece(key, newId, at.x, at.y), `Added ${pieces[key].name.toLowerCase()}`); },
  frameSize(key) { const [, name, w, h] = frameSizes.find(([id]) => id === key); const box = boundsOfAll(items()); const at = box ? { x: box.x + box.w + 80, y: box.y } : { x: 0, y: 0 }; const frame = cleanItem({ id: newId(), kind: 'frame', name, ...at, w, h, fill: 'white', radius: key === 'phone' ? 44 : 0 }); put([frame]); fit(frame); },
  record(ref) { const at = middle(); const item = cleanItem({ id: newId(), kind: 'record', ref, x: at.x - 120, y: at.y - 60, w: 240, h: 120 }); put([item], 'Put on the canvas'); },
};
const withCompanyOfGroups = ids => { const groups = new Set(items().filter(item => ids.has(item.id) && item.group && item.group !== studio().inside).map(item => item.group)); return new Set(items().filter(item => ids.has(item.id) || groups.has(item.group)).map(item => item.id)); };

/* ---------- Pictures ---------- */

// Kept small enough to live with the canvas: at most 1600 px, as WebP where the browser can write it.
export async function addPicture(file, at = middle()) {
  if (!file?.type.startsWith('image/')) { toast('That is not a picture'); return; }
  try {
    const src = await shrink(file);
    const picture = await sizeOfPicture(src);
    const scale = Math.min(1, 520 / Math.max(picture.w, picture.h));
    const [w, h] = [picture.w * scale, picture.h * scale];
    put([cleanItem({ id: newId(), kind: 'image', name: file.name.slice(0, 80), src, x: at.x - w / 2, y: at.y - h / 2, w, h, radius: 12 })], 'Picture added');
  } catch { toast('That picture could not be read'); }
}
const sizeOfPicture = src => new Promise((done, fail) => { const picture = new Image(); picture.onload = () => done({ w: picture.naturalWidth, h: picture.naturalHeight }); picture.onerror = fail; picture.src = src; });
export async function shrink(file, most = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    const scale = Math.min(1, most / Math.max(picture.naturalWidth, picture.naturalHeight));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(picture.naturalWidth * scale)), height: Math.max(1, Math.round(picture.naturalHeight * scale)) });
    canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
    const small = canvas.toDataURL('image/webp', .84);
    return small.startsWith('data:image/webp') ? small : canvas.toDataURL('image/png');
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- Keys ---------- */

const toolKeys = { v: 'select', h: 'hand', f: 'frame', r: 'shape', o: 'shape', l: 'line', a: 'arrow', t: 'text', s: 'sticky', p: 'pen', b: 'pencil', m: 'marker', e: 'eraser', q: 'lasso' };
// Returns true when the key was for the canvas.
export function studioKey(event) {
  if (!isOpen() || isDialogOpen() || popoverAnchor()) return false;
  const { target, key } = event;
  const command = event.metaKey || event.ctrlKey;
  const done = act => { event.preventDefault(); act(); return true; };
  if (target.closest?.('#studio-write')) { if (key === 'Escape' || (key === 'Enter' && (command || ['line', 'frame'].includes(byId(studio().editing)?.kind)))) return done(() => { finishEditing(); stage().focus({ preventScroll: true }); }); return false; }
  if (target.closest?.('input, textarea, select')) { if (key === 'Enter' && target.dataset.change === 'studio') { target.blur(); return true; } return false; }
  const low = key.toLowerCase();
  if (studio().show >= 0) { const way = { ArrowRight: 'next', ' ': 'next', PageDown: 'next', ArrowLeft: 'back', PageUp: 'back', Escape: 'end' }[key]; return way ? done(() => studioActions.present(way)) : false; }
  if (key === 'Escape') { if (session) return done(() => stop(false)); if (studio().tool !== 'select') return done(() => setTool('select')); if (studio().picked.length) return done(() => { studio().inside = ''; studioActions.none(); }); return false; }
  // A focused button keeps its own Space and Enter.
  const onControl = target.closest?.('button, a');
  if (key === ' ' && !onControl) { space = true; stage().dataset.tool = 'hand'; return done(() => {}); }
  if (command) {
    const found = { a: 'all', d: 'duplicate', g: event.shiftKey ? 'ungroup' : 'group' }[low];
    if (found) return done(() => studioActions[found]());
    if (key === '=' || key === '+') return done(() => zoomTo(studio().zoom * 1.25));
    if (key === '-') return done(() => zoomTo(studio().zoom / 1.25));
    if (key === '0') return done(() => zoomTo(1));
    return false;
  }
  if (event.altKey) return false;
  if (event.shiftKey && event.code === 'Digit1') return done(() => fit());
  if (event.shiftKey && event.code === 'Digit2') return done(() => studioActions.near());
  if (isViewer()) return false;
  const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
  if (arrow && studio().picked.length) return done(() => act(null, (list, ids) => shift(list, ids, arrow[0] * (event.shiftKey ? 10 : 1), arrow[1] * (event.shiftKey ? 10 : 1))));
  if (['Delete', 'Backspace'].includes(key) && studio().picked.length) return done(() => studioActions.delete());
  if (key === 'Enter' && !onControl && studio().picked.length === 1) return done(() => startEditing(studio().picked[0]));
  if (key === ']') return done(() => studioActions.order(event.shiftKey ? 'front' : 'forward'));
  if (key === '[') return done(() => studioActions.order(event.shiftKey ? 'back' : 'backward'));
  if (key === '}') return done(() => studioActions.order('front'));
  if (key === '{') return done(() => studioActions.order('back'));
  if (state.db.settings.letters && toolKeys[low] && !event.shiftKey) return done(() => setTool(toolKeys[low], low === 'r' ? { shape: 'rect' } : low === 'o' ? { shape: 'ellipse' } : {}));
  return false;
}

/* ---------- Other people ---------- */

const cursors = new Map();
export function receiveCursor({ id, place, x, y, name, tone }) {
  if (place !== `canvas:${studio().id}`) cursors.delete(id); else cursors.set(id, { x, y, name, tone, at: Date.now() });
  placePeople();
}
function placePeople() {
  const layer = document.querySelector('#studio-people');
  if (!layer) return;
  const view = studio();
  for (const [id, cursor] of cursors) if (Date.now() - cursor.at > 12000) cursors.delete(id);
  layer.replaceChildren(...[...cursors].map(([id, { x, y, name, tone }]) => {
    const pointer = document.createElement('span');
    pointer.className = `studio-cursor ${tone || ''}`;
    pointer.id = `cursor-${id}`;
    pointer.style.transform = `translate(${x * view.zoom + view.x}px, ${y * view.zoom + view.y}px)`;
    pointer.append(Object.assign(document.createElement('b'), { textContent: name }));
    return pointer;
  }));
}

/* ---------- Start ---------- */

export function setupStudio() {
  document.addEventListener('pointerdown', press);
  document.addEventListener('pointermove', event => {
    if (!isOpen()) return;
    if (touchesNow.has(event.pointerId)) touchesNow.set(event.pointerId, event);
    if (pinch && touchesNow.size === 2) { movePinch(); return; }
    if (event.target.closest?.('#studio-stage')) tellCursor(toCanvas(event.clientX, event.clientY));
    if (session?.pointer !== event.pointerId) return;
    const [dx, dy] = [event.clientX - session.start.x, event.clientY - session.start.y];
    if (!session.active) { if (Math.hypot(dx, dy) < 4) return; session.active = true; document.body.classList.add('is-dragging'); stage().setPointerCapture?.(event.pointerId); }
    gestures[session.kind].move({ event, dx, dy, point: toCanvas(event.clientX, event.clientY) });
  });
  const lift = keep => event => { touchesNow.delete(event.pointerId); if (pinch && touchesNow.size < 2) pinch = null; if (session?.pointer === event.pointerId) stop(keep); };
  document.addEventListener('pointerup', lift(true));
  document.addEventListener('pointercancel', lift(false));
  // Right-click takes what is under it first, as on any desktop.
  document.addEventListener('contextmenu', event => {
    if (!isOpen() || !event.target.closest('#studio-stage')) return;
    event.preventDefault();
    event.stopPropagation();
    const hit = under(toCanvas(event.clientX, event.clientY));
    if (hit && !picked().has(hit.id)) pick(wholeGroup(hit)); else if (!hit) pick([], { quiet: true });
    document.dispatchEvent(new CustomEvent('daymark:menu', { detail: { x: event.clientX, y: event.clientY } }));
  }, true);
  document.addEventListener('dblclick', event => {
    if (!isOpen() || !event.target.closest('#studio-stage') || isViewer() || studio().tool !== 'select') return;
    const point = toCanvas(event.clientX, event.clientY);
    const named = event.target.closest('.studio-frame-name')?.closest('[data-item]')?.dataset.item;
    const hit = named ? byId(named) : under(point);
    if (!hit) { const item = cleanItem({ id: newId(), kind: 'text', x: point.x, y: point.y - 13, w: 220, h: 26, size: 20, text: '' }); save([...items(), item], null, [item.id]); startEditing(item.id, { fresh: true }); return; }
    if (hit.group && studio().inside !== hit.group) { studio().inside = hit.group; pick([hit.id]); return; }
    if (hit.kind === 'record') { document.dispatchEvent(new CustomEvent('daymark:open', { detail: hit.ref })); return; }
    startEditing(hit.id);
  });
  document.addEventListener('wheel', event => {
    if (!isOpen() || !event.target.closest('#studio-stage, #studio-write')) return;
    event.preventDefault();
    const unit = event.deltaMode ? 32 : 1;
    if (event.ctrlKey || event.metaKey) { zoomTo(studio().zoom * Math.exp(-event.deltaY * unit * .0035), event.clientX, event.clientY); return; }
    studio().x -= (event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX) * unit;
    studio().y -= (event.shiftKey && !event.deltaX ? 0 : event.deltaY) * unit;
    placeView();
  }, { passive: false });
  document.addEventListener('keyup', event => { if (event.key === ' ' && space) { space = false; if (stage()) stage().dataset.tool = studio().tool; } });
  addEventListener('blur', () => { space = false; });
  document.addEventListener('input', event => { if (event.target.closest?.('#studio-write')) sizeWriter(); });
  document.addEventListener('focusout', event => { if (event.target.closest?.('#studio-write')) setTimeout(() => { if (studio().editing && !document.activeElement?.closest('#studio-write')) finishEditing(); }); });
  const mine = event => isOpen() && !event.target.closest?.('input, textarea, #dialog') && !String(getSelection());
  const take = event => { const ids = withCompany(items(), picked()); clipboard = items().filter(item => ids.has(item.id)); if (!clipboard.length) return false; event.clipboardData.setData('text/plain', JSON.stringify({ daymark: 'canvas', items: clipboard })); event.preventDefault(); return true; };
  document.addEventListener('copy', event => { if (mine(event) && take(event)) announce('Copied'); });
  document.addEventListener('cut', event => { if (mine(event) && !isViewer() && take(event)) studioActions.delete({ cut: true }); });
  document.addEventListener('paste', event => {
    if (!mine(event) || isViewer()) return;
    const data = event.clipboardData;
    const file = [...data.files].find(entry => entry.type.startsWith('image/'));
    if (file) { event.preventDefault(); addPicture(file); return; }
    const text = data.getData('text/plain');
    if (!text) return;
    event.preventDefault();
    let list = null;
    try { const read = JSON.parse(text); if (read.daymark === 'canvas') list = read.items.map(cleanItem).filter(Boolean); } catch { /* ordinary words */ }
    if (list?.length) { put(copies(list, newId)); return; }
    const at = middle();
    const w = Math.min(480, textWidth(text.slice(0, 2000), 18));
    put([cleanItem({ id: newId(), kind: 'text', text: text.slice(0, 2000), size: 18, w, h: textHeight(text.slice(0, 2000), w, 18), x: at.x - w / 2, y: at.y })]);
  });
  new ResizeObserver(() => { if (isOpen()) drawOver(); }).observe(app);
}
// Called after a screen is shown: a canvas opens with everything in view.
export function openedCanvas() { if (!isOpen()) return; if (studio().placed !== studio().id) { studio().placed = studio().id; fit(); render(); } else placeView(); }
export { setView };
