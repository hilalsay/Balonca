<script lang="ts">
  import Mascot from '../components/Mascot.svelte';
  import Icon from '../components/Icon.svelte';
  import LearnAsk from '../components/LearnAsk.svelte';
  import { t } from '../lib/i18n/index.svelte';
  import type { MessageKey } from '../lib/i18n/tr';
  import { app } from '../lib/state.svelte';
  import { watchUrl, readUrl } from '../lib/router.svelte';
  import { parseVideoId } from '../lib/player/youtube';
  import { tour } from '../lib/tour.svelte';
  import { account } from '../lib/account.svelte';
  import { reviewQueue } from '../lib/srs/scheduler';
  import { today } from '../lib/settings';
  import { splitText, allSentences } from '../lib/read/text';

  // Home answers "what should I do next?": review if cards are due, continue where you were, or start something.
  let url = $state('');
  let bad = $state(false);
  let webLink = $state(false);
  function go(e: SubmitEvent) {
    e.preventDefault();
    const id = parseVideoId(url);
    bad = !id;
    // Another web page: Balonca does not download pages (no requests to addresses users give), so say what works.
    webLink = !id && /^\s*https?:\/\/\S+\s*$/i.test(url);
    if (id) { app.setSetting('mode', 'video'); location.hash = watchUrl(id); }
  }

  const returning = $derived(app.words.length > 0 || !!app.vid || app.texts.length > 0);
  const lang = $derived(app.settings.learnLang || app.words[0]?.lang || '');
  const due = $derived(reviewQueue(app.words.filter((w) => !lang || w.lang === lang)).length);
  const day = $derived(today(app.settings.activity));
  const goal = $derived(app.settings.dailyGoal);
  const lastText = $derived(app.texts[0]);
  const textPct = $derived.by(() => {
    if (!lastText) return 0;
    const n = allSentences(splitText(lastText.body, lastText.lang)).length;
    return n ? Math.min(100, Math.round((Math.max(lastText.done, lastText.pos) / n) * 100)) : 0;
  });
  const shown = $derived(app.settings.mode === 'text' ? 'text' : 'video');
  const steps: Record<'video' | 'text', [MessageKey, MessageKey][]> = {
    video: [['home.s1.t', 'home.s1.d'], ['home.s2.t', 'home.s2.d'], ['home.s3.t', 'home.s3.d']],
    text: [['home.t1.t', 'home.t1.d'], ['home.t2.t', 'home.t2.d'], ['home.t3.t', 'home.t3.d']],
  };
</script>

{#if !returning}
  <section class="hero">
    <Mascot size={88} float />
    <h1>{t('home.title2')}</h1>
    <p class="muted">{t('home.lead2')}</p>
  </section>
{/if}

{#if !app.settings.learnLang}<LearnAsk />{/if}

{#if returning}
  <h1 class="sr-only">Balonca</h1>
  <section class="card review" class:calm={!due} aria-labelledby="rev-h">
    <div class="rev-text">
      <h2 id="rev-h">{due ? t('home.review.t', { n: due }) : t('home.allDone')}</h2>
      <p class="muted">{due ? t('home.review.d') : t('home.allDone.d')}</p>
      <div class="goal">
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={goal} aria-valuenow={Math.min(day.done, goal)} aria-label={t('home.goal', { done: day.done, goal })}>
          <span style:width="{Math.min(100, Math.round((day.done / goal) * 100))}%"></span>
        </div>
        <span class="muted small">{t('home.goal', { done: day.done, goal })}</span>
      </div>
    </div>
    {#if due}<a class="btn primary big" href={`#/words?review=1${lang ? `&lang=${lang}` : ''}`}>{t('home.review.cta')}</a>{/if}
  </section>

  {#if app.vid || lastText}
    <section aria-labelledby="cont-h">
      <h2 id="cont-h" class="sec">{t('home.continue')}</h2>
      <ul class="cont">
        {#if app.vid}
          <li>
            <a class="item card" href={watchUrl(app.vid)}>
              <img src={`https://i.ytimg.com/vi/${app.vid}/mqdefault.jpg`} alt="" width="96" height="54" loading="lazy" />
              <span class="it-text"><strong>{t('home.continue.video')}</strong><span class="muted small">{t('today.continueVideo')}</span></span>
              <Icon name="right" size={20} />
            </a>
          </li>
        {/if}
        {#if lastText}
          <li>
            <a class="item card" href={readUrl(lastText.id)}>
              <span class="doc" aria-hidden="true"><Icon name="book" size={24} /></span>
              <span class="it-text">
                <strong lang={lastText.lang}>{lastText.title || t('read.untitled')}</strong>
                <span class="muted small">{t('read.progress', { n: textPct })}</span>
                <span class="pbar" aria-hidden="true"><span style:width="{textPct}%"></span></span>
              </span>
              <Icon name="right" size={20} />
            </a>
          </li>
        {/if}
      </ul>
    </section>
  {/if}
{/if}

<section aria-labelledby="next-h">
  <h2 id="next-h" class="sec">{t('home.next')}</h2>
  <div class="modes">
    <article class="card mode">
      <div class="mhead"><span class="ic" aria-hidden="true"><Icon name="film" size={24} /></span><h3>{t('home.watch.t')}</h3></div>
      <p class="muted">{t('home.watch.d')}</p>
      <form class="go" onsubmit={go}>
        <label class="sr-only" for="home-url">{t('watch.url.label')}</label>
        <input id="home-url" type="url" inputmode="url" bind:value={url} placeholder={t('watch.url.placeholder')} aria-invalid={bad} autocomplete="off" />
        <button class:primary={!returning} type="submit">{t('home.video.cta')}</button>
      </form>
      {#if bad}<p class="error" role="alert">{webLink ? t('home.webLink') : t('watch.badlink')}</p>{/if}
      <a class="linkish" href={`#/kutuphane${lang ? `?lang=${lang}` : ''}`}>{t('home.watch.or')} {t('home.watch.library')} →</a>
    </article>
    <article class="card mode">
      <div class="mhead"><span class="ic" aria-hidden="true"><Icon name="book" size={24} /></span><h3>{t('home.read.t')}</h3></div>
      <p class="muted">{t('home.read.d')}</p>
      <a class="btn" class:primary={!returning} href={readUrl()} onclick={() => app.setSetting('mode', 'text')}>{app.texts.length ? t('home.text.cta2') : t('home.text.cta')}</a>
    </article>
  </div>
</section>

{#if !returning}
  <section aria-labelledby="how">
    <h2 id="how" class="sec">{t('home.how')} <span class="muted">· {t(shown === 'text' ? 'home.read.t' : 'home.watch.t')}</span></h2>
    <ol class="steps">
      {#each steps[shown] as [title, desc], i}
        <li>
          <span class="n" aria-hidden="true">{i + 1}</span>
          <div><h3>{t(title)}</h3><p class="muted">{t(desc)}</p></div>
        </li>
      {/each}
    </ol>
  </section>
{/if}

<div class="foot">
  <button class="ghost" onclick={() => tour.start(shown === 'text' ? 'text' : 'video')}><Icon name="sparkle" size={18} /> {t('tour.button')}</button>
  <p class="muted small">{t(account.status === 'in' ? 'home.private.account' : 'home.private')}</p>
</div>

<style>
  .hero { display: grid; justify-items: center; text-align: center; gap: var(--space-2); padding: var(--space-5) 0 var(--space-5); }
  h1 { font-size: clamp(2rem, 6vw, 2.8rem); }
  .hero p { max-width: 36rem; margin: 0; font-size: 1.08rem; }
  section + section, .review + section { margin-top: var(--space-5); }
  .sec { font-size: 1.05rem; margin: 0 0 var(--space-3); }

  .review { display: flex; align-items: center; gap: var(--space-4); flex-wrap: wrap; padding: var(--space-5);
    background: linear-gradient(135deg, var(--accent-soft), var(--surface) 70%); }
  .review.calm { background: var(--surface); }
  .rev-text { flex: 1 1 280px; display: grid; gap: var(--space-1); }
  .review h2 { font-size: clamp(1.3rem, 4vw, 1.6rem); }
  .review p { margin: 0; }
  .goal { display: grid; gap: 4px; margin-top: var(--space-2); max-width: 340px; }
  .bar { height: 8px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); border-radius: 99px; transition: width 0.3s; }

  .cont { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-3); grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); }
  .item { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-3); color: var(--text); text-decoration: none; min-height: 72px; }
  .item:hover { box-shadow: var(--shadow-lg); }
  .item img { border-radius: 10px; object-fit: cover; flex: none; background: var(--surface-2); }
  .item > :global(svg) { color: var(--muted); }
  .it-text { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .it-text strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .doc { display: grid; place-items: center; width: 54px; height: 54px; border-radius: 10px; background: var(--accent-soft); color: var(--accent); flex: none; }
  .pbar { display: block; height: 4px; border-radius: 99px; background: var(--surface-2); overflow: hidden; margin-top: 4px; }
  .pbar span { display: block; height: 100%; background: var(--accent); }

  .modes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
  .mode { display: grid; gap: var(--space-3); align-content: start; padding: var(--space-5); min-width: 0; }
  .mode p { margin: 0; }
  .mode > .btn { justify-self: start; min-height: 48px; padding: 0 var(--space-5); border-radius: var(--radius-sm); }
  .mhead { display: flex; align-items: center; gap: var(--space-3); }
  .ic { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 12px; background: var(--accent-soft); color: var(--accent); flex: none; }
  h3 { font-size: 1.2rem; }
  .go { display: flex; gap: var(--space-2); }
  .go input { flex: 1; min-width: 0; min-height: 48px; border-radius: var(--radius-sm); padding: 0 18px; }
  .go button { min-height: 48px; border-radius: var(--radius-sm); padding: 0 var(--space-5); white-space: nowrap; }
  .mode .linkish { justify-self: start; font-size: 0.95rem; }
  .error { color: var(--danger); font-weight: 700; margin: 0; }

  .steps { list-style: none; margin: 0; padding: 0; display: grid; gap: var(--space-4); grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
  .steps li { display: flex; gap: var(--space-3); }
  .steps h3 { font-size: 1.02rem; margin-bottom: 2px; }
  .steps p { margin: 0; font-size: 0.95rem; }
  .n { display: grid; place-items: center; flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--accent-soft); color: var(--accent); font: 650 0.95rem var(--font-display); }

  .foot { display: grid; justify-items: center; gap: var(--space-2); margin-top: var(--space-6); text-align: center; }
  .foot button { display: inline-flex; align-items: center; gap: 8px; border-radius: var(--radius-sm); color: var(--muted); }
  .foot p { margin: 0; max-width: 34rem; }

  @media (max-width: 760px) {
    .hero { padding: var(--space-3) 0; }
    .hero :global(svg) { width: 68px; height: auto; }
    .review { padding: var(--space-4); }
    .review .btn { width: 100%; }
    .modes { grid-template-columns: 1fr; gap: var(--space-3); }
    .mode { padding: var(--space-4); }
    section + section, .review + section { margin-top: var(--space-4); }
  }
  @media (max-width: 440px) { .go { flex-direction: column; } .mode > .btn { justify-self: stretch; } }
</style>
