// The directory protects the host copies. Different container users read the
// individual files mounted by Compose. Never print or overwrite credentials.
import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync, chmodSync } from 'node:fs';
const path = new URL('../../.env.monitoring/', import.meta.url);
mkdirSync(path, { mode: 0o700 });
for (const name of ['daymark_metrics', 'grafana_password']) {
  const file = new URL(name, path);
  writeFileSync(file, randomBytes(32).toString('base64url') + '\n', { mode: 0o444, flag: 'wx' });
  chmodSync(file, 0o444);
}
console.log('Credentials created in .env.monitoring/. Keep this directory private.');
