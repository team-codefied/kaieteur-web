import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/db.ts';
import { createApp } from '../src/app.ts';
import { ensureSeeded } from '../src/seed.ts';

// App (Phase 2) endpoints, exercised as the demo member Daniel.
let store: Store;
let app: ReturnType<typeof createApp>;
let uploads: string;
let token = '';

const auth = (init: RequestInit = {}): RequestInit => ({ ...init, headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...(init.headers ?? {}) } });
const get = (path: string) => app.request(path, auth());
const send = (method: string, path: string, body?: unknown) => app.request(path, auth({ method, body: body === undefined ? undefined : JSON.stringify(body) }));

before(async () => {
  store = new Store(':memory:');
  await ensureSeeded(store);
  uploads = mkdtempSync(join(tmpdir(), 'kaieteur-uploads-'));
  app = createApp(store, { uploadsDir: uploads });
  const r = await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'daniel@kaieteur.demo', password: 'Kaieteur2026!' }) });
  token = (await r.json()).token;
});
after(() => { store.close(); rmSync(uploads, { recursive: true, force: true }); });

test('member endpoints require a session (the public feed does not)', async () => {
  assert.equal((await app.request('/api/feed')).status, 200);
  for (const p of ['/api/me', '/api/me/counts', '/api/threads', '/api/notifications', '/api/me/saved']) assert.equal((await app.request(p)).status, 401, p);
  assert.equal((await app.request('/api/posts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401);
});

test('feed is personalised and likes round-trip', async () => {
  const feed = await (await get('/api/feed?filter=following')).json();
  assert.ok(feed.items.length > 0);
  const p = feed.items.find((x: any) => !x.liked);
  const on = await (await send('POST', `/api/posts/${p.id}/like`, {})).json();
  assert.deepEqual(on, { liked: true, likes: p.likes + 1 });
  const again = await (await send('POST', `/api/posts/${p.id}/like`, {})).json();
  assert.equal(again.likes, p.likes + 1, 'liking twice must not double count');
  const off = await (await send('DELETE', `/api/posts/${p.id}/like`)).json();
  assert.equal(off.likes, p.likes);
});

test('posts and comments are validated', async () => {
  assert.equal((await send('POST', '/api/posts', { text: '' })).status, 422);
  assert.equal((await send('POST', '/api/posts', { text: 'x', media: ['https://evil.example/a.jpg'] })).status, 422, 'only server media paths');
  const created = await send('POST', '/api/posts', { text: 'Hello from the tests', tags: ['Nature'] });
  assert.equal(created.status, 201);
  const post = await created.json();
  assert.equal(post.mine, true);
  assert.equal((await send('POST', `/api/posts/${post.id}/comments`, { text: '   ' })).status, 422);
  assert.equal((await send('POST', `/api/posts/${post.id}/comments`, { text: 'Nice!' })).status, 201);
  assert.equal((await (await get(`/api/posts/${post.id}`)).json()).comments, 1);
  assert.equal((await send('DELETE', `/api/posts/${post.id}`)).status, 200);
  assert.equal((await get(`/api/posts/${post.id}`)).status, 404);
});

test('cannot delete someone else\'s post', async () => {
  const feed = await (await get('/api/feed?filter=for-you')).json();
  const other = feed.items.find((x: any) => !x.mine);
  assert.equal((await send('DELETE', `/api/posts/${other.id}`)).status, 403);
});

test('follow and unfollow update counts; cannot follow yourself', async () => {
  const { user } = await (await get('/api/users/kenow')).json();
  const was = user.isFollowing;
  const r = await (await send(was ? 'DELETE' : 'POST', `/api/users/${user.id}/follow`, was ? undefined : {})).json();
  assert.equal(r.isFollowing, !was);
  assert.equal(r.followers, user.followers + (was ? -1 : 1));
  assert.equal((await send('POST', '/api/users/u_dcarter/follow', {})).status, 400);
});

test('private communities create a join request instead of membership', async () => {
  const list = await (await app.request('/api/communities?pageSize=50')).json();
  const priv = list.items.find((c: any) => c.privacy === 'private');
  const r = await (await send('POST', `/api/communities/${priv.id}/join`, {})).json();
  assert.equal(r.joined, false);
  assert.equal(r.requested, true);
});

test('RSVP toggles and pending events are hidden from others', async () => {
  const ev = (await (await get('/api/events?pageSize=50')).json()).items.find((e: any) => e.rsvp === null && e.goingCount < e.capacity);
  const going = await (await send('POST', `/api/events/${ev.id}/rsvp`, { status: 'going' })).json();
  assert.equal(going.rsvp, 'going');
  assert.equal(going.goingCount, ev.goingCount + 1);
  const off = await (await send('DELETE', `/api/events/${ev.id}/rsvp`)).json();
  assert.equal(off.rsvp, null);

  const start = new Date(Date.now() + 7 * 864e5).toISOString();
  assert.equal((await send('POST', '/api/events', { title: 'x' })).status, 422);
  const created = await send('POST', '/api/events', { title: 'Test meetup', description: 'A meetup created by the automated tests.', type: 'meetup', startDate: start, locationName: 'Georgetown', country: 'Guyana', capacity: 10, price: 0 });
  assert.equal(created.status, 201);
  const e = await created.json();
  assert.equal(e.status, 'pending');
  assert.equal((await get(`/api/events/${e.slug}`)).status, 200, 'organiser can see it');
  assert.equal((await app.request(`/api/events/${e.slug}`)).status, 404, 'public cannot');
});

test('messages: send, unread counts and read receipts', async () => {
  const before = await (await get('/api/me/counts')).json();
  const threads = await (await get('/api/threads?tab=unread')).json();
  assert.ok(threads.length > 0);
  await get(`/api/threads/${threads[0].id}`); // opening marks as read
  const afterOpen = await (await get('/api/me/counts')).json();
  assert.equal(afterOpen.messages, before.messages - 1, 'badge counts conversations with unread messages');
  assert.equal((await send('POST', `/api/threads/${threads[0].id}/messages`, { text: '' })).status, 422);
  const m = await send('POST', `/api/threads/${threads[0].id}/messages`, { text: 'Hello!' });
  assert.equal(m.status, 201);
  assert.equal((await get('/api/threads/t_does_not_exist')).status, 404);
});

test('password change checks the current password', async () => {
  assert.equal((await send('POST', '/api/me/password', { current: 'wrong-pass1', next: 'NewPass2027', confirm: 'NewPass2027' })).status, 422);
  assert.equal((await send('POST', '/api/me/password', { current: 'Kaieteur2026!', next: 'short', confirm: 'short' })).status, 422);
});

test('settings and profile updates are validated', async () => {
  const me = await (await send('PATCH', '/api/me/settings', { privateAccount: true, currency: 'BTC' })).json();
  assert.equal(me.settings.privateAccount, true);
  assert.equal(me.settings.currency, 'GBP', 'unknown currency is ignored');
  assert.equal((await send('PATCH', '/api/me', { username: 'Bad Name!' })).status, 422);
  const taken = await send('PATCH', '/api/me', { username: 'liam.explores' });
  assert.equal(taken.status, 422);
  assert.ok((await taken.json()).fields.username);
});

test('uploads accept small images only', async () => {
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const r = await send('POST', '/api/uploads', { dataUrl: png });
  assert.equal(r.status, 201);
  const { url } = await r.json();
  assert.match(url, /^\/uploads\/[\w.-]+\.png$/);
  assert.ok(existsSync(join(uploads, url.replace('/uploads/', ''))));
  assert.equal((await send('POST', '/api/uploads', { dataUrl: 'data:text/html;base64,PGgxPg==' })).status, 415);
});

test('trip planner and ads', async () => {
  assert.equal((await send('POST', '/api/trips/generate', { destination: '', startDate: '', endDate: '', travellers: 0 })).status, 422);
  const plan = await (await send('POST', '/api/trips/generate', { destination: 'Kaieteur Falls', startDate: '2027-01-10', endDate: '2027-01-13', travellers: 2, interests: ['Nature'] })).json();
  assert.equal(plan.days.length, 4);
  const saved = await send('POST', '/api/trips', { ...plan });
  assert.equal(saved.status, 201);
  assert.equal((await send('POST', '/api/ads', { goal: 'community-growth' })).status, 422);
});
