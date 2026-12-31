// DM-53 acceptance check. Time an authenticated round trip, including JSON parsing.
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';
import { openStore } from '../server/store.js';

const store = openStore(':memory:');
const app = createApp({ store, site: { files: new Map(), scripts: [] } });
try {
  const { id } = store.addUser({ name: 'Reader', email: 'reader@example.com', password: 'unused', role: 'owner' });
  store.write([{ table: 'projects', id: 'print', isNew: true, set: { name: 'Print' } }]);
  const text = 'Compare paper samples with the scans in daylight and choose the next proof. ';
  for (let offset = 0; offset < 50000; offset += 1000) {
    store.write(Array.from({ length: 1000 }, (_, i) => {
      const n = offset + i;
      return { table: 'notes', id: 'p' + n, isNew: true, set: {
        title: 'Page ' + n, project: 'print',
        blocks: [{ type: 'text', text: text.repeat(4) }, { type: 'quote', text: text + 'Reference' + n }],
      } };
    }));
  }
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + app.server.address().port;
  const headers = { origin, cookie: 'daymark=' + store.startSession(id), 'content-type': 'application/json' };
  const elapsed = [];
  for (let i = 0; i < 50; i++) {
    const n = 49999 - i * 983;
    const start = performance.now();
    const result = await fetch(origin + '/api/search', { method: 'POST', headers, body: JSON.stringify({ query: 'reference' + n }) });
    const response = await result.json();
    elapsed.push(performance.now() - start);
    assert.deepEqual(response, { ids: ['p' + n] });
  }
  const first = elapsed[0];
  elapsed.sort((a, b) => a - b);
  console.log(`50,000 pages, 50 authenticated searches on loopback, Node ${process.version}. First ${first.toFixed(2)} ms, median ${elapsed[24].toFixed(2)} ms, p95 ${elapsed[47].toFixed(2)} ms, max ${elapsed.at(-1).toFixed(2)} ms.`);
} finally {
  await app.stop();
  store.close();
}
