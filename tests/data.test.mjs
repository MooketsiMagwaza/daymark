import { fileFacts } from '../src/scripts/records.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrowserStore, storageKey } from '../src/scripts/data/browser-store.js';
import { fromFiles, markdownToNote, noteToMarkdown, planWrites, slug, toFiles } from '../src/scripts/data/format.js';
import { createSample } from '../src/scripts/data/seed.js';
import { readCalendar } from '../src/scripts/data/calendar.js';
import { continueList, formatted, plain } from '../src/scripts/markdown.js';
import { cleanTags, closeProject, connections, emptyWorkspace, mergeWorkspace, reopenProject, newKey, nextDate, removeProject, removeRecord, repair, revert, tables, transact } from '../src/scripts/data/workspace.js';
import { today } from '../src/scripts/core.js';

const memory = (entries = {}) => { const map = new Map(Object.entries(entries)); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), map }; };
const entriesOf = files => [...files].map(([path, { text }]) => ({ path, text }));

test('the sample has work today and no broken references', () => {
  const db = createSample();
  assert.ok(db.tasks.filter(task => task.date === today).length >= 3);
  assert.ok(!db.projects.some(project => project.id === 'recovered'));
  const ids = new Set(tables.flatMap(table => db[table].map(item => item.id)));
  for (const task of db.tasks) for (const link of task.links) assert.ok(ids.has(link), link);
  for (const board of db.boards) for (const node of board.nodes) assert.ok(['text', 'group'].includes(node.kind) || ids.has(node.ref), node.ref);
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
  assert.deepEqual(note.blocks.map(block => block.type), ['text', 'heading', 'check', 'check', 'bullet', 'code']);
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
test('repeats land on the right days', () => {
  const next = (date, repeat, from = date, repeatDay = 0) => nextDate({ date, repeat, repeatDay }, from);
  assert.equal(next('2026-12-31', 'daily'), '2027-01-01');
  assert.equal(next('2026-12-25', 'weekdays'), '2026-12-28');
  assert.equal(next('2026-12-26', 'fortnightly'), '2027-01-09');
  assert.equal(next('2027-01-31', 'monthly'), '2027-02-28');
  assert.equal(next('2027-02-28', 'monthly', '2027-02-28', 31), '2027-03-31');
  assert.equal(next('2027-12-31', 'monthly'), '2028-01-31');
  assert.equal(next('2026-11-02', 'weekly', '2026-12-26'), '2026-12-28', 'a late one does not pile up');
  assert.equal(next('', 'daily'), '');
});
test('a board from another app keeps what Daymark does not use', () => {
  const canvas = { nodes: [
    { id: 'g', type: 'group', x: -200, y: -100, width: 600, height: 400, label: 'Ideas', background: 'bg.png', color: '4' },
    { id: 't', type: 'text', x: -180, y: -80, width: 300, height: 220, text: '# Long', color: '#ff0000' },
    { id: 'f', type: 'file', x: 10, y: 0, width: 208, height: 96, file: 'elsewhere/pic.png', subpath: '#top' },
    { id: 'l', type: 'link', x: 10, y: 120, width: 300, height: 100, url: 'https://example.com' },
    { id: 'odd' }, null,
  ], edges: [{ id: 'e', fromNode: 't', toNode: 'l', fromSide: 'right', toSide: 'left', label: 'because', color: '2' }] };
  const entries = [{ path: 'P/project.json', text: '{"id":"p","name":"P"}' }, { path: 'P/board.canvas', text: JSON.stringify(canvas) }];
  const { db } = fromFiles(entries);
  const out = JSON.parse(toFiles(db).get('P/board.canvas').text);
  const without = ({ daymark, ...node }) => node;
  assert.deepEqual(without(out.nodes[0]), { ...canvas.nodes[0], x: 32, y: 32 });
  assert.deepEqual(without(out.nodes[1]), { ...canvas.nodes[1], x: 52, y: 52 });
  assert.deepEqual(without(out.nodes[2]), { ...canvas.nodes[2], x: 242, y: 132 });
  assert.deepEqual(without(out.nodes[3]), { ...canvas.nodes[3], x: 242, y: 252 });
  assert.deepEqual(out.edges, canvas.edges);
  const again = fromFiles([entries[0], { path: 'P/board.canvas', text: JSON.stringify(out) }]).db;
  assert.equal(toFiles(again).get('P/board.canvas').text, `${JSON.stringify(out, null, 2)}\n`, 'saving twice changes nothing');
});
test('formatting is shown safely and plain text is left alone', () => {
  assert.equal(formatted('Just words, 3 * 4 * 5, snake_case_name'), '');
  assert.equal(formatted('**a** *b* _c_ `d*e*`'), '<div><strong>a</strong> <em>b</em> <em>c</em> <code>d*e*</code></div>');
  assert.equal(formatted('- one\n- **two**\n3. three'), '<ul><li>one</li><li><strong>two</strong></li></ul><ol start="3"><li>three</li></ol>');
  for (const attack of ['[x](javascript:alert(1))', '**<img src=x onerror=alert(1)>**', '[<script>](https://a.b/"onclick=1)', '`<b>`']) assert.doesNotMatch(formatted(attack), /<(?:img|script|b)>|<img|href="java|"onclick/);
  assert.match(formatted('see https://example.com/a_b_c.'), /href="https:\/\/example.com\/a_b_c"[^>]*>https:\/\/example.com\/a_b_c<\/a>\./);
  assert.equal(plain('**Order** [spares](a.b)\n- `x`'), 'Order spares\nx');
  assert.deepEqual(continueList('9. a', 4), { insert: '\n10. ' });
  assert.equal(continueList('words', 5), null);
});
test('calendars: repeats, exceptions, zones, and whole days', async () => {
  const wrap = body => `BEGIN:VCALENDAR\nX-WR-CALNAME:Test\n${body}\nEND:VCALENDAR`;
  const event = lines => `BEGIN:VEVENT\n${lines}\nEND:VEVENT`;
  const read = async body => (await readCalendar(wrap(body), { from: '2026-10-01', to: '2026-12-31' })).events;
  const weekly = await read([event('UID:1\nSUMMARY:Class\nDTSTART:20260106T100000\nDTEND:20260106T113000\nRRULE:FREQ=WEEKLY;BYDAY=TU;UNTIL=20261020T235959\nEXDATE:20261006T100000'), event('UID:1\nRECURRENCE-ID:20261013T100000\nSUMMARY:Class moved\nDTSTART:20261014T140000\nDTEND:20261014T150000')].join('\n'));
  assert.deepEqual(weekly.map(({ title, date, time, duration }) => [title, date, time, duration]), [['Class moved', '2026-10-14', '14:00', 60], ['Class', '2026-10-20', '10:00', 90]]);
  const days = await read(event('UID:2\nSUMMARY:Trip\nDTSTART;VALUE=DATE:20261030\nDTEND;VALUE=DATE:20261102'));
  assert.deepEqual(days.map(item => [item.date, item.time]), [['2026-10-30', ''], ['2026-10-31', ''], ['2026-11-01', '']]);
  const [zoned] = await read(event('UID:3\nSUMMARY:Call\nDTSTART;TZID=America/New_York:20261201T090000\nDURATION:PT45M'));
  const expected = new Date('2026-12-01T14:00:00Z');
  assert.deepEqual([zoned.time, zoned.duration], [`${String(expected.getHours()).padStart(2, '0')}:${String(expected.getMinutes()).padStart(2, '0')}`, 45]);
  const night = await read(event('UID:4\nSUMMARY:Night\nDTSTART:20261205T220000\nDTEND:20261206T013000'));
  assert.deepEqual(night.map(item => [item.date, item.time, item.duration]), [['2026-12-05', '22:00', 120], ['2026-12-06', '00:00', 90]]);
  assert.equal((await read(event('UID:5\nSUMMARY:Off\nSTATUS:CANCELLED\nDTSTART:20261201T100000'))).length, 0);
  await assert.rejects(readCalendar('hello'));
});
test('tags and keys are tidied', () => {
  assert.deepEqual(cleanTags('#Print, layout  print'), ['print', 'layout']);
  assert.equal(newKey(createSample(), 'Paint shed'), 'PS2');
});

test('a file changed this evening shows today, not tomorrow', () => {
  const zone = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  try {
    assert.equal(fileFacts({ kind: 'file', size: 27, modified: '2026-12-27T05:24:00Z' }), '27 bytes · Dec 26');
  } finally {
    if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  }
});

test('a finished project keeps its date on disk, and reopening clears it', () => {
  const db = createSample();
  closeProject(db, 'timer', '2026-03-01');
  const back = fromFiles(entriesOf(toFiles(db))).db;
  const project = back.projects.find(item => item.id === 'timer');
  assert.deepEqual([project.archived, project.finishedOn], [true, '2026-03-01']);
  reopenProject(back, 'timer');
  assert.deepEqual([project.archived, project.finishedOn], [false, '']);
});
test('bringing in a copy adds its projects once and leaves the rest alone', () => {
  const db = emptyWorkspace();
  db.projects.push({ ...createSample().projects[0], id: 'mine', name: 'Mine' });
  const copy = createSample();
  assert.equal(mergeWorkspace(db, copy), 3);
  assert.equal(mergeWorkspace(db, copy), 0);
  assert.deepEqual([db.projects.length, db.tasks.length, db.notes.length, db.boards.length], [4, copy.tasks.length, copy.notes.length, copy.boards.length]);
  assert.equal(new Set(db.projects.map(project => project.key)).size, 4);
});
