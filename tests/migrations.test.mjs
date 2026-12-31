import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from '../server/store.js';

test('a team database upgrades once, preserving records and refusing future versions', () => {
  const sql = new DatabaseSync(':memory:');
  try {
    migrate(sql);
    sql.exec(`DROP TABLE page_versions; DROP INDEX records_by_rev; DROP INDEX batches_by_age; DROP INDEX sessions_by_expiry; DROP INDEX invites_by_expiry;
      UPDATE meta SET value='1' WHERE key='schema';
      INSERT INTO records(kind,id,data,rev) VALUES('notes','keep','{}',17);`);
    migrate(sql);
    migrate(sql);
    assert.equal(sql.prepare("SELECT value FROM meta WHERE key='schema'").get().value, '3');
    assert.equal(sql.prepare('SELECT rev FROM records').get().rev, 17);
    sql.exec("UPDATE meta SET value='99' WHERE key='schema'");
    assert.throws(() => migrate(sql), /newer/);
    assert.equal(sql.prepare("SELECT value FROM meta WHERE key='schema'").get().value, '99');
  } finally { sql.close(); }
});

test('a migration that fails halfway rolls back its DDL and its version', () => {
  const sql = new DatabaseSync(':memory:');
  try {
    sql.exec("CREATE TABLE meta(key TEXT PRIMARY KEY,value TEXT); INSERT INTO meta VALUES ('schema','1'); CREATE TABLE batches(at INTEGER)");
    assert.throws(() => migrate(sql), /sessions/);
    assert.equal(sql.prepare("SELECT value FROM meta WHERE key='schema'").get().value, '1');
    assert.equal(sql.prepare("SELECT name FROM sqlite_schema WHERE name='batches_by_age'").get(), undefined);
  } finally { sql.close(); }
});

test('upgrading an on-disk team keeps a readable snapshot at the prior version', async t => {
  const { mkdtemp, readdir, rm } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const { tmpdir } = await import('node:os');
  const { openStore } = await import('../server/store.js');
  const folder = await mkdtemp(join(tmpdir(), 'daymark-upgrade-'));
  t.after(() => rm(folder, { recursive: true }));
  const path = join(folder, 'daymark.db');
  const previous = new DatabaseSync(path);
  migrate(previous);
  previous.exec(`DROP TABLE page_versions; DROP INDEX records_by_rev; UPDATE meta SET value='2' WHERE key='schema';
    INSERT INTO records(kind,id,data,rev) VALUES('notes','keep','{"id":"keep","blocks":[]}',17)`);
  previous.close();
  const next = openStore(path);
  assert.equal(next.schema(), 3);
  assert.equal(next.history('keep', 17).page.id, 'keep');
  next.close();
  openStore(path).close();
  const copies = (await readdir(folder)).filter(name => name.startsWith('daymark.db.before-v3-'));
  assert.equal(copies.length, 1);
  const original = new DatabaseSync(join(folder, copies[0]), { readOnly: true });
  assert.equal(original.prepare("SELECT value FROM meta WHERE key='schema'").get().value, '2');
  assert.equal(original.prepare("SELECT rev FROM records WHERE id='keep'").get().rev, 17);
  original.close();
});
