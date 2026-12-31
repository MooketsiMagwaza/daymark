// The team's files. Each is kept once, under a name worked out from what is in it, so the same file added twice takes no extra room and a stored file never changes.
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { copyFile, link, mkdir, readdir, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Refused } from './store.js';

const name = /^[0-9a-f]{64}$/;
export const isFileName = value => typeof value === 'string' && name.test(value);
const mega = 1e6;

export async function openFiles(folder, { each = 50 * mega, all = 5 * 1e3 * mega, now = Date.now, reading = false } = {}) {
  const waiting = join(folder, 'incoming');
  const unusedMark = id => `${place(id)}.unused`;
  const place = id => join(folder, id.slice(0, 2), id);
  // Half-received files from before a restart are of no use to anyone.
  if (!reading) await rm(waiting, { recursive: true, force: true });
  await mkdir(waiting, { recursive: true, mode: 0o700 });
  const list = async () => (await readdir(folder, { recursive: true, withFileTypes: true })).filter(entry => entry.isFile() && isFileName(entry.name)).map(entry => entry.name);
  const sizeOf = id => stat(place(id)).then(found => found.size, () => null);
  let used = 0;
  for (const id of await list()) used += await sizeOf(id) || 0;
  let coming = 0; // bytes being received now, so many at once cannot pass the limit together

  return {
    limits: { each, all },
    used: () => used,
    has: async id => isFileName(id) && await sizeOf(id) !== null,
    async add(stream) {
      const draft = join(waiting, randomUUID());
      const out = createWriteStream(draft, { mode: 0o600, flags: 'wx' });
      const hash = createHash('sha256');
      let size = 0;
      let failed = null;
      out.on('error', error => { failed = error; });
      try {
        for await (const part of stream) {
          size += part.length;
          coming += part.length;
          if (size > each) throw new Refused(`Files can be up to ${Math.floor(each / mega)} MB here.`, 413);
          if (used + coming > all) throw new Refused('The team’s storage is full. Delete files, or ask whoever runs the server for more room.', 507);
          if (failed) throw failed;
          if (!out.write(part)) await new Promise(done => { const go = () => { out.off('drain', go); out.off('error', go); done(); }; out.once('drain', go); out.once('error', go); });
          hash.update(part);
        }
        await new Promise((done, fail) => { out.once('error', fail); out.end(done); });
        if (!size) throw new Refused('That file is empty.');
        const id = hash.digest('hex');
        if (await sizeOf(id) === null) {
          await mkdir(join(folder, id.slice(0, 2)), { recursive: true, mode: 0o700 });
          await rename(draft, place(id));
          used += size;
        } else await rm(unusedMark(id), { force: true });
        return { store: id, size };
      } finally {
        coming -= size;
        // The disk may still be making the draft when it is refused, so wait until it is closed before removing it.
        if (!out.closed) await new Promise(done => { out.once('close', done); out.destroy(); });
        await rm(draft, { force: true });
      }
    },
    // `part` is { from, to } or nothing for all of it.
    async read(id, part) {
      const size = isFileName(id) ? await sizeOf(id) : null;
      if (size === null) return null;
      return { size, open: () => createReadStream(place(id), part ? { start: part.from, end: part.to } : {}) };
    },
    // Removes what no record has referred to for a week. Until then, undo still brings the file back.
    async tidy(inUse, age = 7 * 864e5) {
      let gone = 0;
      for (const id of await list()) {
        const marked = await stat(unusedMark(id)).catch(() => null);
        if (inUse.has(id)) { if (marked) await rm(unusedMark(id), { force: true }); continue; }
        if (!marked) { await writeFile(unusedMark(id), ''); continue; }
        if (marked.mtimeMs > now() - age) continue;
        used -= await sizeOf(id) || 0;
        await unlink(place(id));
        await rm(unusedMark(id), { force: true });
        gone += 1;
      }
      return gone;
    },
    // A stored file never changes, so on the same disk a copy is only a second name for it and takes no room.
    async backup(to, independent = false) {
      for (const id of await list()) {
        await mkdir(join(to, id.slice(0, 2)), { recursive: true, mode: 0o700 });
        const copy = join(to, id.slice(0, 2), id);
        if (independent) await copyFile(place(id), copy);
        else await link(place(id), copy).catch(() => copyFile(place(id), copy));
      }
    },
  };
}
