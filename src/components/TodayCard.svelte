<script lang="ts">
  // The returning learner's start: today's cards, the daily goal and streak, and where they left off.
  import { app } from '../lib/state.svelte';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import { langName } from '../lib/languages';
  import { reviewQueue } from '../lib/srs/scheduler';
  import { today } from '../lib/settings';
  import { watchUrl, readUrl } from '../lib/router.svelte';

  const lang = $derived(app.settings.learnLang || app.words[0]?.lang || '');
  const due = $derived(reviewQueue(app.words.filter((w) => !lang || w.lang === lang)).length);
  const day = $derived(today(app.settings.activity));
  const goal = $derived(app.settings.dailyGoal);
  const pct = $derived(Math.min(100, Math.round((day.done / goal) * 100)));
  const lastText = $derived(app.texts[0]);
</script>

<section class="card today" aria-labelledby="today-h">
  <div class="top">
    <h2 id="today-h">{due ? t('today.due', { n: due }) : t('today.none')}</h2>
    {#if day.streak}<span class="streak" title={t('today.streak.title')}>🔥 {t('today.streak', { n: day.streak })}</span>{/if}
  </div>
  <div class="goal">
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={goal} aria-valuenow={Math.min(day.done, goal)} aria-label={t('today.goal', { done: day.done, goal })}><span style:width="{pct}%"></span></div>
    <span class="muted small">{t('today.goal', { done: day.done, goal })}</span>
  </div>
  <div class="acts">
    {#if due}<a class="btn primary" href={`#/words?review=1${lang ? `&lang=${lang}` : ''}`}>{t('today.start')}</a>{/if}
    {#if app.vid}<a class="btn" href={watchUrl(app.vid)}>▶ {t('today.continueVideo')}</a>{/if}
    {#if lastText}<a class="btn" href={readUrl(lastText.id)}>📖 {t('today.continueText')}</a>{/if}
    <a class="btn" href={`#/kutuphane${lang ? `?lang=${lang}` : ''}`}>📚 {lang ? t('today.library.lang', { lang: langName(lang, i18n.locale) }) : t('today.library')}</a>
  </div>
</section>

<style>
  .today { display: grid; gap: var(--space-3); margin-bottom: var(--space-4); border: 1.5px solid var(--accent-soft); }
  .top { display: flex; justify-content: space-between; align-items: center; gap: var(--space-2); flex-wrap: wrap; }
  h2 { margin: 0; font-size: clamp(1.2rem, 4vw, 1.5rem); }
  .streak { font-weight: 800; padding: 4px 12px; border-radius: 99px; background: color-mix(in srgb, var(--pink) 18%, transparent); }
  .goal { display: grid; gap: 4px; }
  .bar { height: 10px; border-radius: 99px; background: var(--surface-2); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); border-radius: 99px; transition: width 0.3s; }
  .small { font-size: 0.85rem; }
  .acts { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  .acts .btn { min-height: 44px; display: inline-flex; align-items: center; }
  @media (max-width: 640px) { .acts .btn { flex: 1 1 100%; justify-content: center; } }
</style>
