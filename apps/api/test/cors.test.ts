import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Store } from '../src/db.ts';
import { createApp } from '../src/app.ts';
import { corsOrigin, parseCorsOrigins } from '../src/cors.ts';

test('parseCorsOrigins: commas, spaces, new lines, trailing slashes and duplicates', () => {
  assert.deepEqual(parseCorsOrigins('https://a.com, https://b.com/ \n https://a.com,,'), ['https://a.com', 'https://b.com']);
  assert.deepEqual(parseCorsOrigins(undefined), []);
  assert.deepEqual(parseCorsOrigins('  '), []);
});

test('corsOrigin: empty list or * allows every site', () => {
  assert.equal(corsOrigin([]), '*');
  assert.equal(corsOrigin(undefined), '*');
  assert.equal(corsOrigin(['https://a.com', '*']), '*');
});

test('corsOrigin: exact and wildcard entries', () => {
  const check = corsOrigin(['https://a.com', 'http://localhost', 'https://*.vercel.app']) as (o: string) => string | null;
  assert.equal(check('https://a.com'), 'https://a.com');
  assert.equal(check('http://localhost'), 'http://localhost');
  assert.equal(check('https://kaieteur-web.vercel.app'), 'https://kaieteur-web.vercel.app');
  assert.equal(check('https://evil.com'), null);
  assert.equal(check('https://a.com.evil.com'), null);
  assert.equal(check('https://x.y.vercel.app'), null);
  assert.equal(check('https://vercel.app'), null);
});

test('API sends CORS headers only for the listed origins', async () => {
  const app = createApp(new Store(':memory:'), { corsOrigins: ['https://a.com', 'https://b.com'] });
  const ask = (origin: string) => app.request('/api/health', { headers: { origin } });
  assert.equal((await ask('https://a.com')).headers.get('access-control-allow-origin'), 'https://a.com');
  assert.equal((await ask('https://b.com')).headers.get('access-control-allow-origin'), 'https://b.com');
  assert.equal((await ask('https://c.com')).headers.get('access-control-allow-origin'), null);
  const pre = await app.request('/api/auth/login', { method: 'OPTIONS', headers: { origin: 'https://b.com', 'access-control-request-method': 'POST' } });
  assert.equal(pre.headers.get('access-control-allow-origin'), 'https://b.com');
});
