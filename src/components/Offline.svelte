<script lang="ts">
  import Icon from './Icon.svelte';
  import { t } from '../lib/i18n/index.svelte';
  // One calm line while the device is offline: saved words, texts and reviews still work.
  let online = $state(typeof navigator === 'undefined' ? true : navigator.onLine);
</script>

<svelte:window ononline={() => (online = true)} onoffline={() => (online = false)} />

{#if !online}
  <div class="off" role="status"><Icon name="offline" size={18} /><span><strong>{t('state.offline.t')}</strong> {t('state.offline.d')}</span></div>
{/if}

<style>
  .off { display: flex; align-items: center; gap: var(--space-2); max-width: 1200px; margin: var(--space-2) auto 0; padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-sm); background: var(--surface-2); color: var(--text); font-size: 0.92rem; width: calc(100% - 2 * var(--space-4)); }
  .off :global(svg) { color: var(--muted); }
</style>
