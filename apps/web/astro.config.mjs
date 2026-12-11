// @ts-check
import { defineConfig } from 'astro/config';
import solid from '@astrojs/solid-js';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL ?? 'http://localhost:4321',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  publicDir: '../../packages/assets/public',
  integrations: [solid()],
  vite: { plugins: [tailwindcss()] },
  server: { host: true },
});
