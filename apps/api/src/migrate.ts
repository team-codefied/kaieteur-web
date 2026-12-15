// Brings a database up to date: runs pending migrations, then adds any new seed data.
// Safe to run any number of times. Used on start-up, by `pnpm migrate`, and by the deploy script.
import type { Store } from './db.ts';
import { migrations as all } from './migrations/index.ts';
import type { Migration } from './migrations/types.ts';
import { ensureSeeded } from './seed.ts';

/** Runs the migrations that have not run on this database yet. Returns their ids. */
export async function runMigrations(store: Store, list: Migration[] = all, log: (m: string) => void = () => {}): Promise<string[]> {
  const ids = list.map((m) => m.id);
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate migration id');
  if ([...ids].sort().join() !== ids.join()) throw new Error('Migrations must be listed in id order');
  const done = store.appliedMigrations();
  const ran: string[] = [];
  for (const m of list) {
    if (done.has(m.id)) continue;
    try {
      await store.transactionAsync(async () => {
        await m.up(store);
        store.recordMigration(m.id);
      });
    } catch (e) {
      throw new Error(`Migration ${m.id} failed and was rolled back: ${(e as Error).message}`, { cause: e });
    }
    log(`[migrate] applied ${m.id}`);
    ran.push(m.id);
  }
  return ran;
}

/** Migrations first, then new seed data. */
export async function prepareDatabase(store: Store, log: (m: string) => void = () => {}) {
  const ran = await runMigrations(store, all, log);
  const seeded = await ensureSeeded(store);
  if (seeded) log(`[migrate] added ${seeded} new seed document(s)`);
  return { migrations: ran, seeded };
}
