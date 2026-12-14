// @ts-check
import { defineConfig } from 'astro/config';
import solid from '@astrojs/solid-js';
import tailwindcss from '@tailwindcss/vite';

// Static single-page build: Capacitor packages dist/ into the native apps.
export default defineConfig({
  output: 'static',
  publicDir: '../../packages/assets/public',
  integrations: [solid()],
  vite: {
    plugins: [tailwindcss()],
  },
  server: { host: true },
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
});
