import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { unzipSync, zipSync } from 'fflate';
import { createBrowserStore, storageKey } from '../src/scripts/data/browser-store.js';
import { makeBackup, readBackup, readCopy } from '../src/scripts/data/backup.js';
import { createDesktopStore } from '../src/scripts/data/desktop-store.js';
import { transact, revert } from '../src/scripts/data/workspace.js';
import { createSample } from '../src/scripts/data/seed.js';

const memory = (data = {}) => ({ getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; } });
test('only a pristine browser opens with the new-user sample', () => {
  const store = createBrowserStore(memory());
  const sample = store.load();
  assert.equal(store.fresh, true);
  store.save(sample);
  assert.equal(store.fresh, false);
  store.load();
  assert.equal(store.fresh, false);
  const old = createBrowserStore(memory({ 'daymark.demo.v1': '{}' }));
  old.load();
  assert.equal(old.fresh, false);
});

test('blocked, damaged or newer Solo storage cannot be overwritten by a fallback sample', () => {
  const blocked = createBrowserStore({ getItem() { throw new DOMException('Blocked', 'SecurityError'); } });
  assert.ok(blocked.load().projects.length);
  assert.equal(blocked.fresh, false);
  assert.match(blocked.issue, /blocked/);
  for (const text of ['{oops', 'null', '{"schema":9999,"projects":[]}']) {
    const storage = memory({ [storageKey]: text });
    const store = createBrowserStore(storage);
    const sample = store.load();
    assert.equal(store.fresh, false);
    assert.ok(store.issue);
    assert.throws(() => store.save(sample));
    assert.equal(storage.getItem(storageKey), text);
  }
});
test('two Solo tabs preserve unrelated changes and refuse to overwrite a conflicting field', () => {
  const storage = memory({ [storageKey]: JSON.stringify(createSample()) });
  const a = createBrowserStore(storage), b = createBrowserStore(storage);
  const left = a.load(), right = b.load();
  left.tasks[0].title = 'Edited elsewhere';
  right.tasks[0].priority = right.tasks[0].priority === 'high' ? 'normal' : 'high';
  a.save(left);
  b.save(right);
  assert.equal(right.tasks[0].title, left.tasks[0].title);
  assert.notEqual(right.tasks[0].priority, left.tasks[0].priority);
  right.tasks[0].title = 'Another edit';
  b.save(right);
  left.tasks[0].title = 'An unsaved edit';
  assert.throws(() => a.save(left), /Another tab/);
  assert.equal(left.tasks[0].title, 'An unsaved edit');
  assert.equal(b.load().tasks[0].title, 'Another edit');
});

const bytes = Uint8Array.of(0, 127, 255, 10);
const readBlob = async file => new Blob([file.id === 'attached' ? bytes : await readFile('public/samples/' + file.store.slice(7))]);
const fixture = () => {
  const db = createSample();
  db.files.push({ id: 'attached', project: 'zine', name: 'Draft.txt', store: 'own-original-file', kind: 'file', size: bytes.length });
  return readCopy(db);
};

test('a Solo ZIP opens as an ordinary desktop folder with all file paths resolved, and restores the exact browser copy', async () => {
  const db = fixture();
  const before = structuredClone(db);
  const backup = await makeBackup(db, readBlob);
  assert.deepEqual(db, before);
  const copy = await readBackup(backup);
  assert.deepEqual(copy.db, db);
  assert.equal(copy.files.length, 1);
  assert.deepEqual(copy.files[0].bytes, bytes);
  const entries = unzipSync(new Uint8Array(await backup.arrayBuffer()));
  const asText = Object.entries(entries).filter(([path]) => !path.includes('/files/')).map(([path, content]) => ({ path, text: new TextDecoder().decode(content) }));
  for (const root of ['/home/example/Daymark', 'D:\\Daymark']) {
    const desktop = createDesktopStore(async () => asText, { root });
    const { db: read, unreadable } = await desktop.load();
    assert.deepEqual(unreadable, []);
    assert.equal(read.files.length, db.files.length);
    for (const file of read.files.filter(item => item.mode === 'kept')) {
      assert.ok(file.path.startsWith(root));
      const path = file.path.slice(root.length + 1).replaceAll('\\', '/');
      const original = await readBlob(db.files.find(item => item.id === file.id));
      assert.deepEqual(entries[path], new Uint8Array(await original.arrayBuffer()));
    }
    assert.equal(read.files.filter(item => item.mode === 'kept').length, db.files.filter(item => item.store).length);
  }
});
test('invalid JSON, missing files and damaged ZIP attachments fail before any restore', async () => {
  assert.throws(() => readCopy({ projects: [] }));
  assert.throws(() => readCopy({ ...createSample(), schema: 999 }), /newer/);
  await assert.rejects(makeBackup(fixture(), async () => null), /Could not include/);
  const backup = await makeBackup(fixture(), readBlob);
  const entries = unzipSync(new Uint8Array(await backup.arrayBuffer()));
  const path = Object.keys(entries).find(path => path.endsWith('Draft.txt'));
  entries[path][0] ^= 1;
  await assert.rejects(readBackup(new Blob([zipSync(entries, { level: 0 })])), /damaged/);
  delete entries[path];
  await assert.rejects(readBackup(new Blob([zipSync(entries, { level: 0 })])), /damaged/);
});

test('Undo after importing retains unchanged calendars and a circular folder cannot replace the workspace', () => {
  const db = fixture();
  db.calendars.push({ id: 'family', name: 'Family', events: [] });
  const before = structuredClone(db);
  const edits = transact(db, next => {
    next.calendars = structuredClone(next.calendars);
    next.settings = Object.fromEntries(Object.entries(next.settings).reverse());
    next.projects[0].name = 'Different';
  });
  revert(db, edits);
  assert.deepEqual(db, before);
  db.files[0].parent = db.files[0].id;
  assert.throws(() => readCopy(db), /damaged/);
});

test('appearance preferences cannot import workspace data or turn a sample into saved work', () => {
  const storage = memory({ 'daymark.appearance': JSON.stringify({ theme: 'light', palette: 'orchid', name: 'Override', accentPointer: 'off' }) });
  const store = createBrowserStore(storage);
  const first = store.load();
  assert.equal(first.settings.theme, 'light');
  assert.notEqual(first.settings.name, 'Override');
  assert.equal(first.settings.accentPointer, false);
  assert.equal(store.saveAppearance('name', first.settings), false);
  assert.equal(store.saveAppearance('accentPointer', { ...first.settings, accentPointer: true }), true);
  assert.equal(storage.getItem(storageKey), null);
  const next = store.load();
  assert.equal(store.fresh, true);
  assert.equal(next.settings.accentPointer, true);
  next.settings.theme = 'dark';
  store.save(next);
  assert.equal(store.load().settings.theme, 'dark');
  assert.equal(store.saveAppearance('theme', first.settings), false);
});
