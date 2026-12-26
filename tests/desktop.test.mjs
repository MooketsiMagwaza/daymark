import test from 'node:test';
import assert from 'node:assert/strict';
import { createDesktopStore } from '../src/scripts/data/desktop-store.js';
import { createSample } from '../src/scripts/data/seed.js';
import { find } from '../src/scripts/data/workspace.js';

// Stands in for src-tauri/src/workspace.rs, which has its own tests.
function shell(files = {}) {
  const disk = new Map(Object.entries(files));
  const kept = [];
  let broken = false;
  const invoke = async (command, { operations = [] } = {}) => {
    if (broken) throw 'disk full';
    if (command === 'read_workspace') return [...disk].map(([path, text]) => ({ path, text }));
    for (const step of operations) {
      if (step.kind === 'trash') { kept.push(disk.get(step.path)); disk.delete(step.path); }
      if (step.kind === 'move') { disk.set(step.path, disk.get(step.from)); disk.delete(step.from); }
      if (step.kind === 'write') { if (disk.has(step.path) && disk.get(step.path) !== step.was) kept.push(disk.get(step.path)); disk.set(step.path, step.text); }
    }
    return null;
  };
  return { disk, kept, invoke, fail: value => { broken = value; } };
}
const note = 'Darkroom timer/notes/Build notes.md';
async function opened() {
  const os = shell();
  const store = createDesktopStore(os.invoke, { delay: 1 });
  await store.load();
  store.save(createSample());
  await store.flush();
  return { os, store };
}

test('an empty folder opens empty and a saved one reads back', async () => {
  const os = shell();
  assert.equal((await createDesktopStore(os.invoke).load()).db.projects.length, 0);
  const { os: full } = await opened();
  assert.ok(full.disk.has('Portfolio site/board.canvas'));
  const { db } = await createDesktopStore(full.invoke).load();
  assert.deepEqual([db.projects.length, db.tasks.length, db.notes.length], [3, createSample().tasks.length, 4]);
});
test('an edit made in another app is picked up', async () => {
  const { os, store } = await opened();
  assert.equal(await store.refresh(), null);
  os.disk.set(note, os.disk.get(note).replace('Order spares.', 'Ordered.'));
  const { db } = await store.refresh();
  assert.match(JSON.stringify(find(db, 'notes', 'n-build')), /Ordered\./);
});
test('a note changed in both places keeps the other version', async () => {
  const { os, store } = await opened();
  const { db } = await createDesktopStore(os.invoke).load();
  os.disk.set(note, 'written elsewhere');
  find(db, 'notes', 'n-build').title = 'Build notes';
  find(db, 'notes', 'n-build').blocks[1].text = 'written here';
  store.save(db);
  await store.flush();
  assert.match(os.disk.get(note), /written here/);
  assert.deepEqual(os.kept, ['written elsewhere']);
});
test('renaming loses nothing and raises no false conflict', async () => {
  const { os, store } = await opened();
  const { db } = await createDesktopStore(os.invoke).load();
  find(db, 'notes', 'n-build').title = 'Workshop';
  store.save(db);
  await store.flush();
  assert.ok(!os.disk.has(note) && os.disk.has('Darkroom timer/notes/Workshop.md'));
  assert.deepEqual(os.kept, []);
});
test('a failed save is reported and retried with the next change', async () => {
  const { os, store: first } = await opened();
  await first.flush();
  const problems = [];
  const store = createDesktopStore(os.invoke, { onProblem: message => problems.push(message), delay: 1 });
  const { db } = await store.load();
  db.tasks[0].title = 'Changed';
  os.fail(true);
  store.save(db);
  await store.flush();
  assert.match(problems[0], /disk full/);
  os.fail(false);
  store.save(db);
  await store.flush();
  assert.match([...os.disk.values()].join(), /Changed/);
});
test('a project whose file cannot be read is never overwritten', async () => {
  const os = shell({ 'Shed/project.json': '{oops' });
  const store = createDesktopStore(os.invoke, { delay: 1 });
  const { db, unreadable } = await store.load();
  assert.deepEqual(unreadable, ['Shed/project.json']);
  db.projects.push({ id: 'new', name: 'Shed', key: 'SH', tone: 'mint', art: '', summary: '', target: '', archived: false, dir: '' });
  store.save(db);
  await store.flush();
  assert.equal(os.disk.get('Shed/project.json'), '{oops');
  assert.ok(os.disk.has('Shed 2/project.json'));
});
