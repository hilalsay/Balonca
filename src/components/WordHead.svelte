<script lang="ts">
  import Icon from './Icon.svelte';
  import { t } from '../lib/i18n/index.svelte';
  import type { MessageKey } from '../lib/i18n/tr';
  import { speech } from '../lib/read/speech.svelte';
  /**
   * The top of every word card (tap-a-word card, word list, review): the word, a listen button, its dictionary form
   * and its status. Status is a word and a mark, never colour alone.
   */
  let { word, lang, lemma = '', article = '', status = null, label = '', big = false }: {
    word: string; lang: string; lemma?: string; article?: string;
    status?: 'new' | 'learning' | 'known' | 'due' | null; label?: string; big?: boolean;
  } = $props();
  const showForm = $derived(!!lemma && (lemma.toLocaleLowerCase() !== word.toLocaleLowerCase() || !!article));
</script>

<div class="wh" class:big>
  <div class="row">
    <strong class="word" {lang}>{word}</strong>
    {#if speech.canRead(lang)}
      <button class="ghost icon say" onclick={() => speech.say(lang, word)} aria-label={t('speak.word')} title={t('speak.word')}><Icon name="speaker" size={20} /></button>
    {/if}
    {#if status}
      <span class="pill {status}">
        {#if status === 'known'}<Icon name="check" size={13} />{:else}<i class="mk {status}" aria-hidden="true"></i>{/if}
        {label || t(`pop.status.${status === 'due' ? 'learning' : status}` as MessageKey)}
      </span>
    {/if}
  </div>
  {#if showForm}
    <p class="form"><span class="muted">{t('word.form')}</span> <span {lang}>{#if article}<b class="art">{article}</b>{' '}{/if}{lemma}</span></p>
  {/if}
</div>

<style>
  .wh { display: grid; gap: 2px; min-width: 0; }
  .row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; min-width: 0; }
  .word { font: 800 1.35rem/1.2 var(--font-display); overflow-wrap: anywhere; }
  .big .word { font-size: 1.6rem; }
  .say { color: var(--accent); border-radius: 50%; min-height: 40px; min-width: 40px; }
  @media (pointer: coarse) { .say { min-height: 44px; min-width: 44px; } }
  .pill { margin-left: 2px; }
  .mk { display: inline-block; width: 14px; height: 0.55em; }
  .mk.new { border-bottom: 2px dotted var(--st-new-line); }
  .mk.learning, .mk.due { background: var(--st-learning-bg); border-bottom: 2px solid var(--st-learning-line); border-radius: 2px; }
  .form { margin: 0; font-size: 0.92rem; }
  .art { color: var(--accent); }
</style>
