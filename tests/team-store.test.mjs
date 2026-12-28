// Two browsers and one server, without a network: the store and the database talk directly.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createTeamStore } from '../src/scripts/data/team-store.js';
import { find, revert, transact } from '../src/scripts/data/workspace.js';
import { openStore } from '../server/store.js';

const pause = (time = 5) => new Promise(done => setTimeout(done, time));
async function team() {
  const store = openStore(':memory:');
  const { id: owner } = store.addUser({ name: 'Ada', email: 'a@example.com', password: 'x', role: 'owner' });
  store.write([{ table: 'projects', id: 'p', isNew: true, set: { name: 'Shed' } }, { table: 'tasks', id: 't', isNew: true, set: { title: 'One', project: 'p' } }, { table: 'boards', id: 'p', isNew: true, set: { nodes: [{ id: '1', kind: 'text', x: 0, y: 0 }, { id: '2', kind: 'text', x: 0, y: 0 }], edges: [] } }], { by: owner });
  const windows = [];
  const open = async () => {
    const it = { online: true, refused: [], status: 'saved' };
    const ask = async (method, path, body) => {
      await pause(1);
      if (!it.online) throw Object.assign(new Error('offline'), { status: 0 });
      if (path === '/api/workspace') return structuredClone({ rev: store.rev(), user: { id: owner }, records: store.workspace(), personal: store.personal(owner) });
      if (path === '/api/personal') { store.savePersonal(owner, body); return {}; }
      const { repeated, ...result } = store.write(structuredClone(body.patches), { by: owner, batch: body.batch });
      if (!repeated) for (const other of windows) if (other.online) other.api.receive(structuredClone({ ...result, client: body.client, batch: body.batch }));
      if (it.lose) { it.lose = false; throw Object.assign(new Error('lost'), { status: 0 }); }
      return { rev: result.rev };
    };
    it.api = createTeamStore(ask, { delay: 1, retry: 5, onRefused: error => it.refused.push(error.message), onStatus: status => { it.status = status; } });
    it.db = await it.api.load();
    it.change = work => { work(it.db); it.api.save(it.db); };
    windows.push(it);
    return it;
  };
  return { store, one: await open(), two: await open() };
}
const settled = async windows => { for (let round = 0; round < 60; round += 1) { await pause(); if (windows.every(it => !it.api.waiting) && round > 4) return; } throw new Error('never settled'); };

test('two windows end up the same, whatever each one did', async () => {
  const { store, one, two } = await team();
  one.change(db => { find(db, 'tasks', 't').title = 'From one'; find(db, 'boards', 'p').nodes[0].x = 50; });
  two.change(db => { find(db, 'tasks', 't').time = '14:00'; find(db, 'boards', 'p').nodes[1].x = 90; db.tasks.push({ ...structuredClone(find(db, 'tasks', 't')), id: 'new', title: 'Another', number: 2 }); });
  await settled([one, two]);
  const task = store.workspace().tasks[0];
  assert.deepEqual([task.title, task.time], ['From one', '14:00']);
  assert.deepEqual(store.workspace().boards[0].nodes.map(node => node.x), [50, 90]);
  for (const table of ['tasks', 'boards', 'projects']) for (const it of [one, two]) assert.deepEqual(JSON.parse(JSON.stringify(it.db[table])), store.workspace()[table]);
  store.close();
});
test('work done offline is sent once the connection is back, and lands once', async () => {
  const { store, one, two } = await team();
  one.online = false;
  one.change(db => { find(db, 'tasks', 't').title = 'On the train'; });
  await pause(20);
  assert.equal(one.status, 'offline');
  two.change(db => { find(db, 'tasks', 't').priority = 'high'; });
  await settled([two]);
  one.online = true;
  one.db = await one.api.load();
  assert.equal(find(one.db, 'tasks', 't').title, 'On the train');
  await settled([one, two]);
  assert.deepEqual([find(two.db, 'tasks', 't').title, find(two.db, 'tasks', 't').priority, one.status], ['On the train', 'high', 'saved']);
  store.close();
});
test('an answer lost on the way does not save the change twice', async () => {
  const { store, one, two } = await team();
  one.lose = true;
  const before = store.rev();
  one.change(db => { find(db, 'tasks', 't').title = 'Once'; });
  await settled([one, two]);
  assert.equal(store.rev(), before + 1);
  assert.equal(one.status, 'saved');
  store.close();
});
test('undo leaves what a teammate did to the same task', async () => {
  const { store, one, two } = await team();
  const changes = transact(one.db, db => { find(db, 'tasks', 't').title = 'Mistake'; });
  one.api.save(one.db);
  await settled([one, two]);
  two.change(db => { find(db, 'tasks', 't').description = 'Measured twice'; });
  await settled([one, two]);
  one.change(db => revert(db, changes));
  await settled([one, two]);
  const task = store.workspace().tasks[0];
  assert.deepEqual([task.title, task.description], ['One', 'Measured twice']);
  store.close();
});
test('typing while someone else saves loses nothing', async () => {
  const { store, one, two } = await team();
  for (let step = 0; step < 25; step += 1) {
    one.change(db => { find(db, 'tasks', 't').title = `Typing ${step}`; });
    two.change(db => { find(db, 'tasks', 't').description = `Also ${step}`; });
    await pause(step % 4);
  }
  await settled([one, two]);
  for (const it of [one, two]) { const task = find(it.db, 'tasks', 't'); assert.deepEqual([task.title, task.description], ['Typing 24', 'Also 24']); }
  store.close();
});
test('a refused change is taken back', async () => {
  const { store, one } = await team();
  one.change(db => { db.people = []; });
  await settled([one]);
  assert.match(one.refused[0], /has an account/);
  store.close();
});
test('settings are kept with the account', async () => {
  const { store, one } = await team();
  one.change(db => { db.settings.theme = 'light'; });
  await pause(30);
  assert.equal((await one.api.load()).settings.theme, 'light');
  store.close();
});
