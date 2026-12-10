<script lang="ts">
  import EmptyState from '../components/EmptyState.svelte';
  import Icon from '../components/Icon.svelte';
  import Review from '../components/Review.svelte';
  import ConfirmButton from '../components/ConfirmButton.svelte';
  import WordCard from '../components/WordCard.svelte';
  import { app } from '../lib/state.svelte';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import { langName } from '../lib/languages';
  import { countByLang, filterWords, toCsv, languagesIn } from '../lib/words/bags';
  import { isDue, isLearned, progress, reviewQueue } from '../lib/srs/scheduler';
  import { today } from '../lib/settings';
  import { download } from '../lib/download';
  import type { SavedWord } from '../lib/types';
  import type { MessageKey } from '../lib/i18n/tr';
  import { router, readUrl } from '../lib/router.svelte';

  const PAGE = 60;
  type Sort = 'new' | 'az' | 'due';
  type Filter = 'all' | 'due' | 'learning' | 'learned';
  const FILTERS: Filter[] = ['all', 'due', 'learning', 'learned'];
  // "#/words?review=1&lang=nl" (the home page's review button) opens the review at once.
  let picked = $state<string | null>(router.params.get('lang'));
  let query = $state('');
  let sort = $state<Sort>('new');
  let filter = $state<Filter>('all');
  let limit = $state(PAGE);
  let reviewing = $state(router.params.get('review') === '1');

  const langs = $derived(languagesIn(app.words));
  const lang = $derived(picked && langs.includes(picked) ? picked : (langs[0] ?? null));
  const counts = $derived(countByLang(app.words));
  const inLang = $derived(lang ? app.words.filter((w) => w.lang === lang) : []);
  const stats = $derived(progress(inLang));
  const queue = $derived(new Set(reviewQueue(inLang).map((w) => w.id)));
  const dueCount = $derived(queue.size);
  const streak = $derived(today(app.settings.activity).streak);
  const tests: Record<Filter, (w: SavedWord) => boolean> = {
    all: () => true,
    due: (w) => queue.has(w.id),
    learning: (w) => !isLearned(w),
    learned: (w) => isLearned(w),
  };
  const nIn = $derived({
    all: inLang.length,
    due: dueCount,
    learning: inLang.filter(tests.learning).length,
    learned: stats.learned,
  });
  const sorters: Record<Sort, (a: SavedWord, b: SavedWord) => number> = {
    new: (a, b) => b.added - a.added,
    az: (a, b) => a.w.localeCompare(b.w, lang ?? undefined),
    due: (a, b) => Number(isDue(b)) - Number(isDue(a)) || (a.due ?? 0) - (b.due ?? 0),
  };
  const all = $derived(filterWords(app.words, { lang: lang ?? undefined, query }).filter(tests[filter]).sort(sorters[sort]));
  const shown = $derived(all.slice(0, limit));

  $effect(() => { void lang; void query; void sort; void filter; limit = PAGE; });
</script>

{#if reviewing && lang}
  <Review {lang} onclose={() => (reviewing = false)} />
{:else}
<div class="page">
  <div class="title">
    <h1>{t('words.title')}</h1>
    {#if langs.length > 1}
      <div class="seg" role="radiogroup" aria-label={t('words.bags')}>
        {#each langs as l}
          <button role="radio" aria-checked={l === lang} onclick={() => (picked = l)}>
            {langName(l, i18n.locale)} <span class="n">{counts[l]}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  {#if !app.words.length}
    <div class="card">
      <EmptyState title={t('words.empty.title')} text={t('words.empty.desc')} size={88}>
        <a class="btn primary" href="#/watch">{t('words.empty.watch')}</a>
        <a class="btn" href={readUrl()}>{t('words.empty.read')}</a>
      </EmptyState>
    </div>
  {:else}
    <section class="card hero" class:done={!dueCount} aria-labelledby="hero-h">
      <div class="hero-text">
        <h2 id="hero-h">{dueCount ? t('words.hero.due', { n: dueCount }) : t('words.hero.done')}</h2>
        <div class="progress">
          <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={stats.percent} aria-label={t('words.progress', { n: stats.percent })}>
            <span style:width="{stats.percent}%"></span>
          </div>
          <span class="muted small">{t('words.hero.stats2', { learned: stats.learned, total: stats.total })}{#if streak}{' · '}{t('words.streak', { n: streak })}{/if}</span>
        </div>
      </div>
      {#if dueCount}
        <button class="primary big start" onclick={() => (reviewing = true)}>{t('words.hero.start')}</button>
      {/if}
    </section>

    <section class="list-wrap" aria-label={t('words.title')}>
      <div class="tools">
        <label class="search">
          <Icon name="search" size={18} />
          <span class="sr-only">{t('words.search')}</span>
          <input type="search" bind:value={query} placeholder={t('words.search')} />
        </label>
        <label class="sort">
          <span class="sr-only">{t('words.sort')}</span>
          <select bind:value={sort} aria-label={t('words.sort')}>
            <option value="new">{t('words.sort.new')}</option>
            <option value="az">{t('words.sort.az')}</option>
            <option value="due">{t('words.sort.due')}</option>
          </select>
        </label>
      </div>
      <div class="filters" role="radiogroup" aria-label={t('words.filter')}>
        {#each FILTERS as f}
          <button role="radio" class="fchip" aria-checked={filter === f} onclick={() => (filter = f)}>
            {#if f === 'learned'}<Icon name="check" size={14} />{:else if f !== 'all'}<i class="mk {f}" aria-hidden="true"></i>{/if}
            {t(`words.f.${f}` as MessageKey)} <span class="n">{nIn[f]}</span>
          </button>
        {/each}
      </div>
      <p class="sr-only" aria-live="polite">{t('words.count', { n: all.length })}</p>

      {#if !shown.length}
        <p class="muted none">{t('words.none')}</p>
      {:else}
        <ul class="grid">
          {#each shown as w (w.id)}<li><WordCard word={w} /></li>{/each}
        </ul>
        {#if all.length > shown.length}
          <button class="more" onclick={() => (limit += PAGE)}>{t('words.more', { n: all.length - shown.length })}</button>
        {/if}
      {/if}
    </section>

    {#if lang && inLang.length}
      <details class="extra">
        <summary class="fold">{t('words.bagTools')} · {langName(lang, i18n.locale)}</summary>
        <div class="row">
          <button onclick={() => download(new Blob([toCsv(inLang)], { type: 'text/csv;charset=utf-8' }), `balonca-${lang}.csv`)}><Icon name="download" size={18} /> {t('words.csv')}</button>
          <ConfirmButton onconfirm={() => { app.clearLanguage(lang!); picked = null; }}>{t('words.clear')}</ConfirmButton>
        </div>
        <p class="muted small"><a href="#/ayarlar">{t('words.backupMoved')}</a></p>
      </details>
    {/if}
  {/if}
</div>
{/if}

<style>
  .page { display: grid; gap: var(--space-4); }
  .title { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); flex-wrap: wrap; }
  h1 { font-size: clamp(1.6rem, 5vw, 2.2rem); }
  .n { color: var(--muted); font-weight: 400; margin-left: 2px; font-variant-numeric: tabular-nums; }

  .hero { display: flex; align-items: center; gap: var(--space-4); flex-wrap: wrap; justify-content: space-between; padding: var(--space-5);
    background: linear-gradient(135deg, var(--accent-soft), var(--surface) 70%); }
  .hero.done { background: var(--surface); }
  .hero-text { flex: 1 1 260px; display: grid; gap: var(--space-2); }
  .hero h2 { font-size: clamp(1.25rem, 4vw, 1.5rem); }
  .progress { display: grid; gap: 4px; }
  .bar { height: 8px; background: var(--surface-2); border-radius: 99px; overflow: hidden; max-width: 360px; }
  .bar span { display: block; height: 100%; background: var(--accent); border-radius: 99px; transition: width 0.4s ease; }

  .list-wrap { display: grid; gap: var(--space-3); }
  .tools { display: flex; gap: var(--space-2); }
  .search { flex: 1; position: relative; display: flex; align-items: center; }
  .search :global(svg) { position: absolute; left: 14px; color: var(--muted); pointer-events: none; }
  .search input { width: 100%; min-width: 0; padding-left: 40px; border-radius: var(--radius-sm); }
  .sort select { min-height: 44px; border-radius: var(--radius-sm); padding: 0 14px; }
  .filters { display: flex; gap: 6px; flex-wrap: wrap; }
  .fchip { display: inline-flex; align-items: center; gap: 6px; border-radius: var(--radius-sm); padding: 0 14px; background: transparent; border-color: var(--line); color: var(--text); font-weight: 700; }
  .fchip[aria-checked='true'] { background: var(--text); border-color: var(--text); color: var(--bg); }
  .fchip[aria-checked='true'] .n { color: inherit; opacity: 0.75; }
  .mk { display: inline-block; width: 14px; height: 0.6em; }
  .mk.due { border-radius: 50%; width: 8px; height: 8px; background: var(--accent); }
  .mk.learning { background: var(--st-learning-bg); border-bottom: 2px solid var(--st-learning-line); border-radius: 2px; }
  .none { margin: var(--space-3) 0; }
  .grid { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); align-items: start; }
  .more { width: 100%; }

  .extra { padding: var(--space-2) 0; border-top: 1px solid var(--line-soft); }
  .extra summary { color: var(--muted); }
  .row { display: flex; gap: var(--space-2); flex-wrap: wrap; margin-top: var(--space-2); }
  .row button { display: inline-flex; align-items: center; gap: 8px; }

  @media (max-width: 760px) {
    .page { gap: var(--space-3); }
    h1 { font-size: 1.5rem; }
    .title .seg { width: 100%; }
    .hero { padding: var(--space-4); gap: var(--space-3); }
    .hero .start { width: 100%; }
    .filters { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 0 calc(-1 * var(--space-3)); padding: 2px var(--space-3); }
    .filters::-webkit-scrollbar { display: none; }
    .fchip { flex: none; }
    .sort select { width: 8.5rem; }
  }
</style>
