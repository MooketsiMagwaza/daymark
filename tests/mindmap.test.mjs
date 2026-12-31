import test from 'node:test';
import assert from 'node:assert/strict';
import { cut, insert, layout, markdownToMindmap, mindmapToMarkdown, moveTo, shift, spotFor, tidy } from '../src/scripts/data/mindmap.js';
import { createSample } from '../src/scripts/data/seed.js';
import { fromFiles, planWrites, toFiles } from '../src/scripts/data/format.js';
import { mergeWorkspace, removeRecord, repair } from '../src/scripts/data/workspace.js';

const make = lines => { const map = { id: 'm', title: 'Idea', items: [] }; map.items = tidy(lines.map(([id, depth, left]) => ({ id, depth, text: id, ref: '', ...(left ? { left: true } : {}) }))); return map; };
const outline = map => map.items.map(item => `${item.left ? '<' : ''}${item.depth}${item.id}`).join(' ');

test('mind map: new branches go under or beside, and the sides fill evenly', () => {
  const map = make([]);
  for (const id of ['a', 'b', 'c', 'd']) insert(map, spotFor(map, ''), { id });
  assert.equal(outline(map), '1a 1c <1b <1d');
  insert(map, spotFor(map, 'a'), { id: 'a1' });
  insert(map, spotFor(map, 'a1', true), { id: 'a2' });
  insert(map, spotFor(map, 'b', true), { id: 'e' });
  assert.equal(outline(map), '1a 2a1 2a2 1c <1b <1e <1d');
  assert.equal(new Set(map.items.filter(item => item.depth === 1).map(item => item.tone)).size, 5);
});
test('mind map: a branch moves with everything on it, and never into itself', () => {
  const map = make([['a', 1], ['b', 2], ['c', 3], ['d', 1], ['e', 1, true]]);
  assert.equal(moveTo(map, 'a', 'c'), false);
  assert.equal(moveTo(map, 'b', 'e'), true);
  assert.equal(outline(map), '1a 1d <1e 2b 3c');
  assert.equal(moveTo(map, 'e', 'a'), true);
  assert.equal(outline(map), '1a 2e 3b 4c 1d');
  assert.equal(shift(map, 'b', 'out'), true);
  assert.equal(outline(map), '1a 2e 2b 3c 1d');
  assert.equal(shift(map, 'b', 'up'), true);
  assert.equal(outline(map), '1a 2b 3c 2e 1d');
  assert.equal(shift(map, 'd', 'in'), true);
  assert.equal(shift(map, 'a', 'down'), false);
  cut(map, 'b');
  assert.equal(outline(map), '1a 2e 2d');
});
test('mind map: branches never overlap, and a large map is laid out quickly', () => {
  const words = ['Short', 'A somewhat longer idea that needs two lines', 'Unbreakableunbreakableunbreakableunbreakable', ''];
  const map = { id: 'm', title: 'Everything', items: tidy(Array.from({ length: 300 }, (_, index) => ({ id: `i${index}`, depth: index % 7 % 4 + 1, text: words[index % 4], ref: '', ...(index % 14 > 6 ? { left: true } : {}) }))) };
  const start = performance.now();
  const { nodes, width, height } = layout(map);
  assert.ok(performance.now() - start < 50);
  assert.equal(nodes.length, 301);
  for (const [index, one] of nodes.entries()) {
    assert.ok(one.x >= 0 && one.y >= 0 && one.x + one.w <= width && one.y + one.h <= height);
    for (const other of nodes.slice(index + 1)) assert.ok(one.x + one.w <= other.x || other.x + other.w <= one.x || one.y + one.h <= other.y || other.y + other.h <= one.y, `${one.id} covers ${other.id}`);
  }
  assert.ok(layout(map, { [map.items[0].id]: true }).nodes.length < 301);
});
test('mind map: written as a Markdown list and read back the same', () => {
  const { mindmaps: [map] } = createSample();
  const text = mindmapToMarkdown(map);
  assert.match(text, /# Spring issue\n\n- Pages\n {2}- Cover, in one color \[task:cover\]/);
  assert.match(text, /\n---\n\n- Who gets one/);
  const back = markdownToMindmap(text, 'Zine/mindmaps/Spring issue.md');
  const bare = ({ items }) => items.map(({ id, ...item }) => ({ ref: '', ...item }));
  assert.deepEqual(bare(back), bare(map));
  assert.equal(mindmapToMarkdown(back), text);
  const odd = { id: 'x', title: 'T', items: tidy([{ id: 'a', depth: 1, text: 'See [task:1]', ref: '' }]) };
  assert.deepEqual([markdownToMindmap(mindmapToMarkdown(odd), 'x.md').items[0].text, markdownToMindmap(mindmapToMarkdown(odd), 'x.md').items[0].ref], ['See [task:1]', '']);
});
test('mind map: lists from other editors are read, and no line is lost', () => {
  const map = markdownToMindmap('# Trip\nLoose words\n\n* Pack\n\t* Boots\n\t\t1. Laces\n* Route\n## Later\n', 'Trip.md');
  assert.deepEqual(map.items.map(item => [item.depth, item.text]), [[1, 'Loose words'], [1, 'Pack'], [2, 'Boots'], [3, 'Laces'], [1, 'Route'], [1, 'Later']]);
});
test('mind map: saved in the project folder, renamed in place, and kept whole', () => {
  const db = createSample();
  const files = toFiles(db);
  const path = [...files.keys()].find(name => name.includes('/mindmaps/'));
  assert.match(path, /\/mindmaps\/Spring issue\.md$/);
  const { db: read } = fromFiles([...files].map(([name, { text }]) => ({ path: name, text })));
  assert.equal(read.mindmaps[0].project, 'zine');
  assert.equal([...toFiles(read)].find(([name]) => name === path)[1].text, files.get(path).text);
  db.mindmaps[0].title = 'Summer issue';
  assert.deepEqual(planWrites(files, toFiles(db)).map(step => step.kind), ['move', 'write']);
});
test('mind map: a deleted task leaves the words, and copies bring maps along', () => {
  const db = createSample();
  removeRecord(db, 'tasks', 'cover');
  assert.deepEqual([db.mindmaps[0].items[1].text, db.mindmaps[0].items[1].ref], ['Cover, in one color', '']);
  const empty = repair({});
  mergeWorkspace(empty, createSample());
  assert.equal(empty.mindmaps.length, 1);
  assert.equal(repair({ mindmaps: [{ id: 'q', project: 'gone', title: 'Lost', items: [{ id: 'a', depth: 9, text: 'x' }, null] }] }).mindmaps[0].project, 'recovered');
});

test('pencil strokes survive Markdown and malformed points cannot become SVG', () => {
  const map = make([['paper',1]]);
  map.ink = [{ id: 'draw-1', points: [0, 5, 250, 350, 1000, 900] }];
  const saved = mindmapToMarkdown(map);
  assert.deepEqual(markdownToMindmap(saved, 'notes.md').ink, map.ink);
  assert.deepEqual(markdownToMindmap(saved.replace('250', '"bad"'), 'notes.md').ink, []);
  assert.equal(markdownToMindmap(saved.replace('ink: [', 'ink: !'), 'notes.md').items[0].text, 'paper');
});
