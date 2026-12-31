// Saves the workspace on a team server and brings in what others change. Same shape as browser-store.js.
// It keeps a copy of what the server knows. Saving sends the difference, so two people can work on one record at once.
import { newId } from '../core.js';
import { apply, diff, same } from './patch.js';
import { find, repair, tables } from './workspace.js';

const shared = tables.filter(name => name !== 'calendars');
const outline = calendars => calendars.map(({ events, ...calendar }) => ({ ...calendar, size: events.length }));

// `ask(method, path, body)` resolves with the answer, or throws an error whose `status` is 0 when the server cannot be reached.
export function createTeamStore(ask, { client = newId(), loadWorkspace = () => ask('GET', '/api/workspace'), onStatus = () => {}, onRefused = () => {}, keep = () => {}, delay = 150, retry = 1500 } = {}) {
  let known = {};       // table -> id -> the record as the server will have it once everything here is sent
  let rev = 0;
  let me = '';
  let pending = [];     // sent or waiting, until the server's own echo says they are in
  let latest = null;    // the workspace on screen
  let personal = { settings: {}, calendars: [] };
  let timer; let personalTimer; let retryTimer;
  let sending = false;
  let status = 'saved';

  const setStatus = next => { if (next !== status) { status = next; onStatus(next); } };
  const remember = () => { known = Object.fromEntries(shared.map(table => [table, new Map(latest[table].map(item => [item.id, structuredClone(item)]))])); };
  const mine = settings => { const { me: _, name: __, ...rest } = settings; return rest; };

  function applyTo(db, patches) {
    for (const { table, id, gone, isNew, ...change } of patches) {
      if (!shared.includes(table)) continue;
      const at = db[table].findIndex(item => item.id === id);
      if (gone) { if (at >= 0) db[table] = db[table].filter(item => item.id !== id); }
      else if (at >= 0) db[table][at] = apply(db[table][at], change);
      else if (isNew) db[table].push(apply({ id }, change));
    }
  }
  // Moves what changed on screen into the outbox.
  function collect() {
    clearTimeout(timer);
    timer = undefined;
    if (!latest) return;
    const patches = [];
    for (const table of shared) {
      const gone = new Set(known[table].keys());
      for (const item of latest[table]) {
        const before = known[table].get(item.id);
        gone.delete(item.id);
        if (before && same(before, item)) continue;
        const { id, ...set } = item;
        const patch = before ? diff(before, item) : { isNew: true, set };
        if (patch) patches.push({ table, id, ...structuredClone(patch) });
        known[table].set(id, structuredClone(item));
      }
      for (const id of gone) { patches.push({ table, id, gone: true }); known[table].delete(id); }
    }
    if (patches.length) pending.push({ id: newId(), patches });
  }
  async function send() {
    const next = pending.find(batch => !batch.sent);
    if (!next && !sending && status === 'saving') setStatus('saved');
    if (sending || !next) return;
    sending = true;
    setStatus(status === 'offline' ? 'offline' : 'saving');
    try {
      const answer = await ask('POST', '/api/changes', { client, batch: next.id, patches: next.patches });
      next.sent = answer.rev;
      // The echo may have come before this answer.
      if (next.heard || answer.rev <= rev) pending = pending.filter(batch => batch !== next);
      sending = false;
      if (pending.some(batch => !batch.sent)) send(); else { setStatus('saved'); keep([]); }
    } catch (error) {
      sending = false;
      if (!error.status || error.status >= 500) { setStatus('offline'); keep(pending); clearTimeout(retryTimer); retryTimer = setTimeout(send, retry); return; }
      // The server will never accept this, so go back to what it has.
      pending = [];
      keep([]);
      setStatus('saved');
      onRefused(error);
    }
  }
  const flush = () => { collect(); return send(); };
  function savePersonal() {
    clearTimeout(personalTimer);
    personalTimer = undefined;
    const next = { settings: mine(latest.settings), calendars: outline(latest.calendars) };
    if (same(next, personal)) return Promise.resolve();
    personal = structuredClone(next);
    return ask('PUT', '/api/personal', { settings: next.settings, calendars: latest.calendars }).then(() => { if (!pending.length) setStatus('saved'); }, error => { personal = {}; if (error.status) return; setStatus('offline'); personalTimer = setTimeout(savePersonal, retry); });
  }

  // Everything the server has, plus what has not reached it yet.
  function adopt(answer, unsent = []) {
    pending = [...pending, ...unsent.filter(batch => batch?.patches)].filter(batch => !batch.sent);
    rev = answer.rev;
    me = answer.user.id;
    const name = answer.records.people.find(person => person.id === me)?.name;
    latest = repair({ ...answer.records, calendars: answer.personal.calendars, settings: { ...answer.personal.settings, name, me } });
    personal = { settings: mine(latest.settings), calendars: outline(latest.calendars) };
    remember();
    for (const { patches } of pending) applyTo(latest, patches);
    if (pending.length) { remember(); send(); }
    return latest;
  }

  return {
    kind: 'team', client,
    get rev() { return rev; },
    get waiting() { return pending.filter(batch => !batch.sent).length; },
    adopt,
    async load(unsent) {
      const answer = await loadWorkspace();
      if (me && answer.user.id !== me) throw new Error('The signed-in account changed. Reload Daymark.');
      return adopt(answer, unsent);
    },
    save(db) {
      latest = db;
      // Said from the first keystroke, so "Saved" is never shown for something that is not.
      if (status === 'saved') setStatus('saving');
      timer ??= setTimeout(flush, delay);
      clearTimeout(personalTimer);
      personalTimer = setTimeout(savePersonal, delay * 4);
    },
    async flush() { if (!latest) return; if (personalTimer) savePersonal(); await flush(); },
    // Someone changed something. Returns true when the screen needs drawing again.
    receive(event) {
      if (!latest || event.rev <= rev) return false;
      const own = event.client === client;
      if (own) {
        const batch = pending.find(item => item.id === event.batch);
        if (batch?.sent) pending = pending.filter(item => item !== batch); else if (batch) batch.heard = true;
      }
      rev = event.rev;
      const changes = own ? event.fixes : [...event.patches, ...event.fixes];
      if (!changes.length) return false;
      collect();
      applyTo(latest, changes);
      // What is still on its way will be saved after this, so it stays on screen.
      for (const batch of pending) if (!batch.heard) applyTo(latest, batch.patches.filter(patch => !event.fixes.some(fix => fix.table === patch.table && fix.id === patch.id)));
      remember();
      latest.settings.name = find(latest, 'people', me)?.name || latest.settings.name;
      send();
      return true;
    },
    // After a break in the connection: is there something this window has not heard about?
    behind: serverRev => serverRev !== rev,
    retry: () => { clearTimeout(retryTimer); return send(); },
    stop() { for (const each of [timer, personalTimer, retryTimer]) clearTimeout(each); pending = []; latest = null; },
  };
}
