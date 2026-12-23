import { call, on } from './api'
import type { Snapshot } from './gen/Snapshot'

/** The core's snapshot, plus local echoes of patches still on their way so sliders never lag. */
export const app = $state<{ snap: Snapshot | null }>({ snap: null })

const take = (s: Snapshot) => { if (!app.snap || s.rev >= app.snap.rev) app.snap = s }

export async function connect() { on<Snapshot>('state', take); take(await call('state')) }

export function setAt(root: any, ptr: string, value: unknown) {
  const keys = ptr.split('/').slice(1).map(k => k.replaceAll('~1', '/').replaceAll('~0', '~'))
  const last = keys.pop()!
  const parent = keys.reduce((o, k) => o[k], root)
  if (Array.isArray(parent) && last === '-') parent.push(value)
  else parent[last] = value
}

/** Told why the core refused a value; the control has already snapped back. */
export const refused = { say: (_: unknown) => {} }

let sending = false
let queued: { ptr: string; value: unknown; tag?: string }[] = []

/** Change one value. Shown at once, sent at most once per answer, last value of each pointer wins. */
export function patch(ptr: string, value: unknown, tag?: string) {
  if (app.snap) setAt(app.snap, ptr, value)
  queued = [...queued.filter(q => q.ptr !== ptr), { ptr, value, tag: tag ?? ptr }]
  if (!sending) void flush()
}

async function flush() {
  sending = true
  while (queued.length) {
    const items = queued
    queued = []
    const s = await call<Snapshot>('patches', { items, tag: items.at(-1)!.tag }).catch(e => { refused.say(e); return call<Snapshot>('state') })
    if (!queued.length) take(s)
  }
  sending = false
}
