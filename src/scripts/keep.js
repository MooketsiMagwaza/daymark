// Keeps the files people add: on the team server when there is one, otherwise in this browser. Also reads them back.
import { newId } from './core.js';
import { addressOf, endingOf, isOwn, looksLike, parseTable, smallOf } from './data/stored.js';
import { find } from './data/workspace.js';
import { toast } from './overlays.js';
import { formatSize } from './parse.js';
import { base, setView, state } from './runtime.js';

const demoLimit = 25 * 1024 * 1024;
const readLimit = 64 * 1024;
const where = () => ({ base, team: state.team });

/* ---------- This browser ---------- */

let opening;
const database = () => opening ||= new Promise((done, fail) => {
  const request = indexedDB.open('daymark-files', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('files');
  request.onsuccess = () => done(request.result);
  request.onerror = () => { opening = null; fail(request.error); };
});
async function inBrowser(mode, work) {
  const change = (await database()).transaction('files', mode);
  const request = work(change.objectStore('files'));
  return new Promise((done, fail) => { change.oncomplete = () => done(request.result); change.onerror = change.onabort = () => fail(change.error); });
}
// Files nobody refers to any more. A fresh one may belong to a tab that has not saved yet.
export async function tidyKept(db) {
  try {
    const used = new Set(db.files.map(file => file.store));
    for (const key of await inBrowser('readonly', store => store.getAllKeys())) if (!used.has(key) && (await inBrowser('readonly', store => store.get(key))).at < Date.now() - 36e5) await inBrowser('readwrite', store => store.delete(key));
  } catch { /* A browser without this storage has nothing to tidy. */ }
}

/* ---------- Either ---------- */

// Returns the record's `store`, or throws an error that says what to do.
async function keep(file) {
  if (state.team) {
    const { each } = state.team.storage || {};
    // Said here, because a server that stops reading halfway looks like a lost connection.
    if (each && file.size > each) throw new Error(`Files can be up to ${formatSize(each)} here.`);
    let response;
    try { response = await fetch('/api/files', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file }); }
    catch { throw new Error('The server cannot be reached. Try again when you are online.'); }
    const answer = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(answer.error || 'The server did not take it. Try again.');
    return answer.store;
  }
  if (file.size > demoLimit) throw new Error('The demo keeps files up to 25 MB.');
  const key = `own-${newId()}`;
  // As plain bytes: Safari cannot keep a file object in a private window.
  try { const bytes = await file.arrayBuffer(); await inBrowser('readwrite', store => store.put({ bytes, at: Date.now() }, key)); }
  catch { throw new Error('This browser has no room for it.'); }
  return key;
}
// Files from the computer become entries that addFiles understands.
export async function keepAll(files) {
  if (state.team?.user.role === 'viewer') { toast('You can look at everything here, but not add files.'); return []; }
  const kept = [];
  const problems = [];
  if (files.length) toast(files.length === 1 ? `Adding ${files[0].name}…` : `Adding ${files.length} files…`);
  for (const file of files) {
    try { kept.push({ name: file.name, kind: 'file', size: file.size, modified: new Date(file.lastModified).toISOString(), store: await keep(file) }); }
    catch (error) { problems.push(`${file.name}: ${error.message}`); }
  }
  if (problems.length) toast(problems.length === 1 ? problems[0] : `${problems.length} files were not added. ${problems[0]}`);
  return kept;
}

// Only these are safe to open as a page of this site. Anything else is saved to the computer.
const mimes = { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', txt: 'text/plain', csv: 'text/plain', md: 'text/plain' };
const readOwn = async file => { const kept = await inBrowser('readonly', store => store.get(file.store)); return kept && (kept.blob || new Blob([kept.bytes])); };
export async function openStored(file) {
  const address = addressOf(file, where());
  if (address) { window.open(address, '_blank', 'noreferrer'); return; }
  const blob = await readOwn(file).catch(() => null);
  if (!blob) { toast('This file is not in this browser. It stays where it was added.'); return; }
  const type = mimes[endingOf(file.name)];
  const url = URL.createObjectURL(new Blob([blob], { type: type || 'application/octet-stream' }));
  Object.assign(document.createElement('a'), { href: url, ...(type ? { target: '_blank' } : { download: file.name }) }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60e3);
}

// Fills in state.preview for the selected file, when it is one that can be shown.
export async function readStored(id) {
  const file = find(state.db, 'files', id);
  if (!file?.store || state.preview?.of === file.store) return;
  if (state.preview?.url?.startsWith('blob:')) URL.revokeObjectURL(state.preview.url);
  state.preview = null;
  const kind = looksLike(file.name);
  const address = addressOf(file, where());
  const show = found => { if (state.fileId === id) setView({ preview: { ...found, of: file.store } }); else if (found.url?.startsWith('blob:')) URL.revokeObjectURL(found.url); };
  if (kind === 'pdf' || !kind) { const url = smallOf(file, where()); if (url) show({ kind: 'image', url, page: true }); return; }
  try {
    const blob = address ? null : await readOwn(file);
    if (!address && !blob) return;
    if (kind === 'image') { show({ kind, url: address || URL.createObjectURL(new Blob([blob], { type: mimes[endingOf(file.name)] })) }); return; }
    // Asks for the first part only. A server that ignores that sends everything, so it is cut here too.
    const text = blob ? await blob.slice(0, readLimit).text() : await fetch(address, { headers: { range: `bytes=0-${readLimit - 1}` } }).then(response => { if (!response.ok) throw new Error('unreadable'); return response.text(); }).then(all => all.slice(0, readLimit));
    const cut = file.size > readLimit;
    show(kind === 'table' ? { kind, rows: parseTable(text), cut: cut || text.trim().split('\n').length > 60 } : { kind, text, cut });
  } catch { /* A file that cannot be read simply has no preview. */ }
}

// Backups include the original bytes, not a preview or the path to IndexedDB.
export async function readForBackup(file) {
  if (isOwn(file)) return readOwn(file);
  const address = addressOf(file, where());
  if (!address) return null;
  const response = await fetch(address);
  return response.ok ? response.blob() : null;
}

// New keys protect the previous workspace and Undo, even if an imported copy
// uses the same keys as this browser. One transaction commits all files or none.
export async function restoreFiles(files) {
  if (!files.length) return;
  await inBrowser('readwrite', store => {
    let request;
    for (const { item, bytes } of files) {
      item.store = `own-${newId()}`;
      request = store.add({ bytes: bytes.buffer, at: Date.now() }, item.store);
    }
    return request;
  });
}
