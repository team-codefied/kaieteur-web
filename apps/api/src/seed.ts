import { buildSeed, DEFAULT_SETTINGS, DEMO_CREDENTIALS } from '@kaieteur/shared/seed';
import { passwordProblems, type Me } from '@kaieteur/shared';
import { buildLiveSeed } from './live.ts';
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
  // A database that has gone live never receives demo data again (see go-live.ts).
  const live = isLive(store);
  const seed = live ? buildLiveSeed(now) : buildSeed(now);
  const pending: { col: string; doc: { id: string } }[] = [];
  for (const [col, docs] of Object.entries(seed)) {
    for (const doc of docs as { id: string }[]) if (!done.has(`${col}:${doc.id}`)) pending.push({ col, doc });
  }
  // Hashing passwords is slow, so only do it for accounts that still need a login.
  for (const d of live ? [] : DEMO_CREDENTIALS) {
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

export const isLive = (store: Store) => store.getMeta('mode') === 'live';

/** Replaces everything in the database with the live starting set and one owner account. All or nothing. */
export async function goLive(store: Store, owner: { email: string; password: string; name?: string }, now = new Date()) {
  const email = owner.email.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('ADMIN_EMAIL is not an email address');
  const weak = passwordProblems(owner.password);
  if (weak) throw new Error(`ADMIN_PASSWORD: ${weak}`);
  const name = owner.name?.trim() || 'Kaieteur Admin';
  const user: Me = {
    id: 'u_owner', name, username: 'kaieteur', email, avatar: '/media/emblem-192.webp', cover: '/media/hero-communities.webp',
    bio: '', location: '', country: 'Guyana', language: 'English', role: 'owner', status: 'active', verified: true,
    interests: [], followers: 0, following: 0, postsCount: 0, joinedAt: now.toISOString(), lastActiveAt: now.toISOString(),
    settings: structuredClone(DEFAULT_SETTINGS), onboarded: true,
  } as Me;
  const hash = await hashPassword(owner.password);
  await store.transactionAsync(async () => {
    store.wipe();
    store.setMeta('mode', 'live');
    await ensureSeeded(store, now);
    store.put('users', user);
    store.put<Credential>('credentials', { id: user.id, email, hash });
  });
}
