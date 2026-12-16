<script lang="ts">
  import Icon from './Icon.svelte';
  import { speech } from '../lib/read/speech.svelte';
  import Mascot from './Mascot.svelte';
  import { app } from '../lib/state.svelte';
  import { reviewQueue, schedule, DAY, type Grade } from '../lib/srs/scheduler';
  import { tokenize } from '../lib/words/tokenize';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import { langName } from '../lib/languages';
  import { sync } from '../lib/sync.svelte';
  import { defineWord, staleMeaning } from '../lib/words/define';
  import { cardMode, type CardMode } from '../lib/srs/modes';

  let { lang, onclose }: { lang: string; onclose: () => void } = $props();

  // The session queue is fixed when it starts; "again" cards go to the back of it.
  let queue = $state<string[]>(reviewQueue(app.words.filter((w) => w.lang === lang)).map((w) => w.id));
  let reviewed = $state(0);
  const tally = $state({ again: 0, good: 0, easy: 0 });
  let shown = $state(false);

  const card = $derived(app.words.find((w) => w.id === queue[0]));
  const parts = $derived(card ? tokenize(card.ctx, card.lang) : []);
  // A meaning saved from the word list, in the language the learner reads meanings in (or any saved one).
  const mlang = $derived(app.settings.meaningLang && card && app.settings.meaningLang !== card.lang ? app.settings.meaningLang : null);
  const meaning = $derived(card ? ((mlang && card.meanings?.[mlang]) || (mlang ? undefined : Object.values(card.meanings ?? {})[0])) : undefined);
  // The dictionary form on the card ("brengen" for "gebracht", "de ochtend"), the word as it was seen beside it.
  const head = $derived(card && meaning?.lemma && meaning.lemma.toLocaleLowerCase() !== card.w ? meaning.lemma : card?.w ?? '');
  const article = $derived(meaning?.article ? `${meaning.article} ` : '');
  // Which way the card asks (word -> meaning first; later also meaning -> word, and the word missing from its sentence).
  const mode = $derived<CardMode>(card ? cardMode(card, !!meaning, undefined, speech.canRead(card.lang)) : 'word');
  // Listening cards: what the learner wrote, and whether it was right (accents and capitals forgiven).
  let typed = $state('');
  const plain = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase().trim();
  const right = $derived(!!card && plain(typed) === plain(card.w));
  let heardFor = '';
  $effect(() => {
    const c = card;
    if (c && mode === 'listen' && !shown && heardFor !== c.id) { heardFor = c.id; typed = ''; void speech.say(c.lang, c.w); }
  });

  // A card without a meaning in the learner's meaning language (or with an old one) gets it now, quietly.
  let fetching = '';
  $effect(() => {
    const c = card, l = mlang;
    if (!c || !l || fetching === `${c.id}:${l}`) return;
    const have = c.meanings?.[l];
    if (have && !staleMeaning(have)) return;
    fetching = `${c.id}:${l}`;
    defineWord({ word: c.w, lang: c.lang, to: l, ctx: c.ctx, ref: { wordId: c.id }, flush: () => sync.flush() })
      .then((m) => { if (m && !m.temporary) app.setMeaning(c.id, l, m); })
      .catch(() => {});
  });

  function preview(g: Grade): string {
    if (!card) return '';
    if (g === 'again') return t('review.again.hint');
    const s = schedule(card, g);
    return t('review.days', { n: Math.max(1, Math.round((s.due! - Date.now()) / DAY)) });
  }

  function answer(g: Grade) {
    if (!card) return;
    const id = card.id;
    app.grade(id, g);
    reviewed++;
    tally[g]++;
    queue = g === 'again' ? [...queue.slice(1), id] : queue.slice(1);
    shown = false;
  }

  function onkey(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || !card) return;
    if ((e.target as HTMLElement)?.closest?.('input, textarea')) return; // typing a listening answer
    if (!shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); shown = true; }
    else if (shown && e.key === '1') answer('again');
    else if (shown && e.key === '2') answer('good');
    else if (shown && e.key === '3') answer('easy');
    else if (e.key === 'Escape') onclose();
  }
</script>

<svelte:window onkeydown={onkey} />

<section class="review card" aria-label={t('review.title')}>
  <header>
    <button class="ghost icon close" onclick={onclose} aria-label={t('review.finish')} title={t('review.finish')}><Icon name="x" size={22} /></button>
    <h1 class="sr-only">{t('review.title')} · {langName(lang, i18n.locale)}</h1>
    {#if card}
      <div class="track" aria-hidden="true"><span style:width="{(reviewed / Math.max(1, reviewed + queue.length)) * 100}%"></span></div>
      <p class="left muted" aria-live="polite">{t('review.left', { n: queue.length })}</p>
    {/if}
  </header>

  {#if card}
    <div class="face">
      {#if mode === 'meaning' && meaning}
        <p class="label muted">{t('review.mode.meaning')}</p>
        <div class="word ask-m" lang={mlang ?? undefined}>{meaning.inContext}</div>
      {:else if mode === 'listen'}
        <p class="label muted">{t('review.mode.listen')}</p>
        <button class="big hear" onclick={() => card && speech.say(card.lang, card.w)} aria-label={t('speak.word')}><Icon name="speaker" size={28} /></button>
        <input class="typed" lang={card.lang} bind:value={typed} placeholder={t('review.listen.ph')} autocomplete="off" autocapitalize="off" spellcheck="false"
          onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); shown = true; } }} disabled={shown} />
        {#if shown}<p class="verdict" class:ok={right}>{right ? `✓ ${t('review.listen.ok')}` : `✗ ${t('review.listen.no')}`}</p>{/if}
      {:else if mode === 'cloze'}
        <p class="label muted">{t('review.mode.cloze')}</p>
        <p class="sentence cloze" lang={card.lang}>{#each parts as p}{#if p.isWord && p.key === card.w}<span class="gap">{#if shown}{p.text}{:else}＿＿＿{/if}</span>{:else}{p.text}{/if}{/each}</p>
        {#if meaning}<p class="muted">{t('review.cloze.hint', { m: meaning.inContext })}</p>{/if}
      {:else}
        <div class="word" lang={card.lang}>{#if article}<span class="art">{article}</span>{/if}{head}{#if head !== card.w}<span class="form">&nbsp;({card.w})</span>{/if}{#if speech.canRead(card.lang)} <button class="say" onclick={() => card && speech.say(card.lang, card.w)} aria-label={t('speak.word')} title={t('speak.word')}><Icon name="speaker" size={20} /></button>{/if}</div>
        {#if !shown}<p class="sentence hint" lang={card.lang}>{#each parts as p}{#if p.isWord && p.key === card.w}<mark>{p.text}</mark>{:else}{p.text}{/if}{/each}</p>{/if}
      {/if}
      {#if !shown}
        <p class="muted">{t(mode === 'meaning' ? 'review.hint.meaning' : mode === 'cloze' ? 'review.hint.cloze' : mode === 'listen' ? 'review.hint.listen' : 'review.hint')}</p>
        <button class="primary big" onclick={() => (shown = true)}>{t('review.show')}</button>
      {:else}
        <div class="back" aria-live="polite">
          {#if mode !== 'word'}<div class="word small-w" lang={card.lang}>{#if article}<span class="art">{article}</span>{/if}{head}{#if head !== card.w}<span class="form">&nbsp;({card.w})</span>{/if}</div>{/if}
          {#if meaning?.forms?.length}<p class="muted forms" lang={card.lang}>{[meaning.lemma, ...meaning.forms].join(' · ')}</p>{/if}
          <div class="label muted">{t('review.context')}</div>
          <p class="sentence" lang={card.lang}>{#each parts as p}{#if p.isWord && p.key === card.w}<mark>{p.text}</mark>{:else}{p.text}{/if}{/each}{#if speech.canRead(card.lang)} <button class="say" onclick={() => card && speech.say(card.lang, card.ctx, { src: { wordId: card.id } })} aria-label={t('speak.sentence')} title={t('speak.sentence')}><Icon name="speaker" size={18} /></button>{/if}</p>
          {#each [...card.trans].sort((a, b) => Number(b.lang === app.settings.meaningLang) - Number(a.lang === app.settings.meaningLang)) as tr}<p class="trans" lang={tr.lang}>{tr.text}</p>{/each}
          {#if meaning}
            <div class="label muted">{t('meaning.here')}</div>
            <p class="meaning">{meaning.inContext}</p>
            {@const en = (meaning.senses.find((x) => x.best) ?? meaning.senses[0])?.en}
            {#if en && en !== meaning.inContext && app.settings.meaningLang !== 'en'}<p class="dict muted"><span>{t('dict.line')}</span> <i lang="en">{en}</i></p>{/if}
          {/if}
        </div>
        <p class="ask">{t('review.ask')}</p>
        <div class="grades" role="group" aria-label={t('review.ask')}>
          <button class="again" onclick={() => answer('again')}><strong>{t('review.again')}</strong><small>{preview('again')}</small><kbd>1</kbd></button>
          <button class="good primary" onclick={() => answer('good')}><strong>{t('review.good')}</strong><small>{preview('good')}</small><kbd>2</kbd></button>
          <button class="easy" onclick={() => answer('easy')}><strong>{t('review.easy')}</strong><small>{preview('easy')}</small><kbd>3</kbd></button>
        </div>
      {/if}
    </div>
  {:else}
    <div class="done">
      <Mascot size={104} float />
      <h2>{reviewed ? t('review.done') : t('review.none')}</h2>
      {#if reviewed}
        <p class="muted">{t('review.done.desc', { n: reviewed })}</p>
        <ul class="tally">
          <li><strong>{tally.easy + tally.good}</strong><span>{t('review.tally.good')}</span></li>
          <li><strong>{tally.again}</strong><span>{t('review.tally.again')}</span></li>
        </ul>
      {/if}
      <button class="primary big" onclick={onclose}>{t('review.back')}</button>
    </div>
  {/if}
</section>

<style>
  @media (pointer: coarse) { .say { min-width: 44px; min-height: 44px; } }
  .say { display: inline-grid; place-items: center; color: var(--accent); min-width: 44px; min-height: 44px; padding: 0; border-radius: 50%; font-size: 0.95rem; line-height: 1; vertical-align: middle; }
  .review { display: grid; gap: var(--space-3); max-width: 44rem; margin: 0 auto var(--space-4); padding: var(--space-4) var(--space-5) var(--space-5); min-height: min(640px, 75dvh); align-content: start; }
  header { display: flex; align-items: center; gap: var(--space-3); }
  .close { color: var(--muted); border-radius: 50%; flex: none; }
  .track { flex: 1; height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
  .track span { display: block; height: 100%; background: var(--accent); border-radius: 99px; transition: width 0.3s ease; }
  .left { margin: 0; font-size: 0.85rem; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .tally { list-style: none; margin: var(--space-2) 0; padding: 0; display: flex; gap: var(--space-5); }
  .tally li { display: grid; justify-items: center; }
  .tally strong { font: 650 1.8rem var(--font-display); color: var(--accent); }
  .tally span { font-size: 0.85rem; color: var(--muted); }
  .face { display: grid; justify-items: center; gap: var(--space-4); text-align: center; padding: var(--space-4) 0; }
  .word { font: 650 clamp(2rem, 8vw, 3.2rem) var(--font-display); color: var(--accent); overflow-wrap: anywhere; }
  .word .art { color: var(--muted); font-weight: 700; }
  .word .form { font-size: 0.45em; color: var(--muted); font-weight: 700; }
  .word.small-w { font-size: clamp(1.5rem, 6vw, 2.2rem); }
  .ask-m { font-size: clamp(1.6rem, 6vw, 2.4rem); }
  .hint { color: var(--muted); max-width: 36rem; }
  .hear { border-radius: 50%; width: 84px; height: 84px; padding: 0; display: grid; place-items: center; color: var(--accent); }
  .typed { font-size: 1.4rem; text-align: center; max-width: 18rem; min-height: 52px; }
  .verdict { margin: 0; font-weight: 650; color: var(--danger); }
  .verdict.ok { color: var(--good); }
  .cloze { max-width: 36rem; font-size: 1.3rem; }
  .gap { font-weight: 650; color: var(--accent); }
  .forms { margin: 0; font-weight: 700; }
  .big { min-height: 52px; padding: 0 var(--space-6); font-size: 1.05rem; }
  .back { display: grid; gap: var(--space-2); max-width: 36rem; }
  .label { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.06em; }
  .sentence { font-size: 1.2rem; margin: 0; }
  .trans { margin: 0; color: var(--muted); font-size: 1.05rem; }
  .meaning { margin: 0; font-weight: 650; color: var(--accent); font-size: 1.15rem; }
  mark { background: var(--accent-soft); color: var(--accent); border-radius: 6px; padding: 0 4px; font-weight: 700; }
  .grades { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-3); width: min(100%, 30rem); }
  .dict { margin: 0; font-size: 0.9rem; }
  .ask { margin: var(--space-2) 0 0; font-weight: 650; font-family: var(--font-display); }
  .grades button { display: grid; gap: 2px; justify-items: center; padding: var(--space-3) var(--space-2); min-height: 72px; border-radius: var(--radius-sm); }
  .grades small { font-weight: 400; font-size: 0.8rem; }
  .grades button:not(.primary) small { color: var(--muted); }
  .grades kbd { font-size: 0.72rem; color: var(--muted); }
  .grades button.primary kbd { color: inherit; }
  .again strong { color: var(--danger); }
  .done { display: grid; justify-items: center; gap: var(--space-3); padding: var(--space-5) 0; text-align: center; }
  /* Phones: review is a full-screen moment; the grade buttons sit at the bottom, under the thumb. */
  @media (max-width: 760px) {
    .review { position: fixed; inset: 0; z-index: 250; margin: 0; border-radius: 0; border: 0; max-width: none; min-height: 0; box-shadow: none;
      display: flex; flex-direction: column; gap: var(--space-2); overflow-y: auto; background: var(--bg);
      padding: max(var(--space-3), env(safe-area-inset-top)) var(--space-4) max(var(--space-3), env(safe-area-inset-bottom)); }
    .face { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: var(--space-2) 0 0; gap: var(--space-3); }
    /* the answer buttons sit at the bottom, under the thumb */
    .face > .big, .face > .grades { margin-top: auto; }
    .face > .ask { margin-top: auto; }
    .face > .ask + .grades { margin-top: 0; }
    .face > :first-child { margin-top: auto; }
    .grades { position: sticky; bottom: 0; width: 100%; gap: var(--space-2); padding-top: var(--space-2); background: var(--bg); }
    .grades button { min-height: 68px; min-width: 0; padding: var(--space-2) 4px; }
    .grades strong { overflow-wrap: anywhere; }
    .grades strong { font-size: 0.92rem; line-height: 1.2; }
    .grades small { font-size: 0.72rem; line-height: 1.2; text-align: center; }
    .ask { text-align: center; margin: 0; }
    .grades kbd { display: none; }
    .big { width: 100%; }
    .sentence { font-size: 1.1rem; }
  }
</style>
