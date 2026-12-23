<script lang="ts">
  import { paint } from './scissors'
  // One piece of paper inside an svg: its hard little shadow, the sheet, a lit edge, and dots printed on it if there are any.
  let { d, paper, dots = '', lift = 1 }: { d: string; paper: string; dots?: string; lift?: number } = $props()
  const id = $props.id()
</script>
<path {d} transform="translate({1.8 * lift} {3.4 * lift})" fill="#000" opacity=".3" /><path {d} fill={paint(paper)} />{#if dots}<clipPath id="p{id}"><path {d} /></clipPath><path d={dots} clip-path="url(#p{id})" fill={paper === 'k' ? '#fff' : '#000'} opacity={paper === 'k' ? .2 : .17} />{/if}<path {d} fill="none" stroke="#fff" stroke-opacity=".3" stroke-width={.8 * lift} stroke-linejoin="round" />
