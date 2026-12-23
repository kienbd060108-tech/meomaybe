// npx vite --config src/scene/dev/vite.config.mjs
import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import mock from './mock.mjs'
export default defineConfig({ plugins: [svelte(), mock()], server: { port: 5199, strictPort: true, host: '127.0.0.1' }, cacheDir: 'node_modules/.vite-scene' })
