<script lang="ts">
  import Mascot from '../components/Mascot.svelte';
  import Icon from '../components/Icon.svelte';
  import { account, BASE } from '../lib/account.svelte';
  import Linked from '../components/Linked.svelte';
  import { t } from '../lib/i18n/index.svelte';

  // Public front page for people who are not signed in (AUTH=on). Google sign-up is open; e-mail sign-up needs an invite.
  const googleHref = `${BASE}/auth/google/start`;

  const ways = [
    { icon: 'film', title: 'land.watch.t', text: 'land.watch.d' },
    { icon: 'book', title: 'land.read.t', text: 'land.read.d' },
    { icon: 'cards', title: 'land.review.t', text: 'land.review.d' },
  ] as const;
  const steps = [['land.how1.t', 'land.how1.d'], ['land.how2.t', 'land.how2.d'], ['land.how3.t', 'land.how3.d']] as const;
  // Keep in step with LEARN_LANGS and AUTO_LANGS (lib/settings.ts) and the server's voices and grammar models.
  const langs = [
    ['land.langs.learn', 'land.langs.learn.d'], ['land.langs.trans', 'land.langs.trans.d'],
    ['land.langs.read', 'land.langs.read.d'], ['land.langs.ui', 'land.langs.ui.d'],
  ] as const;
  const faq = [
    ['land.q1', 'land.a1'], ['land.q2', 'land.a2'], ['land.q3', 'land.a3'], ['land.q4', 'land.a4'], ['land.q5', 'land.a5'],
  ] as const;
</script>

{#snippet actions()}
  <div class="actions">
    {#if account.google}
      <a class="btn primary big" href={googleHref}>{t('land.cta.google')}</a>
      <a class="btn big" href="#/giris">{t('land.cta.login')}</a>
    {:else}
      <a class="btn primary big" href="#/giris">{t('land.cta.login')}</a>
    {/if}
  </div>
  {#if account.google}<p class="note gnote muted"><Linked text={t('auth.googleNote')} /></p>{/if}
{/snippet}

<div class="landing">
  <section class="hero" aria-labelledby="land-h">
    <div class="copy">
      <h1 id="land-h">{t('land.title')}</h1>
      <p class="lead">{t('land.lead')}</p>
      {@render actions()}
      <p class="note muted">{account.google ? t('land.note.google') : t('land.note')}</p>
    </div>

    <!-- A still picture of the watch screen, drawn with the app's own tokens. -->
    <div class="shot" aria-hidden="true">
      <div class="video">
        <div class="subs">
          <span class="line">We gaan morgen vroeg naar de markt.</span>
          <span class="line tr">{t('land.shot.sub')}</span>
        </div>
      </div>
      <ol class="transcript">
        <li><span class="time">0:12</span><span>Goedemorgen allemaal!</span></li>
        <li class="on"><span class="time">0:15</span><span>We gaan morgen <b class="w new pick">vroeg</b> naar de <b class="w learning">markt</b>.</span></li>
        <li><span class="time">0:19</span><span>Daar kopen we <b class="w new">verse</b> groenten.</span></li>
      </ol>
      <div class="word">
        <div class="whead"><strong>vroeg</strong><span class="pill">{t('land.shot.new')}</span></div>
        <div class="meaning">
          <span class="muted small">{t('land.shot.here')}</span>
          <span>{t('land.shot.meaning')}</span>
        </div>
        <span class="fake-btn">{t('land.shot.add')}</span>
      </div>
    </div>
  </section>

  <section aria-labelledby="how-h">
    <h2 id="how-h">{t('land.how')}</h2>
    <ol class="grid steps">
      {#each steps as [title, text], i (title)}
        <li class="way">
          <h3><span class="num" aria-hidden="true">{i + 1}</span>{t(title)}</h3>
          <p class="muted">{t(text)}</p>
        </li>
      {/each}
    </ol>
  </section>

  <section class="ways" aria-labelledby="ways-h">
    <h2 id="ways-h">{t('land.ways')}</h2>
    <div class="grid">
      {#each ways as w (w.title)}
        <div class="way">
          <h3><Icon name={w.icon} size={22} />{t(w.title)}</h3>
          <p class="muted">{t(w.text)}</p>
        </div>
      {/each}
    </div>
  </section>

  <section class="status card" aria-labelledby="status-h">
    <div>
      <h2 id="status-h">{t('land.status.t')}</h2>
      <p class="muted">{t('land.status.d')}</p>
    </div>
    <dl class="legend">
      <div><dt><span class="w new">Aa</span></dt><dd>{t('land.status.new')}</dd></div>
      <div><dt><span class="w learning">Aa</span></dt><dd>{t('land.status.learning')}</dd></div>
      <div><dt><span class="w known">Aa</span></dt><dd>{t('land.status.known')}</dd></div>
    </dl>
  </section>

  <section class="two" aria-labelledby="langs-h">
    <h2 id="langs-h">{t('land.langs')}</h2>
    <dl class="langs">
      {#each langs as [name, list] (name)}
        <div><dt>{t(name)}</dt><dd class="muted">{t(list)}</dd></div>
      {/each}
    </dl>
  </section>

  <section class="two" aria-labelledby="why-h">
    <h2 id="why-h">{t('land.why')}</h2>
    <p class="why">{t('land.why.d')}</p>
  </section>

  <section class="two" aria-labelledby="faq-h">
    <h2 id="faq-h">{t('land.faq')}</h2>
    <div class="faq">
      {#each faq as [q, a] (q)}
        <div>
          <h3>{t(q)}</h3>
          <p class="muted">{t(a)}</p>
        </div>
      {/each}
    </div>
  </section>

  <section class="end" aria-labelledby="end-h">
    <Mascot size={64} />
    <h2 id="end-h">{t('land.end.t')}</h2>
    <p class="muted">{t('land.end.d')}</p>
    {@render actions()}
  </section>
</div>

<style>
  .landing { display: grid; gap: 72px; padding: var(--space-5) 0 var(--space-6); }
  h1 { font-size: clamp(2.2rem, 4.6vw, 3.4rem); line-height: 1.1; text-wrap: balance; }
  h2 { font-size: clamp(1.4rem, 2.6vw, 1.8rem); text-wrap: balance; }
  p { text-wrap: pretty; }

  /* Hero */
  .hero { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 56px; align-items: center; }
  .lead { font-size: 1.15rem; line-height: 1.6; color: var(--muted); margin: var(--space-4) 0 var(--space-5); max-width: 34rem; }
  .actions { display: flex; flex-wrap: wrap; gap: var(--space-3); }
  .note { margin: var(--space-3) 0 0; font-size: 0.92rem; }

  /* Product picture */
  .shot { position: relative; background: var(--surface); border: 1px solid var(--card-border); border-radius: var(--radius); box-shadow: var(--shadow); padding: var(--space-3); padding-bottom: 176px; }
  .video { aspect-ratio: 16 / 9; border-radius: var(--radius-sm); background: #0e0c16; display: flex; align-items: flex-end; justify-content: center; padding: var(--space-3); }
  .subs { display: grid; gap: 4px; justify-items: center; text-align: center; }
  /* Same look as the "boxed" subtitle style on real video. */
  .subs .line { background: rgb(0 0 0 / 0.55); color: #fff; padding: 2px 8px; border-radius: var(--radius-xs); font-weight: 650; font-size: clamp(0.85rem, 1.6vw, 1rem); }
  .subs .tr { color: #ffe14a; font-weight: 500; }
  .transcript { list-style: none; margin: var(--space-3) 0 0; padding: 0; display: grid; gap: 2px; }
  .transcript li { display: flex; gap: var(--space-3); padding: 8px var(--space-3); border-radius: var(--radius-sm); }
  .transcript li.on { background: var(--now-bg); }
  .time { color: var(--muted); font-variant-numeric: tabular-nums; font-size: 0.88rem; padding-top: 1px; }
  .word { position: absolute; right: -16px; bottom: -32px; width: min(270px, 78%); background: var(--surface); border: 1px solid var(--card-border);
    border-radius: var(--radius); box-shadow: var(--shadow-lg); padding: var(--space-4); display: grid; gap: var(--space-3); }
  .whead { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .whead strong { font-size: 1.25rem; }
  .meaning { display: grid; gap: 2px; background: var(--surface-2); border-radius: var(--radius-sm); padding: var(--space-2) var(--space-3); }
  .fake-btn { display: flex; align-items: center; justify-content: center; min-height: 44px; border-radius: var(--radius-sm); background: var(--accent); color: var(--accent-ink); font-weight: 600; }

  /* Word status: the same three looks as in the app (DESIGN.md "Word status"). */
  .w { font-weight: inherit; padding: 0 1px; border-radius: 3px; }
  .w.new { text-decoration: underline dotted var(--st-new-line); text-decoration-thickness: 2px; text-underline-offset: 4px; }
  .w.pick { background: var(--accent-soft); outline: 2px solid var(--accent); outline-offset: 1px; }
  .w.learning { background: var(--st-learning-bg); text-decoration: underline solid var(--st-learning-line); text-decoration-thickness: 2px; text-underline-offset: 4px; }
  .w.known { color: var(--st-known-ink); }

  /* Three ways */
  .ways h2, #how-h { margin-bottom: var(--space-5); }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--space-5) 40px; }
  .way h3 { display: flex; align-items: center; gap: var(--space-2); font-size: 1.15rem; color: var(--text); }
  .way h3 :global(svg) { color: var(--accent); flex: none; }
  .way p { margin: var(--space-2) 0 0; line-height: 1.6; max-width: 36ch; }

  /* How it works: the same grid, numbered */
  .steps { list-style: none; margin: 0; padding: 0; }
  .num { display: grid; place-items: center; flex: none; width: 28px; height: 28px; border-radius: 50%; background: var(--accent-soft); color: var(--accent); font-size: 0.95rem; }

  /* Heading on the left, text on the right: languages, why, questions */
  .two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: var(--space-4) 40px; align-items: start; }
  .langs { margin: 0; display: grid; }
  .langs div { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2px var(--space-4); padding: var(--space-3) 0; border-bottom: 1px solid var(--line-soft); }
  .langs div:first-child { padding-top: 4px; }
  .langs div:last-child { border-bottom: 0; }
  .langs dt { font-weight: 600; }
  .langs dd { margin: 0; }
  .why { margin: 0; line-height: 1.65; max-width: 62ch; }
  .faq { display: grid; gap: var(--space-5); }
  .faq h3 { font-size: 1.05rem; }
  .faq p { margin: 6px 0 0; line-height: 1.6; max-width: 62ch; }

  /* Word status band */
  .status { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: var(--space-5); align-items: center; padding: var(--space-6) 40px; }
  .status p { margin: var(--space-2) 0 0; line-height: 1.6; max-width: 46ch; }
  .legend { margin: 0; display: grid; gap: var(--space-3); }
  .legend div { display: flex; align-items: center; gap: var(--space-4); }
  .legend dt { font-size: 1.4rem; font-weight: 650; width: 2.2em; }
  .legend dd { margin: 0; }

  /* Closing call */
  .end { display: grid; justify-items: center; text-align: center; gap: var(--space-3); }
  .end p.muted { margin: 0 0 var(--space-3); max-width: 40ch; }
  .end .actions { justify-content: center; }

  @media (max-width: 900px) {
    .hero { grid-template-columns: 1fr; gap: 48px; }
    .word { right: var(--space-3); }
    .grid, .two { grid-template-columns: 1fr; }
    .status { grid-template-columns: 1fr; padding: var(--space-5); }
  }
  @media (max-width: 480px) {
    .landing { gap: 56px; padding-top: var(--space-3); }
    .langs div { grid-template-columns: 1fr; }
    .actions { display: grid; grid-template-columns: 1fr; }
    /* Too narrow to float the card over the transcript: it follows it instead. */
    .shot { padding-bottom: var(--space-3); }
    .word { position: static; width: auto; margin-top: var(--space-3); box-shadow: none; background: var(--surface-2); }
    .meaning, .word .pill { background: var(--surface); }
    .end .actions { width: 100%; }
    .transcript li { padding: 8px; gap: var(--space-2); }
  }
</style>
