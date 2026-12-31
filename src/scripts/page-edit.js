// Writing on a page: blocks that split, join, indent, and move, the / menu, and [[ links ]].
import { newId, safe } from './core.js';
import { find, named } from './data/workspace.js';
import { blockKinds, blocksToMarkdown, branchEnd, cleanBlocks, foldedIds, listTypes, markdownToBlocks, shortcuts } from './data/blocks.js';
import { ignoreNextClick } from './drag.js';
import { formatted, inline, useNames } from './markdown.js';
import { announce, isDialogOpen, toast } from './overlays.js';
import { confirmChange } from './confirm.js';
import { openPage, templates } from './pages.js';
import { refGlyph, refTitle } from './records.js';
import { app, commit, isViewer, navigate, pathFor, persist, state, undoLast } from './runtime.js';
import { choosePicture, findRecords, openRecordPicker } from './studio/actions.js';
import { cleanDesign } from './studio/model.js';
import { setTool, shrink } from './studio/edit.js';
import { icon, menu } from './ui.js';

const current = () => openPage(state).note;
const field = id => app.querySelector(`[data-block="${CSS.escape(id)}"]`);
const fresh = (type, more = {}) => cleanBlocks([{ id: newId(), type, text: '', ...more }])[0];
// Undo goes back over the last change to the blocks until someone types again; then the box's own undo is the right one.
let reshaped = false;

useNames((name, label) => {
  const found = named(state.db, name);
  if (!found) return `<button type="button" class="wiki" data-missing data-action="page-make" data-value="${safe(name)}" title="No page has this name yet">${safe(label)}</button>`;
  const { kind, item } = found;
  return kind === 'note' ? `<a class="wiki" href="${pathFor('notes')}?id=${encodeURIComponent(item.id)}" data-route="notes" data-record="${safe(item.id)}">${icon('doc', 14)}${safe(label)}</a>` : `<button type="button" class="wiki" data-action="open-ref" data-value="${safe(`${kind}:${item.id}`)}">${icon(refGlyph(kind, item), 14)}${safe(label)}</button>`;
});

// Takes what is in the boxes into the record. Every key does this, so nothing is ever only on the screen.
export function saveNote(form) {
  const note = find(state.db, 'notes', form.dataset.id);
  if (!note || isViewer()) return null;
  const before = JSON.stringify(note);
  const data = new FormData(form);
  note.title = data.get('title').replace(/\n/g, ' ');
  if (data.get('project') !== note.project) { note.project = data.get('project'); note.folder = ''; }
  for (const block of note.blocks) {
    block.text = data.get(`block-${block.id}`) ?? block.text;
    if (block.type === 'check') block.done = data.has(`done-${block.id}`);
  }
  if (JSON.stringify(note) === before) return note;
  note.edited = new Date().toISOString();
  persist();
  return note;
}
// Shows the formatted version of what is being typed, ready for when the caret leaves.
export function previewBlock(control) {
  const block = current()?.blocks.find(item => item.id === control.dataset.block);
  const html = block?.type === 'code' ? '' : formatted(control.value) || (control.value.includes('[[') ? inline(control.value) : '');
  control.parentElement.toggleAttribute('data-formatted', Boolean(html));
  control.nextElementSibling.innerHTML = html;
}
// Typing through the browser keeps its own undo working.
export function typeText(control, text) {
  if (text ? document.execCommand('insertText', false, text) : document.execCommand('delete')) return;
  control.setRangeText(text, control.selectionStart, control.selectionEnd, 'end');
  control.dispatchEvent(new Event('input', { bubbles: true }));
}
export function toggleMark(control, mark) {
  const { selectionStart: start, selectionEnd: end, value } = control;
  const picked = value.slice(start, end);
  const wrapped = value.slice(start - mark.length, start) === mark && value.slice(end, end + mark.length) === mark;
  if (wrapped) control.setSelectionRange(start - mark.length, end + mark.length);
  typeText(control, wrapped ? picked : mark + picked + mark);
  const from = start + (wrapped ? -mark.length : mark.length);
  control.setSelectionRange(from, from + picked.length);
}

/* ---------- Changing the blocks ---------- */

export function focusBlock(id, at = 'end') {
  const target = field(id) || app.querySelector(`[data-rule="${CSS.escape(id)}"], #line-${CSS.escape(id)} button:not([tabindex="-1"])`);
  if (!target) return;
  target.focus();
  if (target.matches('textarea')) { const spot = at === 'end' ? target.value.length : at; target.setSelectionRange(spot, spot); }
}
// Runs a change on the list of blocks, saves it so it can be undone, and puts the caret where it belongs.
function reshape(change, focus, at, message = null) {
  const form = app.querySelector('#note-form');
  if (form) saveNote(form);
  const { id } = current();
  document.activeElement?.blur?.();
  let next;
  commit(message, db => { const note = find(db, 'notes', id); next = change(note.blocks) || note.blocks; note.blocks = cleanBlocks(next.length ? next : [{ type: 'text', text: '' }]); note.edited = new Date().toISOString(); });
  reshaped = true;
  if (focus) focusBlock(focus, at);
}
const at = (blocks, id) => blocks.findIndex(block => block.id === id);
const swap = (id, patch) => blocks => blocks.map(block => block.id === id ? cleanBlocks([{ ...block, ...patch }])[0] : block);
export function insertAfter(id, list, { replace = false } = {}) {
  const made = list.map(block => ({ ...block, id: newId() }));
  reshape(blocks => { const i = id ? at(blocks, id) : blocks.length - 1; return [...blocks.slice(0, replace ? i : i + 1), ...made, ...blocks.slice(i + 1)]; }, made.at(-1).id);
  return made;
}
function turnInto(id, type, more = {}) {
  const block = current().blocks.find(item => item.id === id);
  if (['divider', 'image', 'embed'].includes(type)) {
    const made = fresh(type, more);
    const after = fresh('text');
    reshape(blocks => { const i = at(blocks, id); const keep = blocks[i].text.trim() ? [blocks[i]] : []; return [...blocks.slice(0, i), ...keep, made, ...(blocks[i + 1] ? [] : [after]), ...blocks.slice(i + 1)]; });
    const list = current().blocks;
    if (type === 'image') { choosePicture(async file => { try { const src = await shrink(file, 1400); reshape(swap(made.id, { src })); } catch { toast('That picture could not be read'); } }); return; }
    if (type === 'embed' && !more.ref) { openRecordPicker(field(id) || document.body, 'block-embed', 'Put something on the page', { skip: `note:${current().id}` }); state.embedInto = made.id; return; }
    focusBlock(list[at(list, made.id) + 1]?.id || made.id, 0);
    return;
  }
  reshape(swap(id, { type, ...more, ...(listTypes.includes(type) || !block.indent ? {} : { indent: type === 'text' ? block.indent : 0 }) }), id);
}
// Moves a block, and what is indented under it, past its neighbour.
function shiftBlock(id, way) {
  reshape(blocks => {
    const from = at(blocks, id);
    const end = branchEnd(blocks, from);
    const part = blocks.slice(from, end);
    const rest = [...blocks.slice(0, from), ...blocks.slice(end)];
    if (way < 0) { if (!from) return blocks; let to = from - 1; while (to > 0 && (rest[to].indent || 0) > (part[0].indent || 0)) to -= 1; return [...rest.slice(0, to), ...part, ...rest.slice(to)]; }
    if (from >= rest.length) return blocks;
    const to = branchEnd(rest, from);
    return [...rest.slice(0, to), ...part, ...rest.slice(to)];
  }, id);
}
const indentBlock = (id, by) => reshape(blocks => { const from = at(blocks, id); const most = from ? (blocks[from - 1].indent || 0) + 1 : 0; const now = blocks[from].indent || 0; const to = Math.max(0, Math.min(4, most, now + by)); return blocks.map((block, i) => i >= from && i < branchEnd(blocks, from) ? { ...block, indent: Math.max(0, (block.indent || 0) + to - now) } : block); }, id, field(id)?.selectionStart);

/* ---------- The / and [[ menus. They hang under the caret's line while the box keeps the focus. ---------- */

const helper = Object.assign(document.createElement('div'), { id: 'page-menu', className: 'popover page-menu', hidden: true });
document.body.append(helper);
let offer = null;
const closeOffer = () => { offer = null; helper.hidden = true; document.activeElement?.removeAttribute?.('aria-activedescendant'); };
function caretBox(control) {
  // A copy of the text up to the caret says where the caret is.
  const copy = document.createElement('div');
  const look = getComputedStyle(control);
  for (const key of ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing', 'padding', 'whiteSpace', 'overflowWrap', 'width', 'boxSizing']) copy.style[key] = look[key];
  Object.assign(copy.style, { position: 'fixed', visibility: 'hidden', whiteSpace: 'pre-wrap' });
  const box = control.getBoundingClientRect();
  Object.assign(copy.style, { left: `${box.left}px`, top: `${box.top}px` });
  copy.textContent = control.value.slice(0, control.selectionStart);
  const mark = document.createElement('span');
  mark.textContent = '\u200b';
  copy.append(mark);
  document.body.append(copy);
  const found = mark.getBoundingClientRect();
  copy.remove();
  return found;
}
function showOffer(control, kind, term, start) {
  const words = term.toLowerCase();
  const list = kind === 'block' ? blockKinds.filter(([, label, , note]) => `${label} ${note}`.toLowerCase().includes(words)).map(([type, label, glyph, , level]) => ({ label, glyph, run: () => turnInto(control.dataset.block, type, level ? { level } : {}) }))
    : [...findRecords(state.db, term, { skip: `note:${current().id}` }).slice(0, 7).map(({ kind: sort, item }) => ({ label: refTitle(item), glyph: refGlyph(sort, item), run: () => link(refTitle(item)) })), ...(term.trim() && !named(state.db, term) ? [{ label: `New page “${term.trim()}”`, glyph: 'plus', run: () => { const name = term.trim(); link(name); makePage(name, false); } }] : [])];
  const link = name => { control.focus(); control.setSelectionRange(start, control.selectionStart); typeText(control, `[[${name}]]`); };
  if (!list.length) { closeOffer(); return; }
  offer = { control, kind, start, list, at: 0 };
  helper.innerHTML = menu(kind === 'block' ? 'Turn into' : 'Link to', list.map((entry, index) => ({ label: entry.label, glyph: entry.glyph, attrs: `id="offer-${index}" data-offer="${index}"` })));
  helper.hidden = false;
  const box = caretBox(control);
  const below = box.bottom + 8 + helper.offsetHeight < innerHeight;
  Object.assign(helper.style, { left: `${Math.min(box.left, innerWidth - helper.offsetWidth - 12)}px`, top: `${below ? box.bottom + 6 : Math.max(8, box.top - helper.offsetHeight - 6)}px` });
  markOffer(0);
}
function markOffer(index) {
  offer.at = (index + offer.list.length) % offer.list.length;
  helper.querySelectorAll('[data-offer]').forEach((entry, i) => entry.toggleAttribute('data-active', i === offer.at));
  helper.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' });
  offer.control.setAttribute('aria-activedescendant', `offer-${offer.at}`);
  announce(offer.list[offer.at].label);
}
function takeOffer(index = offer.at) {
  const { control, kind, start, list } = offer;
  if (kind === 'block') { control.focus(); control.setSelectionRange(start, control.selectionStart); typeText(control, ''); }
  closeOffer();
  list[index].run();
}
helper.addEventListener('pointerdown', event => { event.preventDefault(); });
helper.addEventListener('click', event => { const entry = event.target.closest('[data-offer]'); if (entry && offer) takeOffer(Number(entry.dataset.offer)); });

export function pageTyped(control) {
  reshaped = false;
  const { value, selectionStart: caret } = control;
  const before = value.slice(0, caret);
  const block = current()?.blocks.find(item => item.id === control.dataset.block);
  if (!block || block.type === 'code') return;
  if (block.type === 'text') for (const [pattern, patch] of shortcuts) if (pattern.test(before)) {
    const rest = value.slice(caret);
    if (patch.type === 'divider') { control.value = rest; saveNote(control.form); turnInto(block.id, 'divider'); return; }
    control.value = rest;
    reshape(swap(block.id, { ...patch, text: rest }), block.id, 0);
    return;
  }
  const slash = before.match(/(?:^|\s)\/([\w -]{0,20})$/);
  const wiki = before.match(/\[\[([^\]\n]{0,60})$/);
  if (wiki) showOffer(control, 'link', wiki[1], caret - wiki[0].length);
  else if (slash) showOffer(control, 'block', slash[1], caret - slash[1].length - 1);
  else closeOffer();
}

/* ---------- Keys ---------- */

const firstLine = control => !control.value.slice(0, control.selectionStart).includes('\n') && caretBox(control).top - control.getBoundingClientRect().top < parseFloat(getComputedStyle(control).lineHeight) * 1.1;
const lastLine = control => !control.value.slice(control.selectionEnd).includes('\n') && control.getBoundingClientRect().bottom - caretBox(control).bottom < parseFloat(getComputedStyle(control).lineHeight) * 1.1;
const visible = () => { const { blocks } = current(); const gone = foldedIds(blocks); return blocks.filter(block => !gone.has(block.id)); };
function step(id, way) { const list = visible(); const next = list[at(list, id) + way]; if (next) focusBlock(next.id, way < 0 ? 'end' : 0); else if (way < 0) app.querySelector('.note-title')?.focus(); return Boolean(next); }

export function pageKey(event) {
  const { target, key } = event;
  if (event.isComposing || isDialogOpen()) return false;
  const done = act => { event.preventDefault(); act(); return true; };
  const command = event.ctrlKey || event.metaKey;
  if (offer && target === offer.control) {
    if (key === 'ArrowDown') return done(() => markOffer(offer.at + 1));
    if (key === 'ArrowUp') return done(() => markOffer(offer.at - 1));
    if (key === 'Enter' || key === 'Tab') return done(() => takeOffer());
    if (key === 'Escape') return done(closeOffer);
  }
  if (target.matches?.('.note-title')) { if (key === 'Enter' || (key === 'ArrowDown' && !event.shiftKey)) return done(() => focusBlock(visible()[0].id, 0)); return false; }
  if (target.dataset?.rule) {
    const id = target.dataset.rule;
    if (['Backspace', 'Delete'].includes(key)) { const list = visible(); const near = list[at(list, id) - 1] || list[at(list, id) + 1]; return done(() => reshape(blocks => blocks.filter(block => block.id !== id), near?.id)); }
    if (key === 'Enter') return done(() => insertAfter(id, [fresh('text')]));
    if (key === 'ArrowUp') return done(() => step(id, -1));
    if (key === 'ArrowDown') return done(() => step(id, 1));
    return false;
  }
  const id = target.dataset?.block;
  if (!id) return false;
  const { blocks } = current();
  const index = at(blocks, id);
  const block = blocks[index];
  const { selectionStart: from, selectionEnd: to, value } = target;
  if (command && key.toLowerCase() === 'z' && !event.shiftKey && reshaped) return done(() => { undoLast(); if (field(id)) focusBlock(id); });
  if (command && ['b', 'i', 'e'].includes(key.toLowerCase())) return done(() => toggleMark(target, { b: '**', i: '*', e: '`' }[key.toLowerCase()]));
  if (command && key === 'Enter') return block.type === 'check' ? done(() => reshape(swap(id, { done: !block.done }), id, from)) : block.type === 'toggle' ? done(() => reshape(swap(id, { closed: !block.closed }), id, from)) : done(() => insertAfter(id, [fresh('text')]));
  if (command && key.toLowerCase() === 'd') return done(() => { const [made] = insertAfter(id, [{ ...structuredClone(block), text: value }]); focusBlock(made.id); });
  if (event.altKey && ['ArrowUp', 'ArrowDown'].includes(key)) return done(() => shiftBlock(id, key === 'ArrowUp' ? -1 : 1));
  if (command || event.altKey) return false;
  if (key === 'Tab' && block.type !== 'code') return done(() => indentBlock(id, event.shiftKey ? -1 : 1));
  if (key === 'Enter' && !event.shiftKey) {
    if (['code', 'quote', 'callout'].includes(block.type) && !/\n$/.test(value.slice(0, from))) return false;
    if (listTypes.includes(block.type) && !value) return done(() => block.indent ? indentBlock(id, -1) : reshape(swap(id, { type: 'text' }), id));
    return done(() => {
      const next = fresh(listTypes.includes(block.type) ? block.type : 'text', { text: value.slice(to), indent: block.type === 'toggle' && !block.closed ? (block.indent || 0) + 1 : listTypes.includes(block.type) || block.type === 'text' ? block.indent : 0, ...(block.type === 'toggle' && !block.closed ? { type: 'text' } : {}) });
      // Under a closed toggle, the new line goes after everything it hides.
      reshape(list => { const i = at(list, id); const end = block.type === 'toggle' && block.closed ? branchEnd(list, i) : i + 1; return [...list.slice(0, i), { ...list[i], text: value.slice(0, from).replace(['code', 'quote', 'callout'].includes(block.type) ? /\n$/ : /(?!)/, '') }, ...list.slice(i + 1, end), next, ...list.slice(end)]; }, next.id, 0);
    });
  }
  if (key === 'Backspace' && from === 0 && to === 0) {
    if (block.type !== 'text') return done(() => reshape(swap(id, { type: 'text' }), id, 0));
    if (block.indent) return done(() => indentBlock(id, -1));
    if (!index) return false;
    const list = visible();
    const above = list[at(list, id) - 1];
    if (['divider', 'image', 'embed'].includes(above.type)) return done(() => reshape(all => all.filter(item => item.id !== (value ? above.id : id)), value ? id : above.id, 0));
    return done(() => reshape(all => all.filter(item => item.id !== id).map(item => item.id === above.id ? { ...item, text: above.text + value } : item), above.id, above.text.length));
  }
  if (key === 'ArrowUp' && !event.shiftKey && from === to && firstLine(target)) return done(() => step(id, -1));
  if (key === 'ArrowDown' && !event.shiftKey && from === to && lastLine(target)) return done(() => step(id, 1));
  return false;
}
document.addEventListener('paste', event => {
  const control = event.target;
  if (!control.dataset?.block) return;
  const id = control.dataset.block;
  const file = [...event.clipboardData.files].find(entry => entry.type.startsWith('image/'));
  if (file) { event.preventDefault(); shrink(file, 1400).then(src => insertAfter(id, [{ type: 'image', text: '', src }]), () => toast('That picture could not be read')); return; }
  const text = event.clipboardData.getData('text/plain').replace(/\r\n/g, '\n');
  const block = current().blocks.find(item => item.id === id);
  if (block?.type === 'code' || !/\n/.test(text.trim())) return;
  // Several lines become several blocks.
  event.preventDefault();
  insertAfter(id, markdownToBlocks(text), { replace: !control.value && block.type === 'text' });
});
document.addEventListener('focusout', event => { if (offer && event.target === offer.control) setTimeout(() => { if (offer && document.activeElement !== offer.control) closeOffer(); }, 120); });

/* ---------- Dragging a block by its handle ---------- */

let grab = null;
document.addEventListener('pointerdown', event => {
  const grip = event.target.closest?.('[data-grip]');
  if (grip && event.button === 0) grab = { id: grip.dataset.grip, pointer: event.pointerId, x: event.clientX, y: event.clientY };
});
document.addEventListener('pointermove', event => {
  if (grab?.pointer !== event.pointerId) return;
  if (!grab.active) { if (Math.hypot(event.clientX - grab.x, event.clientY - grab.y) < 5) return; grab.active = true; document.body.classList.add('is-dragging'); app.querySelector(`#line-${CSS.escape(grab.id)}`)?.classList.add('drag-source'); }
  const lines = [...app.querySelectorAll('.note-block:not([hidden])')];
  const { blocks } = current();
  const own = blocks.slice(at(blocks, grab.id), branchEnd(blocks, at(blocks, grab.id))).map(block => block.id);
  let into = null;
  let after = false;
  for (const line of lines) { const box = line.getBoundingClientRect(); if (event.clientY > box.top) { into = line; after = event.clientY > box.top + box.height / 2; } }
  lines.forEach(line => line.removeAttribute('data-drop'));
  into ||= lines[0];
  grab.to = own.includes(into.dataset.line) ? null : { id: into.dataset.line, after };
  if (grab.to) into.dataset.drop = after ? 'after' : 'before';
  const scroller = app.querySelector('.page-scroll');
  const view = scroller.getBoundingClientRect();
  if (event.clientY > view.bottom - 40) scroller.scrollTop += 12; else if (event.clientY < view.top + 40) scroller.scrollTop -= 12;
});
const drop = keep => event => {
  if (grab?.pointer !== event.pointerId) return;
  const { id, to, active } = grab;
  grab = null;
  if (!active) return;
  ignoreNextClick();
  document.body.classList.remove('is-dragging');
  app.querySelectorAll('[data-drop]').forEach(line => line.removeAttribute('data-drop'));
  app.querySelector('.note-block.drag-source')?.classList.remove('drag-source');
  if (!keep || !to) return;
  reshape(blocks => {
    const from = at(blocks, id);
    const part = blocks.slice(from, branchEnd(blocks, from));
    const rest = blocks.filter(block => !part.includes(block));
    const spot = at(rest, to.id) + (to.after ? 1 : 0);
    const by = Math.min(part[0].indent || 0, spot ? (rest[spot - 1].indent || 0) + 1 : 0) - (part[0].indent || 0);
    return [...rest.slice(0, spot), ...part.map(block => ({ ...block, indent: Math.max(0, (block.indent || 0) + by) })), ...rest.slice(spot)];
  });
  announce('Block moved');
};
document.addEventListener('pointerup', drop(true));
document.addEventListener('pointercancel', drop(false));

/* ---------- Commands ---------- */

export function makePage(title = '', open = true, project = '', folder = '') {
  const note = { id: newId(), title, project: project || current()?.project, folder, icon: '', cover: '', edited: new Date().toISOString(), tags: [], blocks: [{ id: newId(), type: 'text', text: '' }] };
  commit(open ? null : `Made the page “${title}”`, db => db.notes.unshift(note));
  if (open) { navigate('notes', { record: note.id, focus: false }); if (title) focusBlock(note.blocks[0].id); else app.querySelector('.note-title')?.focus(); }
  return note;
}
// A toolbar tap should preserve the caret or selection, even when a keyboard button receives focus.
let activeBlock = '';
document.addEventListener('focusin', event => {
  if (event.target.dataset?.block) activeBlock = event.target.dataset.block;
});
document.addEventListener('mousedown', event => {
  if (event.target.closest('.page-format button')) event.preventDefault();
});
const chosenBlock = () => field(activeBlock) || app.querySelector('.note-block:not([hidden]) [data-block]');

export const pageCommands = {
  'page-format'(control, value) {
    if (isViewer()) return;
    let box = chosenBlock();
    if (value === 'insert' || !box) {
      const [made] = insertAfter(box?.dataset.block, [fresh('text')]);
      box = field(made.id);
    }
    box.focus({ preventScroll: true });
    if (value === 'insert') { typeText(box, '/'); return; }
    if (value === 'link') {
      const name = box.value.slice(box.selectionStart, box.selectionEnd);
      typeText(box, name ? `[[${name}]]` : '[[');
      return;
    }
    toggleMark(box, { bold: '**', italic: '*', code: '`' }[value]);
  },
  'page-sketch'() {
    document.activeElement?.blur?.();
    if (isViewer()) return;
    const note = current();
    const id = chosenBlock()?.dataset.block;
    const design = cleanDesign({ id: newId(), project: note.project, title: `${note.title || 'Page'} sketch`, paper: 'dots', edited: new Date().toISOString(), items: [] });
    commit('Sketch added', db => {
      const page = find(db, 'notes', note.id);
      db.designs.unshift(design);
      page.blocks.splice(id ? at(page.blocks, id) + 1 : page.blocks.length, 0, fresh('embed', { ref: `design:${design.id}` }));
      page.edited = design.edited;
    });
    navigate('canvas', { record: design.id, focus: false });
    setTool('pencil', { ink: 'pencil' });
  },
  'page-make': (control, value) => makePage(value),
  'page-icon'(control, value, id) { commit(null, db => { find(db, 'notes', id).icon = value; }); },
  'page-cover'(control, value, id) { const order = ['lilac', 'peach', 'mint', 'sky', 'yellow', '']; commit(null, db => { const note = find(db, 'notes', id); note.cover = order[(order.indexOf(note.cover) + 1) % order.length]; }); },
  'page-template'(control, value) { const [title, , blocks] = templates[value]; const made = cleanBlocks(blocks.map(([type, text]) => ({ id: newId(), type, text }))); const note = current(); if (!note.title && !app.querySelector('.note-title').value) app.querySelector('.note-title').value = title; reshape(() => made, made.find(block => !block.text)?.id); },
  'block-add'(control, value, id) { const [made] = insertAfter(id, [fresh('text')]); const box = field(made.id); typeText(box, '/'); },
  'block-last'() { const last = current().blocks.at(-1); if (last.type === 'text' && !last.text && field(last.id)) focusBlock(last.id); else insertAfter(last.id, [fresh('text')]); },
  'block-type'(control, value, id) { const [type, level] = value.split('.'); turnInto(id, type, level ? { level: Number(level) } : {}); },
  'block-copy'(control, value, id) { const { blocks } = current(); const part = structuredClone(blocks.slice(at(blocks, id), branchEnd(blocks, at(blocks, id)))).map(block => ({ ...block, id: newId() })); reshape(list => { const end = branchEnd(list, at(list, id)); return [...list.slice(0, end), ...part, ...list.slice(end)]; }, part[0].id); },
  async 'block-delete'(control, value, id, source) {
    const { blocks } = current();
    const from = at(blocks, id);
    if (from < 0) return;
    const end = branchEnd(blocks, from);
    if (end > from + 1 && !await confirmChange({ label: 'Delete blocks', name: blocks[from].text.slice(0, 160) || current().title, detail: `This removes ${end - from} blocks, including those nested under this one.` }, source)) return;
    reshape(items => [...items.slice(0, from), ...items.slice(end)], null, null, 'Block deleted');
  },
  'block-shift': (control, value, id) => shiftBlock(id, Number(value)),
  'block-fold': (control, value, id) => reshape(blocks => blocks.map(block => block.id === id ? { ...block, closed: !block.closed } : block)),
  'block-tone'(control, value, id) { const order = ['yellow', 'sky', 'mint', 'peach', 'lilac']; reshape(blocks => blocks.map(block => block.id === id ? { ...block, tone: order[(order.indexOf(block.tone) + 1) % order.length] } : block)); },
  'block-picture': (control, value, id) => choosePicture(async file => { try { const src = await shrink(file, 1400); reshape(swap(id, { src })); } catch { toast('That picture could not be read'); } }),
  'block-choose': (control, value, id, source) => { state.embedInto = id; openRecordPicker(source, 'block-embed', 'Put something on the page', { skip: `note:${current().id}` }); },
  'block-embed'(control, value) { document.querySelector('#dialog').close(); const id = state.embedInto; reshape(swap(id, { ref: value })); step(id, 1); },
  'page-canvas'(control, value, id) { const design = cleanDesign({ id: newId(), project: current().project, title: `${current().title || 'Page'} sketch`, paper: 'dots', edited: new Date().toISOString(), items: [] }); commit(null, db => db.designs.unshift(design)); insertAfter(id, [{ type: 'embed', ref: `design:${design.id}`, text: '' }]); },
  async 'page-copy'(control, value, id) { const note = find(state.db, 'notes', id); try { await navigator.clipboard.writeText(`# ${note.title || 'Untitled'}\n\n${blocksToMarkdown(note.blocks)}`); toast('Copied as Markdown'); } catch { toast('Copying is blocked here'); } },
};
const entry = (label, glyph, action, id, value = '', extra = {}) => ({ label, glyph, attrs: `data-action="${action}" data-id="${safe(id)}" data-value="${value}"`, ...extra });
export const pageMenus = {
  block: id => [...blockKinds.slice(0, 11).filter(([type]) => type !== 'divider').map(([type, label, glyph, , level]) => entry(label, glyph, 'block-type', id, level ? `${type}.${level}` : type)), '-', entry('Move up', 'up', 'block-shift', id, -1, { keys: ['Alt', '↑'] }), entry('Move down', 'down', 'block-shift', id, 1, { keys: ['Alt', '↓'] }), entry('Duplicate', 'copy', 'block-copy', id, '', { keys: ['Ctrl', 'D'] }), entry('Draw under it', 'canvas', 'page-canvas', id), entry('Delete', 'trash', 'block-delete', id, '', { danger: true })],
};
