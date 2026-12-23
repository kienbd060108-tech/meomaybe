import type { TransitionConfig } from 'svelte/transition'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** cubic-bezier(.2,.8,.2,1), close enough as a function. */
const out = (t: number) => 1 - (1 - t) ** 4

/** Rows open downwards. */
export function unfold(node: HTMLElement): TransitionConfig {
  const h = node.scrollHeight
  return { duration: calm() ? 0 : 220, easing: out, css: t => `overflow:clip;height:${t * h}px;opacity:${Math.min(1, t * 1.6)}` }
}
/** The contact sheet lifts from the strip. */
export const lift = (_: HTMLElement): TransitionConfig => ({ duration: calm() ? 0 : 260, easing: out, css: (t, u) => `transform:translateY(${u * 46}px);opacity:${Math.min(1, t * 1.4)}` })
export const appear = (_: HTMLElement): TransitionConfig => ({ duration: calm() ? 0 : 140, easing: out, css: (t, u) => `opacity:${t};transform:translateY(${u * 6}px)` })
