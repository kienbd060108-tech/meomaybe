// Fifteen quiet effects any widget can wear. Ambient ones are CSS (see effects.css); the reveal ones play
// once when the widget appears and again on just the piece of text that changed.
import type { Attachment } from 'svelte/attachments'
import { audio, feed } from '../lib/data.svelte'
import './effects.css'

export const EFFECTS: Record<string, string> = {
  '': 'Không', sheen: 'Ánh lướt', decrypt: 'Giải mã', 'blur-reveal': 'Hiện từ sương', 'gradient-flow': 'Dòng màu', spotlight: 'Đèn rọi', glitch: 'Nhiễu nhẹ', scanline: 'Dòng quét',
  ember: 'Tàn lửa', 'audio-pulse': 'Nhịp nhạc', breathe: 'Hơi thở', 'ink-bleed': 'Loang mực', flicker: 'Đèn chập chờn', 'type-on': 'Gõ chữ', float: 'Trôi nhẹ', mono: 'Đơn sắc',
}

const leaves = (root: Node) => {
  const out: Text[] = [], walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) if (walk.currentNode.textContent?.trim()) out.push(walk.currentNode as Text)
  return out
}
const GLYPHS = '#%&/<>=+*?0123456789ABDEHKMNXZ'

/** Keeps the text a node should end on, so a value that changes halfway never leaves garbage behind. */
function decrypt(root: HTMLElement) {
  const goal = new WeakMap<Text, string>(), mine = new WeakMap<Text, string>()
  const timers = new Set<number>()
  const run = (n: Text) => {
    const text = goal.get(n)!
    let step = 0
    const steps = Math.min(14, 5 + text.length)
    const id = window.setInterval(() => {
      if (goal.get(n) !== text) { clearInterval(id); timers.delete(id); return }
      const done = Math.floor(text.length * ++step / steps)
      const v = step >= steps ? text : text.slice(0, done) + [...text.slice(done)].map(c => /\s/.test(c) ? c : GLYPHS[Math.random() * GLYPHS.length | 0]).join('')
      mine.set(n, v); n.data = v
      if (step >= steps) { clearInterval(id); timers.delete(id) }
    }, 42)
    timers.add(id)
  }
  const start = (n: Text) => { if (n.data.trim() && n.data !== mine.get(n)) { goal.set(n, n.data); run(n) } }
  leaves(root).forEach(start)
  const seen = new MutationObserver(list => list.forEach(m => m.type === 'characterData' ? start(m.target as Text) : m.addedNodes.forEach(a => leaves(a).forEach(start))))
  seen.observe(root, { characterData: true, childList: true, subtree: true })
  return () => { seen.disconnect(); timers.forEach(clearInterval); leaves(root).forEach(n => { const g = goal.get(n); if (g && n.data === mine.get(n)) n.data = g }) }
}

const REVEAL: Record<string, (text: string) => [Keyframe[], KeyframeAnimationOptions]> = {
  'blur-reveal': () => [[{ filter: 'blur(14px)', opacity: 0 }, { filter: 'blur(0)', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.2,1)' }],
  'ink-bleed': () => [[{ filter: 'blur(7px) contrast(1.6)', opacity: 0, webkitTextStrokeWidth: '.05em' }, { filter: 'blur(1.5px) contrast(1.3)', opacity: .9, webkitTextStrokeWidth: '.03em', offset: .6 }, { filter: 'blur(0) contrast(1)', opacity: 1, webkitTextStrokeWidth: '0' }], { duration: 1400, easing: 'ease-out' }],
  'type-on': t => [[{ clipPath: 'inset(-30% 100% -30% 0)' }, { clipPath: 'inset(-30% -10% -30% 0)' }], { duration: 160 + Math.min(1600, t.length * 45), easing: `steps(${Math.max(2, Math.min(40, t.length))})` }],
}
function reveal(root: HTMLElement, name: string) {
  const play = (n: Text, i: number) => {
    const el = n.parentElement
    if (!el || !root.contains(el) || el.closest('[data-live]')) return
    const [frames, opts] = REVEAL[name](n.data)
    el.animate(frames, { ...opts, delay: Math.min(900, i * 55), fill: 'backwards' })
  }
  leaves(root).forEach(play)
  const seen = new MutationObserver(list => new Set(list.flatMap(m => m.type === 'characterData' ? [m.target as Text] : [...m.addedNodes].flatMap(leaves))).forEach(n => play(n, 0)))
  seen.observe(root, { characterData: true, childList: true, subtree: true })
  return () => seen.disconnect()
}

/** Light follows the pointer when the core reports it, and otherwise rests on the upper left. */
function spotlight(root: HTMLElement) {
  $effect(() => {
    const p = feed.pointer
    if (!p) return
    const r = root.getBoundingClientRect()
    root.style.setProperty('--sx', `${(p.x - r.left) / r.width * 100}%`)
    root.style.setProperty('--sy', `${(p.y - r.top) / r.height * 100}%`)
  })
}
function pulse(root: HTMLElement) {
  let v = 0
  $effect(() => {
    const b = audio()?.bass ?? 0
    v += (b - v) * (b > v ? .6 : .18)
    root.style.scale = String(1 + Math.min(1, v) * .05)
  })
}

/** `<div {@attach effect(name)}>`; re-attaches when the name changes. */
export const effect = (name: string): Attachment<HTMLElement> => el => {
  if (!name || !(name in EFFECTS)) return
  el.classList.add('fx', 'fx-' + name)
  const off = name === 'decrypt' ? decrypt(el) : name in REVEAL ? reveal(el, name) : undefined
  if (name === 'spotlight') spotlight(el)
  if (name === 'audio-pulse') pulse(el)
  return () => { off?.(); el.classList.remove('fx', 'fx-' + name); el.style.scale = '' }
}
