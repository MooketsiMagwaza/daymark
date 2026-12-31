import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { openStore } from '../server/store.js';
import { createTeamCache } from '../src/scripts/data/team-cache.js';

const note = id => ({ table: 'notes', id, isNew: true, set: { title: 'Page ' + id, project: 'p', blocks: [{ id: 'b', type: 'text', text: 'Printed on Friday.' }] } });
async function fixture(t) {
  const store = openStore(':memory:');
  const { id } = store.addUser({ name: 'Ada', email: 'ada@example.com', role: 'owner', password: 'x' });
  const token = store.startSession(id);
  const write = patches => store.write(patches, { by: id });
  write([{ table: 'projects', id: 'p', isNew: true, set: { name: 'Print' } }, note('a'), note('b')]);
  let app, snapshot;
  const restart = async () => {
    await app?.stop();
    app = createApp({ site: { files: new Map(), scripts: [] }, store });
    await new Promise((resolve, reject) => app.server.once('error', reject).listen(0, '127.0.0.1', resolve));
  };
  t.after(async () => { await app.stop(); store.close(); });
  await restart();
  const calls = [];
  const ask = async (method, path, session = token) => {
    const response = await fetch(`http://127.0.0.1:${app.server.address().port}${path}`, { headers: { cookie: 'daymark=' + session } });
    const text = await response.text();
    if (!response.ok) throw new Error(String(response.status));
    const answer = JSON.parse(text);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    calls.push({ path, bytes: Buffer.byteLength(text), full: Boolean(answer.records) });
    return answer;
  };
  const disk = { get: () => snapshot, put: data => { snapshot = data; }, clear: () => { snapshot = null; } };
  return { ask, disk, restart, store, write, calls, cache: createTeamCache(ask, disk) };
}

test('a team cache merges edits, removals and restorations in sequence order, without caching personal data', async t => {
  const { store, disk, write, cache, calls } = await fixture(t);
  const first = await cache.load();
  assert.deepEqual(first.records, store.workspace());
  assert.deepEqual(Object.keys(disk.get()).sort(), ['data', 'iv', 'rev', 'scope']);
  assert.equal(first.cache, undefined);
  assert.ok(!Buffer.from(disk.get().data).includes('Printed on Friday.'));
  store.savePersonal(first.user.id, { settings: { theme: 'light' } });
  write([{ table: 'notes', id: 'a', gone: true }, { table: 'notes', id: 'b', set: { title: 'Changed' } }, note('c')]);
  const next = await cache.load();
  assert.deepEqual(next.records, store.workspace());
  assert.equal(next.personal.settings.theme, 'light');
  write([note('a')]);
  assert.deepEqual((await cache.load()).records, store.workspace());
  assert.deepEqual(calls.map(item => item.full), [true, false, false]);
  await cache.clear();
  assert.equal(disk.get(), null);
});

test('cache recovery requires a live authorized session and never reuses another session or server generation', async t => {
  const { ask, restart, store, disk, cache, calls } = await fixture(t);
  await cache.load();
  const { rev, scope, data } = disk.get();
  const path = `/api/workspace?cache=1&since=${rev}&scope=${scope}`;
  await assert.rejects(ask('GET', path, ''), /401/);
  await assert.rejects(ask('GET', '/api/workspace?cache=1&since=-1'), /400/);
  const { id } = store.addUser({ name: 'Mo', email: 'mo@example.com', password: 'x', token: store.createInvite('viewer') });
  const other = await ask('GET', path, store.startSession(id));
  assert.ok(other.records);
  assert.notEqual(other.cache.scope, scope);
  new Uint8Array(data)[0] ^= 1;
  assert.deepEqual((await cache.load()).records, store.workspace());
  assert.deepEqual(calls.slice(-2).map(item => item.full), [false, true]);
  await restart();
  await cache.load();
  assert.equal(calls.at(-1).full, true);
  assert.notEqual(disk.get().scope, scope);
});

test('a repeat load of 50,000 pages sends under 50 kB after a single edit', async t => {
  const { write, cache, calls } = await fixture(t);
  for (let i = 2; i < 50000; i += 1000) write(Array.from({ length: Math.min(1000, 50000 - i) }, (_, n) => note('n' + (i + n))));
  assert.equal((await cache.load()).records.notes.length, 50000);
  write([{ table: 'notes', id: 'n49999', set: { title: 'Printed twice' } }]);
  const again = await cache.load();
  assert.equal(again.records.notes.length, 50000);
  assert.equal(again.records.notes.at(-1).title, 'Printed twice');
  assert.equal(calls.length, 2);
  assert.ok(calls[1].bytes < 50000);
  console.log(`Workspace payload for 50,000 pages: ${calls[0].bytes} bytes first open, ${calls[1].bytes} bytes after one edit`);
});
