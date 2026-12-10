<script lang="ts">
  import AccountBox from '../components/AccountBox.svelte';
  import DataBox from '../components/DataBox.svelte';
  import Icon from '../components/Icon.svelte';
  import { app } from '../lib/state.svelte';
  import { account } from '../lib/account.svelte';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import type { MessageKey } from '../lib/i18n/tr';
  import { AUTO_LANGS, LEARN_LANGS, LEVELS, translationLang, type AutoLang, type Settings, type SubStyle } from '../lib/settings';
  import { langName } from '../lib/languages';
  import { tour } from '../lib/tour.svelte';

  // One page, plain groups. Each row: what it is, then its choice. Switches only for real on/off things.
  const sizes = ['normal', 'large', 'xlarge'] as const;
  const themes = ['auto', 'light', 'dark'] as const;
  const styles: SubStyle[] = ['box', 'outline', 'shadow', 'contrast'];
  const RATES = [0.6, 0.8, 1, 1.2];
  const lang = $derived(translationLang(app.settings));
  const subSwitches: [keyof Settings, MessageKey][] = [
    ['pauseOnSave', 'settings.pauseOnSave'], ['hideSecondary', 'settings.hideSecondary'], ['colorWords', 'settings.colorWords'],
    ['autoScroll', 'settings.autoScroll'], ['autoPause', 'settings.autoPause'],
  ];
  const readSwitches: [keyof Settings, MessageKey][] = [['readTrans', 'settings.readTrans'], ['readHide', 'settings.readHide']];
  /** "Ask every video" on: autoTranslate = 'ask'; off: subtitles go straight into the translation language. */
  function setAsk(on: boolean) { app.setSetting('autoTranslate', on ? 'ask' : ((lang || 'tr') as AutoLang)); }
  function setSplit(on: boolean) {
    app.setSetting('separateMeaning', on);
    if (!on && lang) app.setSetting('meaningLang', lang as AutoLang); // back together
  }
</script>

<div class="settings">
  <h1>{t('settings.page')}</h1>

  <section class="card group" aria-labelledby="g-you">
    <h2 id="g-you">{t('settings.g.you')}</h2>
    <div class="row">
      <span class="name" id="r-learn">{t('settings.learn')}</span>
      <div class="seg" role="radiogroup" aria-labelledby="r-learn">
        {#each LEARN_LANGS as l}<button role="radio" aria-checked={app.settings.learnLang === l} onclick={() => app.setSetting('learnLang', l)}>{langName(l, i18n.locale)}</button>{/each}
      </div>
    </div>
    <div class="row">
      <label class="name" for="r-level">{t('settings.level')}</label>
      <select id="r-level" value={app.settings.level} onchange={(e) => app.setSetting('level', e.currentTarget.value as typeof LEVELS[number])}>
        {#if !app.settings.level}<option value="">—</option>{/if}
        {#each LEVELS as l}<option value={l}>{l.toUpperCase()} · {t(`learn.level.${l}`)}</option>{/each}
      </select>
    </div>
    <div class="row">
      <span class="lbl"><span class="name" id="r-goal">{t('settings.goal')}</span><span class="desc">{t('settings.goal.d')}</span></span>
      <div class="seg" role="radiogroup" aria-labelledby="r-goal">
        {#each [5, 10, 20, 30] as n}<button role="radio" aria-checked={app.settings.dailyGoal === n} onclick={() => app.setSetting('dailyGoal', n)}>{n}</button>{/each}
      </div>
    </div>
  </section>

  <section class="card group" aria-labelledby="g-subs">
    <h2 id="g-subs">{t('settings.g.subs')}</h2>
    <div class="row">
      <span class="lbl"><span class="name" id="r-trans">{t('settings.transLang')}</span><span class="desc">{t('settings.transLang.d')}</span></span>
      <div class="seg" role="radiogroup" aria-labelledby="r-trans">
        {#each AUTO_LANGS as l}<button role="radio" aria-checked={lang === l} onclick={() => app.setTranslationLang(l)}>{langName(l, i18n.locale)}</button>{/each}
      </div>
    </div>
    <div class="row">
      <span class="name" id="r-subsize">{t('settings.subSize')} <output class="muted">{app.settings.subSize}px</output></span>
      <input class="range" type="range" min="14" max="48" step="2" value={app.settings.subSize} aria-labelledby="r-subsize" oninput={(e) => app.setSetting('subSize', +e.currentTarget.value)} />
    </div>
    <div class="row">
      <span class="name" id="r-substyle">{t('settings.subStyle')}</span>
      <div class="seg" role="radiogroup" aria-labelledby="r-substyle">
        {#each styles as s}<button role="radio" aria-checked={app.settings.subStyle === s} onclick={() => app.setSetting('subStyle', s)}>{t(`settings.style.${s}` as MessageKey)}</button>{/each}
      </div>
    </div>
    {#each subSwitches as [key, label]}
      <label class="row sw">
        <span class="name">{t(label)}</span>
        <input type="checkbox" role="switch" checked={app.settings[key] as boolean} onchange={(e) => app.setSetting(key, e.currentTarget.checked as never)} />
      </label>
    {/each}
    <details class="more">
      <summary class="fold">{t('settings.g.more')}</summary>
      <label class="row sw">
        <span class="lbl"><span class="name">{t('settings.askEach')}</span><span class="desc">{t('settings.askEach.d')}</span></span>
        <input type="checkbox" role="switch" checked={app.settings.autoTranslate === 'ask'} onchange={(e) => setAsk(e.currentTarget.checked)} />
      </label>
      <label class="row sw">
        <span class="lbl"><span class="name">{t('settings.split')}</span><span class="desc">{t('settings.split.d')}</span></span>
        <input type="checkbox" role="switch" checked={app.settings.separateMeaning} onchange={(e) => setSplit(e.currentTarget.checked)} />
      </label>
      {#if app.settings.separateMeaning}
        <div class="row">
          <span class="name" id="r-mean">{t('settings.meaningLang')}</span>
          <div class="seg" role="radiogroup" aria-labelledby="r-mean">
            {#each AUTO_LANGS as l}<button role="radio" aria-checked={app.settings.meaningLang === l} onclick={() => app.setSetting('meaningLang', l)}>{langName(l, i18n.locale)}</button>{/each}
          </div>
        </div>
      {/if}
      <p class="muted note">{t('settings.subMore')}</p>
    </details>
  </section>

  <section class="card group" aria-labelledby="g-read">
    <h2 id="g-read">{t('settings.g.reading')}</h2>
    <div class="row">
      <span class="name" id="r-voice">{t('settings.voice')}</span>
      <div class="seg" role="radiogroup" aria-labelledby="r-voice">
        <button role="radio" aria-checked={app.settings.readEngine !== 'device'} onclick={() => app.setSetting('readEngine', 'auto')}>{t('read.set.voice.server')}</button>
        <button role="radio" aria-checked={app.settings.readEngine === 'device'} onclick={() => app.setSetting('readEngine', 'device')}>{t('read.set.voice.device')}</button>
      </div>
    </div>
    <div class="row">
      <span class="name" id="r-rate">{t('settings.readRate')}</span>
      <div class="seg" role="radiogroup" aria-labelledby="r-rate">
        {#each RATES as r}<button role="radio" aria-checked={Math.abs(app.settings.readRate - r) < 0.01} onclick={() => app.setSetting('readRate', r)}>{r}×</button>{/each}
      </div>
    </div>
    <div class="row">
      <span class="name" id="r-rsize">{t('settings.readSize')} <output class="muted">{app.settings.readSize}px</output></span>
      <input class="range" type="range" min="14" max="34" step="2" value={app.settings.readSize} aria-labelledby="r-rsize" oninput={(e) => app.setSetting('readSize', +e.currentTarget.value)} />
    </div>
    {#each readSwitches as [key, label]}
      <label class="row sw">
        <span class="name">{t(label)}</span>
        <input type="checkbox" role="switch" checked={app.settings[key] as boolean} onchange={(e) => app.setSetting(key, e.currentTarget.checked as never)} />
      </label>
    {/each}
  </section>

  <section class="card group" aria-labelledby="g-look">
    <h2 id="g-look">{t('settings.g.look')}</h2>
    <div class="row">
      <span class="name" id="r-font">{t('settings.fontScale')}</span>
      <div class="seg" role="radiogroup" aria-labelledby="r-font">
        {#each sizes as s}
          <button role="radio" aria-checked={app.settings.fontScale === s} onclick={() => { app.setSetting('fontScale', s); app.setSetting('fontAsked', true); }}>
            <span class="aa {s}" aria-hidden="true">A</span> {t(`settings.font.${s}` as MessageKey)}
          </button>
        {/each}
      </div>
    </div>
    <div class="row">
      <span class="name" id="r-theme">{t('settings.look')}</span>
      <div class="seg" role="radiogroup" aria-labelledby="r-theme">
        {#each themes as th}<button role="radio" aria-checked={app.settings.theme === th} onclick={() => app.setSetting('theme', th)}>{t(`settings.look.${th}` as MessageKey)}</button>{/each}
      </div>
    </div>
    <div class="row">
      <span class="name" id="r-ui">{t('settings.uiLang')}</span>
      <div class="seg" role="radiogroup" aria-labelledby="r-ui">
        <button role="radio" aria-checked={app.settings.locale === 'tr'} onclick={() => app.setSetting('locale', 'tr')} lang="tr">Türkçe</button>
        <button role="radio" aria-checked={app.settings.locale === 'en'} onclick={() => app.setSetting('locale', 'en')} lang="en">English</button>
      </div>
    </div>
  </section>

  <section class="group plain" aria-labelledby="g-acc">
    <h2 id="g-acc" class="out">{t('settings.g.account')}</h2>
    {#if account.status === 'in'}<AccountBox />{:else}<p class="card muted note pad">{t('settings.noAccount')}</p>{/if}
  </section>

  <section class="card group" aria-labelledby="g-data">
    <h2 id="g-data">{t('settings.g.data')}</h2>
    <DataBox />
  </section>

  <div class="links">
    <a class="btn ghost" href="#/help"><Icon name="help" size={18} /> {t('settings.toHelp')}</a>
    <button class="ghost" onclick={() => tour.start()}><Icon name="sparkle" size={18} /> {t('tour.button')}</button>
  </div>
</div>

<style>
  .settings { max-width: 46rem; margin: 0 auto; display: grid; gap: var(--space-4); }
  h1 { margin: 0; }
  .group { display: grid; gap: 0; padding: var(--space-2) var(--space-5) var(--space-3); }
  .group h2 { font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); padding: var(--space-3) 0 var(--space-1); }
  .plain { padding: 0; gap: var(--space-2); }
  .plain .out { padding: 0 var(--space-2); }
  .pad { padding: var(--space-4) var(--space-5); margin: 0; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-2) var(--space-4); flex-wrap: wrap;
    min-height: 60px; padding: var(--space-2) 0; border-top: 1px solid var(--line-soft); }
  .group h2 + .row { border-top: 0; }
  .lbl { display: grid; gap: 2px; flex: 1 1 14rem; min-width: 0; }
  .name { font-weight: 700; }
  .desc, .note { font-size: 0.88rem; color: var(--muted); }
  .note { margin: var(--space-2) 0; }
  output { font-weight: 400; font-size: 0.88rem; margin-left: 6px; }
  .range { width: min(100%, 16rem); accent-color: var(--accent); min-height: 44px; }
  select { min-width: 12rem; }
  .aa { font: 650 0.95rem var(--font-display); }
  .aa.large { font-size: 1.1rem; } .aa.xlarge { font-size: 1.3rem; }

  /* On/off rows: the whole row is the label; a switch on the right. */
  .sw { cursor: pointer; flex-wrap: nowrap; }
  .sw .name { font-weight: 400; }
  input[role='switch'] { appearance: none; -webkit-appearance: none; flex: none; position: relative; width: 48px; height: 28px; margin: 8px 0; border-radius: 99px;
    background: var(--muted); cursor: pointer; transition: background 0.15s; }
  input[role='switch']::after { content: ''; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: var(--knob);
    box-shadow: 0 1px 3px rgb(0 0 0 / 0.25); transition: transform 0.15s; }
  input[role='switch']:checked { background: var(--accent); }
  input[role='switch']:checked::after { transform: translateX(20px); }
  input[role='switch']:focus-visible { outline: 3px solid var(--focus); outline-offset: 2px; }
  @media (forced-colors: active) { input[role='switch'] { appearance: auto; -webkit-appearance: auto; } }

  .more { border-top: 1px solid var(--line-soft); }
  .more summary { color: var(--muted); }
  .links { display: flex; flex-wrap: wrap; gap: var(--space-2); justify-content: center; }
  .links > * { border-radius: var(--radius-sm); color: var(--muted); display: inline-flex; align-items: center; gap: 8px; }

  @media (max-width: 760px) {
    .group { padding: var(--space-1) var(--space-4) var(--space-2); }
    .row:not(.sw) { flex-direction: column; align-items: stretch; }
    .row:not(.sw) .lbl { flex: none; }
    .row:not(.sw) .seg { align-self: flex-start; }
    .range { width: 100%; }
    select { width: 100%; }
  }
</style>
