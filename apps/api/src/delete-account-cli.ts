// For deletion requests that arrive by email: `pnpm --filter @kaieteur/api delete-account -- person@example.com --yes`
import { join, dirname } from 'node:path';
import type { User } from '@kaieteur/shared';
import { Store } from './db.ts';
import { deleteAccount } from './delete-account.ts';

const email = process.argv.find((a) => a.includes('@'))?.toLowerCase();
if (!email || !process.argv.includes('--yes')) {
  console.error('Usage: delete-account -- <email> --yes   (this permanently removes that account)');
  process.exit(1);
}
const dbPath = process.env.API_DB_PATH ?? 'data/kaieteur-demo.db';
const store = new Store(dbPath);
const cred = store.find<{ id: string; email: string }>('credentials', (c) => c.email.toLowerCase() === email);
const user = cred && store.get<User>('users', cred.id);
if (!user || user.role === 'owner') {
  console.error(user ? 'The owner account cannot be deleted.' : 'No account uses that email.');
  store.close();
  process.exit(1);
}
deleteAccount(store, user, process.env.API_UPLOADS_DIR ?? join(dirname(dbPath), 'uploads'));
store.close();
console.log(`[delete-account] ${email} and their content were deleted.`);
