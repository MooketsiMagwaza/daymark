import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createApp } from '../server/app.js';
import { openStore } from '../server/store.js';

const project = { table: 'projects', id: 'print', isNew: true, set: { name: 'Printing' } };
const page = { table: 'notes', id: 'page', isNew: true, set: { title: 'Café', project: 'print', tags: ['draft'], blocks: [
  { type: 'heading', text: 'Introduction' }, { type: 'quote', text: 'Compare the paper in daylight.' },
] } };

test('page search survives a backup, respects project visibility and follows changes and rollbacks', t => {
  const folder = mkdtempSync(join(tmpdir(), 'daymark-search-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const copy = join(folder, 'backup.db');
  const store = openStore(':memory:');
  try {
    store.write([project, page]);
    assert.deepEqual(store.searchPages('DAYLIGHT cafe draft'), ['page']);
    assert.deepEqual(store.searchPages('*** "'), []);
    assert.deepEqual(store.searchPages('cafe OR missing'), []);
    store.backup(copy);
    store.write([{ table: 'projects', id: 'print', set: { archived: true } }]);
    assert.deepEqual(store.searchPages('cafe'), []);
    store.write([{ table: 'projects', id: 'print', set: { archived: false } }]);
    const edit = { table: 'notes', id: 'page', set: { blocks: [{ type: 'text', text: 'Revised' }] } };
    assert.throws(() => store.write([edit, { table: 'invalid', id: 'oops' }]));
    assert.deepEqual(store.searchPages('daylight'), ['page']);
    assert.deepEqual(store.searchPages('revised'), []);
    store.write([edit]);
    assert.deepEqual(store.searchPages('daylight'), []);
    assert.deepEqual(store.searchPages('revised'), ['page']);
    store.write([{ table: 'notes', id: 'page', gone: true }]);
    assert.deepEqual(store.searchPages('revised'), []);
    store.write([page]);
    assert.deepEqual(store.searchPages('daylight'), ['page']);
    store.write([{ table: 'projects', id: 'print', gone: true }]);
    assert.deepEqual(store.searchPages('daylight'), []);
  } finally { store.close(); }
  const restored = openStore(copy);
  try {
    assert.equal(restored.schema(), 3);
    assert.deepEqual(restored.searchPages('daylight'), ['page']);
  } finally { restored.close(); }
});

test('search needs a signed-in same-origin request, permits viewers and returns only bounded page IDs', async () => {
  const store = openStore(':memory:');
  const app = createApp({ store, site: { files: new Map(), scripts: [] } });
  try {
    store.addUser({ name: 'Ada', email: 'ada@example.com', password: 'unused', role: 'owner' });
    const viewer = store.addUser({ name: 'Mo', email: 'mo@example.com', password: 'unused', token: store.createInvite('viewer') });
    store.write([project, ...Array.from({ length: 30 }, (_, i) => ({ ...page, id: 'page' + i }))]);
    await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + app.server.address().port;
    const cookie = 'daymark=' + store.startSession(viewer.id);
    const search = (query, headers) => fetch(origin + '/api/search', {
      method: 'POST', headers: { origin, cookie, 'content-type': 'application/json', ...headers }, body: JSON.stringify({ query }),
    });
    assert.equal((await search('daylight', { cookie: '' })).status, 401);
    assert.equal((await search('daylight', { origin: 'https://other.example' })).status, 403);
    for (const value of ['', 'x'.repeat(121), 42]) assert.equal((await search(value)).status, 400);
    const response = await search('daylight');
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const body = await response.json();
    assert.deepEqual(Object.keys(body), ['ids']);
    assert.equal(new Set(body.ids).size, 12);
    assert.ok(body.ids.every(id => /^page\d+$/.test(id)));
  } finally { await app.stop(); store.close(); }
});
