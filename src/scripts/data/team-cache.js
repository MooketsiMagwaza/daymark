// Only shared records at an acknowledged revision are cached. Personal settings,
// calendars, roles and presence always come from the authenticated response.
const endpoint = '/api/workspace';
const encoder = new TextEncoder();
const params = ({ iv, rev, scope }) => ({ name: 'AES-GCM', iv, additionalData: encoder.encode(`daymark-v1:${scope}:${rev}`) });
const importKey = key => crypto.subtle.importKey('raw', Uint8Array.from(atob(key), char => char.charCodeAt(0)), 'AES-GCM', false, ['decrypt', 'encrypt']);

function access(mode, operation) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open('daymark-team', 1);
    opening.onupgradeneeded = () => opening.result.createObjectStore('snapshots');
    opening.onerror = () => reject(opening.error);
    opening.onblocked = () => {
      opening.onsuccess = () => opening.result.close();
      reject(new Error('Storage is blocked'));
    };
    opening.onsuccess = () => {
      const db = opening.result;
      try {
        const tx = db.transaction('snapshots', mode);
        const request = operation(tx.objectStore('snapshots'));
        tx.oncomplete = () => resolve(request.result);
        tx.onabort = () => reject(tx.error);
      } catch (error) { reject(error); }
      finally { db.close(); }
    };
  });
}
const browserCache = {
  get: () => access('readonly', store => store.get('current')),
  put: value => access('readwrite', store => store.put(value, 'current')),
  clear: () => access('readwrite', store => store.clear()),
};

function merge(snapshot, changes) {
  const { records, sequence } = snapshot;
  const touched = new Map();
  for (const { table, seq, record } of changes) {
    if (!touched.has(table)) touched.set(table, new Map(sequence[table].map((key, i) => [key, records[table][i]])));
    const rows = touched.get(table);
    if (record === null) rows.delete(seq);
    else rows.set(seq, record);
  }
  for (const [table, rows] of touched) {
    sequence[table] = [...rows.keys()].sort((a, b) => a - b);
    records[table] = sequence[table].map(seq => rows.get(seq));
  }
  return snapshot;
}

export function createTeamCache(ask, cache = browserCache) {
  let generation = 0;
  return {
    async clear() {
      generation++;
      try { await cache.clear(); } catch { /* No usable local cache. */ }
    },
    async load() {
      if (!globalThis.crypto?.subtle) return ask('GET', endpoint);
      const started = generation;
      let saved;
      try { saved = await cache.get(); } catch { return ask('GET', endpoint); }
      const resume = saved && /^[\w-]{43}$/.test(saved.scope) && Number.isSafeInteger(saved.rev) && saved.rev >= 0;
      const suffix = resume ? `&since=${saved.rev}&scope=${saved.scope}` : '';
      let answer = await ask('GET', endpoint + '?cache=1' + suffix);
      if (answer.changes) {
        try {
          if (!resume || saved.scope !== answer.cache.scope || saved.rev !== answer.since) throw new Error('Cache mismatch');
          const plain = await crypto.subtle.decrypt(params(saved), await importKey(answer.cache.key), saved.data);
          const snapshot = JSON.parse(new TextDecoder().decode(plain));
          Object.assign(answer, merge(snapshot, answer.changes));
        } catch { answer = await ask('GET', endpoint + '?cache=1'); }
      }
      const { cache: credentials, sequence, changes, ...result } = answer;
      if (credentials && (!changes || saved.rev !== result.rev)) {
        try {
          const snapshot = { scope: credentials.scope, rev: result.rev, iv: crypto.getRandomValues(new Uint8Array(12)) };
          const bytes = encoder.encode(JSON.stringify({ records: result.records, sequence }));
          snapshot.data = await crypto.subtle.encrypt(params(snapshot), await importKey(credentials.key), bytes);
          if (generation === started) await cache.put(snapshot);
        } catch { /* Storage is optional. Use the verified in-memory workspace. */ }
      }
      if (generation !== started) throw new Error('Session ended');
      return result;
    },
  };
}
