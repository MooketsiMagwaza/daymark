import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrowserStore, storageKey } from '../src/scripts/data/browser-store.js';
import { fromFiles, markdownToNote, noteToMarkdown, planWrites, slug, toFiles } from '../src/scripts/data/format.js';
import { createSample } from '../src/scripts/data/seed.js';
import { cleanTags, connections, newKey, removeProject, removeRecord, repair, revert, tables, transact } from '../src/scripts/data/workspace.js';
import { today } from '../src/scripts/core.js';

const memory = (entries = {}) => { const map = new Map(Object.entries(entries)); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), map }; };
const entriesOf = files => [...files].map(([path, { text }]) => ({ path, text }));

test('the sample has work today and no broken references', () => {
  const db = createSample();
  assert.ok(db.tasks.filter(task => task.date === today).length >= 3);
  assert.ok(!db.projects.some(project => project.id === 'recovered'));
  const ids = new Set(tables.flatMap(table => db[table].map(item => item.id)));
  for (const task of db.tasks) for (const link of task.links) assert.ok(ids.has(link), link);
  for (const board of db.boards) for (const node of board.nodes) assert.ok(node.kind === 'text' || ids.has(node.ref), node.ref);
  for (const file of db.files) assert.ok(!file.parent || ids.has(file.parent), file.parent);
});
test('undo restores the change and leaves later work alone', () => {
  const db = createSample();
  const original = structuredClone(db);
  const changes = transact(db, () => removeProject(db, 'timer'));
  db.notes[0].title = 'Edited afterwards';
  revert(db, changes);
  assert.equal(db.notes[0].title, 'Edited afterwards');
  db.notes[0].title = original.notes[0].title;
  assert.deepEqual(db, original);
});
test('deleting a file clears its links, board cards, and contents', () => {
  const db = createSample();
  removeRecord(db, 'files', 'd-design');
  assert.ok(!db.files.some(file => file.id === 'f-wireframes'));
  assert.ok(!db.tasks.find(task => task.id === 'wire').links.includes('f-wireframes'));
  assert.ok(!db.boards[0].nodes.some(node => node.ref === 'f-wireframes'));
  assert.ok(!db.boards[0].edges.some(edge => edge.from === 'b3' || edge.to === 'b3'));
});
test('connections include links in both directions and board lines', () => {
  const db = createSample();
  assert.ok(connections(db, 'f-wireframes').some(({ item }) => item.id === 'wire'));
  assert.ok(connections(db, 'wire').some(({ item }) => item.id === 'deploy'));
});
test('damaged data is repaired and orphans are kept', () => {
  for (const raw of [null, 5, 'x', {}, { tasks: 7, notes: [null, { id: 3 }] }]) assert.equal(repair(raw).schema, 2);
  const db = repair({ projects: [{ id: 'a' }], tasks: [{ id: 't', project: 'gone', date: '2025-99-99', time: 'late', type: 'odd', duration: 'x' }], boards: [{ id: 'a', nodes: [{ id: 'n', kind: 'text' }], edges: [{ id: 'e', from: 'n', to: 'gone' }] }] });
  assert.deepEqual([db.tasks[0].project, db.tasks[0].date, db.tasks[0].time, db.tasks[0].type, db.tasks[0].duration, db.tasks[0].number], ['recovered', '', '09:00', 'task', 60, 1]);
  assert.equal(db.boards[0].edges.length, 0);
});
test('the browser store saves, survives damage, and brings over old work', () => {
  const storage = memory();
  const store = createBrowserStore(storage);
  const db = store.load();
  db.tasks[0].title = 'Changed';
  store.save(db);
  assert.equal(store.load().tasks[0].title, 'Changed');
  assert.ok(createBrowserStore(memory({ [storageKey]: '{broken' })).load().projects.length);
  const old = JSON.stringify({ tasks: [{ id: 'sync', title: 'Sample', type: 'meeting' }, { id: 'mine', title: 'My own', type: 'task', origin: 'tasks', project: 'Operations' }], suite: { notes: [], messages: [] } });
  const moved = createBrowserStore(memory({ 'daymark.demo.v1': old })).load();
  assert.ok(moved.tasks.some(task => task.title === 'My own'));
  assert.ok(!moved.tasks.some(task => task.title === 'Sample'));
});
test('a workspace written to files reads back the same', () => {
  const db = createSample();
  const files = toFiles(db);
  const { db: read, unreadable } = fromFiles(entriesOf(files));
  assert.deepEqual(unreadable, []);
  const ordered = value => Object.fromEntries(Object.entries(value).map(([name, list]) => [name, Array.isArray(list) ? [...list].sort((a, b) => a.id < b.id ? -1 : 1) : list]));
  assert.deepEqual(ordered(read), ordered(db));
  assert.equal(planWrites(files, toFiles(read)).length, 0);
});
test('notes written elsewhere are read without losing words', () => {
  const note = markdownToNote('# Shopping\n\nTwo lines\nin one paragraph\n\n## Later\n\n- [x] Bread\n* [ ] Milk\n- plain item\n\n```\n# not a heading\n```\n', 'p/notes/Shopping.md');
  assert.equal(note.title, 'Shopping');
  assert.deepEqual(note.blocks.map(block => block.type), ['text', 'heading', 'check', 'check', 'text', 'text']);
  assert.match(note.blocks.at(-1).text, /# not a heading/);
  const again = markdownToNote(noteToMarkdown(note), 'x.md');
  assert.deepEqual(again.blocks, note.blocks);
  assert.equal(markdownToNote('just words', 'p/notes/Loose page.md').title, 'Loose page');
});
test('an unreadable project file is reported, not replaced', () => {
  const { db, unreadable } = fromFiles([{ path: 'Broken/project.json', text: '{oops' }]);
  assert.deepEqual([db.projects.length, unreadable], [0, ['Broken/project.json']]);
});
test('renaming a note moves its file; only changed files are written', () => {
  const db = createSample();
  const before = toFiles(db);
  db.notes.find(note => note.id === 'n-build').title = 'Workshop log';
  const plan = planWrites(before, toFiles(db));
  assert.deepEqual(plan.map(step => [step.kind, step.path]), [['move', 'Darkroom timer/notes/Workshop log.md'], ['write', 'Darkroom timer/notes/Workshop log.md']]);
  removeRecord(db, 'notes', 'n-build');
  assert.deepEqual(planWrites(before, toFiles(db)).map(step => step.kind), ['trash']);
});
test('two notes can swap names without overwriting each other', () => {
  const db = repair({ projects: [{ id: 'a', name: 'P' }], notes: [{ id: '1', project: 'a', title: 'One' }, { id: '2', project: 'a', title: 'Two' }] });
  const before = toFiles(db);
  [db.notes[0].title, db.notes[1].title] = ['Two', 'One'];
  const disk = new Map([...before].map(([path, entry]) => [path, entry.text]));
  for (const step of planWrites(before, toFiles(db))) {
    if (step.kind === 'move') { assert.ok(!disk.has(step.path), step.path); disk.set(step.path, disk.get(step.from)); disk.delete(step.from); }
    if (step.kind === 'write') disk.set(step.path, step.text);
  }
  assert.match(disk.get('P/notes/Two.md'), /id: 1/);
  assert.match(disk.get('P/notes/One.md'), /id: 2/);
});
test('names are safe as files and stay distinct', () => {
  assert.equal(slug('../../etc/passwd'), 'etc passwd');
  assert.equal(slug('Año: “nuevo”?'), 'Año nuevo');
  assert.equal(slug('CON', 'project'), 'project CON');
  assert.equal(slug('...'), 'untitled');
  const db = repair({ projects: [{ id: 'a', name: 'Same' }, { id: 'b', name: 'same' }], notes: [{ id: '1', project: 'a', title: 'x' }, { id: '2', project: 'a', title: 'X' }] });
  assert.deepEqual([...toFiles(db).keys()].sort(), ['.daymark/settings.json', 'Same/notes/X 2.md', 'Same/notes/x.md', 'Same/project.json', 'same 2/project.json']);
});
test('tags and keys are tidied', () => {
  assert.deepEqual(cleanTags('#Print, layout  print'), ['print', 'layout']);
  assert.equal(newKey(createSample(), 'Paint shed'), 'PS2');
});
