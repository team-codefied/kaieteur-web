import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Role, Session, User } from '@kaieteur/shared';
import type { Store } from './db.ts';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export interface Credential {
  id: string; // = userId
  email: string;
  hash: string; // scrypt$<salt b64>$<hash b64>
}

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [alg, saltB64, hashB64] = stored.split('$');
  if (alg !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(pw, Buffer.from(saltB64, 'base64'), expected.length);
  return timingSafeEqual(expected, actual);
}

const SESSION_DAYS = 30;

export function createSession(store: Store, userId: string): Session & { id: string } {
  const token = randomBytes(32).toString('base64url');
  const s = { id: token, token, userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5).toISOString() };
  return store.put('sessions', s);
}

export function userForToken(store: Store, token: string | undefined): User | null {
  if (!token) return null;
  const s = store.get<Session & { id: string }>('sessions', token);
  if (!s) return null;
  if (new Date(s.expiresAt) < new Date()) {
    store.remove('sessions', token);
    return null;
  }
  const u = store.get<User>('users', s.userId);
  if (!u || u.status === 'banned') return null;
  return u;
}

const RANK: Record<Role, number> = { member: 0, creator: 1, moderator: 2, admin: 3, owner: 4 };

/** Central authorisation check shared by every route. */
export function can(user: User | null, action: 'moderate' | 'admin' | 'owner'): boolean {
  if (!user) return false;
  const need = action === 'moderate' ? 2 : action === 'admin' ? 3 : 4;
  return RANK[user.role] >= need;
}
