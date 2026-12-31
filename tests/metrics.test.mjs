import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { newToken } from '../server/auth.js';
import { createApp } from '../server/app.js';
import { createMetrics, createMonitor } from '../server/metrics.js';
import { openStore } from '../server/store.js';

const site = { scripts: [], files: new Map(['/', '/dashboard/', '/downloads/', '/project/'].map(path =>
  [path + 'index.html', { body: Buffer.from('Hello'), tag: '"a"', type: 'text/html' }])) };
const listen = async server => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  return 'http://127.0.0.1:' + server.address().port;
};
const team = { ready: true, schema: 3, revision: 1, people: 0, streams: 0, storageBytes: 0, capacityBytes: 100 };

test('metrics listener is opt-in and refuses short credentials', async () => {
  const app = createApp({ site, demo: true });
  assert.equal(app.collector, null);
  assert.throws(() => createMonitor('short', () => ''), /metrics token/);
  await app.stop();
});

test('Solo metrics count only completed GET responses to known pages, without queries or team state', async t => {
  const token = newToken();
  const app = createApp({ site, demo: true, monitor: { token } });
  t.after(app.stop);
  const base = await listen(app.server);
  const monitor = await listen(app.collector) + '/metrics';
  const headers = { authorization: 'Bearer ' + token };
  assert.equal((await fetch(base + '/metrics', { headers })).status, 404);
  assert.equal((await fetch(base + '/api/metrics', { headers })).status, 404);
  assert.equal((await fetch(monitor + '?token=' + token)).status, 404);
  assert.equal((await fetch(monitor, { method: 'POST', headers })).status, 404);
  assert.equal((await fetch(monitor, { headers: { authorization: 'Bearer ' + newToken() } })).status, 401);
  await fetch(base + '/');
  await fetch(base + '/dashboard/?demo=1');
  await fetch(base + '/dashboard/', { headers: { 'if-none-match': '"a"' } });
  await fetch(base + '/dashboard/', { method: 'HEAD' });
  await fetch(base + '/project/?id=secret-id');
  await fetch(base + '/downloads/', { headers: { range: 'bytes=0-1' } });
  await fetch(base + '/unknown-secret');
  const result = await fetch(monitor, { headers });
  assert.equal(result.status, 200);
  assert.match(result.headers.get('content-type'), /text\/plain; version=0\.0\.4/);
  assert.equal(result.headers.get('cache-control'), 'no-store');
  const text = await result.text();
  assert.match(text, /daymark_team_enabled 0\n/);
  assert.match(text, /daymark_page_requests_total\{page="home"\} 1\n/);
  assert.match(text, /daymark_page_requests_total\{page="today"\} 2\n/);
  assert.match(text, /daymark_page_requests_total\{page="project"\} 1\n/);
  assert.match(text, /daymark_page_requests_total\{page="downloads"\} 0\n/);
  assert.doesNotMatch(text, /daymark_database|daymark_api|secret|demo=1/);
  assert.ok(!text.includes(token));
});

test('scraper and team credentials are isolated, rejected writes and retries do not inflate edits', async t => {
  const store = openStore(':memory:');
  const owner = store.addUser({ name: 'Owner', email: 'owner@example.org', role: 'owner', password: 'test' });
  const member = store.addUser({ name: 'Member', token: store.createInvite('member'), email: 'member@example.org', password: 'test' });
  const session = id => 'daymark=' + store.startSession(id);
  const first = session(owner.id), second = session(member.id);
  const token = newToken();
  let fail = false;
  const system = async () => {
    if (fail) throw new Error('hidden-path');
    return { backupEnabled: true, lastBackup: 12345678, disk: { bavail: 2, bsize: 16, blocks: 20 } };
  };
  const app = createApp({ site, store, monitor: { token, system } });
  t.after(async () => { await app.stop(); store.close(); });
  const origin = await listen(app.server);
  const endpoint = await listen(app.collector) + '/metrics';
  const headers = { authorization: 'Bearer ' + token };
  assert.equal((await fetch(endpoint, { headers: { cookie: first } })).status, 401);
  for (const path of ['/api/metrics', '/api/workspace', '/api/team']) {
    assert.equal((await fetch(origin + path, { headers })).status, 401);
  }
  const write = async (cookie, batch, patches) => {
    const response = await fetch(origin + '/api/changes', { method: 'POST', headers: { origin, cookie, 'content-type': 'application/json' }, body: JSON.stringify({ batch, patches }) });
    assert.equal(response.status, 200, await response.text());
  };
  await write(first, 'initial', [
    { table: 'projects', id: 'secret-project', isNew: true, set: { name: 'Example' } },
    { table: 'notes', id: 'secret-note', isNew: true, set: { project: 'secret-project', blocks: [{ id: 'secret-block', type: 'text', text: 'secret-text' }] } },
  ]);
  const edit = text => [{ table: 'notes', id: 'secret-note', lists: { blocks: { set: [{ id: 'secret-block', set: { text } }] } } }];
  await write(first, 'first', edit('private content'));
  await write(second, 'second', edit('another secret'));
  await write(first, 'first', edit('private content'));
  const text = await (await fetch(endpoint, { headers })).text();
  assert.match(text, /daymark_database_ready 1\n/);
  assert.match(text, new RegExp('daymark_database_schema ' + store.schema() + '\\n'));
  assert.match(text, /daymark_disk_available_bytes 32\n/);
  assert.match(text, /daymark_last_backup_timestamp_seconds 12345678\n/);
  assert.match(text, /daymark_api_requests_total\{status="4xx"\} 3\n/);
  assert.match(text, /daymark_batches_total\{outcome="committed"\} 3\n/);
  assert.match(text, /daymark_batches_total\{outcome="replayed"\} 1\n/);
  assert.match(text, /daymark_record_changes_total\{table="notes"\} 3\n/);
  assert.match(text, /daymark_block_edits_total 2\n/);
  assert.match(text, /daymark_block_overlaps_total 1\n/);
  assert.doesNotMatch(text, /secret|example.org|private content|NaN/);
  for (const value of [first, second, owner.id, member.id, token]) assert.ok(!text.includes(value));
  fail = true;
  const unavailable = await fetch(endpoint, { headers });
  assert.equal(unavailable.status, 503);
  assert.doesNotMatch(await unavailable.text(), /hidden-path/);
});

test('DM-55 only counts adjacent edits to the same block by different people within ten seconds', () => {
  let now = 0;
  const stats = createMetrics(() => now);
  const edit = (actor, note = 'note', id = 'block') => stats.changed({ patches: [{
    table: 'notes', id: note, lists: { blocks: { set: [{ id, set: { text: 'private' } }] } },
  }] }, actor);
  edit('a');
  edit('a');
  edit('b', 'other-note');
  edit('b', 'note', 'other-block');
  now += 10000;
  edit('b');
  now += 10001;
  edit('a');
  const text = stats.render(team);
  assert.match(text, /daymark_block_edits_total 6\n/);
  assert.match(text, /daymark_block_overlaps_total 1\n/);
  assert.doesNotMatch(text, /private|other-block|other-note/);
});

test('API histogram is cumulative, measured in seconds and excludes unfinished responses', () => {
  let time = 0;
  const stats = createMetrics(() => time);
  for (const [statusCode, duration] of [[200, 10], [404, 20], [500, 1000], [200, 6000], [0, 2000]]) {
    const response = Object.assign(new EventEmitter(), { writableFinished: Boolean(statusCode), statusCode });
    stats.track(response);
    time += duration;
    response.emit('close');
  }
  const text = stats.render(team);
  assert.match(text, /daymark_api_request_duration_seconds_bucket\{le="0\.01"\} 1\n/);
  assert.match(text, /daymark_api_request_duration_seconds_bucket\{le="0\.05"\} 2\n/);
  assert.match(text, /daymark_api_request_duration_seconds_bucket\{le="1"\} 3\n/);
  assert.match(text, /daymark_api_request_duration_seconds_bucket\{le="\+Inf"\} 4\n/);
  assert.match(text, /daymark_api_request_duration_seconds_count 4\n/);
  assert.match(text, /daymark_api_request_duration_seconds_sum 7\.03\n/);
  assert.match(text, /daymark_api_in_flight 0\n/);
  assert.match(text, /daymark_api_aborted_total 1\n/);
  assert.match(text, /daymark_api_slow_total 2\n/);
  assert.equal(stats.snapshot().p95UpperMs, '>5000');
});

test('all Grafana panels and alert rules use metrics available in their runtime', () => {
  const read = path => readFileSync(new URL('../deploy/monitoring/' + path, import.meta.url), 'utf8');
  const stats = createMetrics();
  const full = stats.render({ ...team, backupEnabled: true, lastBackup: 0, disk: { bavail: 1, bsize: 1, blocks: 1 } });
  const check = (expression, output) => {
    for (const metric of expression.match(/daymark_\w+/g) ?? []) {
      assert.match(output, new RegExp('^' + metric + '[ {]', 'm'), expression);
    }
  };
  check(read('alerts.yml'), full);
  for (const name of ['traffic', 'team']) {
    const dashboard = JSON.parse(read('dashboards/' + name + '.json'));
    assert.equal(dashboard.uid, 'daymark-' + name);
    for (const panel of dashboard.panels) {
      assert.equal(panel.datasource.uid, 'daymark-prometheus');
      for (const { expr } of panel.targets) check(expr, name === 'traffic' ? stats.render() : full);
    }
  }
});
