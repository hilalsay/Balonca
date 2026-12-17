<script lang="ts">
  // Text with links written as [text](address); everything else stays plain text.
  import { splitLinks } from '../lib/legal/links';
  let { text }: { text: string } = $props();
</script>

{#each splitLinks(text) as p}{#if p.href?.startsWith('https:')}<a href={p.href} target="_blank" rel="noopener noreferrer">{p.text}</a>{:else if p.href}<a href={p.href}>{p.text}</a>{:else}{p.text}{/if}{/each}
