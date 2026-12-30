// Files: the sample documents, the store on the team server, and its copies.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm, stat, utimes } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { after, before, test } from 'node:test';
import { promisify } from 'node:util';
import { createApp } from '../server/app.js';
import { openFiles } from '../server/files.js';
import { openStore } from '../server/store.js';
import { sampleFiles } from '../src/scripts/data/sample-files.js';
import { createSample } from '../src/scripts/data/seed.js';
import { addressOf, cleanStore, parseTable, smallOf } from '../src/scripts/data/stored.js';

const folder = await mkdtemp(join(tmpdir(), 'daymark-files-'));
const site = { files: new Map([['/index.html', { body: Buffer.from('home'), type: 'text/html', tag: '"a"' }]]), scripts: [] };
const store = openStore(':memory:');
const files = await openFiles(join(folder, 'served'), { each: 2000, all: 5000 });
const app = createApp({ store, site, files, setupCode: 'let-me-in' });
let origin;
let owner;
const ask = (method, path, body, { cookie = owner, headers = {} } = {}) => fetch(origin + path, { method, redirect: 'manual', headers: { cookie: cookie || '', origin, ...headers }, body, ...(body instanceof Readable ? { duplex: 'half' } : {}) });
const json = { 'content-type': 'application/json' };
const bytes = { 'content-type': 'application/octet-stream' };
const send = (text, options) => ask('POST', '/api/files', text, { headers: bytes, ...options });
before(async () => {
  await new Promise(done => app.server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${app.server.address().port}`;
  const made = await ask('POST', '/api/setup', JSON.stringify({ code: 'let-me-in', team: 'North', name: 'Ada', email: 'a@example.com', password: 'a long enough one' }), { headers: json, cookie: '' });
  owner = made.headers.get('set-cookie').split(';')[0];
});
after(async () => { app.server.closeAllConnections(); await app.stop(); store.close(); await rm(folder, { recursive: true }); });

test('every sample file is really there, with the size it says', async () => {
  for (const [path, { size, small }] of Object.entries(sampleFiles)) {
    const body = await readFile(`public/samples/${path}`);
    assert.equal(body.length, size, path);
    if (path.endsWith('.pdf')) assert.equal(body.subarray(0, 5).toString(), '%PDF-', path);
    if (small) await stat(`public${smallOf({ name: path, store: `sample/${path}` })}`);
  }
  const db = createSample();
  const used = db.files.filter(file => file.kind === 'file').map(file => file.store.slice(7));
  assert.deepEqual([...used].sort(), Object.keys(sampleFiles).sort(), 'each document is in the sample once');
  for (const task of db.tasks) for (const id of task.links) assert.ok([...db.files, ...db.notes, ...db.designs, ...db.tasks].some(item => item.id === id), `${task.id} links to ${id}`);
});
test('a file record can only point to places we know', () => {
  assert.equal(cleanStore('sample/timer/parts-list.csv'), 'sample/timer/parts-list.csv');
  for (const bad of ['sample/../secret', 'sample/constructor', 'https://example.com/x', '../daymark.db', 'own-', 'A'.repeat(64), 7, null]) assert.equal(cleanStore(bad), '');
  const id = 'a'.repeat(64);
  assert.equal(addressOf({ name: 'a b.pdf', store: id }, { team: {} }), `/api/files/${id}?name=a%20b.pdf`);
  assert.equal(addressOf({ name: 'a.pdf', store: id }), '', 'the demo has no server to ask');
});
test('a table is read with its quoted cells', () => {
  assert.deepEqual(parseTable('a,b\r\n"1, 2","say ""hi"""\n\n3,\n'), [['a', 'b'], ['1, 2', 'say "hi"'], ['3', '']]);
  assert.equal(parseTable('x\n'.repeat(500)).length, 60);
});
test('a file comes back as it was sent, whole or in part', async () => {
  const sent = await (await send('hello, shed')).json();
  assert.deepEqual([sent.size, (await (await send('hello, shed')).json()).store, files.used()], [11, sent.store, 11], 'the same file is kept once');
  const whole = await ask('GET', `/api/files/${sent.store}?name=note.txt`);
  assert.equal(await whole.text(), 'hello, shed');
  assert.match(whole.headers.get('content-disposition'), /^inline/);
  assert.match(whole.headers.get('content-security-policy'), /sandbox/);
  const part = await ask('GET', `/api/files/${sent.store}?name=note.txt`, undefined, { headers: { range: 'bytes=7-' } });
  assert.deepEqual([part.status, await part.text(), part.headers.get('content-range')], [206, 'shed', 'bytes 7-10/11']);
  assert.equal((await ask('GET', `/api/files/${sent.store}`, undefined, { headers: { range: 'bytes=50-' } })).status, 416);
});
test('a page or a drawing somebody adds is saved, never run', async () => {
  const { store: id } = await (await send('<script>alert(1)</script>')).json();
  for (const name of ['x.html', 'x.svg', 'x', 'x.txt.html', 'x.js']) {
    const got = await ask('GET', `/api/files/${id}?name=${name}`);
    assert.deepEqual([got.headers.get('content-type'), got.headers.get('content-disposition').split(';')[0], got.headers.get('x-content-type-options')], ['application/octet-stream', 'attachment', 'nosniff'], name);
    await got.body.cancel();
  }
  const odd = await ask('GET', `/api/files/${id}?name=${encodeURIComponent('a"\r\nset-cookie: x=1é.txt')}`);
  assert.equal(odd.headers.get('set-cookie'), null);
});
test('only people who may change things add files, and only signed-in people read them', async () => {
  const { store: id } = await (await send('private')).json();
  assert.equal((await ask('GET', `/api/files/${id}`, undefined, { cookie: '' })).status, 401);
  assert.equal((await send('x', { cookie: '' })).status, 401);
  assert.equal((await ask('POST', '/api/files', 'x', { headers: { ...bytes, origin: 'https://elsewhere.example' } })).status, 403);
  const { token } = await (await ask('POST', '/api/invites', JSON.stringify({ role: 'viewer' }), { headers: json })).json();
  const joined = await ask('POST', '/api/join', JSON.stringify({ token, name: 'Vic', email: 'v@example.com', password: 'a long enough one' }), { headers: json, cookie: '' });
  const viewer = joined.headers.get('set-cookie').split(';')[0];
  assert.equal((await send('x', { cookie: viewer })).status, 403);
  assert.equal(await (await ask('GET', `/api/files/${id}?name=a.txt`, undefined, { cookie: viewer })).text(), 'private');
  for (const path of ['..%2f..%2fdaymark.db', 'incoming', `${id}.unused`, 'f'.repeat(64)]) assert.equal((await ask('GET', `/api/files/${path}`)).status, 404, path);
});
test('files over the limit are refused and leave nothing behind', async () => {
  const before = files.used();
  assert.equal((await send('x'.repeat(2001))).status, 413);
  await assert.rejects(files.add(Readable.from([Buffer.alloc(1500), Buffer.alloc(1500)])), /up to/, 'also when the size was not said beforehand');
  await assert.rejects(files.add(Readable.from([])), /empty/);
  for (const sign of 'abc') await files.add(Readable.from([Buffer.from(sign.repeat(1500))])).catch(error => assert.equal(error.status, 507));
  await assert.rejects(files.add(Readable.from([Buffer.from('d'.repeat(1500))])), /full/);
  assert.ok(files.used() > before && files.used() <= 5000);
  // Refused at the first byte, before the disk has even made the file: many at once, because it is a race.
  await Promise.all(Array.from({ length: 200 }, () => assert.rejects(files.add(Readable.from([Buffer.alloc(2001)])), /up to/)));
  await new Promise(done => setTimeout(done, 50));
  assert.deepEqual(await readdir(join(folder, 'served', 'incoming')), []);
});
test('an unused file is kept for a week, so undo still finds it', async () => {
  const place = join(folder, 'tidy');
  const own = await openFiles(place);
  const { store: id } = await own.add(Readable.from([Buffer.from('keep me')]));
  const mark = join(place, id.slice(0, 2), `${id}.unused`);
  const old = new Date(Date.now() - 8 * 864e5);
  assert.equal(await own.tidy(new Set()), 0);
  await utimes(mark, old, old);
  assert.equal(await own.tidy(new Set([id])), 0, 'undone: in use again');
  assert.equal(await own.tidy(new Set()), 0, 'the week starts again');
  await utimes(mark, old, old);
  assert.equal(await own.tidy(new Set()), 1);
  assert.deepEqual([await own.has(id), own.used()], [false, 0]);
});
test('a copy made by the backup command starts as a server of its own', async () => {
  const data = join(folder, 'data');
  const first = openStore(await (await import('node:fs/promises')).mkdir(data, { recursive: true }).then(() => join(data, 'daymark.db')));
  const own = await openFiles(join(data, 'files'));
  const { id } = first.addUser({ name: 'Ada', email: 'a@example.com', password: 'x', role: 'owner' });
  const kept = await own.add(Readable.from([Buffer.from('drawing')]));
  first.write([{ table: 'projects', id: 'p', isNew: true, set: { name: 'Shed' } }, { table: 'files', id: 'f', isNew: true, set: { name: 'a.txt', project: 'p', store: kept.store } }], { by: id });
  const copy = join(folder, 'copy');
  const run = () => promisify(execFile)(process.execPath, ['server/main.js', 'backup', copy], { env: { ...process.env, DAYMARK_DATA: data } });
  await run();
  await assert.rejects(run(), /already there/);
  first.close();
  const second = openStore(join(copy, 'daymark.db'));
  assert.deepEqual([...second.filesInUse()], [kept.store]);
  assert.ok(await (await openFiles(join(copy, 'files'))).has(kept.store));
  second.close();
});
test('the demo server has pages and nothing else', async () => {
  const demo = createApp({ demo: true, site });
  await new Promise(done => demo.server.listen(0, '127.0.0.1', done));
  const at = `http://127.0.0.1:${demo.server.address().port}`;
  assert.equal(await (await fetch(`${at}/`)).text(), 'home');
  assert.equal((await fetch(`${at}/api/session`)).status, 404);
  assert.equal((await ask('GET', '/')).headers.get('location'), '/dashboard/', 'a team server opens on the work');
  await demo.stop();
});
test('the container holds every file the server needs', async () => {
  const docker = await readFile('Dockerfile', 'utf8');
  const copied = docker.slice(docker.lastIndexOf('FROM')).split('\n').filter(line => line.startsWith('COPY') && !line.includes('--from')).flatMap(line => line.split(/\s+/).slice(1, -1));
  const seen = new Set();
  const follow = async path => { if (seen.has(path)) return; seen.add(path); for (const [, next] of (await readFile(path, 'utf8')).matchAll(/(?:from|import\()\s*'(\.[^']+)'/g)) await follow(relative('.', resolve(dirname(path), next))); };
  await follow('server/main.js');
  for (const path of seen) assert.ok(copied.some(from => path === from || path.startsWith(`${from}/`)), `${path} is not in the image`);
});
