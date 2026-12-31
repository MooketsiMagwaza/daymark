// The team server, over real HTTP, with a real database in memory.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../server/app.js';
import { openStore } from '../server/store.js';
import { createSample } from '../src/scripts/data/seed.js';

const page = Buffer.from('<body data-server>hello');
const site = { files: new Map([['/index.html', { body: page, type: 'text/html', tag: '"a"' }], ['/dashboard/index.html', { body: page, type: 'text/html', tag: '"b"' }], ['/404.html', { body: Buffer.from('gone'), type: 'text/html', tag: '"c"' }]]), scripts: ["'sha256-x'"] };
const store = openStore(':memory:');
const problems = [];
const app = createApp({ store, site, setupCode: 'let-me-in', log: message => problems.push(message) });
let origin;
before(async () => { await new Promise(done => app.server.listen(0, '127.0.0.1', done)); origin = `http://127.0.0.1:${app.server.address().port}`; });
after(async () => { app.server.closeAllConnections(); await app.stop(); store.close(); assert.deepEqual(problems, []); });

async function ask(method, path, body, { cookie = '', headers = {} } = {}) {
  const response = await fetch(origin + path, { method, redirect: 'manual', headers: { cookie, origin, ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body && JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, headers: response.headers, cookie: response.headers.get('set-cookie')?.split(';')[0], body: text.startsWith('{') ? JSON.parse(text) : text };
}
async function listen(cookie, client = 'x') {
  const stop = new AbortController();
  const response = await fetch(`${origin}/api/events?client=${client}`, { headers: { cookie }, signal: stop.signal });
  const heard = [];
  (async () => { let text = ''; try { for await (const part of response.body.pipeThrough(new TextDecoderStream())) { text += part; const blocks = text.split('\n\n'); text = blocks.pop(); for (const block of blocks) { const [, name] = /event: (.*)/.exec(block) || []; if (name) heard.push([name, JSON.parse(/data: (.*)/.exec(block)[1])]); } } heard.push(['closed']); } catch { heard.push(['closed']); } })();
  return { heard, stop: () => stop.abort(), async next(name, from = 0) { for (let wait = 0; wait < 100; wait += 1) { const found = heard.slice(from).find(([event]) => event === name); if (found) return found[1]; await new Promise(done => setTimeout(done, 10)); } throw new Error(`Never heard ${name}: ${JSON.stringify(heard)}`); } };
}
const people = {};
const password = 'a long enough one';
const join = async (role, name) => {
  const { body: { token } } = await ask('POST', '/api/invites', { role }, { cookie: people.owner });
  const joined = await ask('POST', '/api/join', { token, name, email: `${name}@example.com`, password });
  assert.equal(joined.status, 200, JSON.stringify(joined.body));
  people[name] = joined.cookie;
  people[`${name}Id`] = joined.body.id;
  return token;
};
const change = (cookie, patches, extra = {}) => ask('POST', '/api/changes', { patches, client: 'x', ...extra }, { cookie });
const read = async (cookie = people.owner) => (await ask('GET', '/api/workspace', null, { cookie })).body;

test('the first owner needs the setup code, and only the first can use it', async () => {
  assert.deepEqual((await ask('GET', '/api/session')).body, { user: null, setup: true, team: '' });
  const values = { name: 'Ada', team: 'Studio', email: 'Ada@Example.com', password };
  assert.equal((await ask('POST', '/api/setup', { ...values, code: 'guess' })).status, 401);
  const made = await ask('POST', '/api/setup', { ...values, code: 'let-me-in' });
  assert.equal(made.status, 200);
  assert.match(made.headers.get('set-cookie'), /HttpOnly; SameSite=Lax/);
  people.owner = made.cookie;
  people.ownerId = made.body.id;
  assert.equal((await ask('POST', '/api/setup', { ...values, email: 'b@example.com', code: 'let-me-in' })).status, 409);
  assert.equal((await read()).records.people[0].name, 'Ada');
});
test('signing in works with the right password only, and says the same for an unknown email', async () => {
  const right = await ask('POST', '/api/sign-in', { email: 'ada@example.com', password });
  assert.equal(right.status, 200);
  const wrong = await ask('POST', '/api/sign-in', { email: 'ada@example.com', password: 'something else' });
  const unknown = await ask('POST', '/api/sign-in', { email: 'nobody@example.com', password });
  assert.deepEqual([wrong.status, wrong.body], [unknown.status, unknown.body]);
  assert.equal((await ask('POST', '/api/sign-out', {}, { cookie: right.cookie })).status, 200);
  assert.equal((await ask('GET', '/api/workspace', null, { cookie: right.cookie })).status, 401);
});
test('an invitation works once, with the role it was made for', async () => {
  const token = await join('member', 'mo');
  await join('viewer', 'vic');
  assert.equal((await ask('POST', '/api/join', { token, name: 'Eve', email: 'eve@example.com', password })).status, 410);
  assert.equal((await ask('POST', '/api/invitation', { token })).status, 410);
  assert.deepEqual((await read()).members.map(member => member.role), ['owner', 'member', 'viewer']);
});
test('each role can do its own part and no more', async () => {
  const project = [{ table: 'projects', id: 'p1', isNew: true, set: { name: 'Shed', key: 'SH' } }];
  assert.equal((await change('', project)).status, 401);
  assert.equal((await change(people.vic, project)).status, 403);
  assert.equal((await change(people.mo, project)).status, 200);
  assert.equal((await ask('GET', '/api/workspace', null, { cookie: people.vic })).body.records.projects[0].name, 'Shed');
  for (const [method, path, body] of [['GET', '/api/team'], ['POST', '/api/invites', { role: 'owner' }], ['POST', '/api/members/role', { id: people.moId, role: 'owner' }], ['POST', '/api/members/reset', { id: people.ownerId }], ['DELETE', '/api/members', { id: people.vicId }]]) assert.equal((await ask(method, path, body, { cookie: people.mo })).status, 403, path);
});
test('metrics are aggregate, uncached and restricted to an owner', async () => {
  assert.equal((await ask('GET', '/api/health')).body.ok, true);
  assert.equal((await ask('GET', '/api/metrics')).status, 401);
  for (const cookie of [people.mo, people.vic]) assert.equal((await ask('GET', '/api/metrics', null, { cookie })).status, 403);
  const { body, status, headers } = await ask('GET', '/api/metrics', null, { cookie: people.owner });
  assert.equal(status, 200);
  assert.equal(headers.get('cache-control'), 'no-store');
  assert.equal(body.schema, 3);
  assert.ok(body.rejected >= 3 && body.requests > body.rejected);
  assert.equal(body.failed, 0);
  assert.equal(body.revision, store.rev());
  assert.doesNotMatch(JSON.stringify(body), /example.com|Shed|Studio|cookie|token/i);
});
test('another site cannot make a change with someone’s cookie', async () => {
  const patches = [{ table: 'projects', id: 'p2', isNew: true, set: { name: 'Bad' } }];
  assert.equal((await ask('POST', '/api/changes', { patches }, { cookie: people.owner, headers: { origin: 'https://evil.example' } })).status, 403);
  assert.equal((await ask('POST', '/api/changes', { patches }, { cookie: people.owner, headers: { 'content-type': 'text/plain' } })).status, 415);
});
test('two people change one task at once, and both changes stay', async () => {
  await change(people.owner, [{ table: 'tasks', id: 't1', isNew: true, set: { title: 'Order timber', project: 'p1' } }]);
  await Promise.all([change(people.owner, [{ table: 'tasks', id: 't1', set: { title: 'Order the timber' } }]), change(people.mo, [{ table: 'tasks', id: 't1', set: { priority: 'high' } }])]);
  const task = (await read()).records.tasks[0];
  assert.deepEqual([task.title, task.priority, task.number], ['Order the timber', 'high', 1]);
});
test('two tasks made at once get different numbers, and the sender is told', async () => {
  const live = await listen(people.owner);
  await live.next('hello');
  await change(people.mo, [{ table: 'tasks', id: 't2', isNew: true, set: { title: 'Paint', project: 'p1', number: 1 } }]);
  assert.deepEqual((await live.next('change')).fixes, [{ table: 'tasks', id: 't2', set: { number: 2 } }]);
  live.stop();
});
test('everyone hears about a change, and a repeated one is done once', async () => {
  const live = await listen(people.vic);
  await live.next('hello');
  const patches = [{ table: 'tasks', id: 't1', set: { time: '10:00' } }];
  const first = await change(people.mo, patches, { batch: 'b1' });
  const again = await change(people.mo, patches, { batch: 'b1' });
  assert.equal(first.body.rev, again.body.rev);
  const heard = await live.next('change');
  assert.deepEqual([heard.by, heard.patches], [people.moId, [{ table: 'tasks', id: 't1', set: { time: '10:00' } }]]);
  assert.equal(live.heard.filter(([event]) => event === 'change').length, 1);
  live.stop();
});
test('deleting a project takes what someone just added to it', async () => {
  await change(people.owner, [{ table: 'projects', id: 'p3', isNew: true, set: { name: 'Gone soon' } }]);
  await change(people.mo, [{ table: 'tasks', id: 't9', isNew: true, set: { title: 'Late', project: 'p3' } }]);
  await change(people.owner, [{ table: 'projects', id: 'p3', gone: true }]);
  await change(people.mo, [{ table: 'tasks', id: 't9', set: { title: 'Later' } }, { table: 'notes', id: 'n9', isNew: true, set: { title: 'Too late', project: 'p3' } }]);
  const { records } = await read();
  assert.ok(!records.tasks.some(task => task.id === 't9') && !records.notes.length);
});
test('what is sent is cleaned before anyone else gets it', async () => {
  const live = await listen(people.vic);
  await live.next('hello');
  await change(people.mo, [{ table: 'tasks', id: 't1', set: { url: 'javascript:alert(1)', type: '"><img>', description: 'Fine' } }]);
  assert.deepEqual((await live.next('change')).patches, [{ table: 'tasks', id: 't1', set: { description: 'Fine' } }]);
  live.stop();
  for (const patches of [[{ table: 'users', id: 'x', isNew: true }], [{ table: 'tasks', id: '"><script>', isNew: true, set: {} }], [{ table: 'tasks', id: 't1', set: 5, lists: 5, unset: 5 }], [null], 'no', [{ table: 'boards', id: 'p1', isNew: true, set: { nodes: [{ id: '"', kind: 'text' }] } }]]) assert.equal((await change(people.mo, patches)).status, 400, JSON.stringify(patches));
});
test('a change with one bad part saves nothing', async () => {
  await change(people.mo, [{ table: 'tasks', id: 't1', set: { title: 'Half' } }, { table: 'nope', id: 'x' }]);
  assert.equal((await read()).records.tasks.find(task => task.id === 't1').title, 'Order the timber');
});
test('only they or an owner can rename someone with an account', async () => {
  assert.equal((await change(people.mo, [{ table: 'people', id: people.ownerId, set: { name: 'Nope' } }])).status, 403);
  assert.equal((await change(people.mo, [{ table: 'people', id: people.moId, set: { name: 'Mo M' } }])).status, 200);
  assert.equal((await change(people.owner, [{ table: 'people', id: people.moId, gone: true }])).status, 400);
});
test('settings and calendars stay with the person', async () => {
  await ask('PUT', '/api/personal', { settings: { theme: 'light' }, calendars: [] }, { cookie: people.mo });
  assert.equal((await read(people.mo)).personal.settings.theme, 'light');
  assert.deepEqual((await read()).personal, {});
});
test('who is here is shown, and leaves with them', async () => {
  const mine = await listen(people.owner, 'one');
  await mine.next('hello');
  const theirs = await listen(people.mo, 'two');
  await theirs.next('hello');
  let from = mine.heard.length;
  await ask('POST', '/api/here', { client: 'two', place: 'timeline' }, { cookie: people.mo });
  assert.ok((await mine.next('presence', from)).some(({ id, place }) => id === people.moId && place === 'timeline'));
  // A pointer reaches only the windows with the same canvas open, and never the one it came from.
  await ask('POST', '/api/here', { client: 'one', place: 'canvas:c' }, { cookie: people.owner });
  const quiet = theirs.heard.length;
  await ask('POST', '/api/cursor', { client: 'two', place: 'canvas:c', x: 10, y: 20 }, { cookie: people.mo });
  assert.deepEqual(await mine.next('cursor', from), { id: people.moId, place: 'canvas:c', x: 10, y: 20 });
  assert.ok(!theirs.heard.slice(quiet).some(([name]) => name === 'cursor'));
  assert.equal((await ask('POST', '/api/cursor', { place: 'timeline', x: 1, y: 1 }, { cookie: people.mo })).status, 400);
  from = mine.heard.length;
  theirs.stop();
  assert.ok(!(await mine.next('presence', from)).some(({ id }) => id === people.moId));
  mine.stop();
});
test('a team always has an owner, and someone removed is signed out at once', async () => {
  assert.equal((await ask('POST', '/api/members/role', { id: people.ownerId, role: 'member' }, { cookie: people.owner })).status, 409);
  assert.equal((await ask('DELETE', '/api/members', { id: people.ownerId }, { cookie: people.owner })).status, 409);
  const live = await listen(people.vic);
  await live.next('hello');
  assert.equal((await ask('DELETE', '/api/members', { id: people.vicId }, { cookie: people.owner })).status, 200);
  await live.next('closed');
  assert.equal((await ask('GET', '/api/workspace', null, { cookie: people.vic })).status, 401);
  assert.ok((await read()).records.people.some(person => person.id === people.vicId), 'their name stays on what they did');
});
test('a reset link sets a new password once and ends other sessions', async () => {
  const { body: { token } } = await ask('POST', '/api/members/reset', { id: people.moId }, { cookie: people.owner });
  assert.equal((await ask('POST', '/api/invitation', { token })).body.reset, true);
  assert.equal((await ask('POST', '/api/join', { token, name: 'x', email: 'x@example.com', password })).status, 410);
  const reset = await ask('POST', '/api/reset', { token, password: 'another long one' });
  assert.equal(reset.status, 200);
  assert.equal((await ask('GET', '/api/workspace', null, { cookie: people.mo })).status, 401);
  assert.equal((await ask('POST', '/api/reset', { token, password: 'another long one' })).status, 410);
  assert.equal((await ask('POST', '/api/password', { current: 'another long one', password: 'the third long one' }, { cookie: reset.cookie })).status, 200);
});
test('guessing a password is stopped, and does not lock out the owner of the account elsewhere', async () => {
  let last;
  for (let tries = 0; tries < 9; tries += 1) last = await ask('POST', '/api/sign-in', { email: 'target@example.com', password: `guess ${tries}` });
  assert.equal(last.status, 429);
  assert.equal((await ask('POST', '/api/sign-in', { email: 'ada@example.com', password })).status, 200);
});
test('pages are served with a strict policy, and nothing outside the site is', async () => {
  const home = await ask('GET', '/dashboard/');
  assert.match(home.headers.get('content-security-policy'), /script-src 'self' 'sha256-x';/);
  assert.equal((await ask('GET', '/dashboard')).headers.get('location'), '/dashboard/');
  assert.equal((await ask('GET', '/dashboard/', null, { headers: { 'if-none-match': '"b"' } })).status, 304);
  for (const path of ['/..%2f..%2fpackage.json', '/%2e%2e/package.json', '/%zz', '/server/app.js']) assert.equal((await ask('GET', path)).status, 404, path);
});
test('a whole workspace can be brought in at once', async () => {
  const sample = createSample();
  const patches = ['projects', 'people', 'tasks', 'notes', 'files', 'boards', 'mindmaps', 'log'].flatMap(table => sample[table].map(({ id, ...set }) => ({ table, id, isNew: true, set })));
  assert.equal((await change(people.owner, patches)).status, 200);
  const { records } = await read();
  assert.equal(records.tasks.filter(task => !['t1', 't2'].includes(task.id)).length, sample.tasks.length);
  assert.deepEqual(records.boards.find(board => board.id === sample.boards[0].id).nodes.length, sample.boards[0].nodes.length);
});
