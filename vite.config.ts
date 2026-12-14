import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

// Served from https://<user>.github.io/dzikir/
export default defineConfig({
  base: '/dzikir/',
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      // The manifest lives in public/manifest.webmanifest and is linked from index.html.
      manifest: false,
      workbox: {
        // Precache everything, recitation audio included, so the app works fully offline.
        globPatterns: ['**/*.{js,css,html,svg,png,avif,webp,woff2,mp3,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
