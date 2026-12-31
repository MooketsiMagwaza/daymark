// Rescheduling by pointer. The preview follows the pointer; the dashed target shows where it will land.
import { friendlyDate, minutes, safe, timelineEnd, timelineStart, timeSpan, toTime, types } from './core.js';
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

const holdDelay = 360;
const step = 30;
const inside = (x, y, box) => x >= box.left && x < box.right && y >= box.top && y < box.bottom;

function begin() {
  const { source, task, handle, pointer, start } = drag;
  if (!source.isConnected) return finishDrag(false);
  const box = source.getBoundingClientRect();
  if (drag.touch) handle.setPointerCapture(pointer);
  drag.active = true;
  drag.grip = { x: start.x - box.left, y: start.y - box.top };
  source.classList.add('drag-source');
  const preview = drag.preview = document.createElement('div');
  preview.className = `card card-task drag-preview ${types[task.type].tone}`;
  Object.assign(preview.dataset, { surface: 'tone', size: 'sm', calendar: '' });
  preview.setAttribute('aria-hidden', 'true');
  preview.innerHTML = `<strong class="card-title">${safe(task.title)}</strong><b></b><small></small>`;
  drag.target = document.createElement('div');
  drag.target.className = 'drag-target';
  drag.target.style.height = `${box.height}px`;
  document.body.append(preview);
  document.body.classList.add('is-dragging');
  drag.scroller.setAttribute('data-moving', '');
  frame(performance.now());
}

// Only the unobscured hours accept a drop. The sticky headers, rail and phone dock cover live cells.
function bounds({ scroller, rail, header, nav, home, x }) {
  const view = scroller.getBoundingClientRect();
  const dock = nav?.getBoundingClientRect();
  // The circular Home control protrudes above the phone dock.
  const raised = home?.getBoundingClientRect();
  const overHome = raised?.width && x >= raised.left && x < raised.right;
  return {
    top: Math.max(0, view.top, header.getBoundingClientRect().bottom),
    bottom: Math.min(view.bottom, innerHeight, overHome ? raised.top : dock?.height ? dock.top : innerHeight),
    left: Math.max(0, rail.getBoundingClientRect().right),
    right: Math.min(view.right, innerWidth),
  };
}

function velocity(point, start, end) {
  const edge = Math.min(44, (end - start) / 4);
  return Math.max(0, 1 - (end - point) / edge) - Math.max(0, 1 - (point - start) / edge);
}

function frame(now) {
  if (!drag?.active) return;
  if (!drag.source.isConnected || !drag.scroller.isConnected) return finishDrag(false);
  const { x, y, moved, scroller, lastFrame } = drag;
  const view = bounds(drag);
  if (moved && lastFrame && inside(x, y, view)) {
    const speed = Math.min(32, now - lastFrame) * 0.6;
    scroller.scrollBy(velocity(x, view.left, view.right) * speed, velocity(y, view.top, view.bottom) * speed);
  }
  drag.lastFrame = now;
  place(drag, view);
  drag.frame = requestAnimationFrame(frame);
}

// Day buttons preserve the time, including times which do not fall on the half hour.
function place(session, view) {
  const { x, y, columns, task, preview, target, grip, touch, days, heads } = session;
  const button = days.find(day => inside(x, y, day.getBoundingClientRect()));
  const column = inside(x, y, view) ? columns.find(day => inside(x, y, day.getBoundingClientRect())) : null;
  const highlight = button || (column && heads[columns.indexOf(column)]);
  if (session.highlight !== highlight) {
    session.highlight?.removeAttribute('data-drop');
    highlight?.setAttribute('data-drop', '');
    session.highlight = highlight;
  }
  let date = button?.dataset.value;
  let time = task.time;
  if (column) {
    const box = column.getBoundingClientRect();
    const scale = box.height / (timelineEnd - timelineStart);
    const latest = timelineEnd - task.duration;
    const snapped = Math.round((y - grip.y - box.top) / scale / step) * step;
    const start = clamp(timelineStart + snapped, timelineStart, latest - latest % step);
    date = column.dataset.date;
    if (session.moved) time = toTime(start);
    if (target.parentElement !== column) column.append(target);
    target.style.top = `${(minutes(time) - timelineStart) * scale}px`;
  } else target.remove();
  const hint = !date ? 'Release to cancel' : button ? 'Release to change day' :
    !session.moved && days.length ? 'Drag to a time or a day above' : 'Release to move · 30 min steps';
  if (date !== session.date || time !== session.time || hint !== session.hint) {
    Object.assign(session, { date, time, hint });
    preview.querySelector('b').textContent = date ? `${friendlyDate(date)} · ${timeSpan({ time, duration: task.duration })}` : 'Outside the calendar';
    preview.lastElementChild.textContent = hint;
  }
  const { width, height } = preview.getBoundingClientRect();
  const left = x - (touch ? width / 2 : Math.min(grip.x, width - 12));
  const lift = Math.max(44, Math.min(120, grip.y + 8));
  const top = touch ? (button || y < height + 48 ? y + 44 : y - height - lift) : y - grip.y;
  preview.style.transform = `translate3d(${clamp(left, 4, innerWidth - width - 4)}px, ${clamp(top, 4, innerHeight - height - 4)}px, 0)`;
}

export const isDragging = () => Boolean(drag?.active);

export function finishDrag(commit) {
  if (!drag) return;
  const session = drag;
  drag = null;
  clearTimeout(session.timer);
  session.handle.removeEventListener('touchmove', holdStill);
  cancelAnimationFrame(session.frame);
  if (session.handle.hasPointerCapture(session.pointer)) session.handle.releasePointerCapture(session.pointer);
  if (!session.active) return;
  // A quick flick can end before the next frame. Use the position at release.
  const drop = commit && session.moved && session.source.isConnected;
  if (drop) place(session, bounds(session));
  ignoreNextClick();
  session.source.classList.remove('drag-source');
  session.scroller.removeAttribute('data-moving');
  session.highlight?.removeAttribute('data-drop');
  session.preview.remove();
  session.target.remove();
  document.body.classList.remove('is-dragging');
  if (drop && session.date) session.onMove(session.task, session.date, session.time);
  else announce('Move canceled');
}

// A swipe still scrolls. Only a completed hold takes over from the browser.
function holdStill(event) {
  if (drag?.active && drag.touch && event.cancelable) event.preventDefault();
}

export function setupDrag({ findTask, onMove }) {
  document.addEventListener('pointerdown', event => {
    if (drag) return finishDrag(false);
    const touch = event.pointerType === 'touch';
    const handle = event.target.closest(touch ? '.event .card-open[data-task], .event [data-drag]' : '.event [data-drag]');
    if (!handle || event.button !== 0 || (touch && !event.isPrimary)) return;
    const task = findTask(handle.dataset.drag || handle.dataset.task);
    if (!task) return;
    const scroller = handle.closest('#calendar');
    const { clientX: x, clientY: y } = event;
    drag = { pointer: event.pointerId, touch, x, y, start: { x, y }, handle, source: handle.closest('.event'), task, scroller, onMove,
      columns: [...scroller.querySelectorAll('.day-column')], heads: [...scroller.querySelectorAll('.day-head')],
      days: [...document.querySelectorAll('.day-picker [data-action="timeline-day"]')],
      rail: scroller.querySelector('.time-rail'), header: scroller.querySelector('.all-day-label') || scroller.querySelector('.calendar-corner'),
      nav: document.querySelector('.pocket-nav'), home: document.querySelector('.pocket-home') };
    if (touch) {
      handle.addEventListener('touchmove', holdStill, { passive: false });
      drag.timer = setTimeout(begin, holdDelay);
    } else handle.setPointerCapture(event.pointerId);
  });
  document.addEventListener('contextmenu', event => {
    if (drag?.touch && drag.source.contains(event.target)) { event.preventDefault(); event.stopPropagation(); }
  }, true);
  document.addEventListener('pointermove', event => {
    if (drag?.pointer !== event.pointerId) return;
    Object.assign(drag, { x: event.clientX, y: event.clientY });
    if (Math.hypot(drag.x - drag.start.x, drag.y - drag.start.y) < 6) return;
    drag.moved = true;
    if (!drag.active) drag.touch ? finishDrag(false) : begin();
  });
  document.addEventListener('pointerup', event => {
    if (drag?.pointer !== event.pointerId) return;
    Object.assign(drag, { x: event.clientX, y: event.clientY });
    finishDrag(true);
  });
  for (const type of ['pointercancel', 'lostpointercapture']) document.addEventListener(type, event => { if (drag?.pointer === event.pointerId) finishDrag(false); });
  window.addEventListener('blur', () => finishDrag(false));
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishDrag(false); });
}

export function keyboardSlot(task, key) {
  const shift = { ArrowUp: -step, ArrowDown: step }[key] || 0;
  return toTime(clamp(minutes(task.time) + shift, timelineStart, timelineEnd - task.duration));
}
