// A Solo ZIP doubles as an ordinary desktop workspace. The snapshot keeps the
// exact browser records and order, even when Markdown has no equivalent.
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { slug, toFiles } from './format.js';
import { endingOf, isOwn } from './stored.js';
import { repair, SCHEMA, tables } from './workspace.js';

const manifest = '.daymark/solo.json';
const maxFile = 25 * 1024 * 1024;
const maxZip = 128 * 1024 * 1024;
const tooBig = () => { throw new Error('This ZIP exceeds 128 MB. Export JSON and save large files separately.'); };
const invalid = () => { throw new Error('This copy is incomplete or damaged. Nothing was changed.'); };

export function readCopy(raw) {
  if (raw?.schema > SCHEMA) throw new Error('Open this copy in a newer version of Daymark.');
  if (!Array.isArray(raw?.projects) || !Array.isArray(raw.tasks)) invalid();
  const db = repair(raw);
  for (const name of tables) {
    if (name in raw && (!Array.isArray(raw[name]) || db[name].length < raw[name].length)) invalid();
  }
  // Library breadcrumbs follow parent links. A malformed circular chain
  // must never replace a working workspace.
  const parents = new Map(db.files.map(file => [file.id, file.parent]));
  const checked = new Set();
  for (const file of db.files) {
    const path = new Set();
    for (let id = file.id; id && !checked.has(id); id = parents.get(id)) {
      if (path.has(id)) invalid();
      path.add(id);
    }
    for (const id of path) checked.add(id);
  }
  return db;
}

const checksum = async bytes => globalThis.crypto?.subtle
  ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('')
  : null;

export async function makeBackup(db, readFile) {
  const workspace = structuredClone(db);
  const desktop = structuredClone(workspace);
  // Always generate safe, unique directory names even for imported projects.
  for (const project of desktop.projects) project.dir = '';
  toFiles(desktop);
  const entries = Object.create(null);
  const attachments = [];
  let total = 0;
  const add = (path, bytes) => {
    total += bytes.length;
    if (total > maxZip) tooBig();
    entries[path] = bytes;
  };
  for (const file of desktop.files) {
    if (!file.store) continue;
    const blob = await readFile(file);
    if (!blob || blob.size !== file.size || blob.size > maxFile) throw new Error(`Could not include “${file.name}”. Check the file or export JSON instead.`);
    const project = desktop.projects.find(item => item.id === file.project);
    const extension = endingOf(file.name);
    const name = slug(extension ? file.name.slice(0, -extension.length - 1) : file.name, 'file');
    const path = `${project.dir}/files/${attachments.length + 1}-${name}${extension ? '.' + extension : ''}`;
    const bytes = new Uint8Array(await blob.arrayBuffer());
    add(path, bytes);
    attachments.push({ id: file.id, path, checksum: await checksum(bytes) });
    Object.assign(file, { store: '', path, mode: 'kept' });
  }
  for (const [path, { text }] of toFiles(desktop)) add(path, strToU8(text));
  add(manifest, strToU8(JSON.stringify({ version: 1, workspace, attachments })));
  const bytes = zipSync(entries, { level: 0 });
  if (bytes.length > maxZip) tooBig();
  return new Blob([bytes], { type: 'application/zip' });
}

export async function readBackup(file) {
  if (file.size > maxZip) tooBig();
  // Our archives use stored entries. Read only the browser snapshot and
  // attachment bytes. No imported path is ever written to the local disk.
  let total = 0;
  const paths = new Set();
  const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), { filter({ name, size, originalSize, compression }) {
    if (name !== manifest && !/^[^/]+\/files\/[^/]+$/.test(name)) return false;
    if (compression !== 0 || size !== originalSize || size > maxFile || paths.has(name)) invalid();
    total += size;
    if (total > maxZip) tooBig();
    paths.add(name);
    return true;
  } });
  if (!entries[manifest]) invalid();
  const { version, workspace, attachments } = JSON.parse(strFromU8(entries[manifest]));
  if (version !== 1 || !Array.isArray(attachments)) invalid();
  const db = readCopy(workspace);
  const records = new Map(attachments.map(entry => [entry.id, entry]));
  const files = [];
  for (const item of db.files.filter(file => file.store)) {
    const record = records.get(item.id);
    const bytes = entries[record?.path];
    if (!record || record.path === manifest || !paths.delete(record.path) || bytes?.length !== item.size) invalid();
    if (record.checksum && await checksum(bytes) !== record.checksum) invalid();
    if (isOwn(item)) files.push({ item, bytes });
  }
  return { db, files };
}
