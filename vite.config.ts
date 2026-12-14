import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Served from https://<user>.github.io/dzikir/
export default defineConfig({
  base: '/dzikir/',
  plugins: [svelte()],
});
