import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSample } from '../src/scripts/data/seed.js';
import { apply, diff } from '../src/scripts/data/patch.js';
import { cleanRecord, revert, transact } from '../src/scripts/data/workspace.js';

test('a patch holds only what changed, and applying it gives the new version', () => {
  const before = { id: 'a', title: 'One', url: 'x', tags: ['a'], done: false };
  const after = { id: 'a', title: 'Two', tags: ['a', 'b'], done: false };
  const patch = diff(before, after);
  assert.deepEqual(patch, { set: { title: 'Two', tags: ['a', 'b'] }, unset: ['url'] });
  assert.deepEqual(apply(before, patch), after);
  assert.equal(diff(after, structuredClone(after)), null);
});
test('two people change different fields of one task, in either order', () => {
  const task = { id: 'a', title: 'One', time: '09:00' };
  const title = diff(task, { ...task, title: 'Two' });
  const time = diff(task, { ...task, time: '10:00' });
  assert.deepEqual(apply(apply(task, title), time), { id: 'a', title: 'Two', time: '10:00' });
  assert.deepEqual(apply(apply(task, time), title), { id: 'a', title: 'Two', time: '10:00' });
});
test('two people move, add, and remove different cards on one board', () => {
  const card = (id, x) => ({ id, x, y: 0 });
  const board = { id: 'b', nodes: [card('1', 0), card('2', 0), card('3', 0)] };
  const moved = diff(board, { ...board, nodes: [card('1', 50), card('2', 0), card('3', 0)] });
  const added = diff(board, { ...board, nodes: [card('1', 0), card('3', 0), card('4', 9)] });
  for (const [first, second] of [[moved, added], [added, moved]]) assert.deepEqual(apply(apply(board, first), second).nodes, [card('1', 50), card('3', 0), card('4', 9)]);
});
test('a branch added by one person stays under its parent when another reorders', () => {
  const map = { id: 'm', items: ['a', 'b', 'c'].map(id => ({ id, depth: 1 })) };
  const swapped = diff(map, { ...map, items: [map.items[2], map.items[0], map.items[1]] });
  const child = diff(map, { ...map, items: [map.items[0], { id: 'a1', depth: 2 }, map.items[1], map.items[2]] });
  assert.deepEqual(apply(apply(map, child), swapped).items.map(item => item.id), ['c', 'a', 'a1', 'b']);
});
test('a card someone removed does not come back when another person moves it', () => {
  const board = { id: 'b', nodes: [{ id: '1', x: 0 }, { id: '2', x: 0 }] };
  const moved = diff(board, { ...board, nodes: [{ id: '1', x: 5 }, { id: '2', x: 0 }] });
  assert.deepEqual(apply({ id: 'b', nodes: [{ id: '2', x: 0 }] }, moved).nodes, [{ id: '2', x: 0 }]);
});
test('a patch cannot reach the prototype', () => {
  const next = apply({ id: 'a' }, JSON.parse('{"set":{"__proto__":{"admin":true},"title":"x"}}'));
  assert.equal(next.admin, undefined);
  assert.equal(next.title, 'x');
});
test('undo puts back only the fields it changed', () => {
  const db = createSample();
  const id = db.tasks[0].id;
  const { time } = db.tasks[0];
  const changes = transact(db, () => { db.tasks[0].time = '18:00'; });
  db.tasks[0] = { ...db.tasks[0], title: 'Written by someone else' };
  revert(db, changes);
  const task = db.tasks.find(item => item.id === id);
  assert.deepEqual([task.time, task.title], [time, 'Written by someone else']);
});
test('an address that would run code is dropped', () => {
  assert.equal(cleanRecord('tasks', { id: 'a', url: 'javascript:alert(1)' }).url, '');
  assert.equal(cleanRecord('files', { id: 'a', url: 'https://example.com' }).url, 'https://example.com');
});
