// Wipes the demo database and reseeds it: `pnpm --filter @kaieteur/api reset`
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { Store } from './db.ts';
import { ensureSeeded, isLive } from './seed.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const store = new Store(resolve(here, '..', process.env.API_DB_PATH ?? 'data/kaieteur-demo.db'));
if (isLive(store)) {
  console.error('[api] This is a live database, so it was not reset.');
  process.exit(1);
}
store.wipe();
await ensureSeeded(store);
store.close();
console.log('[api] demo database reset');
