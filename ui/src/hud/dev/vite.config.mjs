// MM_DEV=http://127.0.0.1:7711 npx vite --config src/hud/dev/vite.config.mjs
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
const target = process.env.MM_DEV ?? 'http://127.0.0.1:7711'
// mm-dev only answers its own host name, hence changeOrigin.
export default defineConfig({ plugins: [svelte()], cacheDir: 'node_modules/.vite-hud', server: { host: '127.0.0.1', port: 5711, strictPort: true, proxy: Object.fromEntries(['/call', '/events', '/data/', '/user/', '/cache/'].map(p => [p, { target, changeOrigin: true }])) } })
