<script lang="ts">
  import Piece from './Piece.svelte'
  import { about, path, round, tone, widthOf } from './scissors'
  // Letters on paper that was cut round them. `by` letter, word or line. The outline is computed from the letters
  // themselves, so paper and text can never disagree; `ghost` prints a second ink a little out of register.
  let { text, size, by = 'word', papers = ['a', 'w', 'k', 'b'], wide = 99, seed = 1, margin = 11, ghost = false, only = null, stack = false, unit = 'd' }: {
    text: string; size: number; by?: 'letter' | 'word' | 'line'; papers?: string[]; wide?: number; seed?: number; margin?: number; ghost?: boolean; only?: number | null; stack?: boolean; unit?: 'd' | 't'
  } = $props()
  let el = $state<HTMLElement>(), font = $state(''), loaded = $state(0)
  $effect(() => {
    const e = el, t = text; if (!e) return
    const read = () => { const s = getComputedStyle(e), f = `${s.fontWeight} 100px ${s.fontFamily}`; font = f; document.fonts.load(f, t || 'a').then(() => { loaded++ }).catch(() => { /* the paper is then cut for the fallback */ }) }
    const watch = new ResizeObserver(() => { const s = getComputedStyle(e); if (font && !font.endsWith(s.fontFamily)) read() })
    read(); watch.observe(e); return () => watch.disconnect()
  })
  const clean = $derived(text.normalize('NFC'))
  const words = $derived(clean.split(/\s+/).filter(Boolean))
  const lines = $derived.by(() => {
    void loaded
    return clean.split('\n').flatMap(p => { const out: string[] = []; for (const wd of p.split(/\s+/).filter(Boolean)) { const last = out.at(-1); if (last != null && !stack && (!font || widthOf(last + ' ' + wd, font) <= wide * 100)) out[out.length - 1] = last + ' ' + wd; else out.push(wd) } return out })
  })
  const lean = (i: number) => [-2.5, 1.8, -1.2, 2.6, -1.9, 1.3][(i + seed) % 6]
  const drop = (i: number) => [0, .035, -.03, .02, -.02, .03][(i * 5 + seed) % 6]
  const DOTS = tone(-20, -96, 150, 130, 9, 4.2, (_, v) => Math.max(0, v - .25))
  const sheet = (s: string, i: number) => { void loaded; return font ? path(by === 'letter' ? about(s, font, margin, seed * 7 + i * 3) : round(s, font, margin, seed * 7 + i * 3)) : '' }
</script>
{#snippet piece(s: string, i: number)}{const p = $derived(papers[i % papers.length])}{#if only == null || only === i}<i class="base"><svg viewBox="0 0 100 100" aria-hidden="true">{#if font}<Piece d={sheet(s, i)} paper={p} dots={by === 'letter' && i % 2 === 0 ? DOTS : ''} lift={by === 'letter' ? 1 : 1.3} />{/if}{#if ghost}<text x="4.5" y="4" class="gh {p}">{s}</text>{/if}</svg></i>{/if}{s}{/snippet}
<div class={['pc cut', by, { stack }]} bind:this={el} style:font-size="calc({size}px * var(--{unit}))" style:max-width={by === 'word' && wide < 99 ? `${wide}em` : null}>
  {#if by === 'letter'}{#each [...clean] as ch, i}{#if ch === ' '}<b></b>{:else}<span class="s on-{papers[i % papers.length]}" style:transform="translateY({drop(i)}em) rotate({lean(i)}deg)">{@render piece(ch, i)}</span>{/if}{/each}
  {:else if by === 'line'}{#each lines as t, i}<p><span class="s on-{papers[i % papers.length]}">{@render piece(t, i)}</span></p>{/each}
  {:else}{#each words as t, i}<span class={['s', only == null || only === i ? 'on-' + papers[i % papers.length] : i > (only ?? 0) ? 'soon' : 'said']}>{@render piece(t, i)}</span>{' '}{/each}{/if}
</div>
<style>
  .cut { writing-mode: horizontal-tb; width: max-content; font-family: var(--font, 'Dela Gothic One'), 'Dela Gothic One', sans-serif; font-weight: 400; line-height: 1.5; text-align: inherit; }
  .s { position: relative; display: inline-block; white-space: nowrap; isolation: isolate; line-height: 1.5; }
  /* An empty inline block sits on the base line, so the paper hangs from the same line as the letters. */
  .base { position: relative; display: inline-block; width: 0; height: 0; z-index: -1; font-style: normal; }
  svg { position: absolute; left: 0; top: 0; width: 1em; height: 1em; overflow: visible; }
  .gh { font-size: 100px; fill: var(--accent2); } .gh.b { fill: var(--accent); } .gh.a { fill: #0000004d; } .gh.k { fill: var(--accent); }
  .letter { padding: 0 .08em; display: flex; } .letter .s { margin-inline: .085em; line-height: 1.16; text-box: trim-both cap alphabetic; margin-block: .16em; } .letter b { width: .3em; }
  .word .s { margin-inline: .09em; } .word { word-spacing: -.1em; line-height: 1.36; padding-block: .06em .16em; } .line { padding-block: .04em .12em; } .word .s { line-height: 1.36; } .word:not(.stack) .s { margin-block: .03em; } .stack .s { display: block; width: max-content; }
  p { margin: 0; padding-inline: .13em; } .line p + p { margin-top: -.06em; }
  .soon { opacity: .6; } .said, .soon { color: var(--ink); }
</style>
