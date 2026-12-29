// How the team server behaves with a large workspace and a full team online. `npm run measure`, about 20 seconds.
// The numbers in docs/product/ENGINE.md come from here. They are from one computer, so compare runs, not machines.
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { createApp } from '../server/app.js';
import { openFiles } from '../server/files.js';
import { openStore } from '../server/store.js';

const people = 25;
const folder = await mkdtemp(join(tmpdir(), 'daymark-measure-'));
const at = (list, share) => [...list].sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * share))].toFixed(1);
const lines = [];
try {
  for (const tasks of [1000, 10000, 50000]) {
    const store = openStore(join(folder, `${tasks}.db`));
    const { id } = store.addUser({ name: 'Ada', email: 'a@example.com', password: 'x', role: 'owner' });
    const text = 'Hold each sample next to the scans, in daylight, and write down which one it is. ';
    store.write(Array.from({ length: 50 }, (_, n) => ({ table: 'projects', id: `p${n}`, isNew: true, set: { name: `Project ${n}` } })), { by: id });
    // Numbers are given here so filling the database does not measure the numbering.
    for (let from = 0; from < tasks; from += 1000) store.write(Array.from({ length: 1000 }, (_, n) => ({ table: 'notes', id: `n${from + n}`, isNew: true, set: { title: `Page ${from + n}`, project: `p${n % 50}`, blocks: [{ id: 'a', type: 'text', text: text.repeat(4) }] } })), { by: id });
    const app = createApp({ store, files: await openFiles(join(folder, `files-${tasks}`)), site: { files: new Map(), scripts: [] } });
    await new Promise(done => app.server.listen(0, '127.0.0.1', done));
    const origin = `http://127.0.0.1:${app.server.address().port}`;
    const cookie = `daymark=${store.startSession(id)}`;
    const headers = { cookie, origin, 'content-type': 'application/json' };
    let start = performance.now();
    const body = await (await fetch(`${origin}/api/workspace`, { headers })).arrayBuffer();
    const load = performance.now() - start;
    // Everyone listens. A change is timed from sending it until the last person has heard it. One account may hold 20 windows.
    const heard = new Map();
    const { id: second } = (() => { store.write([], { by: id }); const token = store.createInvite('member'); return store.addUser({ name: 'Mo', email: 'm@example.com', password: 'x', token }); })();
    const other = `daymark=${store.startSession(second)}`;
    const stop = new AbortController();
    for (let n = 0; n < people; n += 1) {
      const stream = await fetch(`${origin}/api/events?client=c${n}`, { headers: { cookie: n < 13 ? cookie : other }, signal: stop.signal });
      (async () => { let rest = ''; try { for await (const part of stream.body.pipeThrough(new TextDecoderStream())) { rest += part; const events = rest.split('\n\n'); rest = events.pop(); for (const event of events) { const batch = /"batch":"([^"]+)"/.exec(event)?.[1]; if (batch) { const it = heard.get(batch); it.count += 1; if (it.count === people) it.done(performance.now()); } } } } catch { /* stopped */ } })();
    }
    const times = [];
    const change = async n => {
      const batch = `b${tasks}-${n}`;
      const all = new Promise(done => heard.set(batch, { count: 0, done }));
      const from = performance.now();
      await fetch(`${origin}/api/changes`, { method: 'POST', headers, body: JSON.stringify({ batch, client: 'x', patches: [{ table: 'notes', id: `n${n * 7 % tasks}`, set: { title: `Changed ${n}` } }] }) });
      times.push(await all - from);
    };
    for (let n = 0; n < 300; n += 1) await change(n);
    start = performance.now();
    await Promise.all(Array.from({ length: 1000 }, (_, n) => change(1000 + n)));
    const rate = 1000 / ((performance.now() - start) / 1000);
    start = performance.now();
    store.backup(join(folder, `copy-${tasks}.db`));
    const copy = performance.now() - start;
    lines.push([tasks.toLocaleString('en'), `${(body.byteLength / 1e6).toFixed(1)} MB`, `${Math.round(load)} ms`, `${at(times.slice(0, 300), 0.5)} ms`, `${at(times.slice(0, 300), 0.95)} ms`, `${Math.round(rate)} a second`, `${Math.round(copy)} ms`, `${((await stat(join(folder, `copy-${tasks}.db`))).size / 1e6).toFixed(0)} MB`]);
    stop.abort();
    app.server.closeAllConnections();
    await app.stop();
    store.close();
  }
} finally { await rm(folder, { recursive: true }); }
console.log(`${cpus()[0].model}, Node ${process.version}, ${people} people online\n`);
console.log(['| Pages', 'Sent when opening', 'Time to get it', 'Change heard by all, middle', 'Slowest 5%', 'Changes at once', 'Copying it', 'On disk |'].join(' | '));
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
for (const cells of lines) console.log(`| ${cells.join(' | ')} |`);
