import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/db.ts';
import { createApp } from '../src/app.ts';
import { ensureSeeded } from '../src/seed.ts';

// Admin dashboard (Phase 3) endpoints, exercised as the owner, a moderator and a member.
let store: Store;
let app: ReturnType<typeof createApp>;
const tokens: Record<string, string> = {};

const login = async (email: string) => {
  const r = await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'Kaieteur2026!' }) });
  return (await r.json()).token as string;
};
const as = (who: string) => ({
  get: (path: string) => app.request(path, { headers: { authorization: `Bearer ${tokens[who]}` } }),
  send: (method: string, path: string, body?: unknown) =>
    app.request(path, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${tokens[who]}` }, body: body === undefined ? undefined : JSON.stringify(body) }),
});
const owner = () => as('owner');
const mod = () => as('mod');
const member = () => as('member');

before(async () => {
  store = new Store(':memory:');
  await ensureSeeded(store);
  // These tests check live counting, so the dashboard's sample headline figures are taken out.
  for (const d of store.all<{ id: string }>('demo_metrics')) store.remove('demo_metrics', d.id);
  app = createApp(store);
  tokens.owner = await login('derrick@kaieteur.demo');
  tokens.mod = await login('moderator@kaieteur.demo');
  tokens.member = await login('daniel@kaieteur.demo');
});
after(() => store.close());

test('admin routes need a staff role, and the level depends on the area', async () => {
  assert.equal((await app.request('/api/admin/overview')).status, 401);
  assert.equal((await member().get('/api/admin/overview')).status, 403);
  assert.equal((await mod().get('/api/admin/overview')).status, 200);
  assert.equal((await mod().get('/api/admin/reports')).status, 200);
  // Moderators can't manage users, money or settings.
  for (const p of ['/api/admin/users', '/api/admin/orders', '/api/admin/analytics', '/api/admin/monetization']) assert.equal((await mod().get(p)).status, 403, p);
  assert.equal((await mod().send('PATCH', '/api/admin/settings', { name: 'X' })).status, 403);
});

test('overview figures come from the data', async () => {
  const o = await (await owner().get('/api/admin/overview')).json();
  const users = store.all('users').length;
  assert.equal(o.kpis.users.value, users);
  assert.equal(o.kpis.users.spark.length, 14);
  assert.equal(o.activeUsers.total, users);
  assert.equal(o.activeUsers.online + o.activeUsers.recent + o.activeUsers.inactive, users);
  assert.equal(o.userGrowth.length, 9);
  assert.ok(o.pending.reports > 0 && o.pending.events > 0);
});

test('users: filter, paginate, create, edit and ban', async () => {
  const banned = await (await owner().get('/api/admin/users?tab=banned')).json();
  assert.ok(banned.items.every((u: any) => u.status === 'banned'));
  const page2 = await (await owner().get('/api/admin/users?page=2&pageSize=10')).json();
  assert.equal(page2.page, 2);
  assert.equal(page2.items.length, 10);
  assert.ok(!('settings' in page2.items[0]), 'admin user rows do not leak app settings');

  const bad = await owner().send('POST', '/api/admin/users', { name: '', username: 'X', email: 'nope', role: 'member', password: 'short' });
  assert.equal(bad.status, 422);
  assert.deepEqual(Object.keys((await bad.json()).fields).sort(), ['email', 'name', 'password', 'username']);
  const created = await owner().send('POST', '/api/admin/users', { name: 'Test Guide', username: 'test.guide', email: 'guide@example.test', role: 'creator', password: 'GuidePass2026' });
  assert.equal(created.status, 201);
  const u = await created.json();
  assert.equal((await owner().send('POST', '/api/admin/users', { name: 'Dup', username: 'test.guide', email: 'guide@example.test', role: 'member', password: 'GuidePass2026' })).status, 422);
  // The new user can sign in with the password the admin set.
  const signIn = await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'guide@example.test', password: 'GuidePass2026' }) });
  assert.equal(signIn.status, 200);
  const guideToken = (await signIn.json()).token;

  const edited = await (await owner().send('PATCH', `/api/admin/users/${u.id}`, { location: 'Lethem, Guyana', verified: true })).json();
  assert.equal(edited.location, 'Lethem, Guyana');
  assert.equal(edited.verified, true);

  assert.equal((await mod().send('POST', `/api/admin/users/${u.id}/ban`)).status, 200);
  assert.equal((await app.request('/api/me', { headers: { authorization: `Bearer ${guideToken}` } })).status, 401, 'ban signs the user out');
  assert.equal((await mod().send('POST', `/api/admin/users/${u.id}/unban`)).status, 200);
});

test('role rules: only the owner manages admins, and nobody changes their own role', async () => {
  const kai = 'u_kai_admin';
  const adminToken = await (async () => {
    // Give the seeded admin a credential for this test.
    const created = await owner().send('POST', '/api/admin/users', { name: 'Second Admin', username: 'second.admin', email: 'admin2@example.test', role: 'admin', password: 'AdminPass2026' });
    assert.equal(created.status, 201, 'owner can create an admin');
    const r = await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin2@example.test', password: 'AdminPass2026' }) });
    return (await r.json()).token as string;
  })();
  const adminSend = (method: string, path: string, body: unknown) => app.request(path, { method, headers: { 'content-type': 'application/json', authorization: `Bearer ${adminToken}` }, body: JSON.stringify(body) });
  assert.equal((await adminSend('PATCH', `/api/admin/users/${kai}`, { role: 'member' })).status, 403, 'admins cannot demote admins');
  assert.equal((await adminSend('PATCH', '/api/admin/users/u_amara', { role: 'admin' })).status, 403, 'admins cannot promote to admin');
  assert.equal((await adminSend('PATCH', '/api/admin/users/u_amara', { role: 'moderator' })).status, 200, 'admins can promote to moderator');
  assert.equal((await owner().send('PATCH', '/api/admin/users/u_derrick', { role: 'member' })).status, 403, 'no self-demotion');
  assert.equal((await mod().send('POST', '/api/admin/users/u_derrick/ban')).status, 403, 'moderators cannot ban the owner');
});

test('content moderation changes what members see', async () => {
  const flagged = await (await mod().get('/api/admin/posts?status=flagged')).json();
  assert.ok(flagged.items.length > 0);
  const id = 'p_1';
  assert.equal((await mod().send('PATCH', `/api/admin/posts/${id}`, { status: 'hidden' })).status, 200);
  assert.equal((await app.request(`/api/posts/${id}`)).status, 404, 'hidden posts leave the app');
  assert.equal((await mod().send('PATCH', `/api/admin/posts/${id}`, { status: 'published' })).status, 200);
  assert.equal((await app.request(`/api/posts/${id}`)).status, 200);
  assert.equal((await mod().send('PATCH', `/api/admin/posts/${id}`, { status: 'bogus' })).status, 422);
  assert.equal((await mod().send('DELETE', '/api/admin/posts/p_a10')).status, 403, 'hard delete is admin-only');
  assert.equal((await owner().send('DELETE', '/api/admin/posts/p_a10')).status, 200);
});

test('reports: remove acts on the target, notes are kept, escalation notifies admins', async () => {
  const list = await (await mod().get('/api/admin/reports?tab=pending')).json();
  const r = list.items.find((x: any) => x.id === 'rp_a2');
  assert.ok(r, 'seeded pending report is listed');
  assert.equal(r.target.title.startsWith('This place is overrated'), true);
  const detail = await (await mod().get('/api/admin/reports/rp_a2')).json();
  assert.equal(detail.history.user.id, 'u_mikeds');

  const removed = await (await mod().send('POST', '/api/admin/reports/rp_a2/action', { action: 'remove', note: 'Targeted harassment.' })).json();
  assert.equal(removed.status, 'resolved');
  assert.equal(removed.target.exists, false, 'the reported comment is deleted');
  assert.equal(removed.notes.length, 2);

  const before = store.filter<any>('notifications', (n) => n.userId === 'u_derrick').length;
  assert.equal((await (await mod().send('POST', '/api/admin/reports/rp_a1/action', { action: 'escalate' })).json()).status, 'escalated');
  assert.ok(store.filter<any>('notifications', (n) => n.userId === 'u_derrick').length > before, 'owner is notified');
  assert.equal((await mod().send('POST', '/api/admin/reports/rp_a1/action', { action: 'explode' })).status, 422);
  assert.equal((await mod().send('POST', '/api/admin/reports/rp_a1/notes', { note: '' })).status, 422);
});

test('a report filed in the app reaches the staff inbox', async () => {
  const before = (await (await mod().get('/api/admin/notifications?type=unread')).json()).counts.unread;
  assert.equal((await member().send('POST', '/api/reports', { targetType: 'post', targetId: 'p_3', reason: 'Spam' })).status, 201);
  const after = await (await mod().get('/api/admin/notifications?type=unread')).json();
  assert.equal(after.counts.unread, before + 1);
  assert.equal((await mod().send('POST', '/api/admin/notifications/read-all')).status, 200);
  assert.equal((await (await mod().get('/api/admin/notifications')).json()).counts.unread, 0);
});

test('events: approving a pending event publishes it in the app and tells the organiser', async () => {
  const id = 'e_rupununi-hiking-retreat';
  const slug = 'rupununi-hiking-retreat';
  assert.equal((await app.request(`/api/events/${slug}`)).status, 404);
  const ev = await (await mod().send('PATCH', `/api/admin/events/${id}`, { status: 'published', featured: true })).json();
  assert.equal(ev.status, 'published');
  assert.equal(ev.featured, true);
  assert.equal((await app.request(`/api/events/${slug}`)).status, 200);
  assert.ok(store.find<any>('notifications', (n) => n.userId === ev.organizerId && n.title === 'Your event was approved'));
  const invalid = await mod().send('POST', '/api/admin/events', { title: '', capacity: 1 });
  assert.equal(invalid.status, 422);
});

test('communities: approve pending, join requests and announcements', async () => {
  const pending = await (await mod().get('/api/admin/communities?tab=pending')).json();
  assert.ok(pending.items.some((x: any) => x.id === 'c_rupununi-rangers'));
  assert.equal((await mod().send('PATCH', '/api/admin/communities/c_rupununi-rangers', { status: 'active' })).status, 200);
  assert.equal((await app.request('/api/communities/rupununi-rangers')).status, 200, 'approved community is public');

  // Daniel asks to join the private network; a moderator approves.
  const join = await (await member().send('POST', '/api/communities/c_local-business-network/join', {})).json();
  assert.equal(join.requested, true);
  const detail = await (await mod().get('/api/admin/communities/c_local-business-network')).json();
  assert.ok(detail.requests.some((r: any) => r.id === 'u_dcarter'));
  assert.equal((await mod().send('POST', '/api/admin/communities/c_local-business-network/requests/u_dcarter', { approve: true })).status, 200);
  const mine = await (await member().get('/api/me/communities')).json();
  assert.ok(mine.some((x: any) => x.id === 'c_local-business-network'));

  assert.equal((await mod().send('POST', '/api/admin/communities/c_local-business-network/announce', { text: 'Hi' })).status, 422);
  const sent = await (await mod().send('POST', '/api/admin/communities/c_local-business-network/announce', { text: 'Monthly meetup this Friday.' })).json();
  assert.ok(sent.sent >= 1);
});

test('orders follow allowed status transitions', async () => {
  assert.equal((await owner().send('PATCH', '/api/admin/orders/o_1', { status: 'completed' })).status, 422, 'placed cannot jump to completed');
  assert.equal((await (await owner().send('PATCH', '/api/admin/orders/o_1', { status: 'paid' })).json()).status, 'paid');
  assert.equal((await owner().send('PATCH', '/api/admin/orders/o_7', { status: 'paid' })).status, 422, 'cancelled is final');
});

test('marketplace listings validate, and listings with orders cannot be deleted', async () => {
  assert.equal((await owner().send('POST', '/api/admin/listings', { title: '', price: -1 })).status, 422);
  const l = await owner().send('POST', '/api/admin/listings', { title: 'Hand-carved Paddle', kind: 'product', category: 'Arts & Crafts', price: 60, location: 'Bartica' });
  assert.equal(l.status, 201);
  assert.equal((await owner().send('DELETE', `/api/admin/listings/${(await l.json()).id}`)).status, 200);
  assert.equal((await owner().send('DELETE', '/api/admin/listings/l_basket')).status, 409);
});

test('streams: schedule must be in the future; only live streams can be ended', async () => {
  assert.equal((await owner().send('POST', '/api/admin/streams', { title: 'Old', hostId: 'u_keno', startedAt: '2020-01-01T10:00' })).status, 422);
  assert.equal((await owner().send('PATCH', '/api/admin/streams/s_culture', { action: 'end' })).status, 409);
  assert.equal((await (await owner().send('PATCH', '/api/admin/streams/s_falls', { action: 'end' })).json()).status, 'ended');
});

test('analytics and monetization use the requested range', async () => {
  assert.equal((await owner().get('/api/admin/analytics?from=2026-05-10&to=2026-05-01')).status, 400);
  const a = await (await owner().get('/api/admin/analytics')).json();
  assert.equal(a.userGrowth.length, 30);
  assert.ok(a.demographics.countries.length > 0);
  const m = await (await owner().get('/api/admin/monetization')).json();
  assert.equal(m.feePercent, 15);
  assert.equal(m.kpis.fees, Math.round(m.kpis.gross * 0.15 * 100) / 100);
});

test('platform settings are validated and enforced', async () => {
  assert.equal((await owner().send('PATCH', '/api/admin/settings', { name: '', platformFeePercent: 80 })).status, 422);
  // Registration off → sign-up refused.
  assert.equal((await owner().send('PATCH', '/api/admin/settings', { allowRegistration: false })).status, 200);
  const reg = await app.request('/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'New Person', email: 'new@example.test', password: 'NewPass2026', acceptTerms: true }) });
  assert.equal(reg.status, 403);
  // Direct messages off → members can't message, staff still can.
  await owner().send('PATCH', '/api/admin/settings', { allowRegistration: true, directMessaging: false });
  assert.equal((await member().send('POST', '/api/threads', { userId: 'u_sophie' })).status, 403);
  // Maintenance → members can read but not write or sign in; staff are unaffected.
  await owner().send('PATCH', '/api/admin/settings', { directMessaging: true, maintenanceMode: true });
  assert.equal((await member().get('/api/feed')).status, 200);
  assert.equal((await member().send('POST', '/api/posts', { text: 'Hello' })).status, 503);
  const memberLogin = await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'daniel@kaieteur.demo', password: 'Kaieteur2026!' }) });
  assert.equal(memberLogin.status, 503);
  const staffLogin = await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'moderator@kaieteur.demo', password: 'Kaieteur2026!' }) });
  assert.equal(staffLogin.status, 200);
  await owner().send('PATCH', '/api/admin/settings', { maintenanceMode: false });
  assert.equal((await member().send('POST', '/api/posts', { text: 'Back again' })).status, 201);
});

test('only the owner can reset the demo data, with a typed confirmation', async () => {
  assert.equal((await mod().send('POST', '/api/admin/reset', { confirm: 'RESET' })).status, 403);
  assert.equal((await owner().send('POST', '/api/admin/reset', { confirm: 'reset' })).status, 422);
  assert.equal((await owner().send('POST', '/api/admin/reset', { confirm: 'RESET' })).status, 200);
  assert.equal((await owner().get('/api/admin/overview')).status, 401, 'reset signs everyone out');
  assert.ok(store.get('users', 'u_derrick'), 'seed data is back');
});

test('sample headline figures move with the data', async () => {
  const fresh = new Store(':memory:');
  await ensureSeeded(fresh);
  const api = createApp(fresh);
  const sign = await (await api.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'derrick@kaieteur.demo', password: 'Kaieteur2026!' }) })).json();
  const total = async () => (await (await api.request('/api/admin/users', { headers: { authorization: `Bearer ${sign.token}` } })).json()).kpis.total.value;
  const was = await total();
  fresh.put('users', { ...fresh.all<any>('users')[0], id: 'u_extra', username: 'extra', email: 'extra@example.test' });
  assert.equal(await total(), was + 1);
  fresh.close();
});
