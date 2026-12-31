// Dialogs, popovers, menus, and toasts. One of each exists, so they always behave the same way.
import { iconButton, button, safe } from './ui.js';

const dialog = document.querySelector('#dialog');
const popover = document.querySelector('#popover');
const toastElement = document.querySelector('#toast');
const announcement = document.querySelector('#announcement');
let opener = null;
let openedAt = 0;
let anchor = null;
let toastTimer;
let pendingDecision;
let onDismissForm = () => {};

export const isDialogOpen = () => dialog.open;
export const dialogOpener = () => opener;
export const popoverAnchor = () => anchor;
export const keepDraftsWith = callback => { onDismissForm = callback; };

export function announce(message) {
  // While a dialog is open, everything outside it is silent to a screen reader.
  if (dialog.open && !dialog.contains(announcement)) dialog.append(announcement);
  announcement.textContent = message;
}

// A replacement dialog, browser Back, Escape and a backdrop click all mean Cancel.
export function ask({ label, title = label + '?', name, detail }, trigger) {
  openDialog({
    kind: 'confirm', title: safe(title),
    body: `<section id="confirmation-impact"><p><strong>${safe(name)}</strong></p><p>${safe(detail)}</p></section>`,
    footer: button('Cancel', { attrs: 'data-action="dismiss" autofocus' }) +
      button(label, { variant: 'danger', attrs: 'data-action="confirm-delete"' }),
  }, trigger);
  return new Promise(resolve => { pendingDecision = resolve; });
}

/* kind: form or confirmation (centred), panel (record, right edge), search (near the top). */
export function openDialog({ kind = 'form', title, kicker = '', tone = '', body, footer = '', bare = false }, trigger) {
  pendingDecision?.(false);
  pendingDecision = null;
  closePopover(false);
  for (const element of [toastElement, announcement]) if (dialog.contains(element)) document.body.append(element);
  const swap = dialog.open && dialog.dataset.kind === kind;
  if (dialog.open && !swap) dialog.close();
  if (trigger && !dialog.contains(trigger)) opener = trigger;
  dialog.dataset.kind = kind;
  if (kind === 'confirm') dialog.setAttribute('aria-describedby', 'confirmation-impact');
  else dialog.removeAttribute('aria-describedby');
  dialog.innerHTML = bare ? body : `<header class="dialog-header ${tone}"><div>${kicker ? `<p>${kicker}</p>` : ''}<h2 id="dialog-title">${title}</h2></div>${iconButton('Close', 'close', { attrs: 'data-action="dismiss"' })}</header><div class="dialog-body">${body}</div>${footer ? `<footer class="dialog-footer">${footer}</footer>` : ''}`;
  // Orca keeps the first name it heard for an element. Putting the dialog in the page again makes it a new one.
  if (!dialog.open) document.body.append(dialog);
  dialog.setAttribute('aria-label', dialog.querySelector('#dialog-title')?.textContent || 'Dialog');
  if (!dialog.open) dialog.showModal();
  openedAt = performance.now();
  // A message left over from before would cover the dialog's buttons. One with Undo is still useful.
  if (kind === 'confirm' || !toastElement.querySelector('button')) hideToast();
  if (!toastElement.hidden) dialog.append(toastElement);
  (dialog.querySelector('[autofocus]') || dialog.querySelector('button, a'))?.focus({ preventScroll: true });
}

export function closeDialog({ returnFocus = true, dismissed = false, confirmed = false } = {}) {
  if (!dialog.open) return;
  pendingDecision?.(confirmed);
  pendingDecision = null;
  closePopover(false);
  const form = dialog.querySelector('form');
  dialog.close();
  // WebKit can leave focus on a field that is no longer shown, which would swallow the next shortcut.
  if (dialog.contains(document.activeElement)) document.activeElement.blur();
  if (!toastElement.hidden) document.body.append(toastElement);
  document.body.append(announcement);
  if (dismissed && form) onDismissForm(form);
  const target = opener;
  opener = null;
  if (!returnFocus) return;
  const same = target?.id && document.getElementById(target.id);
  (target?.isConnected ? target : same || document.querySelector('#main'))?.focus({ preventScroll: true });
}

dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog({ dismissed: true }); });
dialog.addEventListener('click', event => {
  // The second click of a slow double-click must not close what the first one opened.
  if (event.target !== dialog || event.detail > 1 || performance.now() - openedAt < 300) return;
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeDialog({ dismissed: true });
});

// `point` places a menu at the pointer; without it the surface hangs from its trigger.
export function openPopover(trigger, { body, label, kind = 'info', point }) {
  const repeat = anchor === trigger && !point;
  closePopover(repeat);
  if (repeat) return;
  anchor = trigger;
  // A modal makes every element outside it inert. Keep its menu in the same layer.
  if (dialog.open) dialog.append(popover);
  // A tree item's expanded state describes its children, never its context menu.
  if (trigger.hasAttribute('data-popover')) trigger.setAttribute('aria-expanded', 'true');
  popover.className = 'popover';
  popover.dataset.kind = kind;
  popover.setAttribute('role', kind === 'menu' ? 'presentation' : 'region');
  popover.setAttribute('aria-label', label);
  popover.innerHTML = body;
  popover.hidden = false;
  popover.scrollTop = 0;
  placePopover(point);
  openedFrom = place(trigger);
  popover.querySelector('button, a')?.focus({ preventScroll: true });
}

let openedFrom = '';
const place = element => { const { left, top } = element.getBoundingClientRect(); return `${Math.round(left)},${Math.round(top)}`; };

function placePopover(point) {
  const edge = 8;
  const gap = 4;
  const from = point ? { left: point.x, right: point.x, top: point.y, bottom: point.y } : anchor.getBoundingClientRect();
  popover.style.maxHeight = `${innerHeight - edge * 2}px`;
  const { offsetWidth: width, offsetHeight: height } = popover;
  const below = from.bottom + gap + height <= innerHeight - edge;
  const top = below ? from.bottom + gap : from.top - gap - height;
  const left = point || from.left + width <= innerWidth - edge ? from.left : from.right - width;
  popover.style.left = `${Math.max(edge, Math.min(left, innerWidth - width - edge))}px`;
  popover.style.top = `${Math.max(edge, Math.min(top, innerHeight - height - edge))}px`;
}

export function closePopover(returnFocus = true) {
  if (popover.hidden) return;
  popover.hidden = true;
  if (dialog.contains(popover)) document.body.append(popover);
  if (anchor?.hasAttribute('data-popover')) anchor.setAttribute('aria-expanded', 'false');
  if (returnFocus && anchor?.isConnected) anchor.focus({ preventScroll: true });
  anchor = null;
}

addEventListener('resize', () => closePopover(false));
// A scroll that was already ending when the menu opened moves nothing, so it closes nothing.
addEventListener('scroll', event => { if (!popover.hidden && !popover.contains(event.target) && place(anchor) !== openedFrom) closePopover(false); }, { capture: true, passive: true });
document.addEventListener('pointerdown', event => {
  if (!popover.hidden && !popover.contains(event.target) && !anchor?.contains(event.target)) closePopover(false);
});
popover.addEventListener('keydown', event => {
  if (event.key === 'Tab' && popover.dataset.kind === 'menu') closePopover(true);
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const items = [...popover.querySelectorAll('button, a')];
  const index = items.indexOf(document.activeElement);
  const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: -1 }[event.key];
  event.preventDefault();
  items.at(next % items.length)?.focus();
});

export function toast(message, { undo = false } = {}) {
  toastElement.innerHTML = `<span>${safe(message)}</span>${undo ? button('Undo', { size: 'sm', variant: 'ghost', attrs: 'data-action="undo"' }) : ''}`;
  toastElement.hidden = true;
  (dialog.open ? dialog : document.body).append(toastElement);
  toastElement.hidden = false;
  announce(undo ? `${message}. Undo is available.` : message);
  // A sentence takes longer to read than "Copied".
  holdToast(undo ? 8000 : message.length > 30 ? 6000 : 3000);
}
function holdToast(duration) {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, duration);
}
export function hideToast() {
  clearTimeout(toastTimer);
  toastElement.hidden = true;
}
for (const type of ['pointerenter', 'focusin']) toastElement.addEventListener(type, () => clearTimeout(toastTimer));
for (const type of ['pointerleave', 'focusout']) toastElement.addEventListener(type, () => holdToast(3000));
