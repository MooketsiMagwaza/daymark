// Starts the team server. `node server/main.js` runs it; `reset <email>` and `backup <file>` are for whoever looks after it.
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp, readSite } from './app.js';
import { openStore } from './store.js';

const { PORT = '4330', HOST = '127.0.0.1', DAYMARK_DATA = 'data', DAYMARK_URL = '', DAYMARK_PROXY = '', DAYMARK_SETUP_CODE } = process.env;
const folder = resolve(DAYMARK_DATA);
mkdirSync(folder, { recursive: true, mode: 0o700 });
const store = openStore(join(folder, 'daymark.db'));
const address = DAYMARK_URL.replace(/\/+$/, '') || `http://localhost:${PORT}`;
const [command, value] = process.argv.slice(2);

if (command === 'reset') {
  const user = store.userByEmail(String(value || '').toLowerCase());
  if (!user) { console.error(value ? `No account uses ${value}.` : 'Say whose: node server/main.js reset name@example.com'); process.exitCode = 1; }
  else console.log(`Open this within a day to choose a new password:\n${address}/signin/#reset=${store.createReset(user.id)}`);
  store.close();
} else if (command === 'backup') {
  if (!value) { console.error('Say where: node server/main.js backup copy.db'); process.exitCode = 1; }
  else { store.backup(resolve(value)); console.log(`Saved a copy to ${resolve(value)}`); }
  store.close();
} else if (command) {
  console.error('Use no argument to start the server, or: reset <email>, backup <file>.');
  process.exitCode = 1;
} else {
  let site;
  try { site = await readSite(fileURLToPath(new URL('../dist', import.meta.url))); }
  catch { console.error('The site has not been built. Run `npm run build` first.'); process.exit(1); }
  const app = createApp({ store, site, address: DAYMARK_URL, proxy: Boolean(DAYMARK_PROXY), ...(DAYMARK_SETUP_CODE ? { setupCode: DAYMARK_SETUP_CODE } : {}), log: message => console.error(message) });
  app.server.listen(Number(PORT), HOST, () => {
    console.log(`Daymark is at ${address}`);
    if (store.isNew()) console.log(`Nobody owns it yet. Open ${address}/signin/ and use the setup code ${app.setupCode}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => { await app.stop(); store.close(); process.exit(0); });
}
