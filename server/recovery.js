// Publish a copy only after the last file has arrived. A restore never writes into live data.
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, lstat, mkdir, mkdtemp, readdir, rename, rm, stat } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isFileName } from './files.js';
import { openStore } from './store.js';

async function inspect(path) {
  try { return await lstat(path); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}

async function publish(to, build) {
  const vacant = async () => {
    if (await inspect(to)) throw new Error(`${to} is already there. Choose a new name.`);
  };
  await vacant();
  await mkdir(dirname(to), { recursive: true, mode: 0o700 });
  const draft = await mkdtemp(join(dirname(to), `.${basename(to)}-`));
  try {
    await build(draft);
    await vacant();
    await rename(draft, to);
  } catch (error) {
    await rm(draft, { recursive: true, force: true });
    throw error;
  }
}

export function backup(to, store, files, independent = false) {
  return publish(to, async draft => {
    store.backup(join(draft, 'daymark.db'));
    await mkdir(join(draft, 'files'), { mode: 0o700 });
    await files.backup(join(draft, 'files'), independent);
  });
}

export function restore(from, to) {
  return publish(to, async draft => {
    const db = join(draft, 'daymark.db');
    const source = join(from, 'daymark.db');
    if (!(await inspect(source))?.isFile()) throw new Error('Missing daymark.db in backup.');
    if (await inspect(source + '-wal')) throw new Error('Use a completed backup, not a running database.');
    await copyFile(source, db);
    const sql = new DatabaseSync(db, { readOnly: true });
    try {
      if (sql.prepare('PRAGMA quick_check').get().quick_check !== 'ok'
        || !sql.prepare("SELECT value FROM meta WHERE key='schema'").get()
        || sql.prepare('PRAGMA foreign_key_check').get()) throw new Error('Invalid Daymark database.');
    } finally { sql.close(); }
    // Run any upgrade against the copy. Rebuild only the files the workspace needs.
    const store = openStore(db);
    let ids;
    try { ids = [...store.filesInUse()].filter(isFileName); }
    finally { store.close(); }
    const files = join(from, 'files');
    await mkdir(join(draft, 'files'), { mode: 0o700 });
    if (ids.length && !(await inspect(files))?.isDirectory()) throw new Error('Missing files in backup.');
    for (const id of ids) {
      const dir = id.slice(0, 2);
      const file = join(files, dir, id);
      if (!(await inspect(join(files, dir)))?.isDirectory() || !(await inspect(file))?.isFile()) throw new Error(`Missing file in backup: ${id}`);
      const target = join(draft, 'files', dir);
      await mkdir(target, { recursive: true, mode: 0o700 });
      await copyFile(file, join(target, id));
      const hash = createHash('sha256');
      for await (const chunk of createReadStream(join(target, id))) hash.update(chunk);
      if (hash.digest('hex') !== id) throw new Error(`Damaged file in backup: ${id}`);
    }
  });
}

// An external root must already be mounted. Never fall back to writing into an absent mount.
export async function rotate(place, count, store, files, independent = false, day = new Date().toISOString().slice(0, 10)) {
  if (independent && !(await stat(dirname(place))).isDirectory()) throw new Error('Backup root unavailable.');
  const today = join(place, day);
  if (!await inspect(today)) await backup(today, store, files, independent);
  if (!(await lstat(today)).isDirectory() || !(await lstat(join(today, 'daymark.db'))).isFile()) throw new Error('Incomplete daily backup.');
  const kept = (await readdir(place, { withFileTypes: true })).filter(entry => entry.isDirectory() && /^\d{4}-\d\d-\d\d$/.test(entry.name)).map(entry => entry.name).sort();
  for (const name of kept.slice(0, -count)) {
    const old = join(place, name);
    if ((await inspect(join(old, 'daymark.db')))?.isFile()) await rm(old, { recursive: true });
  }
  return Math.floor((await stat(join(today, 'daymark.db'))).mtimeMs / 1000);
}
