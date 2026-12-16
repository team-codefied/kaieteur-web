import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Store } from '../src/db.ts';
import { ensureSeeded, goLive } from '../src/seed.ts';
import { prepareDatabase, runMigrations } from '../src/migrate.ts';
import type { Migration } from '../src/migrations/types.ts';

const tmpDb = () => join(mkdtempSync(join(tmpdir(), 'kaieteur-')), 'test.db');

test('seeding: first run fills an empty database, later runs add nothing', async () => {
  const store = new Store(':memory:');
  const first = await ensureSeeded(store);
  assert.ok(first > 100);
  assert.equal(await ensureSeeded(store), 0);
  assert.equal(await prepareDatabase(store).then((r) => r.seeded), 0);
});

test('seeding keeps edits, changed passwords and deletions', async () => {
  const store = new Store(':memory:');
  await ensureSeeded(store);
  const user = store.all<{ id: string; name: string }>('users')[0];
  store.patch('users', user.id, { name: 'Edited on the server' });
  const cred = store.all<{ id: string; hash: string }>('credentials')[0];
  store.patch('credentials', cred.id, { hash: 'changed-hash' });
  const gone = store.all<{ id: string }>('articles')[0];
  store.remove('articles', gone.id);
  await ensureSeeded(store);
  assert.equal(store.get<{ name: string }>('users', user.id)?.name, 'Edited on the server');
  assert.equal(store.get<{ hash: string }>('credentials', cred.id)?.hash, 'changed-hash');
  assert.equal(store.get('articles', gone.id), null);
});

test('seeding adds documents that are new, and fills a database seeded before the ledger existed', async () => {
  const file = tmpDb();
  const store = new Store(file);
  await ensureSeeded(store);
  const user = store.all<{ id: string; name: string }>('users')[0];
  store.patch('users', user.id, { name: 'Kept' });
  const missing = store.all<{ id: string }>('events')[0];
  store.remove('events', missing.id);
  store.close();
  // Old database: data present, but no record of what was seeded and one seed document missing.
  const raw = new DatabaseSync(file);
  raw.exec('DELETE FROM seeded');
  raw.close();
  const again = new Store(file);
  const added = await ensureSeeded(again);
  assert.equal(added, 1);
  assert.ok(again.get('events', missing.id));
  assert.equal(again.get<{ name: string }>('users', user.id)?.name, 'Kept');
  assert.equal(await ensureSeeded(again), 0);
  again.close();
});

const mig = (id: string, up: Migration['up']): Migration => ({ id, up });

test('migrations run once, in order, and are remembered', async () => {
  const store = new Store(':memory:');
  const calls: string[] = [];
  const list = [mig('0001-a', () => { calls.push('a'); }), mig('0002-b', async () => { calls.push('b'); })];
  assert.deepEqual(await runMigrations(store, list), ['0001-a', '0002-b']);
  assert.deepEqual(await runMigrations(store, list), []);
  const more = [...list, mig('0003-c', () => { calls.push('c'); })];
  assert.deepEqual(await runMigrations(store, more), ['0003-c']);
  assert.deepEqual(calls, ['a', 'b', 'c']);
});

test('a failing migration is rolled back and not recorded, and the next run tries it again', async () => {
  const store = new Store(':memory:');
  store.put('things', { id: 't1', n: 1 } as { id: string });
  let fail = true;
  const list = [mig('0001-x', (s) => { s.patch('things', 't1', { n: 2 }); if (fail) throw new Error('boom'); })];
  await assert.rejects(() => runMigrations(store, list), /0001-x failed and was rolled back: boom/);
  assert.equal(store.get<{ n: number }>('things', 't1')?.n, 1);
  assert.equal(store.appliedMigrations().size, 0);
  fail = false;
  await runMigrations(store, list);
  assert.equal(store.get<{ n: number }>('things', 't1')?.n, 2);
});

test('migration list problems are caught', async () => {
  const store = new Store(':memory:');
  await assert.rejects(() => runMigrations(store, [mig('0001-a', () => {}), mig('0001-a', () => {})]), /Duplicate/);
  await assert.rejects(() => runMigrations(store, [mig('0002-b', () => {}), mig('0001-a', () => {})]), /id order/);
});

test('backup writes a readable copy of the database', async () => {
  const file = tmpDb();
  const store = new Store(file);
  await ensureSeeded(store);
  const copy = join(file, '..', 'backups', 'copy.db');
  store.backup(copy);
  assert.ok(existsSync(copy));
  const restored = new Store(copy);
  assert.equal(restored.all('users').length, store.all('users').length);
  restored.close();
  store.close();
});

test('go-live removes demo data, keeps one owner, and demo data never comes back', async () => {
  const store = new Store(':memory:');
  await ensureSeeded(store);
  await assert.rejects(goLive(store, { email: 'owner@example.com', password: 'short' }));
  assert.ok(store.all('posts').length > 0, 'a rejected run changes nothing');
  await goLive(store, { email: 'Owner@Example.com', password: 'A-long-passw0rd!' });
  await prepareDatabase(store);
  assert.deepEqual(store.all<{ id: string; role: string }>('users').map((u) => u.role), ['owner']);
  assert.equal(store.all<{ id: string; email: string }>('credentials')[0].email, 'owner@example.com');
  for (const col of ['posts', 'comments', 'likes', 'events', 'communities', 'orders', 'notifications', 'demo_metrics']) assert.equal(store.all(col).length, 0, col);
  assert.ok(store.all('articles').length > 0);
});
