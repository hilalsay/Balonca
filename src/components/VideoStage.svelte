<script lang="ts">
  import { onMount } from 'svelte';
  import Overlay from './Overlay.svelte';
  import Icon from './Icon.svelte';
  import WordPopover from './WordPopover.svelte';
  import { wordPop } from '../lib/wordpop.svelte';
  import Mascot from './Mascot.svelte';
  import { app } from '../lib/state.svelte';
  import { player } from '../lib/player/controller.svelte';
  import { t } from '../lib/i18n/index.svelte';
  import type { MessageKey } from '../lib/i18n/tr';
  import { subAdjust } from '../lib/subadjust.svelte';

  /** `onlink`: phones fold the link field away; this button brings it back. */
  let { onlink }: { onlink?: () => void } = $props();
  let wrap: HTMLDivElement;
  let host: HTMLDivElement;
  let stage: HTMLDivElement;
  let full = $state(false);
  let pseudo = $state(false); // iPhone Safari cannot fullscreen arbitrary elements
  let seeking = $state<number | null>(null);
  let more = $state(false);

  const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
  /** One tap: the next speed (0.5 → … → 2 → 0.5). */
  const cycleRate = () => player.setRate(RATES[(RATES.indexOf(player.rate) + 1) % RATES.length] ?? 1);
  const fmt = (s: number) => {
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return `${h ? h + ':' + String(m).padStart(2, '0') : m}:${String(s % 60).padStart(2, '0')}`;
  };

  onMount(() => {
    void player.mount(host);

    // Keep the subtitle size proportional to the video size (phones vs. fullscreen).
    const ro = new ResizeObserver(([e]) => {
      stage.style.setProperty('--sub-scale', String(Math.min(2.4, Math.max(0.55, e.contentRect.width / 720))));
    });
    ro.observe(stage);

    // Clicking inside the iframe steals keyboard focus; hand it back so shortcuts keep working.
    const reclaim = () => setTimeout(() => {
      if (document.activeElement === player.iframe()) (document.activeElement as HTMLElement).blur();
    }, 0);
    window.addEventListener('blur', reclaim);

    const onFs = () => { full = document.fullscreenElement === wrap; wordPop.fullscreen = full; wordPop.close({ keepPaused: true }); };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);

    return () => {
      ro.disconnect();
      window.removeEventListener('blur', reclaim);
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
      player.destroy();
    };
  });

  export function toggleFullscreen() {
    if (pseudo) { pseudo = false; document.body.classList.remove('pseudo-fs'); return; }
    if (document.fullscreenElement) { void document.exitFullscreen(); return; }
    const el = wrap as HTMLElement & { webkitRequestFullscreen?: () => void };
    if (el.requestFullscreen) void el.requestFullscreen().catch(() => (pseudo = true));
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    else { pseudo = true; document.body.classList.add('pseudo-fs'); }
  }

  // Subtitle adjust mode: drag (or tap) anywhere on the video to place the subtitles, buttons for size.
  let dragging = false;
  function place(e: PointerEvent) {
    const r = stage.getBoundingClientRect();
    const h = stage.querySelector<HTMLElement>('.overlay')?.offsetHeight ?? 0;
    const free = Math.max(1, r.height - h);
    app.settings.subPos = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top - h / 2) / free) * 100)));
  }
  const nudge = (d: number) => app.setSetting('subPos', Math.min(100, Math.max(0, app.settings.subPos + d)));
  const size = (d: number) => app.setSetting('subSize', Math.min(48, Math.max(14, app.settings.subSize + d)));
  function resetSubs() { app.setSetting('subPos', 92); app.setSetting('subSize', 26); }
  function adjustKey(e: KeyboardEvent) {
    if (!subAdjust.on) return;
    if (e.key === 'Escape') { e.preventDefault(); subAdjust.on = false; }
  }

  const isFull = $derived(full || pseudo);
  const shown = $derived(seeking ?? player.time);
</script>

<svelte:document onpointerdown={(e) => { if (more && !(e.target as HTMLElement).closest('.more')) more = false; }}
  onkeydown={(e) => { if (more && e.key === 'Escape') more = false; }} />

<svelte:window onkeydown={adjustKey} />

<div class="wrap" class:full={isFull} bind:this={wrap}>
  <div class="stage" bind:this={stage} style:--sub-size="{app.settings.subSize}px" style:--sub-bg={app.settings.subBg / 100} style:--sub-pos={app.settings.subPos}>
    <div class="yt"><div bind:this={host}></div></div>
    {#if !app.vid}
      <div class="placeholder">
        <Mascot size={72} float />
        <strong>{t('watch.empty.title')}</strong>
        <span>{t('watch.empty.desc')}</span>
      </div>
    {/if}
    {#if player.error}
      <div class="placeholder error" role="alert">{t(`err.${player.error}` as MessageKey)}</div>
    {/if}
    <Overlay />
    <WordPopover where="stage" />
    {#if subAdjust.on}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div class="adjust" class:flip={app.settings.subPos < 50}
        onpointerdown={(e) => { dragging = true; e.currentTarget.setPointerCapture(e.pointerId); place(e); }}
        onpointermove={(e) => { if (dragging) place(e); }}
        onpointerup={() => { if (dragging) { dragging = false; app.setSetting('subPos', app.settings.subPos); } }}
        onpointercancel={() => (dragging = false)}>
        <div class="adj-bar" role="toolbar" aria-label={t('subadj.open')} tabindex="-1" onpointerdown={(e) => e.stopPropagation()}>
          <button onclick={() => nudge(-8)} aria-label={t('subadj.up')} title={t('subadj.up')}>↑</button>
          <button onclick={() => nudge(8)} aria-label={t('subadj.down')} title={t('subadj.down')}>↓</button>
          <button onclick={() => size(-2)} disabled={app.settings.subSize <= 14} aria-label={t('subadj.smaller')} title={t('subadj.smaller')}><small>A</small>−</button>
          <button onclick={() => size(2)} disabled={app.settings.subSize >= 48} aria-label={t('subadj.bigger')} title={t('subadj.bigger')}>A+</button>
          <button onclick={resetSubs} aria-label={t('subadj.reset')} title={t('subadj.reset')}>↺</button>
          <button class="primary done" onclick={() => (subAdjust.on = false)}>✓ {t('subadj.done')}</button>
        </div>
        <p class="adj-hint">{t('subadj.hint')}</p>
      </div>
    {/if}
  </div>

  <div class="controls">
    <div class="seek">
      <span class="time" aria-hidden="true">{fmt(shown)}</span>
      <input
        type="range" min="0" max={Math.max(1, Math.floor(player.duration))} step="1" value={Math.floor(shown)}
        aria-label={t('ctl.seek')} aria-valuetext={`${fmt(shown)} / ${fmt(player.duration)}`}
        oninput={(e) => (seeking = +e.currentTarget.value)}
        onchange={(e) => { player.seek(+e.currentTarget.value); seeking = null; }}
      />
      <span class="time" aria-hidden="true">{fmt(player.duration)}</span>
    </div>
    <div class="buttons" role="toolbar" aria-label={t('ctl.bar')}>
      <button class="ghost" onclick={() => player.jump(-1)} aria-label={t('ctl.prev')} title="{t('ctl.prev')} (←)"><Icon name="prev" /></button>
      <button class="ghost toggle" aria-pressed={player.loop} onclick={() => (player.loop = !player.loop)} aria-label={t('ctl.loop')} title="{t('ctl.loop')} (R)"><Icon name="repeat" /></button>
      <button class="primary play" onclick={() => player.toggle()} aria-label={player.playing ? t('ctl.pause') : t('ctl.play')}>
        <Icon name={player.playing ? 'pause' : 'play'} fill />
      </button>
      <button class="ghost" onclick={() => player.jump(1)} aria-label={t('ctl.next')} title="{t('ctl.next')} (→)"><Icon name="next" /></button>
      <button class="ghost rate" onclick={cycleRate} aria-label={t('ctl.speedIs', { n: player.rate })} title={t('ctl.speed')}>{player.rate}×</button>
      <button class="ghost wide-only" onclick={toggleFullscreen} aria-label={isFull ? t('ctl.exitFullscreen') : t('ctl.fullscreen')} title="{t('ctl.fullscreen')} (F)">
        <Icon name={isFull ? 'shrink' : 'expand'} />
      </button>
      <!-- Less used: subtitle place and size, fullscreen on phones, another video -->
      <div class="more">
        <button class="ghost more-btn" class:on={more} aria-expanded={more} aria-haspopup="menu" onclick={() => (more = !more)} aria-label={t('more.menu')} title={t('more.menu')}>
          <Icon name="more" size={26} />
        </button>
        {#if more}
          <div class="menu" role="menu">
            <p class="menu-h">{t('ctl.speed')}</p>
            <div class="rates">
              {#each RATES as r}<button role="menuitemradio" aria-checked={player.rate === r} class:on={player.rate === r} onclick={() => { player.setRate(r); }}>{r}×</button>{/each}
            </div>
            <button role="menuitem" class="item" onclick={() => { more = false; player.pause(); subAdjust.on = true; }}><span class="aa-ic" aria-hidden="true">Aa</span> {t('subadj.open')}</button>
            <button role="menuitem" class="item narrow-only" onclick={() => { more = false; toggleFullscreen(); }}><Icon name={isFull ? 'shrink' : 'expand'} /> {isFull ? t('ctl.exitFullscreen') : t('ctl.fullscreen')}</button>
            {#if onlink && !isFull}
              <button role="menuitem" class="item" onclick={() => { more = false; onlink?.(); }}><Icon name="link" /> {t('watch.change')}</button>
              <a role="menuitem" class="item" href="#/kutuphane" onclick={() => (more = false)}><Icon name="library" /> {t('watch.fromLibrary')}</a>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
</div>

<style>
  .more { position: relative; }
  .more-btn.on { background: var(--accent-soft); color: var(--accent); }
  .menu { position: absolute; z-index: 30; right: 0; bottom: calc(100% + 8px); width: min(300px, calc(100vw - 24px)); display: grid; gap: 8px; padding: 12px;
    background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); box-shadow: var(--shadow-lg); }
  .menu-h { margin: 0; font-weight: 800; font-size: 0.9rem; }
  .rates { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
  .rates button { min-height: 44px; padding: 0; font-weight: 700; }
  .rates .on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
  .item { display: flex !important; align-items: center; gap: 10px; justify-content: flex-start !important; min-height: 48px; padding: 0 12px !important; font-weight: 700; text-align: left;
    border: 0; border-radius: 10px; background: transparent; color: var(--text); text-decoration: none; }
  .item:hover { background: var(--surface-2); }
  .aa-ic { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--accent-soft); color: var(--accent); font: 800 0.75rem var(--font-display); }
  .wrap { display: grid; gap: var(--space-2); }
  .stage { position: relative; background: #000; aspect-ratio: 16 / 9; border-radius: var(--radius); overflow: hidden; box-shadow: var(--shadow-lg); }
  .yt, .yt :global(iframe) { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  .placeholder {
    position: absolute; inset: 0; z-index: 4; display: grid; place-content: center; justify-items: center; gap: 8px;
    padding: var(--space-4); text-align: center; color: #e9e4f7;
    background: radial-gradient(circle at 50% 30%, #3b2f6b, #1b1630);
  }
  .placeholder span { opacity: 0.8; max-width: 26rem; }
  .placeholder.error { background: #2a1420; color: #ffd5de; }
  .adjust { position: absolute; inset: 0; z-index: 8; cursor: ns-resize; touch-action: none; background: rgb(0 0 0 / 0.25);
    display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px; }
  .adjust.flip { flex-direction: column-reverse; } /* subtitles up top: the toolbar moves out of their way */
  .adj-bar { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; cursor: default; padding: 6px; border-radius: 14px;
    background: rgb(20 14 40 / 0.85); box-shadow: 0 6px 20px rgb(0 0 0 / 0.35); }
  .adj-bar button { min-height: 38px; min-width: 40px; padding: 0 10px; border-radius: 10px; font-weight: 800; font-size: 1rem;
    background: rgb(255 255 255 / 0.12); color: #fff; border: 1px solid rgb(255 255 255 / 0.2); }
  .adj-bar button:disabled { opacity: 0.4; }
  .adj-bar button small { font-size: 0.75em; }
  .adj-bar .done { background: var(--accent); border-color: var(--accent); padding: 0 14px; }
  .adj-hint { margin: 0; padding: 3px 10px; border-radius: 99px; background: rgb(0 0 0 / 0.6); color: #fff; font-size: 0.82rem; pointer-events: none; }
  .controls { display: grid; gap: var(--space-2); }
  .seek { display: flex; align-items: center; gap: var(--space-2); }
  .seek input { flex: 1; min-width: 0; accent-color: var(--accent); min-height: 32px; }
  .time { font-family: var(--font-display); font-variant-numeric: tabular-nums; font-size: 0.85rem; color: var(--muted); min-width: 3.2rem; text-align: center; }
  .buttons { display: flex; align-items: center; justify-content: center; gap: var(--space-2); }
  .buttons button { min-width: 48px; padding: 0 12px; display: inline-grid; place-items: center; border-radius: 99px; color: var(--text); }
  .buttons .play { min-width: 64px; min-height: 48px; color: var(--accent-ink); }
  .rate { font: 800 0.95rem var(--font-display); font-variant-numeric: tabular-nums; min-width: 56px !important; }
  .toggle[aria-pressed='true'] { background: var(--accent-soft); color: var(--accent); }
  .narrow-only { display: none !important; }

  @media (max-width: 760px) {
    .wrap { gap: 4px; }
    .stage { border-radius: 14px; }
    .seek input { min-height: 28px; }
    .time { min-width: 2.6rem; font-size: 0.78rem; }
    /* every control shares the row, so it fits any phone width (no fixed minimums that push the page wider) */
    .buttons { gap: 4px; justify-content: space-between; }
    .buttons > * { flex: 1 1 0; min-width: 0 !important; }
    .buttons button { min-height: 48px; padding: 0; width: 100%; }
    .buttons .play { flex-grow: 1.3; }
    .more-btn { width: 100%; }
    .wide-only { display: none !important; }
    .narrow-only { display: flex !important; }
    .adjust { padding: 6px; gap: 4px; }
    .adj-bar { gap: 4px; padding: 4px; }
    .adj-bar button { min-height: 34px; min-width: 34px; padding: 0 8px; font-size: 0.92rem; }
    .adj-hint { font-size: 0.75rem; }
  }
  /* Phones held upright: the buttons sit in a bar above the tab bar, under the thumb. */
  @media (max-width: 760px) and (orientation: portrait) {
    .wrap:not(.full) .buttons { position: fixed; z-index: 39; left: 0; right: 0; bottom: calc(var(--nav-h) + env(safe-area-inset-bottom));
      height: var(--ctl-h); padding: 4px var(--space-3); background: color-mix(in srgb, var(--surface) 94%, transparent);
      backdrop-filter: blur(12px); border-top: 1px solid var(--line-soft); }
    .wrap:not(.full) .menu { bottom: calc(100% + 10px); }
  }
  /* Phones held sideways: the video is sized by the height that is left, next to the tabs. */
  @media (max-width: 760px) and (orientation: landscape) {
    .stage { height: calc(100dvh - var(--header-h, 52px) - 120px); width: auto; max-width: 100%; aspect-ratio: 16 / 9; margin: 0 auto; }
  }
  .wrap.full { position: fixed; inset: 0; z-index: 100; background: #000; padding: 0; gap: 0; grid-template-rows: 1fr auto; }
  .wrap.full .stage { aspect-ratio: auto; border-radius: 0; box-shadow: none; }
  .wrap.full .buttons button:not(.primary) { color: #fff; }
  .wrap.full .controls { background: #14111f; padding: var(--space-2) var(--space-3); padding-bottom: max(var(--space-2), env(safe-area-inset-bottom)); color: #fff; }
  .wrap.full .time { color: #cfc8e8; }
  .wrap:fullscreen { background: #000; grid-template-rows: 1fr auto; gap: 0; }
  .wrap:fullscreen .stage { aspect-ratio: auto; border-radius: 0; box-shadow: none; }
  .wrap:fullscreen .buttons button:not(.primary) { color: #fff; }
  .wrap:fullscreen .controls { background: #14111f; padding: var(--space-2) var(--space-3); color: #fff; }
</style>
