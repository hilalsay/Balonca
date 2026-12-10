<script lang="ts">
  import type { Snippet } from 'svelte';
  import Mascot from './Mascot.svelte';
  /** The one empty / nothing-yet state: the mascot (brand moment), a short warm title, a line, actions. */
  let { title, text = '', mascot = true, size = 72, compact = false, children }: {
    title: string; text?: string; mascot?: boolean; size?: number; compact?: boolean; children?: Snippet;
  } = $props();
</script>

<div class="empty" class:compact>
  {#if mascot}<Mascot {size} float={!compact} />{/if}
  <p class="t">{title}</p>
  {#if text}<p class="d muted">{text}</p>{/if}
  {#if children}<div class="acts">{@render children()}</div>{/if}
</div>

<style>
  .empty { display: grid; justify-items: center; gap: var(--space-2); text-align: center; padding: var(--space-6) var(--space-4); }
  .compact { padding: var(--space-5) var(--space-3); }
  .t { margin: var(--space-2) 0 0; font: 650 1.15rem/1.3 var(--font-display); max-width: 28rem; }
  .d { margin: 0; max-width: 30rem; }
  .acts { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-2); margin-top: var(--space-3); }
</style>
