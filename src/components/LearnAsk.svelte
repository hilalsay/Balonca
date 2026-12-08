<script lang="ts">
  // Asked once, on the first visit: what the learner is learning and how well they know it. The library, the reading
  // language and the home page follow it; it can be changed in Settings.
  import { app } from '../lib/state.svelte';
  import { t } from '../lib/i18n/index.svelte';
  import { LEVELS, type LearnLang, type Level } from '../lib/settings';

  let lang = $state<LearnLang | ''>('');
  const pick = (l: LearnLang) => { lang = l; };
  function done(level: Level | '') {
    if (!lang) return;
    app.setSetting('learnLang', lang);
    if (level) app.setSetting('level', level);
  }
</script>

<section class="card ask" aria-labelledby="ask-h">
  {#if !lang}
    <h2 id="ask-h">{t('learn.ask')}</h2>
    <div class="row">
      <button class="big" onclick={() => pick('nl')}><span aria-hidden="true">🇳🇱</span> {t('learn.nl')}</button>
      <button class="big" onclick={() => pick('en')}><span aria-hidden="true">🇬🇧</span> {t('learn.en')}</button>
    </div>
  {:else}
    <h2 id="ask-h">{t('learn.level')}</h2>
    <div class="row levels">
      {#each LEVELS as l}<button onclick={() => done(l)}><b>{l.toUpperCase()}</b><small>{t(`learn.level.${l}`)}</small></button>{/each}
    </div>
    <button class="link" onclick={() => done('')}>{t('learn.level.skip')}</button>
  {/if}
</section>

<style>
  .ask { display: grid; gap: var(--space-3); justify-items: center; text-align: center; margin-bottom: var(--space-4); border: 1.5px solid var(--accent-soft); }
  h2 { margin: 0; font-size: clamp(1.2rem, 4vw, 1.5rem); }
  .row { display: flex; gap: var(--space-2); flex-wrap: wrap; justify-content: center; }
  .big { min-height: 56px; padding: 0 var(--space-5); font-size: 1.1rem; font-weight: 800; border-radius: 16px; }
  .levels button { display: grid; gap: 2px; min-width: 96px; min-height: 64px; padding: var(--space-2); }
  .levels small { font-size: 0.75rem; color: var(--muted); }
  .link { all: unset; cursor: pointer; color: var(--accent); text-decoration: underline; min-height: 44px; display: inline-flex; align-items: center; }
</style>
