<script lang="ts">
  import EmptyState from './EmptyState.svelte';
  import WordCard from './WordCard.svelte';
  import { app } from '../lib/state.svelte';
  import { player } from '../lib/player/controller.svelte';
  import { t } from '../lib/i18n/index.svelte';

  const mine = $derived(app.words.filter((w) => w.vid && w.vid === app.vid).sort((a, b) => b.added - a.added));
</script>

<div class="panel">
  <div class="top">
    <h3>{t('words.here')} <span class="count">{mine.length}</span></h3>
    <a href="#/words">{t('words.all')} →</a>
  </div>
  {#if !mine.length}
    <EmptyState compact size={56} title={t('state.wordsHere.t')} text={t('words.here.empty')} />
  {:else}
    <ul>
      {#each mine as w (w.id)}<li><WordCard word={w} onplay={(s) => player.seek(s)} /></li>{/each}
    </ul>
  {/if}
</div>

<style>
  .panel { display: grid; gap: var(--space-3); }
  .top { display: flex; justify-content: space-between; align-items: baseline; gap: var(--space-3); }
  h3 { font-size: 1rem; }
  .count { background: var(--accent-soft); color: var(--accent); border-radius: var(--radius-xs); padding: 1px 10px; font-size: 0.85rem; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-2); }
</style>
