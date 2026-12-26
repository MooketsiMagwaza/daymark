// Pointer work on the board: move a card, draw a line, drag in from the list, or drop on a day.
import { announce } from './overlays.js';
import { edgePath, grid, membersOf } from './board.js';
import { nodeHeight, nodeWidth, sizeOf } from './data/format.js';
import { ignoreNextClick } from './drag.js';

let session = null;
const snap = value => Math.max(0, Math.round(value / grid) * grid);
const surface = () => document.querySelector('.board-surface');
const zoomOf = () => Number(getComputedStyle(surface()).getPropertyValue('--zoom')) || 1;

function toBoard(x, y) {
  const box = surface().getBoundingClientRect();
  const zoom = zoomOf();
  return { x: (x - box.left) / zoom, y: (y - box.top) / zoom };
}
// Where a card dropped at this point on the screen belongs.
export const boardPoint = (x, y) => { const point = toBoard(x, y); return { x: snap(point.x - nodeWidth / 2), y: snap(point.y - nodeHeight / 2) }; };
const under = (x, y, selector) => document.elementsFromPoint(x, y).map(element => element.closest(selector)).find(Boolean);
const inBoard = (x, y) => { const box = document.querySelector('.board-scroll').getBoundingClientRect(); return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom; };

function begin() {
  session.active = true;
  document.body.classList.add('is-dragging');
  if (['connect', 'resize'].includes(session.kind)) return;
  const box = session.source.getBoundingClientRect();
  session.grip = session.kind === 'tray' ? { x: nodeWidth / 2, y: nodeHeight / 2 } : { x: (session.start.x - box.left) / zoomOf(), y: (session.start.y - box.top) / zoomOf() };
  session.preview = document.createElement('div');
  session.preview.className = 'card drag-preview';
  Object.assign(session.preview.dataset, { surface: 'panel', size: 'sm' });
  session.preview.innerHTML = '<strong class="card-title"></strong>';
  session.preview.firstChild.textContent = session.title;
  document.body.append(session.preview);
  session.source.classList.add('drag-source');
}

function move() {
  const { x, y, board } = session;
  const scroller = document.querySelector('.board-scroll');
  const view = scroller.getBoundingClientRect();
  // Coming in over an edge must not scroll; going back to one does.
  session.entered ||= x > view.left + 64 && x < view.right - 64 && y > view.top + 48 && y < view.bottom - 48;
  if (session.entered && inBoard(x, y)) {
    if (x > view.right - 32) scroller.scrollLeft += 10;
    if (x < view.left + 32) scroller.scrollLeft -= 10;
    if (y > view.bottom - 24) scroller.scrollTop += 10;
    if (y < view.top + 24) scroller.scrollTop -= 10;
  }
  if (session.kind === 'connect') {
    const point = toBoard(x, y);
    const target = under(x, y, '[data-node]');
    if (session.over !== target) { session.over?.classList.remove('is-target'); session.over = target?.dataset.node === session.id ? null : target; session.over?.classList.add('is-target'); }
    const end = session.over ? board.nodes.find(node => node.id === session.over.dataset.node) : { x: point.x, y: point.y, w: 1, h: 1 };
    document.querySelector('#edge-draft').setAttribute('d', edgePath(board.nodes.find(node => node.id === session.id), end));
    return;
  }
  // Lines follow whatever is being moved or resized.
  const redraw = changed => { for (const edge of board.edges) if (changed.has(edge.from) || changed.has(edge.to)) { const at = id => ({ ...board.nodes.find(node => node.id === id), ...changed.get(id) }); document.getElementById(`edge-${edge.id}`)?.querySelectorAll('path').forEach(path => path.setAttribute('d', edgePath(at(edge.from), at(edge.to)))); } };
  if (session.kind === 'resize') {
    const point = toBoard(x, y);
    const size = { w: Math.max(session.least.w, snap(point.x - session.from.x)), h: Math.max(session.least.h, snap(point.y - session.from.y)) };
    session.size = size;
    session.source.style.setProperty('--node-width', `${size.w}px`);
    session.source.style.setProperty('--node-height', `${size.h}px`);
    redraw(new Map([[session.id, size]]));
    return;
  }
  const day = session.group ? null : under(x, y, '[data-day]');
  if (session.day !== day) { session.day?.classList.remove('is-target'); session.day = day; day?.classList.add('is-target'); }
  const live = session.kind === 'node' && !day && inBoard(x, y);
  session.preview.hidden = live;
  session.preview.style.transform = `translate3d(${x + 12}px, ${y + 12}px, 0)`;
  if (session.kind !== 'node') return;
  const point = toBoard(x, y);
  const place = live ? { x: snap(point.x - session.grip.x), y: snap(point.y - session.grip.y) } : session.from;
  session.place = place;
  const changed = new Map([[session.id, place]]);
  for (const member of session.group || []) changed.set(member.id, { x: Math.max(0, member.x + place.x - session.from.x), y: Math.max(0, member.y + place.y - session.from.y) });
  for (const [id, spot] of changed) { const element = document.getElementById(`node-${id}`); element?.style.setProperty('--x', `${spot.x}px`); element?.style.setProperty('--y', `${spot.y}px`); }
  redraw(changed);
}

export const isBoardDragging = () => Boolean(session?.active);

export function finishBoardDrag(commit) {
  if (!session) return;
  const done = session;
  session = null;
  if (!done.active) return;
  ignoreNextClick();
  document.body.classList.remove('is-dragging');
  done.preview?.remove();
  done.source.classList.remove('drag-source');
  done.day?.classList.remove('is-target');
  done.over?.classList.remove('is-target');
  document.querySelector('#edge-draft')?.setAttribute('d', '');
  const { on } = done;
  if (!commit) { on.cancel(); announce('Move canceled'); return; }
  if (done.kind === 'resize') { if (done.size && (done.size.w !== done.was.w || done.size.h !== done.was.h)) on.move(done.id, done.size); else on.cancel(); return; }
  if (done.kind === 'connect') { if (done.over) on.connect(done.id, done.over.dataset.node); return; }
  if (done.day) on.schedule(done.kind === 'node' ? { node: done.id } : { kind: done.record, ref: done.id }, done.day.dataset.day);
  else if (done.kind === 'node') { if (done.place.x !== done.from.x || done.place.y !== done.from.y) on.move(done.id, done.place); else on.cancel(); }
  else if (inBoard(done.x, done.y)) { const point = toBoard(done.x, done.y); on.place(done.record, done.id, { x: snap(point.x - done.grip.x), y: snap(point.y - done.grip.y) }); }
}

export function setupBoardDrag(getBoard, on) {
  document.addEventListener('pointerdown', event => {
    if (event.button !== 0 || session || !surface()) return;
    const connect = event.target.closest('[data-connect]');
    const resize = event.target.closest('[data-resize]');
    const node = event.target.closest('[data-node]');
    const tray = event.target.closest('[data-tray]');
    if (!connect && event.target.closest('.card-controls')) return;
    // A finger on the list scrolls it; selecting an item adds it instead.
    if (!connect && !node && (!tray || event.pointerType === 'touch')) return;
    const source = node || tray;
    const shared = { pointer: event.pointerId, x: event.clientX, y: event.clientY, start: { x: event.clientX, y: event.clientY }, source, board: getBoard(), on, title: source.querySelector('.card-title, .row-text strong')?.textContent || '' };
    if (connect) session = { ...shared, kind: 'connect', id: connect.dataset.connect };
    else if (resize) { const entry = shared.board.nodes.find(item => item.id === resize.dataset.resize); session = { ...shared, kind: 'resize', id: entry.id, from: { x: entry.x, y: entry.y }, was: sizeOf(entry), least: entry.kind === 'group' ? { w: 10 * grid, h: 6 * grid } : { w: 8 * grid, h: 4 * grid } }; }
    else if (node) { const entry = shared.board.nodes.find(item => item.id === node.dataset.node); session = { ...shared, kind: 'node', group: entry.kind === 'group' ? membersOf(shared.board.nodes, entry) : null, id: entry.id, from: { x: entry.x, y: entry.y }, place: { x: entry.x, y: entry.y } }; }
    else session = { ...shared, kind: 'tray', id: tray.dataset.id, record: tray.dataset.tray };
  });
  document.addEventListener('pointermove', event => {
    if (session?.pointer !== event.pointerId) return;
    Object.assign(session, { x: event.clientX, y: event.clientY });
    if (!session.active && Math.hypot(session.x - session.start.x, session.y - session.start.y) >= 6) begin();
    if (session.active) move();
  });
  document.addEventListener('pointerup', event => { if (session?.pointer === event.pointerId) finishBoardDrag(true); });
  document.addEventListener('pointercancel', event => { if (session?.pointer === event.pointerId) finishBoardDrag(false); });
  // Links and images have their own drag behaviour, which would interrupt this one.
  document.addEventListener('dragstart', event => { if (event.target.closest?.('.board-layout')) event.preventDefault(); });
}
