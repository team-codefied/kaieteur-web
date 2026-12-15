// Wipes the demo database and reseeds it: `pnpm --filter @kaieteur/api reset`
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { Store } from './db.ts';
import { ensureSeeded } from './seed.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const store = new Store(resolve(here, '..', process.env.API_DB_PATH ?? 'data/kaieteur-demo.db'));
store.wipe();
await ensureSeeded(store);
store.close();
console.log('[api] demo database reset');
