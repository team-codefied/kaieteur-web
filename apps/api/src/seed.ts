import { buildSeed, DEMO_CREDENTIALS } from '@kaieteur/shared/seed';
import type { Store } from './db.ts';
import { hashPassword, type Credential } from './auth.ts';

/**
 * Adds seed documents that this database has never received. Idempotent:
 *  - a document that already exists is left exactly as it is (edits, new passwords and settings are kept);
 *  - a seed document that someone deleted is not brought back, because each one is only inserted once;
 *  - new documents added to the seed in a later release appear on the next run.
 * Changing a document that already exists is the job of a migration (src/migrations).
 * Returns how many documents were inserted.
 */
export async function ensureSeeded(store: Store, now = new Date()): Promise<number> {
  const done = store.seededKeys();
  const seed = buildSeed(now);
  const pending: { col: string; doc: { id: string } }[] = [];
  for (const [col, docs] of Object.entries(seed)) {
    for (const doc of docs as { id: string }[]) if (!done.has(`${col}:${doc.id}`)) pending.push({ col, doc });
  }
  // Hashing passwords is slow, so only do it for accounts that still need a login.
  for (const d of DEMO_CREDENTIALS) {
    if (done.has(`credentials:${d.userId}`)) continue;
    const c: Credential = { id: d.userId, email: d.email, hash: await hashPassword(d.password) };
    pending.push({ col: 'credentials', doc: c });
  }
  if (!pending.length) return 0;
  let inserted = 0;
  store.transaction(() => {
    for (const { col, doc } of pending) {
      if (store.insertIfMissing(col, doc)) inserted++;
      store.markSeeded(col, doc.id);
    }
    store.setMeta('seededAt', now.toISOString());
  });
  return inserted;
}
