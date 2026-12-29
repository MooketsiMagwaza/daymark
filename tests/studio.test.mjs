import test from 'node:test';
import assert from 'node:assert/strict';
import { blocksToMarkdown, branchEnd, cleanBlocks, foldedIds, markdownToBlocks, numberAt } from '../src/scripts/data/blocks.js';
import { createSample } from '../src/scripts/data/seed.js';
import { connections, removeRecord } from '../src/scripts/data/workspace.js';
import { boundsOf, linePoints, relinkAll, touches } from '../src/scripts/studio/geometry.js';
import { align, cleanDesign, cleanItem, copies, distribute, makePiece, pieces, remove, reorder, shift, tidy } from '../src/scripts/studio/model.js';
import { drawAll, wrapText } from '../src/scripts/studio/render.js';
import { buildPdf } from '../src/scripts/studio/export.js';
import { graphOf } from '../src/scripts/map.js';

const ids = () => { let count = 0; return () => `new${count += 1}`; };
const box = (id, x, y, more = {}) => cleanItem({ id, kind: 'shape', x, y, w: 100, h: 50, ...more });
const at = (items, id) => items.find(item => item.id === id);

test('nothing that is not a colour, a picture, or a record gets onto a canvas', () => {
  assert.equal(box('a', 0, 0, { fill: 'red"/><script>' }).fill, 'lilac');
  assert.equal(box('a', 0, 0, { fill: '\u0023ffcc00' }).fill, '\u0023ffcc00');
  assert.ok(!cleanItem({ id: 'p', kind: 'image', src: 'https://example.com/a.png' }));
  assert.equal(cleanItem({ id: 'r', kind: 'record', ref: 'person:x' }), null);
  assert.equal(cleanItem({ id: 's', kind: 'stroke', pts: [1, 2] }), null);
  assert.equal(cleanItem({ id: 'x', kind: 'bomb' }), null);
  assert.deepEqual(cleanDesign({ id: 'd', items: [box('a', 0, 0), box('a', 9, 9), null] }).items.length, 1);
  assert.ok(!drawAll([box('a', 0, 0, { text: '<img src=x onerror=alert(1)>', name: '"><b>' })], { db: createSample() }).includes('<img'));
});
test('a connector follows its boxes and lets go of one that is gone', () => {
  const items = relinkAll([box('a', 0, 0), box('b', 300, 0), cleanItem({ id: 'l', kind: 'line', from: 'a', to: 'b' })]);
  const start = at(items, 'l');
  assert.ok(start.x1 >= 100 && start.x2 <= 300 && start.y1 === 25);
  const after = shift(items, new Set(['b']), 0, 400);
  assert.ok(at(after, 'l').y2 > 300);
  assert.equal(at(remove(after, new Set(['b'])), 'l').to, '');
  assert.equal(linePoints({ x1: 0, y1: 0, x2: 100, y2: 60, route: 'elbow' }).length, 8);
});
test('lining up, spacing, and tidying keep groups whole', () => {
  const list = [box('a', 0, 0), box('b', 130, 40), box('c', 500, 90)];
  const all = new Set(['a', 'b', 'c']);
  assert.deepEqual(align(list, all, 'top').map(item => item.y), [0, 0, 0]);
  const spread = distribute(list, all, 'x').map(item => item.x);
  assert.equal(spread[1] - spread[0], spread[2] - spread[1]);
  assert.deepEqual(tidy(list, all, 'row', 20).map(item => item.x), [0, 120, 240]);
  const grouped = [box('a', 0, 0, { group: 'g' }), box('b', 0, 80, { group: 'g' }), box('c', 300, 200)];
  const moved = align(grouped, all, 'bottom');
  assert.equal(at(moved, 'b').y - at(moved, 'a').y, 80);
});
test('a frame carries what lies on it, and a locked thing stays', () => {
  const items = [cleanItem({ id: 'f', kind: 'frame', x: 0, y: 0, w: 400, h: 400 }), box('a', 20, 20), box('b', 600, 20), box('c', 40, 200, { locked: true })];
  const after = shift(items, new Set(['f']), 50, 0);
  assert.deepEqual(['a', 'b', 'c'].map(id => at(after, id).x), [70, 600, 40]);
  assert.equal(at(remove(items, new Set(['c'])), 'c').id, 'c');
});
test('order, copies, and hits', () => {
  const list = [box('a', 0, 0), box('b', 0, 0), cleanItem({ id: 'l', kind: 'line', from: 'a', to: 'b' })];
  assert.deepEqual(reorder(list, new Set(['a']), 'forward').map(item => item.id), ['b', 'a', 'l']);
  assert.deepEqual(reorder(list, new Set(['l']), 'back').map(item => item.id), ['l', 'a', 'b']);
  const twice = copies(list, ids());
  assert.deepEqual([twice[2].from, twice[2].to], [twice[0].id, twice[1].id]);
  assert.ok(touches(box('a', 0, 0), 50, 25) && !touches(box('a', 0, 0), 200, 25));
  assert.ok(boundsOf(box('a', 0, 0, { rotate: 90 })).h > 90);
});
test('every ready-made piece is drawn', () => {
  for (const key of Object.keys(pieces)) {
    const items = makePiece(key, ids(), 500, 500);
    assert.equal(items.length, pieces[key].items.length, key);
    assert.ok(drawAll(items, { db: createSample() }).length > 80, key);
  }
});
test('long words break, and a PDF points at its own parts', () => {
  assert.ok(wrapText('Antidisestablishmentarianism and more', 60, 16).length > 2);
  const text = Buffer.from(buildPdf([{ jpeg: new Uint8Array([255, 216, 255]), px: [10, 8], pt: [100, 80] }])).toString('latin1');
  assert.ok(text.startsWith('%PDF'));
  const xref = Number(text.match(/startxref\s+(\d+)/)[1]);
  assert.equal(text.slice(xref, xref + 4), 'xref');
});

test('a page is the same after a round trip through Markdown', () => {
  const blocks = cleanBlocks([
    { type: 'heading', level: 1, text: 'Trip' }, { type: 'text', text: 'Two lines\nof one thought, see [[Build notes]]' }, { type: 'check', text: 'Pack', done: true }, { type: 'check', text: 'Leave', indent: 1 },
    { type: 'number', text: 'First' }, { type: 'number', text: 'Second' }, { type: 'toggle', text: 'More', closed: true }, { type: 'bullet', text: 'Hidden', indent: 1 }, { type: 'quote', text: 'So\nit goes' },
    { type: 'callout', tone: 'mint', text: 'Mind the gap' }, { type: 'code', text: 'a = 1\n\n# not a heading' }, { type: 'divider', text: '' }, { type: 'embed', ref: 'task:wire', text: '' },
  ]);
  const plain = list => list.map(({ id, ...block }) => block);
  assert.deepEqual(plain(cleanBlocks(markdownToBlocks(blocksToMarkdown(blocks)))), plain(blocks));
});
test('indents make branches, folds, and numbers', () => {
  const list = cleanBlocks([{ type: 'toggle', text: 'a', closed: true }, { type: 'number', text: 'b', indent: 1 }, { type: 'number', text: 'c', indent: 1 }, { type: 'number', text: 'd' }]);
  assert.equal(branchEnd(list, 0), 3);
  assert.deepEqual([...foldedIds(list)], [list[1].id, list[2].id]);
  assert.deepEqual([1, 2, 3].map(index => numberAt(list, index)), [1, 2, 1]);
});
test('links between pages and canvases go both ways, and show on the map', () => {
  const db = createSample();
  const found = id => connections(db, id).map(({ item }) => item.id);
  assert.ok(found('n-brief').includes('n-case') && found('n-case').includes('n-brief'));
  assert.ok(found('c-home').includes('n-brief'));
  assert.ok(graphOf(db).edges.some(edge => [edge.from, edge.to].sort().join() === 'n-brief,n-case'));
  removeRecord(db, 'files', 'd-hardware');
  assert.equal(db.notes.find(note => note.id === 'n-build').folder, '');
});
