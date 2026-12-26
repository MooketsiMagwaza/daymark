// Rescheduling by pointer. The preview follows the pointer; the dashed target shows where it will land.
import { dateFormat, friendlyDate, friendlyTime, minutes, safe, timelineEnd, timelineStart, toTime, types } from './core.js';
import { announce } from './overlays.js';

let drag = null;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// The browser fires a click after a drag. Ignore that one, and no other.
export function ignoreNextClick() {
  const stop = event => { event.preventDefault(); event.stopImmediatePropagation(); release(); };
  const release = () => {
    document.removeEventListener('click', stop, true);
    document.removeEventListener('pointerdown', release, true);
    document.removeEventListener('keydown', release, true);
  };
  document.addEventListener('click', stop, true);
  document.addEventListener('pointerdown', release, true);
  document.addEventListener('keydown', release, true);
}

function begin() {
  const { source, task } = drag;
  const box = source.getBoundingClientRect();
  drag.active = true;
  drag.grip = { x: drag.start.x - box.left, y: drag.start.y - box.top };
  source.classList.add('drag-source');
  drag.preview = document.createElement('div');
  drag.preview.className = `card drag-preview ${types[task.type].tone}`;
  Object.assign(drag.preview.dataset, { surface: 'tone', size: 'sm' });
  drag.preview.style.width = `${Math.max(box.width, 144)}px`;
  drag.preview.innerHTML = `<strong class="card-title">${safe(task.title)}</strong><small></small>`;
  drag.target = document.createElement('div');
  drag.target.className = 'drag-target';
  drag.target.style.height = `${box.height}px`;
  document.body.append(drag.preview);
  document.body.classList.add('is-dragging');
  frame();
}

function frame() {
  if (!drag?.active) return;
  const { x, y, scroller } = drag;
  const view = scroller.getBoundingClientRect();
  if (x > view.right - 32) scroller.scrollLeft += 8;
  if (x < view.left + 64) scroller.scrollLeft -= 8;
  if (y > view.bottom - 32) scroller.scrollTop += 8;
  if (y < view.top + 64) scroller.scrollTop -= 8;
  place(drag);
  drag.frame = requestAnimationFrame(frame);
}

// Works out the day and time under the pointer, and shows them.
function place(drag) {
  const { x, y, columns, task, preview, target, grip } = drag;
  const first = columns[0].getBoundingClientRect();
  const slot = first.height * 60 / (timelineEnd - timelineStart);
  const column = columns[clamp(Math.floor((x - first.left) / first.width), 0, columns.length - 1)];
  const latest = timelineEnd - task.duration;
  const time = clamp(timelineStart + Math.round((y - grip.y - first.top) * 60 / slot / 30) * 30, timelineStart, latest - latest % 30);
  drag.date = column.dataset.date;
  drag.time = toTime(time);
  if (target.parentElement !== column) column.append(target);
  target.style.top = `${(time - timelineStart) * slot / 60}px`;
  preview.style.transform = `translate3d(${clamp(x - grip.x, 4, innerWidth - 80)}px, ${clamp(y - grip.y, 4, innerHeight - 48)}px, 0)`;
  preview.lastElementChild.textContent = `${friendlyDate(drag.date, dateFormat)} · ${friendlyTime(drag.time)}`;
}

export const isDragging = () => Boolean(drag?.active);

export function finishDrag(commit) {
  if (!drag) return;
  const session = drag;
  drag = null;
  cancelAnimationFrame(session.frame);
  if (session.handle.hasPointerCapture(session.pointer)) session.handle.releasePointerCapture(session.pointer);
  if (!session.active) return;
  // A quick flick can end before the next frame, so the drop goes by where the pointer was let go.
  if (commit) place(session);
  ignoreNextClick();
  session.source.classList.remove('drag-source');
  session.preview.remove();
  session.target.remove();
  document.body.classList.remove('is-dragging');
  if (commit) session.onMove(session.task, session.date, session.time);
  else announce('Move canceled');
}

export function setupDrag({ findTask, onMove }) {
  document.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-drag]');
    if (!handle || event.button !== 0 || drag) return;
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, start: { x: event.clientX, y: event.clientY }, handle, source: handle.closest('.event'), task: findTask(handle.dataset.drag), columns: [...document.querySelectorAll('.day-column')], scroller: document.querySelector('#calendar'), onMove };
    handle.setPointerCapture(event.pointerId);
  });
  document.addEventListener('pointermove', event => {
    if (drag?.pointer !== event.pointerId) return;
    Object.assign(drag, { x: event.clientX, y: event.clientY });
    if (!drag.active && Math.hypot(drag.x - drag.start.x, drag.y - drag.start.y) >= 6) begin();
  });
  document.addEventListener('pointerup', event => {
    if (drag?.pointer !== event.pointerId) return;
    Object.assign(drag, { x: event.clientX, y: event.clientY });
    finishDrag(true);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) document.addEventListener(type, event => { if (drag?.pointer === event.pointerId) finishDrag(false); });
}

export function keyboardSlot(task, key) {
  const shift = { ArrowUp: -30, ArrowDown: 30 }[key] || 0;
  return toTime(clamp(minutes(task.time) + shift, timelineStart, timelineEnd - task.duration));
}
