// One door to the Rust core. Inside the app it is Tauri's `call` command; in a browser it is `mm-dev` over HTTP.
type Tauri = {
  core: { invoke(cmd: string, args: object): Promise<any> }
  event: { listen(name: string, fn: (e: { payload: any }) => void): Promise<() => void> }
}
const tauri = (window as any).__TAURI__ as Tauri | undefined

export async function call<T = any>(cmd: string, args: object = {}): Promise<T> {
  if (tauri) return tauri.core.invoke('call', { cmd, args })
  const r = await fetch('/call', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cmd, args }) })
  const body = await r.json()
  if (!r.ok) throw body.error ?? 'Không gọi được phần lõi.'
  return body
}

const listeners = new Map<string, Set<(p: any) => void>>()
let stream: EventSource | undefined

/** Subscribe to a core event; returns the unsubscribe function. */
export function on<T = any>(event: string, fn: (payload: T) => void): () => void {
  if (tauri) {
    const off = tauri.event.listen(event, e => fn(e.payload))
    return () => void off.then(f => f())
  }
  if (!stream) {
    stream = new EventSource('/events')
    stream.onmessage = m => { const { event, payload } = JSON.parse(m.data); listeners.get(event)?.forEach(f => f(payload)) }
  }
  const set = listeners.get(event) ?? listeners.set(event, new Set()).get(event)!
  set.add(fn)
  return () => void set.delete(fn)
}

/** Turns a core path (`/data/…`, `/user/…`) into something this page can load. */
const files = navigator.userAgent.includes('Windows') ? 'http://mm.localhost' : 'mm://localhost'
export const asset = (path: string) => tauri && path.startsWith('/') ? files + path : path
