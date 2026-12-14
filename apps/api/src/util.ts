import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { PublicUser, User } from '@kaieteur/shared';

export type Env = { Variables: { user: User | null } };

export const toPublic = (u: User): PublicUser => ({
  id: u.id, name: u.name, username: u.username, avatar: u.avatar, cover: u.cover, bio: u.bio, location: u.location,
  verified: u.verified, interests: u.interests, followers: u.followers, following: u.following, postsCount: u.postsCount, role: u.role,
});

export const list = (v?: string) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : undefined);
export const num = (v?: string) => (v == null || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v));
export const bool = (v?: string) => v === 'true' || v === '1';

export const bad = (c: Context, fields: Record<string, string>, error = 'Please check the highlighted fields.') =>
  c.json({ error, fields }, 422);

/** Parse a JSON object body. Anything else (invalid JSON, arrays, null) becomes {} so validation reports field errors instead of a 500. */
export async function readBody(c: Context): Promise<Record<string, any>> {
  const b: unknown = await c.req.json().catch(() => null);
  return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, any>) : {};
}

/** Throws a JSON error response; handled by app.onError. */
export function fail(status: 400 | 401 | 403 | 404 | 409 | 413 | 415, message: string): never {
  throw new HTTPException(status, { message });
}

export function requireUser(c: Context<Env>): User {
  const u = c.get('user');
  if (!u) fail(401, 'Please sign in to continue.');
  return u;
}

export const nowIso = () => new Date().toISOString();
