// One-time switch from the demo dataset to a clean live database:
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='...' ADMIN_NAME='Your Name' pnpm --filter @kaieteur/api go-live -- --yes
// Backs the database up first, then removes everything and creates the owner account. Stop the API while it runs.
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { Store } from './db.ts';
import { goLive, isLive } from './seed.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const dbPath = resolve(here, '..', process.env.API_DB_PATH ?? 'data/kaieteur-demo.db');
const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;

if (!process.argv.includes('--yes')) {
  console.error(`[go-live] This deletes every user, post, comment, event and order in ${dbPath}.\n[go-live] A backup is written first. Run again with --yes to continue.`);
  process.exit(1);
}
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('[go-live] Set ADMIN_EMAIL and ADMIN_PASSWORD for the owner account.');
  process.exit(1);
}

const store = new Store(dbPath);
try {
  if (isLive(store)) throw new Error('This database is already live, so it holds real users. It was not touched.');
  // Kept outside the rotating migration backups, so a later deploy never deletes it.
  const backup = join(dirname(dbPath), `before-go-live-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
  store.backup(backup);
  console.log(`[go-live] backup written to ${backup}`);
  await goLive(store, { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, name: ADMIN_NAME });
  console.log(`[go-live] done. Sign in to the dashboard as ${ADMIN_EMAIL}. Demo data will not be added again.`);
} catch (e) {
  console.error(`[go-live] FAILED, nothing was changed: ${(e as Error).message}`);
  process.exitCode = 1;
} finally {
  store.close();
}
