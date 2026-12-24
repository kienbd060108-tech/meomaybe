import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'

// `mm-dev` (the real Rust core over HTTP) listens on 7700; override with MM_DEV when several run side by side.
const core = process.env.MM_DEV ?? 'http://127.0.0.1:7700'
export default defineConfig({
  plugins: [svelte()],
  base: './',
  build: { target: 'chrome120', rollupOptions: { input: { hud: 'hud.html', scene: 'scene.html', note: 'note.html', start: 'start.html' } } },
  server: { proxy: Object.fromEntries(['/call', '/events', '/data', '/user'].map(p => [p, core])) },
})
