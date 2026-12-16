<script lang="ts">
  import Icon from './Icon.svelte';
  import WordHead from './WordHead.svelte';
  import WordMeaning from './WordMeaning.svelte';
  import { toast } from '../lib/toast.svelte';
  import { app } from '../lib/state.svelte';
  import { t } from '../lib/i18n/index.svelte';
  import { tokenize } from '../lib/words/tokenize';
  import { isDue, isLearned } from '../lib/srs/scheduler';
  import { watchUrl, readUrl } from '../lib/router.svelte';
  import { speech } from '../lib/read/speech.svelte';
  import { DEFINE_ENABLED } from '../lib/words/define';
  import type { SavedWord } from '../lib/types';
  import { shownLang, SENTENCE_ENABLED, SentenceError } from '../lib/words/sentence';
  import { langName } from '../lib/languages';
  import { i18n } from '../lib/i18n/index.svelte';
  import { untrack } from 'svelte';

  /** `onplay` set: jump inside the open player (Words tab); otherwise link to the video (My words page). */
  let { word, onplay }: { word: SavedWord; onplay?: (t: number) => void } = $props();
  let open = $state(false);
  let expanded = $state(false);
  let menu = $state(false);
  /** Deleting comes with five seconds to change one's mind. */
  function remove() {
    menu = false;
    const copy = $state.snapshot(word) as SavedWord;
    app.removeWord(word.id);
    toast(t('undo.deleted', { word: copy.w }), 'info', 5000, { label: t('undo'), run: () => app.restoreWord(copy) });
  }

  const parts = $derived(tokenize(word.ctx, word.lang));
  // Everything is shown in the language chosen above the list; something in another language is labelled as such.
  const pref = $derived(shownLang(word, app.settings.meaningLang));
  const meaning = $derived((pref && word.meanings?.[pref]) || Object.values(word.meanings ?? {})[0]);
  const meaningLang = $derived(pref && word.meanings?.[pref] ? pref : Object.keys(word.meanings ?? {})[0]);
  const tr = $derived((pref && word.trans.find((x) => x.lang === pref)) || word.trans[0]);
  const missing = $derived(!!pref && !word.trans.some((x) => x.lang === pref));
  const tag = (l: string | undefined) => (l && pref && l !== pref ? l.toUpperCase() : '');

  // The dictionary's own English line (Wiktionary): reliable, so a slip in the translated meaning is easy to spot.
  const dictEn = $derived.by(() => {
    if (!meaning || meaningLang === 'en') return '';
    const b = meaning.senses.find((x) => x.best) ?? meaning.senses[0];
    return b?.en && b.en !== meaning.inContext ? b.en : '';
  });

  // "Fix the translation": the learner's own meaning and sentence translation, in the language shown.
  const AUTO = ['tr', 'en', 'nl'];
  const fixLang = $derived(pref ?? meaningLang ?? tr?.lang ?? AUTO.find((l) => l !== word.lang) ?? 'tr');
  let fixing = $state(false);
  let fixMeaning = $state('');
  let fixTrans = $state('');
  function startFix() {
    fixMeaning = word.meanings?.[fixLang]?.inContext ?? '';
    fixTrans = word.trans.find((x) => x.lang === fixLang)?.text ?? '';
    fixing = true;
  }
  function saveFix(e: SubmitEvent) {
    e.preventDefault();
    const m = word.meanings?.[fixLang]?.inContext ?? '', tx = word.trans.find((x) => x.lang === fixLang)?.text ?? '';
    app.fixWord(word.id, fixLang, { meaning: fixMeaning !== m ? fixMeaning : '', trans: fixTrans !== tx ? fixTrans : '' });
    fixing = false;
  }

  let busy = $state(false);
  let failed = $state(false);
  // The video's own subtitles may already have the sentence in that language: fill it in quietly (no server).
  $effect(() => {
    if (missing && pref) { const l = pref; untrack(() => void app.transFromTracks(word, l)); }
  });
  async function getTrans() {
    if (!pref) return;
    busy = true; failed = false;
    try { await app.translateWordSentence(word, pref); }
    catch (e) { failed = !(e instanceof SentenceError && e.code === 'cancelled'); }
    finally { busy = false; }
  }
  const learned = $derived(isLearned(word));
  const due = $derived(!learned && word.reps > 0 && isDue(word));
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<svelte:document onpointerdown={(e) => { if (menu && !(e.target as HTMLElement).closest('.more')) menu = false; }} />

<article class="wc" class:expanded>
  <div class="top">
    <WordHead word={word.w} lang={word.lang} lemma={meaning?.lemma ?? ''} article={meaning?.article ?? ''}
      status={learned ? 'known' : due ? 'due' : 'learning'}
      label={learned ? t('words.learned.one') : due ? t('words.due.one') : ''} />
    <button class="ghost icon exp" onclick={() => (expanded = !expanded)} aria-expanded={expanded} aria-label={t(expanded ? 'words.less' : 'words.details', { word: word.w })} title={t(expanded ? 'words.less' : 'words.details', { word: word.w })}>
      <Icon name={expanded ? 'up' : 'down'} size={20} />
    </button>
  </div>

  {#if meaning}<p class="gloss">{#if tag(meaningLang)}<span class="lt">{tag(meaningLang)}</span>{/if}{meaning.inContext}{#if meaning.edited}<span class="mine">✎ {t('fix.mine')}</span>{/if}</p>{/if}

  {#if expanded}
    {#if dictEn}<p class="dict"><span class="muted">{t('dict.line')}</span> <span lang="en">{dictEn}</span></p>{/if}
    <div class="ctx">
      <p class="sent" lang={word.lang}>
        {#each parts as p}{#if p.isWord && p.key === word.w}<mark>{p.text}</mark>{:else}{p.text}{/if}{/each}
      </p>
      {#if tr && !(missing && (busy || failed))}<p class="tr" lang={tr.lang}>{#if tag(tr.lang)}<span class="lt">{tag(tr.lang)}</span>{/if}{tr.text}{#if tr.edited}<span class="mine">✎ {t('fix.mine')}</span>{/if}</p>{/if}
      {#if missing && pref && SENTENCE_ENABLED}
        {#if busy}<p class="muted small row" role="status"><span class="spinner" aria-hidden="true"></span>{t('trans.loading')}</p>
        {:else if failed}<p class="err small" role="alert">{t('trans.err')} <button class="linkish" onclick={getTrans}>{t('trans.retry')}</button></p>
        {:else}<button class="linkish get" onclick={getTrans}><Icon name="globe" size={16} /> {t('trans.get', { lang: langName(pref, i18n.locale) })}</button>{/if}
      {/if}
    </div>

    <div class="actions">
      {#if DEFINE_ENABLED}
        <button class="mean" class:on={open} aria-expanded={open} onclick={() => (open = !open)}>
          <Icon name="book" size={18} /> <span>{open ? t('words.meaning.hide') : t('words.meaning.more')}</span>
        </button>
      {/if}
      {#if word.vid}
        {#if onplay}
          <button class="play" onclick={() => onplay(word.t)} aria-label={t('words.play', { time: fmt(word.t) })}><Icon name="play" size={16} fill /> {fmt(word.t)}</button>
        {:else}
          <a class="btn play" href={watchUrl(word.vid, word.t)} aria-label={t('words.play', { time: fmt(word.t) })}><Icon name="play" size={16} fill /> {fmt(word.t)}</a>
        {/if}
      {/if}
      {#if word.doc && app.textById.has(word.doc)}
        <a class="btn play" href={readUrl(word.doc, word.t)} aria-label={t('words.toText.aria', { title: app.textById.get(word.doc)?.title ?? '' })}><Icon name="text" size={18} /> {t('words.toText.short')}</a>
      {/if}
      <span class="grow"></span>
      <button class="ghost icon fix" class:on={fixing} onclick={() => (fixing ? (fixing = false) : startFix())} aria-expanded={fixing} aria-label={t('fix.open')} title={t('fix.open')}><Icon name="edit" size={18} /></button>
      <div class="more">
        <button class="ghost icon more-btn" aria-haspopup="menu" aria-expanded={menu} onclick={() => (menu = !menu)} aria-label={t('more.menu')} title={t('more.menu')}><Icon name="more" size={22} /></button>
        {#if menu}
          <div class="menu" role="menu">
            <button role="menuitem" class="danger" onclick={remove}><Icon name="trash" size={18} /> {t('words.remove', { word: word.w })}</button>
          </div>
        {/if}
      </div>
    </div>

    {#if fixing}
      <form class="fixer" onsubmit={saveFix}>
        <label><span>{t('fix.meaning', { lang: langName(fixLang, i18n.locale) })}</span>
          <input bind:value={fixMeaning} maxlength="200" lang={fixLang} autocomplete="off" /></label>
        <label><span>{t('fix.trans', { lang: langName(fixLang, i18n.locale) })}</span>
          <textarea bind:value={fixTrans} maxlength="500" rows="2" lang={fixLang}></textarea></label>
        <p class="muted note">{t('fix.note')}</p>
        <div class="fix-actions">
          <button type="button" onclick={() => (fixing = false)}>{t('fix.cancel')}</button>
          <button class="primary" type="submit">{t('fix.save')}</button>
        </div>
      </form>
    {/if}

    {#if open}<WordMeaning {word} />{/if}
  {/if}
</article>

<style>
  .wc { display: grid; gap: 6px; padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4); border-radius: var(--radius-sm); background: var(--surface);
    border: 1px solid var(--card-border); box-shadow: var(--shadow); }
  .wc.expanded { box-shadow: var(--shadow-lg); }
  .top { display: flex; align-items: flex-start; gap: var(--space-2); }
  .top > :global(.wh) { flex: 1; }
  .exp { flex: none; color: var(--muted); border-radius: 50%; }
  .gloss { margin: 0; color: var(--accent); font-weight: 650; font-size: 1.02rem; overflow-wrap: anywhere; }
  .dict { margin: 0; font-size: 0.84rem; }
  .dict [lang='en'] { font-style: italic; }
  .ctx { display: grid; gap: 4px; padding: var(--space-2) var(--space-3); border-radius: var(--radius-sm); background: var(--surface-2); }
  .sent { margin: 0; font-size: 0.95rem; overflow-wrap: anywhere; }
  .sent mark { background: var(--st-learning-bg); color: var(--text); font-weight: 700; border-radius: 4px; padding: 0 3px; }
  .tr { margin: 0; font-size: 0.9rem; color: var(--muted); overflow-wrap: anywhere; }
  .lt { display: inline-block; margin-right: 6px; padding: 0 5px; border-radius: var(--radius-xs); font: 650 0.72rem/1.5 var(--font-body);
    letter-spacing: 0.04em; background: var(--surface-2); color: var(--muted); vertical-align: 0.15em; }
  .mine { margin-left: 6px; font: 700 0.7rem var(--font-body); color: var(--good); white-space: nowrap; }
  .get { justify-self: start; font-size: 0.86rem; }
  .row { display: flex; align-items: center; gap: 6px; margin: 0; }
  .small { font-size: 0.86rem; }
  .err { color: var(--danger); margin: 0; }
  .actions { display: flex; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
  .grow { flex: 1; }
  .mean, .play { min-height: 44px; display: inline-flex; align-items: center; gap: 6px; padding: 0 12px; font-size: 0.9rem; border-radius: var(--radius-sm); }
  .mean.on { background: var(--accent-soft); border-color: var(--accent); }
  .fix { color: var(--muted); }
  .fix.on { background: var(--accent-soft); color: var(--accent); }
  .more { position: relative; }
  .more-btn { color: var(--muted); }
  .menu { position: absolute; z-index: 20; right: 0; bottom: calc(100% + 6px); min-width: 220px; padding: 6px; background: var(--surface);
    border: 1px solid var(--line); border-radius: var(--radius-sm); box-shadow: var(--shadow-lg); }
  .menu button { width: 100%; min-height: 48px; text-align: left; display: flex; align-items: center; gap: 8px; border: 0; background: none; }
  .menu button:hover { background: var(--surface-2); }
  .menu .danger { color: var(--danger); }
  .fixer { display: grid; gap: var(--space-2); padding: var(--space-3); border-radius: var(--radius-sm); background: var(--surface-2); }
  .fixer label { display: grid; gap: 4px; font-size: 0.85rem; font-weight: 700; }
  .fixer input, .fixer textarea { width: 100%; min-width: 0; font-weight: 400; }
  .fixer .note { margin: 0; font-size: 0.8rem; }
  .fix-actions { display: flex; gap: var(--space-2); justify-content: flex-end; }
</style>
