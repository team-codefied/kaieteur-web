// @ts-check
import { defineConfig } from 'astro/config';
import solid from '@astrojs/solid-js';
import tailwindcss from '@tailwindcss/vite';

// Static single-page dashboard: one HTML page mounts the Solid app (hash routing),
// so it can be hosted on any static host next to the API.
export default defineConfig({
  output: 'static',
  publicDir: '../../packages/assets/public',
  integrations: [solid()],
  vite: { plugins: [tailwindcss()] },
  server: { host: true },
  devToolbar: { enabled: false },
});
