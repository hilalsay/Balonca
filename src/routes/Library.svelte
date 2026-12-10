<script lang="ts">
  import Icon from '../components/Icon.svelte';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import { langName } from '../lib/languages';
  import { watchUrl } from '../lib/router.svelte';
  import { fetchLibrary, fmtLength, LibraryError, thumbUrl, youtubeUrl, type LibraryFilter, type LibraryVideo } from '../lib/library';
  import { app } from '../lib/state.svelte';
  import { router } from '../lib/router.svelte';
  import { LEARN_LANGS } from '../lib/settings';
  import { parseVideoId } from '../lib/player/youtube';
  import EmptyState from '../components/EmptyState.svelte';

  // Watching starts here: paste any YouTube link, or pick a video that is already translated.
  let link = $state('');
  let badLink = $state(false);
  function openLink(e: SubmitEvent) {
    e.preventDefault();
    const id = parseVideoId(link);
    badLink = !id;
    if (id) { app.setSetting('mode', 'video'); location.hash = watchUrl(id); }
  }

  // Every video the server has translated, newest first: search by title or channel, 24 at a time.
  let query = $state('');
  // Filters: the language being learned and the learner's level by default (the home page links with ?lang=).
  let fLang = $state<string>(router.params.get('lang') ?? app.settings.learnLang ?? '');
  let fLevel = $state<string>(app.settings.level ?? '');
  let fLen = $state<LibraryFilter['len']>('');
  // "You know X %": only for someone who has marked words as known.
  const knowsSome = $derived(Object.values(app.known).some((k) => k.length > 0));
  function knownPct(v: LibraryVideo) {
    if (!v.words || !v.sourceLang) return null;
    const keys = v.words.split(' ').filter(Boolean);
    if (keys.length < 20) return null;
    const n = keys.filter((k) => app.wordStatus(v.sourceLang!, k) === 'known').length;
    return Math.round((n / keys.length) * 100);
  }
  let items = $state<LibraryVideo[]>([]);
  let more = $state(false);
  let busy = $state(false);
  let error = $state<string | null>(null);
  let ctl: AbortController | null = null;

  async function load(reset: boolean) {
    ctl?.abort();
    const mine = (ctl = new AbortController());
    busy = true;
    error = null;
    try {
      const page = await fetchLibrary(query, reset ? 0 : items.length, mine.signal, { lang: fLang, level: fLevel, len: fLen, words: knowsSome ? '1' : '' });
      if (mine.signal.aborted) return;
      // a video already on the list (the list moved meanwhile) is not shown twice
      const seen = new Set(reset ? [] : items.map((x) => x.vid));
      items = [...(reset ? [] : items), ...page.items.filter((x) => !seen.has(x.vid))];
      more = page.more;
    } catch (e) {
      if (mine.signal.aborted || (e instanceof LibraryError && e.message === 'cancelled')) return;
      error = t(e instanceof LibraryError && e.message === 'network' ? 'library.err.network' : 'library.err.failed');
    } finally {
      if (ctl === mine) busy = false;
    }
  }

  // Typing searches after a short pause; the first visit loads at once.
  let timer: ReturnType<typeof setTimeout> | undefined;
  let first = true;
  $effect(() => {
    void query; void fLang; void fLevel; void fLen;
    clearTimeout(timer);
    timer = setTimeout(() => void load(true), first ? 0 : 300);
    first = false;
    return () => clearTimeout(timer);
  });

  const fmtDate = (ms: number) =>
    new Date(ms).toLocaleDateString(i18n.locale === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
</script>

<div class="page">
  <section class="intro">
    <h1>{t('library.title')}</h1>
    <p class="muted">{t('library.lead')}</p>
  </section>

  <form class="paste" onsubmit={openLink}>
    <label class="sr-only" for="lib-url">{t('watch.url.label')}</label>
    <input id="lib-url" type="url" inputmode="url" bind:value={link} placeholder={t('watch.url.placeholder')} aria-invalid={badLink} autocomplete="off" />
    <button class="primary" type="submit">{t('home.video.cta')}</button>
  </form>
  {#if badLink}<p class="error" role="alert">{t('watch.badlink')}</p>{/if}
  <h2 class="pick">{t('library.pick')}</h2>
  <label class="search">
    <span class="sr-only">{t('library.search')}</span>
    <input type="search" bind:value={query} placeholder={t('library.search')} maxlength="100" autocomplete="off" enterkeyhint="search" />
  </label>

  <div class="filters">
    <div class="chips" role="radiogroup" aria-label={t('library.f.lang')}>
      <button role="radio" aria-checked={!fLang} class:on={!fLang} onclick={() => (fLang = '')}>{t('library.f.all')}</button>
      {#each LEARN_LANGS as l}<button role="radio" aria-checked={fLang === l} class:on={fLang === l} onclick={() => (fLang = l)}>{langName(l, i18n.locale)}</button>{/each}
    </div>
    <div class="chips" role="radiogroup" aria-label={t('library.f.level')}>
      <button role="radio" aria-checked={!fLevel} class:on={!fLevel} onclick={() => (fLevel = '')}>{t('library.f.anyLevel')}</button>
      {#each ['a1', 'a2', 'b1', 'b2', 'c1'] as l}<button role="radio" aria-checked={fLevel === l} class:on={fLevel === l} onclick={() => (fLevel = l)}>{l.toUpperCase()}</button>{/each}
    </div>
    <div class="chips" role="radiogroup" aria-label={t('library.f.len')}>
      {#each [['', 'library.f.anyLen'], ['short', 'library.f.short'], ['mid', 'library.f.mid'], ['long', 'library.f.long']] as [v, k]}
        <button role="radio" aria-checked={fLen === v} class:on={fLen === v} onclick={() => (fLen = v as LibraryFilter['len'])}>{t(k as 'library.f.short')}</button>
      {/each}
    </div>
  </div>

  {#if error}<p class="error" role="alert">{error} <button type="button" class="link" onclick={() => load(items.length === 0)}>{t('library.retry')}</button></p>{/if}

  {#if items.length}
    <ul class="grid">
      {#each items as v (v.vid)}
        <li class="card video">
          <a class="thumb" href={watchUrl(v.vid)} tabindex="-1" aria-hidden="true">
            <img src={thumbUrl(v.vid)} alt="" loading="lazy" decoding="async" width="320" height="180" />
          </a>
          <div class="body">
            <h2 class="title"><a href={watchUrl(v.vid)}>{v.title ?? t('library.untitled')}</a></h2>
            {#if v.channel}<p class="channel muted">{v.channel}</p>{/if}
            <p class="meta muted">
              {#if v.sourceLang}<span class="chip spoken">{langName(v.sourceLang, i18n.locale)}</span>{/if}
              {#if v.level}<span class="chip lvl">{v.level}</span>{/if}
              {#if v.duration}<span>{fmtLength(v.duration, i18n.locale)}</span>{/if}
              {#if knownPct(v) !== null}<span class="chip knows">{t('library.knows', { n: knownPct(v) ?? 0 })}</span>{/if}
              {#each v.langs as l}<span class="chip">{langName(l, i18n.locale)}</span>{/each}
              <span>{fmtDate(v.at)}</span>
            </p>
          </div>
          <div class="actions">
            <a class="btn primary" href={watchUrl(v.vid)}><Icon name="play" size={18} /> {t('library.watch')}</a>
            <a class="btn" href={youtubeUrl(v.vid)} target="_blank" rel="noopener noreferrer">{t('library.youtube')}</a>
          </div>
        </li>
      {/each}
    </ul>
  {:else if !busy && !error}
    <div class="card"><EmptyState compact size={56} title={query.trim() ? t('library.none') : t('library.empty')} /></div>
  {/if}

  {#if busy}<p class="muted wait" aria-live="polite"><span class="spinner" aria-hidden="true"></span> {t('library.loading')}</p>
  {:else if more}<button type="button" class="more" onclick={() => load(false)}>{t('library.more')}</button>{/if}
</div>

<style>
  .page { display: grid; gap: var(--space-4); }
  .intro { display: grid; gap: var(--space-2); }
  .intro p { margin: 0; max-width: 40rem; }
  .search input { width: 100%; max-width: 32rem; min-height: 48px; font-size: 1rem; border-radius: var(--radius-sm); padding: 0 18px; }
  .paste { display: flex; gap: var(--space-2); max-width: 40rem; }
  .paste input { flex: 1; min-width: 0; min-height: 48px; border-radius: var(--radius-sm); padding: 0 18px; }
  .paste button { min-height: 48px; border-radius: var(--radius-sm); padding: 0 var(--space-5); white-space: nowrap; }
  .pick { font-size: 1.05rem; margin-top: var(--space-2); }
  @media (max-width: 440px) { .paste { flex-direction: column; } }
  .grid { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-3);
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
  .video { display: grid; grid-template-rows: auto 1fr auto; gap: var(--space-3); padding: 0; overflow: hidden; }
  .thumb { display: block; aspect-ratio: 16 / 9; background: var(--surface-2); }
  .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .body { display: grid; gap: 4px; padding: 0 var(--space-3); align-content: start; min-width: 0; }
  .title { font-size: 1.02rem; line-height: 1.3; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; }
  .title a { color: inherit; text-decoration: none; }
  .title a:hover { color: var(--accent); }
  .channel, .meta { margin: 0; font-size: 0.9rem; }
  .channel { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .filters { display: grid; gap: var(--space-2); }
  .chips { display: flex; gap: 6px; flex-wrap: wrap; }
  .chips button { min-height: 44px; padding: 0 14px; border-radius: var(--radius-sm); font-weight: 700; }
  .chips button.on { background: var(--text); border-color: var(--text); color: var(--bg); }
  .chip.spoken { background: color-mix(in srgb, var(--pink) 18%, transparent); color: var(--text); }
  .chip.lvl { background: var(--surface-2); color: var(--text); }
  .chip.knows { background: color-mix(in srgb, var(--good) 16%, transparent); color: var(--good); }
  .chip { padding: 1px 8px; border-radius: var(--radius-xs); background: var(--accent-soft); color: var(--accent); font-weight: 700; font-size: 0.8rem; }
  .actions { display: flex; gap: var(--space-2); padding: 0 var(--space-3) var(--space-3); }
  .btn { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; padding: 0 var(--space-3);
    border: 1.5px solid var(--line); border-radius: var(--radius-sm); background: var(--surface); color: var(--text);
    font-weight: 700; text-decoration: none; white-space: nowrap; }
  .btn:hover { border-color: var(--accent); }
  .btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  .more { justify-self: center; min-height: 48px; min-width: 14rem; font-weight: 700; }
  .wait { text-align: center; margin: 0; }
  .error { color: var(--danger); font-weight: 700; margin: 0; }
  .link { border: 0; background: none; padding: 0; min-height: 44px; display: inline-flex; align-items: center; color: var(--accent); text-decoration: underline; font: inherit; cursor: pointer; }
  @media (max-width: 760px) {
    .page { gap: var(--space-3); }
    /* one row per filter, scrolled sideways, so the videos stay near the top */
    .chips { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; margin: 0 calc(-1 * var(--space-3)); padding: 0 var(--space-3); }
    .chips::-webkit-scrollbar { display: none; }
    .chips button { flex: none; }
    .grid { grid-template-columns: 1fr; }
  }
</style>
