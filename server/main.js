// Starts the team server. `node server/main.js` runs it; `reset <email>` and `backup <folder>` are for whoever looks after it.
// With DAYMARK_DEMO=1 it serves only the demo: the same pages, no accounts, and nothing saved here.
import { mkdirSync } from 'node:fs';
import { access, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, readSite } from './app.js';
import { openFiles } from './files.js';
import { openStore } from './store.js';

const { PORT = '4330', HOST = '127.0.0.1', DAYMARK_DATA = 'data', DAYMARK_URL = '', DAYMARK_PROXY = '', DAYMARK_SETUP_CODE, DAYMARK_DEMO = '' } = process.env;
const amount = (name, usual) => { const value = Number(process.env[name] || usual); if (!Number.isFinite(value) || value < 0) { console.error(`${name} must be a number.`); process.exit(1); } return value; };
const mega = 1e6;
const limits = { each: amount('DAYMARK_FILE_MB', 50) * mega, all: amount('DAYMARK_STORAGE_GB', 5) * 1e3 * mega };
const backups = Math.floor(amount('DAYMARK_BACKUPS', 7));
const demo = ['1', 'true', 'yes'].includes(DAYMARK_DEMO);
const folder = resolve(DAYMARK_DATA);
const address = DAYMARK_URL.replace(/\/+$/, '') || `http://localhost:${process.env.DAYMARK_PORT || PORT}`;
const [command, value] = process.argv.slice(2);
const openData = () => { mkdirSync(folder, { recursive: true, mode: 0o700 }); return openStore(join(folder, 'daymark.db')); };
const fail = message => { console.error(message); process.exitCode = 1; };
const site = async () => {
  try { return await readSite(fileURLToPath(new URL('../dist', import.meta.url)), { demo }); }
  catch { console.error('The site has not been built. Run `npm run build` first.'); process.exit(1); }
};
const stopWith = close => { for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await close(); process.exit(0); }); };

// The database first: a file is never changed or renamed, so every file it knows is still there a moment later.
async function backup(to, store, files) {
  if (await access(to).then(() => true, () => false)) throw new Error(`${to} is already there. Choose a new name.`);
  const draft = `${to}.part`;
  await rm(draft, { recursive: true, force: true });
  await mkdir(draft, { recursive: true, mode: 0o700 });
  store.backup(join(draft, 'daymark.db'));
  await files.backup(join(draft, 'files'));
  await rename(draft, to);
}
// Once a day: keep a copy, forget the oldest, and remove files nobody uses any more.
async function daily(store, files) {
  const place = join(folder, 'backups');
  if (backups) {
    const today = join(place, new Date().toISOString().slice(0, 10));
    if (!await access(today).then(() => true, () => false)) await backup(today, store, files);
    const kept = (await readdir(place)).filter(name => /^\d{4}-\d\d-\d\d$/.test(name)).sort();
    for (const name of kept.slice(0, -backups)) await rm(join(place, name), { recursive: true });
  }
  await files.tidy(store.filesInUse());
}

if (command === 'reset') {
  const store = openData();
  const user = store.userByEmail(String(value || '').toLowerCase());
  if (!user) fail(value ? `No account uses ${value}.` : 'Say whose: node server/main.js reset name@example.com');
  else console.log(`Open this within a day to choose a new password:\n${address}/signin/#reset=${store.createReset(user.id)}`);
  store.close();
} else if (command === 'backup') {
  if (!value) fail('Say where: node server/main.js backup a-new-folder');
  else {
    const store = openData();
    // Reads only: opening the files the usual way would clear what the running server is receiving.
    try { await backup(resolve(value), store, await openFiles(join(folder, 'files'), { reading: true })); console.log(`Saved a copy to ${resolve(value)}`); }
    catch (error) { fail(error.message); }
    store.close();
  }
} else if (command) fail('Use no argument to start the server, or: reset <email>, backup <folder>.');
else if (demo) {
  const app = createApp({ demo, site: await site(), log: message => console.error(message) });
  app.server.listen(Number(PORT), HOST, () => console.log(`The Daymark demo is at ${address}. It keeps nothing on this server.`));
  stopWith(app.stop);
} else {
  const pages = await site();
  const store = openData();
  const files = await openFiles(join(folder, 'files'), limits);
  const app = createApp({ store, files, site: pages, address: DAYMARK_URL, proxy: Boolean(DAYMARK_PROXY), ...(DAYMARK_SETUP_CODE ? { setupCode: DAYMARK_SETUP_CODE } : {}), log: message => console.error(message) });
  app.server.listen(Number(PORT), HOST, () => {
    console.log(`Daymark is at ${address}`);
    if (store.isNew()) console.log(`Nobody owns it yet. Open this to set it up:\n${address}/signin/#setup=${app.setupCode}`);
  });
  const chores = () => daily(store, files).catch(error => console.error(`The daily backup did not work: ${error.message}`));
  let running = store.isNew() ? Promise.resolve() : chores();
  const clock = setInterval(() => { running = chores(); }, 864e5 / 4);
  stopWith(async () => { clearInterval(clock); await app.stop(); await running; store.close(); });
}
