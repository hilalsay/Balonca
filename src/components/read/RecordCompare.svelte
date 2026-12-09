<script lang="ts">
  import Icon from '../Icon.svelte';
  // Speaking practice: listen to the sentence, record yourself, then hear both one after the other. The recording
  // stays in this tab (never uploaded) and is played with Web Audio (the site's CSP allows no blob: media).
  import { t } from '../../lib/i18n/index.svelte';
  import { speech } from '../../lib/read/speech.svelte';

  let { lang, text, src }: { lang: string; text: string; src: { lib: string; text: string } } = $props();

  const can = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
  let phase = $state<'idle' | 'rec' | 'ready' | 'playing'>('idle');
  let error = $state('');
  let rec: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let buffer: AudioBuffer | null = null;
  let ctx: AudioContext | null = null;
  let node: AudioBufferSourceNode | null = null;

  // Another sentence: the old recording is gone.
  $effect(() => { void text; stopAll(); buffer = null; phase = 'idle'; error = ''; });

  async function start() {
    error = '';
    speech.pause();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((x) => x.stop());
        try {
          ctx ??= new AudioContext();
          buffer = await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer());
          phase = 'ready';
        } catch { error = t('rec.err'); phase = 'idle'; }
      };
      rec.start();
      phase = 'rec';
      setTimeout(() => { if (rec?.state === 'recording') rec.stop(); }, 20_000); // never longer than 20 s
    } catch { error = t('rec.denied'); phase = 'idle'; }
  }
  function stop() { if (rec?.state === 'recording') rec.stop(); }
  function playMine(): Promise<void> {
    return new Promise((resolve) => {
      if (!ctx || !buffer) return resolve();
      node?.stop();
      node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(ctx.destination);
      node.onended = () => resolve();
      void ctx.resume().then(() => node?.start());
    });
  }
  async function compare() {
    phase = 'playing';
    await speech.say(lang, text, { src });
    if (phase !== 'playing') return;
    await new Promise((r) => setTimeout(r, 400));
    await playMine();
    if (phase === 'playing') phase = 'ready';
  }
  async function mine() { phase = 'playing'; await playMine(); if (phase === 'playing') phase = 'ready'; }
  function stopAll() { try { node?.stop(); } catch { /* not started */ } speech.pause(); if (rec?.state === 'recording') rec.stop(); }
</script>

{#if can}
  <div class="rec">
    {#if phase === 'rec'}
      <button class="on" onclick={stop}><span class="dot" aria-hidden="true"></span> {t('rec.stop')}</button>
    {:else if phase === 'idle'}
      <button onclick={start}>{t('rec.start')}</button>
    {:else}
      <button onclick={compare} disabled={phase === 'playing'}><Icon name="repeat" size={16} /> {t('rec.compare')}</button>
      <button onclick={mine} disabled={phase === 'playing'}>▶ {t('rec.mine')}</button>
      <button onclick={start} disabled={phase === 'playing'}>{t('rec.again')}</button>
    {/if}
    {#if error}<p class="err" role="alert">{error}</p>{/if}
  </div>
{/if}

<style>
  .rec { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .rec button { min-height: 40px; font-size: 0.88rem; font-weight: 700; }
  .on { border-color: var(--danger); color: var(--danger); }
  .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--danger); display: inline-block; animation: blink 1s infinite; }
  @keyframes blink { 50% { opacity: 0.3; } }
  .err { margin: 0; color: var(--danger); font-size: 0.85rem; flex-basis: 100%; }
  @media (prefers-reduced-motion: reduce) { .dot { animation: none; } }
</style>
