import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/db.ts';
import { createApp } from '../src/app.ts';
import { ensureSeeded } from '../src/seed.ts';

test('deleting an account removes the person and their content, and nothing else breaks', async () => {
  const store = new Store(':memory:');
  await ensureSeeded(store);
  const uploads = mkdtempSync(join(tmpdir(), 'kaieteur-del-'));
  const app = createApp(store, { uploadsDir: uploads });
  const login = async (email: string) => (await (await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'Kaieteur2026!' }) })).json()).token as string;
  const call = (token: string, path: string, method = 'GET', body?: unknown) => app.request(path, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: body ? JSON.stringify(body) : undefined });

  const daniel = await login('daniel@kaieteur.demo');
  const me = await (await call(daniel, '/api/me')).json();
  writeFileSync(join(uploads, 'mine.jpg'), 'x');
  store.patch('users', me.id, { avatar: '/uploads/mine.jpg' });

  assert.equal((await call(daniel, '/api/me', 'DELETE', { password: 'wrong' })).status, 422);
  assert.ok(store.get('users', me.id), 'a wrong password deletes nothing');
  assert.equal((await call(daniel, '/api/me', 'DELETE', { password: 'Kaieteur2026!' })).status, 200);

  assert.equal((await call(daniel, '/api/me')).status, 401);
  assert.equal(await login('daniel@kaieteur.demo'), undefined);
  assert.equal(store.get('users', me.id), null);
  assert.equal(existsSync(join(uploads, 'mine.jpg')), false);
  // No record still points at the deleted person.
  for (const col of ['posts', 'comments', 'likes', 'follows', 'stories', 'memberships', 'rsvps', 'events', 'communities', 'saved', 'trips', 'threads', 'messages', 'notifications', 'reports', 'orders', 'listings', 'streams', 'sessions']) {
    const hit = store.all(col).find((d) => new RegExp(`"(authorId|userId|followerId|followingId|senderId|actorId|ownerId|organizerId|sellerId|buyerId|hostId|reporterId|reportedUserId)":"${me.id}"|"memberIds":\\[[^\\]]*"${me.id}"`).test(JSON.stringify(d)));
    assert.equal(hit, undefined, col);
  }

  const owner = await login('derrick@kaieteur.demo');
  assert.equal((await call(owner, '/api/me', 'DELETE', { password: 'Kaieteur2026!' })).status, 403);
  const paths = ['/api/feed', '/api/explore', '/api/stories', '/api/threads', '/api/notifications', '/api/communities', '/api/events', '/api/search?q=an',
    ...['overview', 'users', 'posts', 'communities', 'events', 'listings', 'orders', 'streams', 'reports', 'notifications', 'analytics', 'monetization'].map((p) => `/api/admin/${p}`),
    ...store.all<{ id: string }>('posts').slice(0, 10).map((p) => `/api/posts/${p.id}`),
    ...store.all<{ id: string; slug: string }>('communities').map((c) => `/api/communities/${c.slug}`),
    ...store.all<{ id: string }>('orders').map((o) => `/api/admin/orders/${o.id}`)];
  for (const p of paths) assert.ok((await call(owner, p)).status < 500, p);
});
