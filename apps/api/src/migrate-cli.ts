// `pnpm migrate`: backs up the database, runs pending migrations and adds new seed data.
// The deploy script runs this before restarting the API. Safe to run any number of times.
import { fileURLToPath } from 'node:url';
import { existsSync, readdirSync, statSync, unlinkSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Store } from './db.ts';
import { prepareDatabase } from './migrate.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const dbPath = resolve(here, '..', process.env.API_DB_PATH ?? 'data/kaieteur-demo.db');
const KEEP_BACKUPS = Number(process.env.API_BACKUPS_KEEP ?? 10);

const existed = existsSync(dbPath) && statSync(dbPath).size > 0;
const store = new Store(dbPath);
try {
  // Copy first, so a bad migration can always be undone by putting the copy back.
  if (existed && KEEP_BACKUPS > 0) {
    const dir = join(dirname(dbPath), 'backups');
    const file = join(dir, `${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
    store.backup(file);
    console.log(`[migrate] backup written to ${file}`);
    const old = readdirSync(dir).filter((f) => f.endsWith('.db')).sort().slice(0, -KEEP_BACKUPS);
    for (const f of old) unlinkSync(join(dir, f));
  }
  const r = await prepareDatabase(store, console.log);
  console.log(`[migrate] done: ${r.migrations.length} migration(s) applied, ${r.seeded} seed document(s) added`);
} catch (e) {
  console.error(`[migrate] FAILED: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  store.close();
}
