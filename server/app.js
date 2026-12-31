// The team server: serves the built site, signs people in, saves changes, and tells everyone else about them at once.
import { createHash, createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { checkPassword, createLimiter, fingerprint, hashPassword, newToken, sameToken } from './auth.js';
import { createMetrics, createMonitor } from './metrics.js';
import { Refused, roles } from './store.js';

const types = { '.apk': 'application/vnd.android.package-archive', '.exe': 'application/octet-stream', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.avif': 'image/avif', '.csv': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.ino': 'text/plain; charset=utf-8' };
// What a person added may open in the browser only if it cannot run anything there. The rest is saved to their computer.
const harmless = ['.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.txt', '.csv', '.md', '.ino'];
const minute = 60e3;

// The site is read once at the start: it is small, and it does not change while the server runs.
// `demo` leaves out the mark, so the pages never look for a server.
export async function readSite(folder, { demo = false } = {}) {
  const files = new Map();
  const scripts = new Set();
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    let body = await readFile(path);
    if (extname(path) === '.html') {
      // This one mark tells the page there is a server to talk to. Without it the same page is the demo.
      let page = demo ? body.toString() : body.toString().replace('<body', '<body data-server');
      // A link can be opened before the landing script loads, even in a new tab.
      if (!demo && page.includes('data-landing')) {
        page = page.replace(/href="(\/[^"]*?\b(?:dashboard|help|project)\/(?:\?[^"]*)?)"/g,
          (_, href) => `href="${href}${href.includes('?') ? '&amp;' : '?'}demo=1"`);
      }
      for (const [, source] of page.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)) scripts.add(`'sha256-${createHash('sha256').update(source).digest('base64')}'`);
      body = Buffer.from(page);
    }
    files.set(`/${path.slice(folder.length).split(sep).filter(Boolean).join('/')}`, { body, type: types[extname(path)] || 'application/octet-stream', tag: `"${createHash('sha256').update(body).digest('base64url').slice(0, 20)}"` });
  }
  return { files, scripts: [...scripts] };
}

// `files` keeps what people add; without it the server refuses files. `demo` serves the pages and nothing else.
export function createApp({ store, site, files = null, demo = false, monitor = null, address = '', proxy = false, setupCode = newToken().slice(0, 12), log = () => {} }) {
  const allowed = address ? new URL(address) : null;
  const secure = allowed?.protocol === 'https:';
  // Ephemeral by design. A restart (including a restored backup) must force
  // a fresh snapshot even if the revision and account are identical.
  const cacheSeed = newToken();
  const cookieName = secure ? '__Host-daymark' : 'daymark';
  const headers = {
    'content-security-policy': `default-src 'self'; script-src 'self' ${site.scripts.join(' ')}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
    'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'cross-origin-opener-policy': 'same-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    ...(secure ? { 'strict-transport-security': 'max-age=31536000' } : {}),
  };
  // One person guessing is stopped soon. Many machines guessing at one account are stopped later, so nobody can easily lock someone else out.
  const perPair = createLimiter({ limit: 8, span: 15 * minute });
  const perPlace = createLimiter({ limit: 40, span: 15 * minute });
  const perAccount = createLimiter({ limit: 200, span: 15 * minute });
  const metrics = createMetrics();
  const streams = new Set(); // everyone who has the app open
  const workspaceStats = () => ({
    streams: streams.size, schema: store.schema(), revision: store.rev(),
    storageBytes: files?.used() ?? 0, capacityBytes: files?.limits.all ?? 0,
  });
  const collector = monitor && createMonitor(monitor.token, async () => metrics.render(demo ? null : {
    ...await monitor.system?.(), ...workspaceStats(), ready: store.healthy(), people: new Set([...streams].map(stream => stream.user)).size,
  }));
  const expire = monitor && !demo ? setInterval(metrics.expire, 1000).unref() : null;

  /* ---------- Live ---------- */

  // A closed stream stays in the list until the connection is gone.
  const say = (stream, text) => { if (!stream.response.writableEnded && !stream.response.destroyed) stream.response.write(text); };
  const send = (stream, event, data) => say(stream, `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  const tellAll = (event, data, except) => { for (const stream of streams) if (stream !== except) send(stream, event, data); };
  const presence = () => {
    const here = new Map();
    for (const { user, place, at } of streams) if (!here.has(user) || here.get(user).at < at) here.set(user, { id: user, place, at });
    return [...here.values()].map(({ id, place }) => ({ id, place }));
  };
  const tellPresence = () => tellAll('presence', presence());
  const membersNow = () => store.members().map(({ id, role }) => ({ id, role }));
  const tellMembers = () => tellAll('members', membersNow());
  const closeStreams = (user, session) => { for (const stream of streams) if (stream.user === user && (!session || stream.session !== session)) stream.response.end(); };
  const beat = setInterval(() => { for (const stream of streams) { if (store.session(stream.token)) say(stream, ': still here\n\n'); else stream.response.end(); } }, 25e3);
  beat.unref();

  /* ---------- Reading a request ---------- */

  const placeOf = request => proxy && request.headers['x-forwarded-for']?.split(',').at(-1).trim() || request.socket.remoteAddress || '';
  const tokenOf = request => (request.headers.cookie || '').split(/;\s*/).find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1) || '';
  const cookie = (token, age = 30 * 86400) => `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure ? '; Secure' : ''}`;
  async function bodyOf(request, limit) {
    if (!/^application\/json\b/.test(request.headers['content-type'] || '')) throw new Refused('Send JSON.', 415);
    const parts = [];
    let size = 0;
    for await (const part of request) { size += part.length; if (size > limit) throw new Refused('That is too much at once.', 413); parts.push(part); }
    try { const value = JSON.parse(Buffer.concat(parts).toString()); if (value && typeof value === 'object' && !Array.isArray(value)) return value; } catch { /* said below */ }
    throw new Refused('That could not be read.');
  }
  // Another site can make a browser send a request, but it cannot hide where the request came from.
  function checkOrigin(request) {
    const { origin, host } = request.headers;
    if (!origin || !(allowed ? origin === allowed.origin : origin === `http://${host}` || origin === `https://${host}`)) throw new Refused('This request came from another site.', 403);
  }
  const words = (value, label, max) => { const text = typeof value === 'string' ? value.trim() : ''; if (!text) throw new Refused(`Enter ${label}.`); if (text.length > max) throw new Refused(`Use at most ${max} characters for ${label}.`); return text; };
  const emailOf = value => { const email = words(value, 'your email', 200).toLowerCase(); if (!/^[^\s@]+@[^\s@]+$/.test(email)) throw new Refused('Enter an email, such as name@example.com.'); return email; };
  const passwordOf = value => { if (typeof value !== 'string' || value.length < 10) throw new Refused('Use at least 10 characters.'); if (value.length > 200) throw new Refused('Use at most 200 characters.'); return value; };
  // Runs `attempt`; a refusal counts against this place and this account.
  async function limited(request, account, attempt) {
    const place = placeOf(request);
    const keys = [[perPlace, place], [perPair, `${account} ${place}`], ...(account.includes('@') ? [[perAccount, account]] : [])];
    if (keys.some(([limiter, key]) => limiter.blocked(key))) throw new Refused('Too many tries. Wait 15 minutes, then try again.', 429);
    try { const result = await attempt(); perPair.clear(`${account} ${place}`); return result; }
    catch (error) { if ([401, 410].includes(error.status)) for (const [limiter, key] of keys) limiter.fail(key); throw error; }
  }

  /* ---------- What can be asked ---------- */

  const person = user => user && ({ id: user.id, email: user.email, role: user.role });
  const begin = (id, response) => { response.setHeader('set-cookie', cookie(store.startSession(id))); return person(store.user(id)); };
  const open = { // no account needed
    'GET /api/health': () => { if (!store.healthy()) throw new Refused('Database not ready.', 503); return { ok: true }; },
    'GET /api/session': ({ user }) => ({ user: person(user), setup: store.isNew(), team: store.isNew() ? '' : store.team() }),
    'POST /api/setup': ({ request, response, body }) => limited(request, 'setup', async () => {
      if (!store.isNew()) throw new Refused('This server already has an owner.', 409);
      if (!sameToken(words(body.code, 'the setup code', 100), setupCode)) throw new Refused('That is not the setup code. It is in the server’s log.', 401);
      const [name, team, email, password] = [words(body.name, 'your name', 42), words(body.team, 'a team name', 42), emailOf(body.email), passwordOf(body.password)];
      return begin(store.addUser({ name, team, email, password: await hashPassword(password), role: 'owner' }).id, response);
    }),
    'POST /api/sign-in': ({ request, response, body }) => {
      const email = emailOf(body.email);
      return limited(request, email, async () => {
        const found = store.userByEmail(email);
        if (!await checkPassword(String(body.password || '').slice(0, 200), found?.password)) throw new Refused('The email or password is not right.', 401);
        return begin(found.id, response);
      });
    },
    'POST /api/invitation': ({ request, body }) => limited(request, 'invitation', () => {
      const found = store.invite(String(body.token));
      if (!found) throw new Refused('This link has been used or has expired. Ask for a new one.', 410);
      return { team: store.team(), role: found.role, reset: Boolean(found.user), email: found.user ? store.user(found.user).email : '' };
    }),
    'POST /api/join': ({ request, response, body }) => limited(request, 'invitation', async () => {
      const [name, email, password] = [words(body.name, 'your name', 42), emailOf(body.email), passwordOf(body.password)];
      if (!store.invite(String(body.token))) throw new Refused('This invitation has been used or has expired. Ask for a new one.', 410);
      const { id, event } = store.addUser({ name, email, password: await hashPassword(password), token: String(body.token) });
      tellAll('change', event);
      tellMembers();
      return begin(id, response);
    }),
    'POST /api/reset': ({ request, response, body }) => limited(request, 'invitation', async () => {
      const password = await hashPassword(passwordOf(body.password));
      const found = store.invite(String(body.token));
      if (!found?.user) throw new Refused('This link has been used or has expired. Ask for a new one.', 410);
      store.setPassword(found.user, password);
      closeStreams(found.user);
      return begin(found.user, response);
    }),
  };
  const signedIn = {
    'POST /api/search': ({ body }) => ({ ids: store.searchPages(words(body.query, 'a search term', 120)) }),
    'GET /api/history': ({ request }) => {
      const query = new URL(request.url, 'http://local').searchParams;
      return store.history(query.get('id') || '', Number(query.get('rev')), Number(query.get('before')));
    },
    'GET /api/workspace': ({ user, token, url }) => {
      const rev = store.rev();
      const result = { rev, team: store.team(), user: person(user), personal: store.personal(user.id), members: membersNow(), here: presence(), storage: files ? { used: files.used(), ...files.limits } : { used: 0, each: 0, all: 0 } };
      const query = url.searchParams;
      if (query.get('cache') === '1') {
        const since = query.get('since');
        if (since !== null && (!/^(0|[1-9]\d*)$/.test(since) || !Number.isSafeInteger(Number(since)))) throw new Refused('Invalid workspace revision.');
        const key = createHmac('sha256', cacheSeed).update(JSON.stringify([user.id, user.role, token])).digest('base64');
        const scope = fingerprint(key);
        result.cache = { scope, key };
        if (since !== null && Number(since) <= rev && query.get('scope') === scope) {
          return { ...result, since: Number(since), changes: store.changedSince(Number(since)) };
        }
        result.sequence = {};
      }
      return { ...result, records: store.workspace(result.sequence) };
    },
    'PUT /api/personal': ({ user, body }) => { store.savePersonal(user.id, { settings: body.settings, calendars: body.calendars }); return { ok: true }; },
    'POST /api/here': ({ user, body, token }) => {
      const place = String(body.place || '').slice(0, 120);
      for (const stream of streams) if (stream.user === user.id && stream.session === fingerprint(token) && stream.client === body.client) Object.assign(stream, { place, at: Date.now() });
      tellPresence();
      return { ok: true };
    },
    // A pointer on a canvas goes only to the windows that have the same canvas open, and is not kept.
    'POST /api/cursor': ({ user, body }) => {
      const place = String(body.place || '').slice(0, 120);
      const [x, y] = [Number(body.x), Number(body.y)];
      if (!/^canvas:./.test(place) || !Number.isFinite(x) || !Number.isFinite(y)) throw new Refused('That is not a place on a canvas.');
      for (const stream of streams) if (stream.user !== user.id && stream.place === place) send(stream, 'cursor', { id: user.id, place, x, y });
      return { ok: true };
    },
    'POST /api/sign-out': ({ response, token }) => { store.endSession(token); for (const stream of streams) if (stream.token === token) stream.response.end(); response.setHeader('set-cookie', cookie('', 0)); return { ok: true }; },
    'POST /api/password': ({ user, body, request, response }) => limited(request, user.email, async () => {
      const next = passwordOf(body.password);
      if (!await checkPassword(String(body.current || '').slice(0, 200), store.user(user.id).password)) throw new Refused('Your current password is not right.', 401);
      store.setPassword(user.id, await hashPassword(next));
      closeStreams(user.id);
      // A new password ends every session, so this one starts again.
      return begin(user.id, response);
    }),
  };
  const members = { // owners and members
    'POST /api/files': receive,
    'POST /api/changes': ({ user, body }) => {
      if (!Array.isArray(body.patches) || body.patches.length > 5000 || body.patches.some(patch => !patch || typeof patch !== 'object')) throw new Refused('That change could not be read.');
      const batch = typeof body.batch === 'string' ? body.batch.slice(0, 80) : '';
      let written;
      try { written = store.write(body.patches, { by: user.id, batch }); }
      catch (error) { throw error instanceof TypeError ? new Refused('That change could not be read.') : error; }
      const { repeated, ...result } = written;
      if (monitor) metrics.changed(written, user.id);
      if (!repeated) tellAll('change', { ...result, by: user.id, client: String(body.client || '').slice(0, 80), batch });
      return { rev: result.rev };
    },
  };
  const owners = {
    'GET /api/metrics': () => ({ ...metrics.snapshot(), ...workspaceStats() }),
    'GET /api/team': () => ({ members: store.members(), invites: store.invites() }),
    'POST /api/invites': ({ body }) => ({ token: store.createInvite(body.role) }),
    'DELETE /api/invites': ({ body }) => { store.removeInvite(String(body.id)); return { ok: true }; },
    'POST /api/members/role': ({ body }) => { store.setRole(String(body.id), body.role); tellMembers(); return { ok: true }; },
    'POST /api/members/reset': ({ body }) => ({ token: store.createReset(String(body.id)) }),
    'DELETE /api/members': ({ body }) => { store.removeUser(String(body.id)); closeStreams(String(body.id)); tellMembers(); return { ok: true }; },
  };
  // The body is the file itself. It becomes part of the team's work when a change refers to it.
  async function receive(request) {
    if (!files) throw new Refused('This server does not keep files.', 404);
    if (!/^application\/octet-stream\b/.test(request.headers['content-type'] || '')) throw new Refused('Send the file itself.', 415);
    if (Number(request.headers['content-length']) > files.limits.each) throw new Refused(`Files can be up to ${Math.floor(files.limits.each / 1e6)} MB here.`, 413);
    return files.add(request);
  }
  async function deliver({ request, response, url }) {
    const id = url.pathname.slice('/api/files/'.length);
    const name = String(url.searchParams.get('name') || 'file').replace(/[\u0000-\u001f\u007f"\\/]/g, '_').slice(0, 200);
    const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '');
    const whole = await files?.read(id);
    if (!whole) throw new Refused('This file is not on the server.', 404);
    const from = range ? Number(range[1]) : 0;
    const to = range && range[2] ? Math.min(Number(range[2]), whole.size - 1) : whole.size - 1;
    if (from > to) { response.writeHead(416, { ...headers, 'content-range': `bytes */${whole.size}` }).end(); return; }
    const ending = extname(name).toLowerCase();
    const shown = harmless.includes(ending);
    const about = {
      ...headers, 'content-type': shown ? types[ending] : 'application/octet-stream', 'content-length': to - from + 1, 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=31536000, immutable',
      'content-disposition': `${shown ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, sign => `%${sign.charCodeAt(0).toString(16)}`)}`,
      // A PDF viewer does not work inside a sandbox, and a PDF cannot reach this site from its viewer.
      'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; frame-ancestors 'none'${ending === '.pdf' ? '' : '; sandbox'}`,
      ...(range ? { 'content-range': `bytes ${from}-${to}/${whole.size}` } : {}),
    };
    response.writeHead(range ? 206 : 200, about);
    if (request.method === 'HEAD') { response.end(); return; }
    const { open: start } = await files.read(id, { from, to });
    // A reader who leaves halfway closes the file too.
    await pipeline(start(), response).catch(() => response.destroy());
  }
  const levels = [[open, []], [signedIn, roles], [members, ['owner', 'member']], [owners, ['owner']]];

  function events({ request, response, user, token }, client) {
    if ([...streams].filter(stream => stream.user === user.id).length >= 20) throw new Refused('Too many windows are open.', 429);
    response.writeHead(200, { ...headers, 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
    const stream = { response, user: user.id, token, session: fingerprint(token), client, place: '', at: Date.now() };
    streams.add(stream);
    send(stream, 'hello', { rev: store.rev(), members: membersNow() });
    tellPresence();
    response.on('close', () => { streams.delete(stream); tellPresence(); });
  }

  async function answer(request, response, url) {
    const token = tokenOf(request);
    const user = store.session(token);
    if (user?.extend) response.setHeader('set-cookie', cookie(token));
    if (request.method === 'GET' && url.pathname === '/api/events') { if (!user) throw new Refused('Sign in first.', 401); events({ request, response, user, token }, String(url.searchParams.get('client') || '').slice(0, 80)); return; }
    if (['GET', 'HEAD'].includes(request.method) && url.pathname.startsWith('/api/files/')) { if (!user) throw new Refused('Sign in first.', 401); await deliver({ request, response, url }); return; }
    const name = `${request.method} ${url.pathname}`;
    const [found, allowedRoles] = levels.find(([group]) => Object.hasOwn(group, name)) || [];
    if (!found) throw new Refused('There is nothing here.', 404);
    if (request.method !== 'GET') checkOrigin(request);
    if (allowedRoles.length && !user) throw new Refused('Sign in first.', 401);
    if (allowedRoles.length && !allowedRoles.includes(user.role)) throw new Refused(user.role === 'viewer' ? 'You can look at everything, but not change it.' : 'Only an owner can do this.', 403);
    if (name === 'POST /api/files') {
      const kept = await receive(request);
      if (monitor) metrics.uploaded(kept.size);
      response.writeHead(200, { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(kept));
      return;
    }
    const large = ['POST /api/changes', 'PUT /api/personal'].includes(name);
    const body = request.method === 'GET' ? {} : await bodyOf(request, large ? 8 * 1024 * 1024 : 16 * 1024);
    const result = await found[name]({ request, response, body, user, token, url });
    response.writeHead(200, { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(result));
  }

  function page(request, response, url) {
    if (!['GET', 'HEAD'].includes(request.method)) throw new Refused('There is nothing here.', 404);
    let path = '';
    try { path = decodeURIComponent(url.pathname); } catch { /* not found */ }
    if (path && !path.endsWith('/') && !site.files.has(path) && site.files.has(`${path}/index.html`)) { response.writeHead(308, { ...headers, location: `${encodeURI(path).replace(/^\/+/, '/')}/${url.search}` }).end(); return; }
    const found = site.files.get(path.endsWith('/') ? `${path}index.html` : path);
    const file = found || site.files.get('/404.html');
    if (!file) throw new Refused('There is nothing here.', 404);
    const lasting = path.startsWith('/_astro/') || path.startsWith('/fonts/');
    const common = { ...headers, etag: file.tag, 'cache-control': lasting ? 'public, max-age=31536000, immutable' : 'no-cache' };
    if (found && request.headers['if-none-match'] === file.tag) { response.writeHead(304, common).end(); return; }
    // Video needs parts of a file, or Safari will not play it.
    const range = found && /^bytes=(\d+)-(\d*)$/.exec(request.headers.range || '');
    const size = file.body.length;
    if (range) {
      const from = Number(range[1]);
      const to = Math.min(size - 1, range[2] ? Number(range[2]) : size - 1);
      if (from > to) { response.writeHead(416, { ...headers, 'content-range': `bytes */${size}` }).end(); return; }
      response.writeHead(206, { ...common, 'content-type': file.type, 'content-range': `bytes ${from}-${to}/${size}`, 'accept-ranges': 'bytes', 'content-length': to - from + 1 }).end(request.method === 'HEAD' ? undefined : file.body.subarray(from, to + 1));
      return;
    }
    response.writeHead(found ? 200 : 404, { ...common, 'content-type': file.type, 'accept-ranges': 'bytes', 'content-length': size }).end(request.method === 'HEAD' ? undefined : file.body);
  }

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://local');
      if (monitor && request.method === 'GET') metrics.page(response, url.pathname);
      if (!demo && url.pathname.startsWith('/api/') && url.pathname !== '/api/events') metrics.track(response);
      if (demo && url.pathname.startsWith('/api/')) throw new Refused('This is the demo. It has no server.', 404);
      // People come to a team server to work, not to read about Daymark.
      if (!demo && url.pathname === '/') { response.writeHead(302, { ...headers, location: '/dashboard/' }).end(); return; }
      if (url.pathname.startsWith('/api/')) await answer(request, response, url); else page(request, response, url);
    } catch (error) {
      const status = error instanceof Refused ? error.status : 500;
      if (status === 500) log(`${request.method} ${String(request.url).split('?')[0]}: ${error.stack}`);
      if (response.headersSent) { response.destroy(); return; }
      response.writeHead(status, { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store', ...([413, 507].includes(status) ? { connection: 'close' } : {}) }).end(JSON.stringify({ error: status === 500 ? 'Something went wrong on the server. Nothing was saved.' : error.message }));
    }
  });
  // Long enough for a large file over a slow connection.
  server.requestTimeout = 10 * minute;
  return { server, setupCode, collector, async stop() {
    clearInterval(beat);
    clearInterval(expire);
    for (const { response } of streams) response.end();
    await Promise.all([server, collector].filter(Boolean).map(listener => new Promise(done => {
      listener.close(done);
      listener.closeIdleConnections();
    })));
  } };
}
