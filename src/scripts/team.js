// The bridge to a team server. On the demo and in the desktop app `available` is false and nothing here runs.
import { newId } from './core.js';
import { createTeamCache } from './data/team-cache.js';
import { createTeamStore } from './data/team-store.js';
import { emptyWorkspace } from './data/workspace.js';
import { announce, closeDialog, isDialogOpen, popoverAnchor, toast } from './overlays.js';
import { app, base, forgetUndo, navigate, render, showRoute, state, store, useStore } from './runtime.js';

const demoKey = 'daymark.demo';
const unsentKey = 'daymark.unsent';
const client = newId();
const asked = () => { try { return new URLSearchParams(location.search).has('tour') || new URLSearchParams(location.search).has('demo') || sessionStorage.getItem(demoKey) === '1'; } catch { return false; } };
const served = 'server' in document.body.dataset;
// Someone in the middle of writing or dragging should not have the page change under them.
const busy = () => Boolean(popoverAnchor()) || document.body.classList.contains('is-dragging') || Boolean(document.activeElement?.closest('#note-form, #studio-write, #studio-title')) || Boolean(state.studio.editing);
const whereNow = () => state.route === 'project' ? `project:${state.projectId}` : state.route === 'canvas' && state.studio.id ? `canvas:${state.studio.id}` : state.route === 'notes' && state.noteId ? `notes:${state.noteId}` : state.route;
let pointing = 0;
let waiting = false;
let live = null;
let next = 'dashboard';

export async function ask(method, path, body, signal) {
  let response;
  try { response = await fetch(path, { method, signal, headers: body ? { 'content-type': 'application/json' } : {}, body: body && JSON.stringify(body) }); }
  catch { throw Object.assign(new Error('The server cannot be reached. Check your connection.'), { status: 0 }); }
  const answer = await response.json().catch(() => ({}));
  if (response.ok) return answer;
  if (response.status === 401 && state.team && !path.startsWith('/api/password')) signedOut('Your session has ended. Sign in again.');
  throw Object.assign(new Error(answer.error || 'The server did not answer properly. Try again.'), { status: response.status });
}
const workspace = createTeamCache(ask);
const unsent = {
  read: user => { try { const kept = JSON.parse(localStorage.getItem(unsentKey)); return kept?.user === user ? kept.batches : []; } catch { return []; } },
  write(batches) { try { if (batches.length) localStorage.setItem(unsentKey, JSON.stringify({ user: state.team?.user.id, batches })); else localStorage.removeItem(unsentKey); } catch { /* They are still sent while this window is open. */ } },
};

function signedOut(message) {
  workspace.clear();
  live?.close();
  live = null;
  store.stop?.();
  forgetUndo();
  // Nothing of the team's stays in this window, not even for the Back button.
  Object.assign(state, { team: null, drafts: {}, db: emptyWorkspace(), projectId: '', noteId: '', opened: null });
  if (isDialogOpen()) closeDialog({ returnFocus: false });
  show('sign-in');
  if (message) toast(message);
}
function show(mode, extra = {}) {
  state.door = { mode, ...extra };
  history.replaceState({}, '', `${base}signin/`);
  showRoute('signin', { focus: false });
  app.querySelector('#door-form input:not([type="hidden"])')?.focus({ preventScroll: true });
}
function redraw() {
  if (busy()) { waiting = true; return; }
  waiting = false;
  render();
}
const status = () => {
  const label = { saved: 'Saved for everyone', saving: 'Saving', offline: 'Offline. Changes are kept here' }[state.team?.status];
  const place = app.querySelector('#save-state');
  if (place && label) { place.textContent = label; place.dataset.status = state.team.status; }
};

async function enter() {
  const answer = await workspace.load();
  state.team = { name: answer.team, user: answer.user, members: answer.members, here: answer.here, storage: answer.storage, status: 'saved', invites: [], emails: {} };
  useStore(createTeamStore(ask, {
    loadWorkspace: workspace.load, client,
    onStatus(next) { state.team.status = next; status(); if (next === 'saved' && live && live.readyState !== EventSource.OPEN) listen(); if (next === 'offline') announce('Offline. Your changes are kept in this window.'); },
    keep: unsent.write,
    async onRefused(error) { toast(`${error.message} That change was taken back.`); await reload(); },
  }));
  state.db = store.adopt(answer, unsent.read(answer.user.id));
  forgetUndo();
  listen();
  if (state.team.user.role === 'owner') await readTeam();
}
async function reload() {
  try { state.db = await store.load(); forgetUndo(); redraw(); } catch { /* It is tried again when the connection is back. */ }
}
// Only owners see emails and open invitations.
export async function readTeam() {
  try { const { members, invites } = await ask('GET', '/api/team'); Object.assign(state.team, { emails: Object.fromEntries(members.map(member => [member.id, member.email])), invites }); } catch { /* The list still works without them. */ }
}

function listen() {
  live?.close();
  live = new EventSource(`/api/events?client=${client}`);
  const on = (name, act) => live.addEventListener(name, event => act(JSON.parse(event.data)));
  const meet = async members => {
    if (JSON.stringify(members) === JSON.stringify(state.team.members)) return;
    state.team.members = members;
    const mine = members.find(member => member.id === state.team.user.id);
    if (!mine) { signedOut('Your account was removed from this team.'); return; }
    if (mine.role !== state.team.user.role) { state.team.user.role = mine.role; toast(`You are now ${{ owner: 'an owner', member: 'a member', viewer: 'a viewer' }[mine.role]}`); }
    if (mine.role === 'owner') await readTeam();
    redraw();
  };
  on('hello', async ({ rev, members }) => { await meet(members); if (!state.team) return; if (store.behind(rev)) await reload(); else store.retry(); team.here(); });
  on('change', event => { if (store.receive(event)) redraw(); });
  on('presence', here => { state.team.here = here; redraw(); });
  on('cursor', ({ id, ...spot }) => { const person = state.db.people.find(entry => entry.id === id); if (id !== state.team.user.id) team.onCursor({ id, ...spot, name: person?.name.split(' ')[0] || 'Someone', tone: person?.tone }); });
  on('members', meet);
  live.addEventListener('error', async () => {
    if (!state.team) return;
    // A closed stream means the server said no, not that the connection dropped.
    if (live.readyState !== EventSource.CLOSED) return;
    try { await ask('GET', '/api/workspace'); setTimeout(listen, 2000); } catch (error) { if (!error.status) setTimeout(() => state.team && listen(), 3000); }
  });
}

const enterAndShow = async () => { await enter(); state.door = null; navigate(next === 'signin' ? 'dashboard' : next); announce('Signed in'); };
const doors = {
  'sign-in': values => ask('POST', '/api/sign-in', values),
  setup: values => ask('POST', '/api/setup', values),
  join: values => ask('POST', '/api/join', { ...values, token: state.door.token }),
  reset: values => ask('POST', '/api/reset', { ...values, token: state.door.token }),
};

export const team = {
  available: served && !asked(),
  served,
  // Resolves with false when the sign-in screen is shown instead of the app.
  async start(route) {
    next = route;
    const [, kind, token] = /^#(join|reset|setup)=([\w-]+)$/.exec(location.hash) || [];
    try {
      if (kind === 'setup') history.replaceState({}, '', location.pathname);
      else if (kind) {
        // The link works once, so it does not stay in the address or the history.
        history.replaceState({}, '', location.pathname);
        const invitation = await ask('POST', '/api/invitation', { token });
        show(invitation.reset ? 'reset' : 'join', { token, ...invitation });
        return false;
      }
      const session = await ask('GET', '/api/session');
      if (!session.user) { workspace.clear(); show(session.setup ? 'setup' : 'sign-in', { team: session.team, code: kind === 'setup' ? token : '' }); return false; }
      await enter();
      return true;
    } catch (error) { show('sign-in', { problem: error.message }); return false; }
  },
  async open(form, values) {
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    try { await doors[state.door.mode](values); await enterAndShow(); }
    catch (error) { button.disabled = false; const box = form.querySelector('#door-problem'); box.textContent = error.message; box.hidden = false; announce(error.message); }
  },
  // Someone who goes on from the product home without an account is in the demo, also after a reload.
  stayInDemo() { try { sessionStorage.setItem(demoKey, '1'); } catch { /* It lasts until a reload. */ } },
  leaveDemo() { try { sessionStorage.removeItem(demoKey); } catch { /* nothing to remove */ } location.href = `${base}signin/`; },
  async signOut() { await store.flush?.(); await ask('POST', '/api/sign-out', {}).catch(() => {}); unsent.write([]); signedOut('Signed out'); },
  // Says where this person is, so the others can see it.
  here() { if (live) ask('POST', '/api/here', { client, place: whereNow() }).catch(() => {}); },
  // Where the pointer is on a canvas, at most every 60 ms, and only when someone else is on it.
  point({ x, y }) {
    const place = whereNow();
    const others = (state.team?.here || []).some(entry => entry.id !== state.team.user.id && entry.place === place);
    if (!live || !others || pointing) return;
    pointing = setTimeout(() => { pointing = 0; }, 60);
    ask('POST', '/api/cursor', { client, place, x: Math.round(x), y: Math.round(y) }).catch(() => {});
  },
  onCursor() {},
  async act(method, path, body, message) {
    try { const answer = await ask(method, path, body); await readTeam(); render(); if (message) toast(message); return answer; }
    catch (error) { toast(error.message); return null; }
  },
  catchUp() { if (waiting && !busy()) redraw(); },
};
export const linkFor = (kind, token) => `${location.origin}${base}signin/#${kind}=${token}`;
