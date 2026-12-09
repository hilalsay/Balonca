<script lang="ts">
  import Icon from './Icon.svelte';
  import { tick } from 'svelte';
  import { app } from '../lib/state.svelte';
  import { wordPop } from '../lib/wordpop.svelte';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import { langName } from '../lib/languages';
  import { AUTO_LANGS, translationLang, type AutoLang } from '../lib/settings';
  import WordHead from './WordHead.svelte';
  import { sync } from '../lib/sync.svelte';
  import { defineWord, posKey, DefineError, DEFINE_ENABLED, staleMeaning } from '../lib/words/define';
  import { report } from '../lib/events';
  import { wordId } from '../lib/words/bags';
  import type { WordMeaning } from '../lib/types';
  import type { MessageKey } from '../lib/i18n/tr';
  import { speech } from '../lib/read/speech.svelte';

  /** Rendered twice: in the page, and inside the player for real fullscreen. Only one shows at a time. */
  let { where }: { where: 'page' | 'stage' } = $props();

  /** The page copy lives in <body>: a transformed ancestor (the page-enter animation) would trap position: fixed. */
  function portal(node: HTMLElement) {
    if (where === 'page') document.body.appendChild(node);
    return { destroy() { node.remove(); } };
  }

  // Meanings of words that are not saved (yet) live only for this visit.
  const memo = new Map<string, WordMeaning>();

  const w = $derived(wordPop.cur && (where === 'stage') === wordPop.fullscreen ? wordPop.cur : null);
  const saved = $derived(w ? app.wordById.get(wordId(w.lang, w.key)) : undefined);
  const status = $derived(w ? app.wordStatus(w.lang, w.key) : 'new');
  const known = $derived(w ? app.isKnown(w.lang, w.key) : false);
  const langs = $derived(w ? AUTO_LANGS.filter((l) => l !== w.lang) : []);
  // Meanings come in the learner's meaning language; without one yet, the translation language, then the app's own
  // language, so the first tap shows a meaning instead of a question.
  const to = $derived.by(() => {
    if (!w) return null;
    const pick = [app.settings.meaningLang, translationLang(app.settings), i18n.locale].find((l) => !!l && l !== w.lang && (AUTO_LANGS as readonly string[]).includes(l));
    return pick ?? null;
  });

  let meaning = $state<WordMeaning | null>(null);
  let loading = $state(false);
  let error = $state<string | null>(null);
  let card: HTMLDivElement | undefined = $state();
  let ctl: AbortController | null = null;
  let retry = $state(0);

  const memoKey = (x: { lang: string; key: string; ctx: string }, lang: string) => `${x.lang}:${x.key}:${lang}:${x.ctx}`;

  let refining = $state(false); // a dictionary meaning is shown; the meaning in this sentence is still coming
  let reported = $state(false);
  let showLit = $state(false);

  // Look the word up whenever another word opens or the meaning language changes. A saved meaning is used only for
  // the sentence it was made for: the same word in another sentence may mean something else.
  $effect(() => {
    const cur = w, lang = to;
    const have = cur && lang && saved && saved.ctx === cur.ctx ? saved.meanings?.[lang] : undefined;
    void retry;
    ctl?.abort();
    error = null; refining = false; reported = false; showLit = false;
    const ready = (have && !staleMeaning(have) ? have : null) ?? (cur && lang ? memo.get(memoKey(cur, lang)) ?? null : null);
    meaning = ready;
    if (!cur || !lang || ready || !DEFINE_ENABLED) { loading = false; return; }
    const c = (ctl = new AbortController());
    loading = true;
    const ask = { word: cur.key, lang: cur.lang, to: lang, ctx: cur.ctx, ref: cur.doc ? { libraryId: cur.doc } : { v: app.vid ?? '' }, signal: c.signal, flush: () => sync.flush() };
    const finish = (m: WordMeaning | null) => {
      if (!m || c.signal.aborted) return;
      if (!m.temporary) memo.set(memoKey(cur, lang), m);
      meaning = m;
      const s = app.wordById.get(wordId(cur.lang, cur.key));
      const old = s?.meanings?.[lang];
      if (s && (!old || (s.ctx === cur.ctx && staleMeaning(old)))) app.setMeaning(s.id, lang, m);
    };
    (async () => {
      // First what the server knows at once (a meaning made for this sentence, or the dictionary's), then the rest.
      const quick = await defineWord({ ...ask, fast: true }).catch(() => null);
      if (c.signal.aborted) return;
      if (quick && !quick.quick) return finish(quick);
      if (quick) { meaning = quick; loading = false; refining = true; }
      finish(await defineWord(ask));
    })()
      .catch((e) => {
        if (c.signal.aborted || meaning) return; // the dictionary's meaning stays when the sentence one fails
        error = t(`meaning.err.${e instanceof DefineError ? e.code : 'failed'}` as MessageKey);
      })
      .finally(() => { if (!c.signal.aborted) { loading = false; refining = false; } });
    return () => c.abort();
  });

  function reportWrong() {
    if (!w || !meaning || !to) return;
    report('meaning_report', { lang: w.lang, to, word: w.key, shown: meaning.inContext, ...(!w.doc && app.vid ? { v: app.vid } : {}) });
    reported = true;
  }

  // Keyboard users land in the card; Escape or a click outside closes it.
  $effect(() => { if (w) void tick().then(() => card?.querySelector<HTMLElement>('.actions button')?.focus({ preventScroll: true })); });

  function onkey(e: KeyboardEvent) {
    if (w && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); wordPop.close(); }
  }
  function onpointer(e: PointerEvent) {
    if (!w || !card) return;
    const el = e.target as HTMLElement;
    if (card.contains(el) || el.closest('button.w')) return; // another word opens its own card
    wordPop.close();
  }

  function toggleSave() {
    if (!w) return;
    const added = app.toggleWord({ lang: w.lang, word: w.surface, ctx: w.ctx, trans: w.trans, t: w.t, doc: w.doc });
    if (added && meaning && to) app.setMeaning(wordId(w.lang, w.key), to, meaning);
    if (added && known) app.setKnown(w.lang, w.key, false); // in the bag now, so it is being learned
  }

  const pos = (p: string) => { const k = posKey(p); return k ? t(k as MessageKey) : p; };
  const others = $derived(meaning ? meaning.senses.filter((s) => !s.best).slice(0, 3) : []);
  const best = $derived(meaning?.senses.find((s) => s.best) ?? meaning?.senses[0]);

  // Next to the word on wide screens (above it when there is room), a bottom sheet on phones.
  const W = 340;
  const place = $derived.by(() => {
    if (!w) return '';
    const vw = innerWidth, vh = innerHeight, r = w.rect;
    if (vw < 600) return 'left:0;right:0;bottom:0;';
    const left = Math.min(Math.max(8, r.left + r.width / 2 - W / 2), vw - W - 8);
    return r.top > 300 ? `left:${left}px;bottom:${vh - r.top + 10}px;` : `left:${left}px;top:${r.bottom + 10}px;`;
  });

  // Phones: the card is a sheet at the bottom; if it would hide the tapped word, the word's list scrolls it up.
  $effect(() => {
    const cur = w;
    if (!cur || !place.startsWith('left:0')) return;
    void tick().then(() => {
      const h = card?.offsetHeight ?? 0, a = cur.anchor;
      if (!a || !h) return;
      const r = a.getBoundingClientRect(), over = r.bottom - (innerHeight - h - 12);
      if (over <= 0) return;
      let el: HTMLElement | null = a.parentElement;
      while (el && !(el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement;
      (el ?? document.scrollingElement)?.scrollBy({ top: over, behavior: 'smooth' });
    });
  });

</script>

<svelte:window onkeydown={onkey} onpointerdown={onpointer} onresize={() => wordPop.close({ keepPaused: true })} />

{#if w}
  <div class="pop" class:sheet={place.startsWith('left:0')} use:portal bind:this={card} role="dialog" aria-label={t('pop.label', { word: w.surface })} style={place}>
    <div class="hd">
      <WordHead word={w.surface} lang={w.lang} lemma={meaning?.lemma ?? ''} article={meaning?.article ?? ''} status={status} />
      <button class="ghost icon x" onclick={() => wordPop.close()} aria-label={t('common.close')}><Icon name="x" size={20} /></button>
    </div>

    {#if DEFINE_ENABLED}
      {#if !to}
        <p class="q">{t('meaning.ask')}</p>
        <div class="langs">
          {#each langs as l}<button onclick={() => app.setSetting('meaningLang', l as AutoLang)}>{langName(l, i18n.locale)}</button>{/each}
        </div>
      {:else if loading}
        <div class="body" role="status" aria-label={t('meaning.loading')}>
          <span class="lbl">{t('meaning.here')}</span>
          <span class="skel" style:width="55%" style:height="1.3em"></span>
          <span class="skel" style:width="80%"></span>
        </div>
      {:else if error}
        <div class="body"><p class="error" role="alert">{error}</p></div>
      {:else if meaning && best}
        <div class="body">
          <span class="lbl">{t('meaning.here')}</span>
          <p class="ans" lang={to}>{meaning.inContext}</p>
          <p class="meta">
            {#if best.pos}<span class="pos">{pos(best.pos)}</span>{/if}
            {#if meaning.forms?.length}<span class="forms" lang={w.lang}>{[meaning.lemma, ...meaning.forms].join(' · ')}</span>{/if}
          </p>
          {#if best.en && best.en !== meaning.inContext}<p class="en"><span class="muted">{t('dict.line')}</span> <span lang="en">{best.en}</span></p>{/if}
          {#if meaning.group}<p class="group"><span class="muted">{t('pop.group')}</span> <b lang={w.lang}>{meaning.group.l}</b> = <span lang={to}>{meaning.group.m}</span></p>{/if}
          {#if refining}<p class="muted small loading" role="status"><span class="spinner" aria-hidden="true"></span>{t('pop.refining')}</p>{/if}
          {#if others.length}<p class="others"><span class="muted">{t('pop.also')}</span> <span lang={to}>{others.map((s) => s.meaning).join(' · ')}</span></p>{/if}
          {#if meaning.lit && showLit}<p class="lit"><span class="muted">{t('read.wfw')}:</span> <span lang={to}>{meaning.lit}</span></p>{/if}
          {#if meaning.temporary}<p class="warn">{t('pop.temporary')} <button class="linkish" onclick={() => { if (w && to) memo.delete(memoKey(w, to)); retry++; }}>{t('meaning.retry')}</button></p>
          {:else if meaning.source === 'ai'}<p class="warn">{t('pop.ai')}</p>{/if}
        </div>
      {/if}
    {/if}

    <div class="actions">
      <button class="act" class:primary={!saved} class:done={!!saved} onclick={toggleSave} aria-pressed={!!saved}>
        <Icon name={saved ? 'check' : 'plus'} size={18} /> {saved ? t('pop.saved') : t('pop.save')}
      </button>
      {#if !saved}
        <button class="act" class:done={known} onclick={() => w && app.setKnown(w.lang, w.key, !known)} aria-pressed={known}>
          <Icon name="check" size={18} /> {known ? t('pop.known') : t('pop.know')}
        </button>
      {/if}
    </div>

    <div class="links">
      {#if w.explain}
        <button class="linkish" onclick={() => { const go = w?.explain; wordPop.close({ keepPaused: true }); go?.(); }}>{t('pop.explain')}</button>
      {/if}
      {#if meaning?.lit && !showLit}<button class="linkish" onclick={() => (showLit = true)}>{t('pop.lit')}</button>{/if}
      {#if to && langs.length > 1}
        {#each langs.filter((l) => l !== to) as l}
          <button class="linkish" onclick={() => app.setSetting('meaningLang', l as AutoLang)}>{t('pop.showIn', { lang: langName(l, i18n.locale) })}</button>
        {/each}
      {/if}
      {#if meaning && !refining}
        {#if reported}<span class="muted small">{t('pop.reported')}</span>
        {:else}<button class="linkish quiet" onclick={reportWrong}>{t('pop.wrong')}</button>{/if}
      {/if}
    </div>
  </div>
{/if}

<style>
  .pop {
    position: fixed; z-index: 300; width: 340px; max-width: calc(100vw - 16px);
    display: grid; gap: var(--space-3); padding: var(--space-4);
    background: var(--surface); color: var(--text); border: 1px solid var(--card-border); border-radius: var(--radius);
    box-shadow: 0 16px 48px rgb(20 10 50 / 0.24); font-size: 0.95rem; line-height: 1.45; text-align: left;
    animation: rise 0.14s ease-out;
  }
  .pop.sheet { width: auto; max-width: none; max-height: 78dvh; overflow-y: auto; border-radius: 22px 22px 0 0; border: 0;
    padding: 26px var(--space-4) max(var(--space-4), env(safe-area-inset-bottom));
    box-shadow: 0 -10px 40px rgb(20 10 50 / 0.22); animation: sheet 0.2s ease-out; }
  .pop.sheet::before { content: ''; position: absolute; top: 9px; left: 50%; width: 40px; height: 5px; margin-left: -20px; border-radius: 99px; background: var(--line); }
  .pop.sheet .ans { font-size: 1.35rem; }
  @keyframes sheet { from { transform: translateY(100%); } }
  .hd { display: flex; align-items: flex-start; gap: var(--space-2); }
  .hd > :global(.wh) { flex: 1; }
  .x { flex: none; margin: -8px -8px 0 0; color: var(--muted); border-radius: 50%; }
  .q { margin: 0; font-size: 0.9rem; color: var(--muted); font-weight: 700; }
  .langs, .actions { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  .langs button { border-radius: 99px; }
  .body { display: grid; gap: 6px; min-height: 76px; align-content: start; padding: var(--space-3); border-radius: var(--radius-sm); background: var(--surface-2); }
  .lbl { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); }
  .loading { display: flex; align-items: center; gap: 8px; margin: 0; }
  .error { margin: 0; color: var(--danger); font-weight: 700; font-size: 0.9rem; }
  .ans { margin: 0; font: 800 1.2rem/1.3 var(--font-display); color: var(--accent); overflow-wrap: anywhere; }
  .meta { margin: 0; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; font-size: 0.85rem; }
  .meta:empty { display: none; }
  .pos { font-size: 0.72rem; font-weight: 700; padding: 1px 8px; border-radius: 99px; background: var(--surface); color: var(--accent); }
  .forms { font-size: 0.82rem; font-weight: 700; color: var(--muted); }
  .en { margin: 0; font-size: 0.86rem; }
  .en [lang='en'] { font-style: italic; }
  .others, .group, .lit { margin: 0; font-size: 0.88rem; }
  .small { font-size: 0.8rem; }
  .warn { margin: 0; font-size: 0.82rem; color: var(--danger); }
  .act { flex: 1 1 auto; white-space: nowrap; padding: 0 14px; min-height: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; border-radius: 99px; font-weight: 800; }
  .act.primary { flex-grow: 1.6; }
  .act.done { background: color-mix(in srgb, var(--good) 12%, var(--surface)); border-color: color-mix(in srgb, var(--good) 50%, transparent); color: var(--good); }
  .links { display: flex; flex-wrap: wrap; gap: 0 var(--space-4); margin-top: -6px; }
  .links:empty { display: none; }
  .links .linkish { font-size: 0.85rem; }
  .links .quiet { color: var(--muted); font-weight: 400; }
  @keyframes rise { from { opacity: 0; transform: translateY(4px); } }
  @media (prefers-reduced-motion: reduce) { .pop { animation: none; } }
</style>
