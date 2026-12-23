// The real Stage with any Look: `window.show(look)`. Started by render.py; borrows the scene's stand-in core.
import { createRequire } from 'node:module'
import { existsSync } from 'node:fs'
import { Readable } from 'node:stream'
const ui = new URL('../../../ui/', import.meta.url).pathname, root = new URL('../../../', import.meta.url).pathname
const need = createRequire(ui + 'package.json')
const { svelte } = await import(need.resolve('@sveltejs/vite-plugin-svelte').replace(/\/src\/index\.js$/, '/src/index.js'))
const { default: mock } = await import(ui + 'src/scene/dev/mock.mjs')
// Put 1920x1080 stills in /tmp/ts/still/<id>.jpg for sharper packs and frozen loops; otherwise the pack's thumb and the video itself are used.
// A live pack is a still here: WebGL without a GPU takes seconds per frame and the layout does not need it.
const still = { name: 'mm-live-still', configureServer(s) { s.middlewares.use((req, res, next) => {
  if (req.url !== '/call') return next()
  let body = ''
  req.on('data', c => body += c).on('end', () => {
    const { cmd, args } = JSON.parse(body), id = args?.id ?? ''
    if (cmd !== 'item' || !(/^live:/.test(id) || /^loop:/.test(id) && existsSync(`/tmp/ts/still/${id.slice(5)}.jpg`))) { req.__body = body; return replay(req, res, body) }
    const n = id.split(':')[1], shot = `/@fs/tmp/ts/still/${n}.jpg`
    const pic = existsSync('/tmp/ts/still/' + n + '.jpg') ? shot : `/@fs${root}data/live/${n}/thumb.jpg`
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ id, kind: 'image', style: '', name: n, thumb: pic, src: pic, palette: [], credit: '', source: '', w: 1920, h: 1080 }))
  })
}) } }
let handler
const replay = (req, res, body) => { const r = Readable.from([body]); r.url = req.url; r.method = req.method; r.headers = req.headers; handler(r, res, () => { res.statusCode = 404; res.end() }) }
const core = mock(), start = core.configureServer
core.configureServer = server => start({ ...server, httpServer: server.httpServer, middlewares: { use: f => { handler = f; server.middlewares.use(f) } } })
// This page lives outside ui/, so its imports of svelte are looked up from there.
const borrow = { name: 'mm-borrow', enforce: 'pre', resolveId(id, from) { if (/^svelte(\/|$)/.test(id) && from?.includes('/tools/themes/')) return this.resolve(id, ui + 'src/scene/main.ts', { skipSelf: true }) } }
export default {
  root: ui, plugins: [borrow, svelte(), still, core], cacheDir: '/tmp/ts/vite', clearScreen: false,
  server: { port: +(process.env.PORT ?? 5207), strictPort: true, host: '127.0.0.1', fs: { allow: [root, '/tmp/ts/still'] } },
}
