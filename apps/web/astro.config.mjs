// @ts-check
import { defineConfig } from 'astro/config';
import solid from '@astrojs/solid-js';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
  output: 'server',
  // Vercel sets VERCEL during its builds; everywhere else the site runs as a standalone Node server.
  adapter: process.env.VERCEL ? vercel() : node({ mode: 'standalone' }),
  publicDir: '../../packages/assets/public',
  integrations: [solid()],
  vite: { plugins: [tailwindcss()] },
  server: { host: true },
});
