import { createSubscriber } from 'svelte/reactivity'
import { call } from '../lib/api'
import { feed } from '../lib/data.svelte'
export interface Dev { id: string; name: string; on: boolean }
export interface Panel { volume: number | null; muted: boolean; outputs: Dev[]; mic: number | null; micMuted: boolean; inputs: Dev[]; displays: { id: string; name: string; on: boolean; primary: boolean; hdr: boolean | null; sources: Dev[] }[] }

let now = $state.raw<Panel | null>(null)
let wrong = $state('')
/** Asking the monitors for their inputs takes a second each, so it is done once and kept. */
const inputs = new Map<string, Dev[]>()
function take(p: Panel) {
  for (const d of p.displays) d.sources.length ? inputs.set(d.id, d.sources) : d.sources = inputs.get(d.id) ?? []
  now = p; wrong = ''
}
let busy = 0
async function read(sources = false) { if (busy) return; busy++; try { take(await call<Panel>('controls', { sources })) } catch (e) { wrong = String(e) } finally { busy-- } }
/** Read every two seconds, only while a panel is on screen. */
const listen = createSubscriber(() => {
  void read(true)
  const id = setInterval(() => { if (!feed.held) void read() }, 2000)
  return () => clearInterval(id)
})
export const panel = () => { listen(); return now }
export const trouble = () => wrong
export async function set(kind: string, value: number, target = '', label = '') {
  busy++
  try { take(await call<Panel>('controls_set', { control: { kind, target, label }, value })) } catch (e) { wrong = String(e) } finally { busy-- }
}
