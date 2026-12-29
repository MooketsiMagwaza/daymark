// How the frame answers the hand: the drop that marks where you are, cards that lean toward the pointer, and the ring around the pointer.
// Nothing here is needed to use Daymark. All of it stops when motion is off, and a finger never meets it.
const root = document.documentElement;
const fine = matchMedia('(hover: hover) and (pointer: fine)');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const moving = () => root.dataset.motion !== 'off' && !calm.matches;

/* ---------- The drop in the dock ---------- */

let last = '';
let lastAt = null;
// The front edge leaves first and the back edge follows, so the mark stretches like a drop and pulls itself together again.
export function placeDrop() {
  const dock = document.querySelector('#sidebar');
  const link = dock?.querySelector('.nav-link[aria-current="page"]');
  const box = link?.getBoundingClientRect();
  const list = link?.closest('.sidebar-scroll')?.getBoundingClientRect();
  const frame = dock?.getBoundingClientRect();
  // Scrolled out of sight, or on a screen that has no place in the dock.
  const seen = box && box.height && !(list && (box.bottom < list.top + 8 || box.top > list.bottom - 8));
  root.toggleAttribute('data-drop-hidden', !seen);
  if (!seen) { lastAt = null; return; }
  const top = Math.round(box.top - frame.top);
  const key = link.dataset.record || link.dataset.route;
  const moved = lastAt !== null && key !== last;
  root.dataset.drop = !moved ? 'still' : top > lastAt ? 'down' : 'up';
  root.style.setProperty('--drop-top', `${top}px`);
  root.style.setProperty('--drop-end', `${Math.round(frame.height - top - box.height)}px`);
  if (moved && moving()) {
    // Thin while it falls, then a small wobble where it lands.
    const mark = dock.querySelector('.nav-drop');
    mark?.getAnimations().filter(item => item.id === 'fall').forEach(item => item.cancel());
    mark?.animate([{ transform: 'none' }, { transform: 'scaleX(.62)', offset: .3 }, { transform: 'scale(1.07, .9)', offset: .68 }, { transform: 'scale(.97, 1.04)', offset: .84 }, { transform: 'none' }], { duration: 520, easing: 'ease-out', id: 'fall' });
  }
  last = key;
  lastAt = top;
}

/* ---------- Cards that lean ---------- */

let leaning = null;
const settle = card => { for (const name of ['--lean-x', '--lean-y', '--shine-x', '--shine-y']) card.style.removeProperty(name); card.removeAttribute('data-leaning'); };
function lean(event) {
  const card = event.target.closest?.('.card[data-lean=""]');
  if (leaning && leaning !== card) { settle(leaning); leaning = null; }
  if (!card || !moving() || document.body.classList.contains('is-dragging')) return;
  const box = card.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
  const y = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
  // A wide card turns less, or its far edge would swing.
  const most = Math.min(9, 2400 / Math.max(box.width, box.height));
  leaning = card;
  card.setAttribute('data-leaning', '');
  card.style.setProperty('--lean-x', `${((0.5 - y) * most).toFixed(2)}deg`);
  card.style.setProperty('--lean-y', `${((x - 0.5) * most).toFixed(2)}deg`);
  card.style.setProperty('--shine-x', `${Math.round(x * 100)}%`);
  card.style.setProperty('--shine-y', `${Math.round(y * 100)}%`);
}

/* ---------- The ring around the pointer ---------- */

// The pointer itself is a picture the system draws, so it is never late. Only this ring trails behind it.
let ring = null;
let frame = 0;
const at = { x: 0, y: 0 };
const to = { x: 0, y: 0 };
function follow() {
  at.x += (to.x - at.x) * .22;
  at.y += (to.y - at.y) * .22;
  ring.style.transform = `translate3d(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px, 0)`;
  frame = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > .3 ? requestAnimationFrame(follow) : 0;
}
function trail(event) {
  if (root.dataset.pointer !== 'on' || !moving() || !document.querySelector('.shell')) { if (ring) ring.hidden = true; return; }
  if (!ring) { ring = Object.assign(document.createElement('div'), { className: 'pointer-ring' }); ring.setAttribute('aria-hidden', 'true'); ring.append(document.createElement('i')); document.body.append(ring); }
  if (ring.hidden || !at.x) Object.assign(at, { x: event.clientX, y: event.clientY });
  Object.assign(to, { x: event.clientX, y: event.clientY });
  const over = event.target;
  // Where exact work happens, or words are chosen, a ring would only be in the way.
  ring.hidden = Boolean(over.closest?.('.studio-stage, input, textarea, select, [contenteditable], dialog'));
  ring.dataset.over = over.closest?.('button, a, summary, label, [data-interactive]') ? 'on' : '';
  if (!frame) frame = requestAnimationFrame(follow);
}

export function setupFeel() {
  document.addEventListener('scroll', event => { if (event.target.classList?.contains('sidebar-scroll')) placeDrop(); }, true);
  addEventListener('resize', placeDrop);
  document.addEventListener('pointermove', event => { if (event.pointerType !== 'mouse' || !fine.matches) return; lean(event); trail(event); }, { passive: true });
  document.addEventListener('pointerdown', () => { if (ring) ring.dataset.down = 'on'; });
  document.addEventListener('pointerup', () => { if (ring) ring.dataset.down = ''; });
  document.addEventListener('pointerleave', () => { if (leaning) { settle(leaning); leaning = null; } if (ring) ring.hidden = true; });
}
