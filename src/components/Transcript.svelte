<script lang="ts">
  import { untrack } from 'svelte';
  import VirtualList from './VirtualList.svelte';
  import WordRow from './WordRow.svelte';
  import EmptyState from './EmptyState.svelte';
  import { autoSubs } from '../lib/auto.svelte';
  import type { MessageKey } from '../lib/i18n/tr';
  import KnownBar from './KnownBar.svelte';
  import { app } from '../lib/state.svelte';
  import { player } from '../lib/player/controller.svelte';
  import { alignTracks } from '../lib/player/cues';
  import { t } from '../lib/i18n/index.svelte';

  const primary = $derived(app.visibleTracks[0]);
  // While there is nothing to show: is the subtitle on its way, or did it fail?
  const source = $derived(autoSubs.jobs.find((j) => j.kind === 'source'));
  const others = $derived(app.visibleTracks.slice(1));
  const aligned = $derived(primary ? alignTracks(primary, others) : []);
  const activeIdx = $derived(primary ? (player.active[primary.id] ?? -1) : -1);

  let list: VirtualList | undefined = $state();
  let lastUserScroll = 0;
  let revealed = $state<Record<string, boolean>>({});

  // Follow playback, but leave the reader alone for a few seconds after they scroll themselves.
  $effect(() => {
    if (activeIdx >= 0 && app.settings.autoScroll && Date.now() - lastUserScroll > 4000) untrack(() => list?.scrollToIndex(activeIdx));
  });

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  function siblings(i: number, skip = -1) {
    return () => [
      ...(skip >= 0 ? [{ lang: primary.lang, text: primary.cues[i].text }] : []),
      ...others.flatMap((o, j) => {
        const k = aligned[i]?.[j] ?? -1;
        return k >= 0 && j !== skip ? [{ lang: o.lang, text: o.cues[k].text }] : [];
      }),
    ];
  }

  function rowClick(e: MouseEvent, i: number) {
    if ((e.target as HTMLElement).closest('.w, .reveal')) return;
    player.seekToCue(primary.id, i);
  }
</script>

{#if !primary}
  {#if source?.phase === 'fetch'}
    <p class="loading muted" role="status"><span class="spinner" aria-hidden="true"></span> {t('state.subs.loading')}</p>
  {:else if source?.phase === 'error'}
    <EmptyState compact size={56} title={t('state.subs.none.t')} text={t((source.error ?? 'ytsubs.err.failed') as MessageKey)}>
      <a class="btn" href="#/kutuphane">{t('watch.fromLibrary')}</a>
    </EmptyState>
  {:else if !app.vid}
    <EmptyState compact size={56} title={t('state.noVideo.t')} text={t('state.noVideo.d')} />
  {:else}
    <EmptyState compact size={56} title={t('state.subs.wait.t')} text={app.exampleId && app.vid === app.exampleId ? t('transcript.example') : t('transcript.empty')} />
  {/if}
{:else}
  <div class="tx">
  <KnownBar track={primary} />
  <VirtualList
    bind:this={list}
    count={primary.cues.length}
    label={t('tab.transcript')}
    resetKey={app.visibleTracks.map((x) => x.id + x.offset).join()}
    onuser={() => (lastUserScroll = Date.now())}
  >
    {#snippet row(i)}
      {@const cue = primary.cues[i]}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="line" class:on={i === activeIdx} onclick={(e) => rowClick(e, i)}>
        <button class="time" onclick={() => player.seekToCue(primary.id, i)} aria-label={t('transcript.line', { time: fmt(cue.start) })}>
          {fmt(cue.start)}
        </button>
        <div class="texts">
          <div class="main"><WordRow text={cue.text} lang={primary.lang} trans={siblings(i)} /></div>
          {#each others as o, j (o.id)}
            {@const k = aligned[i]?.[j] ?? -1}
            {#if k >= 0}
              {#if app.settings.hideSecondary && !revealed[`${o.id}:${k}`]}
                <button class="reveal other" style:color={o.color} onclick={() => (revealed[`${o.id}:${k}`] = true)} aria-label={t('reveal')}>
                  <span class="blur" aria-hidden="true">{o.cues[k].text}</span>
                </button>
              {:else}
                <div class="other" style:color={o.color}><WordRow text={o.cues[k].text} lang={o.lang} trans={siblings(i, j)} /></div>
              {/if}
            {/if}
          {/each}
        </div>
      </div>
    {/snippet}
  </VirtualList>
  </div>
{/if}

<style>
  .tx { height: 100%; display: grid; grid-template-rows: auto minmax(0, 1fr); }
  .loading { display: flex; align-items: center; justify-content: center; gap: 8px; padding: var(--space-6) var(--space-4); margin: 0; }
  .line { display: flex; gap: var(--space-2); padding: 8px 10px; border-radius: var(--radius-sm); cursor: pointer; margin: 2px 0; }
  .line:hover { background: var(--surface-2); }
  .line.on { background: var(--now-bg); box-shadow: inset 3px 0 0 var(--accent); }
  .time {
    all: unset; font-family: var(--font-display); flex: none; min-width: 42px; padding-top: 3px; text-align: right; cursor: pointer;
    font-size: 0.75rem; color: var(--muted); font-variant-numeric: tabular-nums;
  }
  .time:hover { color: var(--accent); }
  .time:focus-visible { outline: 3px solid var(--focus); border-radius: 4px; }
  .texts { min-width: 0; flex: 1; }
  .main { font-size: 1.05rem; }
  .other { font-size: 0.9rem; margin-top: 2px; }
  button.other { all: unset; display: block; cursor: pointer; font-size: 0.9rem; margin-top: 2px; }
  .blur { filter: blur(5px); user-select: none; }
</style>
