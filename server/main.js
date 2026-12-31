// Starts the team server. `node server/main.js` runs it; `reset <email>` and `backup <folder>` are for whoever looks after it.
// With DAYMARK_DEMO=1 it serves only the demo: the same pages, no accounts, and nothing saved here.
import { mkdirSync } from 'node:fs';
import { readFile, statfs } from 'node:fs/promises';
import { isIP } from 'node:net';
import { backup, restore, rotate } from './recovery.js';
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
let lastBackup = 0;
const demo = ['1', 'true', 'yes'].includes(DAYMARK_DEMO);
const folder = resolve(DAYMARK_DATA);
const address = DAYMARK_URL.replace(/\/+$/, '') || `http://localhost:${process.env.DAYMARK_PORT || PORT}`;
const [command, value] = process.argv.slice(2);
const tokenPath = process.env.DAYMARK_METRICS_TOKEN_FILE;
const monitor = !command && tokenPath ? {
  token: (await readFile(tokenPath, 'utf8')).trim(),
  system: async () => ({ disk: await statfs(folder), backupEnabled: backups > 0, lastBackup }),
} : null;
function startCollector(app) {
  if (!app.collector) return;
  const host = process.env.DAYMARK_METRICS_HOST || '127.0.0.1';
  if (!isIP(host)) throw new Error('DAYMARK_METRICS_HOST must be an IP address.');
  app.collector.listen(amount('DAYMARK_METRICS_PORT', 9464), host);
}
const openData = () => { mkdirSync(folder, { recursive: true, mode: 0o700 }); return openStore(join(folder, 'daymark.db')); };
const fail = message => { console.error(message); process.exitCode = 1; };
const site = async () => {
  try { return await readSite(fileURLToPath(new URL('../dist', import.meta.url)), { demo }); }
  catch { console.error('The site has not been built. Run `npm run build` first.'); process.exit(1); }
};
const stopWith = close => { for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await close(); process.exit(0); }); };

// Include the second destination in backup freshness. A failed mount must be visible.
async function daily(store, files) {
  if (backups) {
    const local = await rotate(join(folder, 'backups'), backups, store, files);
    const mount = process.env.DAYMARK_BACKUP_ROOT;
    lastBackup = mount ? Math.min(local, await rotate(resolve(mount, 'daymark-backups'), backups, store, files, true)) : local;
  }
  await files.tidy(store.filesInUse());
}

if (command === 'restore') {
  if (!value) fail('Say where the backup is: node server/main.js restore backup-folder');
  else {
    try { await restore(resolve(value), folder); console.log(`Restored a copy to ${folder}`); }
    catch (error) { fail(error.message); }
  }
} else if (command === 'reset') {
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
} else if (command) fail('Use no argument to start the server, or: reset <email>, backup <folder>, restore <folder>.');
else if (demo) {
  const app = createApp({ demo, monitor, site: await site(), log: message => console.error(message) });
  startCollector(app);
  app.server.listen(Number(PORT), HOST, () => console.log(`The Daymark demo is at ${address}. It keeps nothing on this server.`));
  stopWith(app.stop);
} else {
  const pages = await site();
  const store = openData();
  const files = await openFiles(join(folder, 'files'), limits);
  const app = createApp({ store, files, monitor, site: pages, address: DAYMARK_URL, proxy: Boolean(DAYMARK_PROXY), ...(DAYMARK_SETUP_CODE ? { setupCode: DAYMARK_SETUP_CODE } : {}), log: message => console.error(message) });
  startCollector(app);
  app.server.listen(Number(PORT), HOST, () => {
    console.log(`Daymark is at ${address}`);
    if (store.isNew()) console.log(`Nobody owns it yet. Open this to set it up:\n${address}/signin/#setup=${app.setupCode}`);
  });
  const chores = () => daily(store, files).catch(error => console.error(`The daily backup did not work: ${error.message}`));
  let running = store.isNew() ? Promise.resolve() : chores();
  const clock = setInterval(() => { running = running.then(chores); }, 864e5 / 4);
  stopWith(async () => { clearInterval(clock); await app.stop(); await running; store.close(); });
}
