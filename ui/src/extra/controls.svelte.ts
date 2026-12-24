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
export interface Prog { id: string; name: string; volume: number; muted: boolean; playing: boolean }
export interface Lamp { id: string; name: string; value: number }
let progs = $state.raw<Prog[]>([]), lamps = $state.raw<Lamp[] | null>(null)
const mixing = createSubscriber(() => {
  const ask = () => { if (!busy && !feed.held) void call<Prog[]>('mixer').then(l => { if (!busy) progs = l }).catch(() => {}) }
  ask()
  const id = setInterval(ask, 2500)
  return () => clearInterval(id)
})
export const programs = () => { mixing(); return progs }
/** Asking takes the monitor a moment, so only once. */
const lighting = createSubscriber(() => { if (!lamps) void call<Lamp[]>('lights').then(l => { lamps = l }).catch(() => { lamps = [] }) })
export const lights = () => { lighting(); return lamps ?? [] }
export async function mix(id: string, to: { volume?: number; mute?: boolean }) { busy++; try { progs = await call('mixer', { id, ...to }) } catch (e) { wrong = String(e) } finally { busy-- } }
export async function shine(id: string, value: number) { lamps = lights().map(l => l.id === id ? { ...l, value } : l); try { lamps = await call('lights', { id, value }) } catch (e) { wrong = String(e) } }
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
