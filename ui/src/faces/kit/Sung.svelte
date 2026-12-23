<script lang="ts">
  // The current lyric, word by word. The family styles `.sung` and `.now`; unsung words keep the inherited look.
  import { line } from '../../lib/data.svelte'
  const l = $derived(line(0))
</script>
{#if l}{#each l.words as word, i (l.index + '-' + i)}<span class={['word', { sung: i < l.word, now: i === l.word }]}>{word}</span>{' '}{/each}{/if}
<style>
  .word { display: inline-block; opacity: var(--unsung, .5); transition: opacity .28s ease-out, color .28s ease-out, transform .28s cubic-bezier(.2, .8, .2, 1); }
  .sung, .now { opacity: 1; }
  .now { color: var(--accent); }
</style>
