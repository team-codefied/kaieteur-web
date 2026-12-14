import { buildSeed, DEMO_CREDENTIALS } from '@kaieteur/shared/seed';
import type { Store } from './db.ts';
import { hashPassword, type Credential } from './auth.ts';

export const SEED_VERSION = '3';

/** Seeds an empty database (or one with an older seed version). Never touches user-created data otherwise. */
export async function ensureSeeded(store: Store, now = new Date()) {
  if (store.getMeta('seedVersion') === SEED_VERSION) return false;
  const seed = buildSeed(now);
  for (const [collection, docs] of Object.entries(seed)) store.putMany(collection, docs as { id: string }[]);
  const creds: Credential[] = [];
  for (const d of DEMO_CREDENTIALS) creds.push({ id: d.userId, email: d.email, hash: await hashPassword(d.password) });
  store.putMany('credentials', creds);
  store.setMeta('seedVersion', SEED_VERSION);
  store.setMeta('seededAt', now.toISOString());
  return true;
}
