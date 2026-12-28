// Passwords, tokens, and how often someone may try. Nothing here knows about HTTP or the database.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const cost = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `${salt.toString('base64url')}.${(await derive(password.normalize('NFKC'), salt, 32, cost)).toString('base64url')}`;
}
// Someone who does not exist takes as long to check as someone who does.
const nobody = await hashPassword(randomBytes(12).toString('hex'));
export async function checkPassword(password, stored) {
  const [salt, hash] = (stored || nobody).split('.').map(part => Buffer.from(part, 'base64url'));
  const right = timingSafeEqual(await derive(password.normalize('NFKC'), salt, 32, cost), hash);
  return Boolean(stored) && right;
}

export const newToken = () => randomBytes(32).toString('base64url');
// Only this is stored, so a copy of the database holds no working links or sessions.
export const fingerprint = token => createHash('sha256').update(String(token)).digest('base64url');
export const sameToken = (left, right) => timingSafeEqual(Buffer.from(fingerprint(left)), Buffer.from(fingerprint(right)));

// Allows `limit` failures for each key in `span` milliseconds.
export function createLimiter({ limit, span, now = Date.now }) {
  const seen = new Map();
  const recent = key => (seen.get(key) || []).filter(at => at > now() - span);
  return {
    blocked: key => recent(key).length >= limit,
    fail(key) {
      if (seen.size > 5000) for (const old of [...seen.keys()]) if (!recent(old).length) seen.delete(old);
      seen.set(key, [...recent(key), now()]);
    },
    clear: key => seen.delete(key),
  };
}
