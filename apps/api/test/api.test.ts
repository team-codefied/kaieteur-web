import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/db.ts';
import { createApp } from '../src/app.ts';
import { ensureSeeded } from '../src/seed.ts';
import { DEMO_CREDENTIALS } from '@kaieteur/shared/seed';

let store: Store;
let app: ReturnType<typeof createApp>;
const json = (body: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

before(async () => {
  store = new Store(':memory:');
  await ensureSeeded(store);
  app = createApp(store);
});
after(() => store.close());

test('health and stats', async () => {
  assert.equal((await app.request('/api/health')).status, 200);
  const stats = await (await app.request('/api/stats')).json();
  assert.ok(stats.members > 0);
});

test('events list filters and validates date range', async () => {
  const r = await (await app.request('/api/events?types=guided-trip&countries=Guyana')).json();
  assert.ok(r.items.every((e: any) => e.type === 'guided-trip' && e.location.country === 'Guyana'));
  assert.equal((await app.request('/api/events?from=2027-02-01&to=2027-01-01')).status, 422);
});

test('pending community is not publicly visible', async () => {
  assert.equal((await app.request('/api/communities/rupununi-rangers')).status, 404);
});

test('contact: 422 with field errors, then 201 on valid input', async () => {
  const bad = await app.request('/api/contact', json({ email: 'x' }));
  assert.equal(bad.status, 422);
  assert.ok((await bad.json()).fields.email);
  const ok = await app.request('/api/contact', json({ firstName: 'A', lastName: 'B', email: 'a@b.co', subject: 'Support', message: 'A valid test message.' }));
  assert.ok(ok.status === 200 || ok.status === 201);
});

test('newsletter is idempotent', async () => {
  const first = await (await app.request('/api/newsletter', json({ email: 'n@example.com' }))).json();
  const again = await (await app.request('/api/newsletter', json({ email: 'N@example.com ' }))).json();
  assert.equal(first.alreadySubscribed, false);
  assert.equal(again.alreadySubscribed, true);
});

test('auth: passwords are hashed, login works, wrong password fails, admin route is protected', async () => {
  const { email, password } = DEMO_CREDENTIALS.find((c) => c.userId === 'u_olivia')!;
  const cred = store.all<any>('credentials').find((c) => c.email === email);
  assert.ok(cred.hash.startsWith('scrypt$'));
  for (const col of ['credentials', 'users']) assert.ok(!JSON.stringify(store.all(col)).includes(password), 'plain password must never be stored');

  assert.equal((await app.request('/api/auth/login', json({ email, password: 'wrong-pass1' }))).status, 401);
  const { token } = await (await app.request('/api/auth/login', json({ email, password }))).json();
  assert.ok(token);

  assert.equal((await app.request('/api/admin/contact-messages')).status, 401);
  const msgs = await app.request('/api/admin/contact-messages', { headers: { authorization: `Bearer ${token}` } });
  assert.equal(msgs.status, 200);
});

test('unknown route returns JSON 404', async () => {
  const r = await app.request('/api/nope');
  assert.equal(r.status, 404);
  assert.ok((await r.json()).error);
});
