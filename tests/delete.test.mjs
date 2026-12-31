import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSample } from '../src/scripts/data/seed.js';
import { find, folderContents, removeProject, removeRecord, revert, transact } from '../src/scripts/data/workspace.js';

test('folder confirmation and removal stop at cyclic and cross-project parent links', () => {
  const db = createSample();
  const folder = find(db, 'files', 'd-design');
  folder.parent = 'd-images';
  find(db, 'files', 'd-images').parent = folder.id;
  find(db, 'files', 'd-hardware').parent = folder.id;
  const before = structuredClone(db);
  const ids = folderContents(db, folder);
  assert.ok(ids.has('d-images'));
  assert.ok(!ids.has('d-hardware'));
  const changes = transact(db, next => removeRecord(next, 'files', folder.id));
  assert.equal(db.files.length, before.files.length - ids.size);
  assert.equal(find(db, 'files', 'd-hardware').parent, '');
  assert.equal(find(db, 'files', 'f-schematic').parent, 'd-hardware');
  revert(db, changes);
  assert.deepEqual(db, before);
});

test('project deletion detaches outside references and a single Undo restores them', () => {
  const db = createSample();
  const timer = find(db, 'boards', 'timer');
  timer.nodes.push({ id: 'cross', kind: 'task', ref: 'wire' });
  timer.edges.push({ id: 'edge', from: 'cross', to: 't1' });
  find(db, 'tasks', 'solder').links.push('n-brief');
  db.mindmaps[0].items[0].ref = 'task:wire';
  const before = structuredClone(db);
  const changes = transact(db, next => removeProject(next, 'portfolio'));
  assert.ok(!timer.edges.some(edge => edge.from === 'cross'));
  assert.ok(!timer.nodes.some(node => node.id === 'cross'));
  assert.ok(!find(db, 'tasks', 'solder').links.includes('n-brief'));
  assert.equal(db.mindmaps[0].items[0].ref, '');
  revert(db, changes);
  assert.deepEqual(db, before);
});
