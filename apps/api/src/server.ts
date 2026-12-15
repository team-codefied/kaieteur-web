import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { fileURLToPath } from 'node:url';
import { relative, resolve } from 'node:path';
import { Store } from './db.ts';
import { createApp } from './app.ts';
import { parseCorsOrigins } from './cors.ts';
import { prepareDatabase } from './migrate.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
// Hosts such as Render pass the port to listen on in PORT.
const PORT = Number(process.env.PORT ?? process.env.API_PORT ?? 8787);
const DB_PATH = resolve(here, '..', process.env.API_DB_PATH ?? 'data/kaieteur-demo.db');
const ASSETS = resolve(here, '../../../packages/assets/public');
const UPLOADS = resolve(here, '..', process.env.API_UPLOADS_DIR ?? 'data/uploads');

const store = new Store(DB_PATH);
// Up to date on every start (a no-op when the deploy script has already done it).
await prepareDatabase(store, console.log);

const app = createApp(store, {
  corsOrigins: parseCorsOrigins(process.env.API_CORS_ORIGINS),
  simulateLatencyMs: Number(process.env.API_SIMULATE_LATENCY_MS ?? 0),
  uploadsDir: UPLOADS,
});
// Shared images, so native apps can load /media/* from the API host.
app.use('/media/*', serveStatic({ root: relative(process.cwd(), ASSETS) }));
// Images uploaded from the app (beta: stored on local disk).
app.use('/uploads/*', serveStatic({ root: relative(process.cwd(), resolve(UPLOADS, '..')) }));

serve({ fetch: app.fetch, port: PORT, hostname: process.env.API_HOST ?? '0.0.0.0' }, (info) => {
  console.log(`[api] Kaieteur demo API on http://localhost:${info.port}  (db: ${DB_PATH})`);
});
