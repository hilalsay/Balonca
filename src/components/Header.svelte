<script lang="ts">
  import Mascot from './Mascot.svelte';
  import Icon from './Icon.svelte';
  import { onMount } from 'svelte';
  import { t } from '../lib/i18n/index.svelte';
  import { router, INFO_ROUTES } from '../lib/router.svelte';
  import { account } from '../lib/account.svelte';
  import { i18n } from '../lib/i18n/index.svelte';
  import { app } from '../lib/state.svelte';

  let el: HTMLElement;
  onMount(() => {
    // The watch page sticks its video under the header, so publish the header's real height.
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  });

  const links = [
    ['home', 'nav.home'],
    ['watch', 'nav.watch'],
    ['kutuphane', 'nav.library'],
    ['read', 'nav.read'],
    ['words', 'nav.words'],
  ] as const;
  // Links are address segments; the library's address is Turkish. Help is reached from Settings.
  const current = (seg: string) => router.route === (seg === 'kutuphane' ? 'library' : seg);
  const inSettings = $derived(router.route === 'settings' || router.route === 'help');
</script>

<header bind:this={el} class:on-watch={router.route === 'watch'}>
  <a class="logo" href="#/" aria-label="Balonca"><Mascot size={30} /><span>Balonca</span></a>
  {#if account.status === 'out'}
    <!-- Signed out: only the language and the way in. -->
    <div class="out">
      <button class="ghost lang" onclick={() => app.setSetting('locale', i18n.locale === 'tr' ? 'en' : 'tr')} lang={i18n.locale === 'tr' ? 'en' : 'tr'}>
        {i18n.locale === 'tr' ? 'English' : 'Türkçe'}
      </button>
      {#if router.route === 'home' || INFO_ROUTES.includes(router.route)}<a class="btn" href="#/giris">{t('land.cta.login')}</a>{/if}
    </div>
  {:else}
    <nav aria-label="Main">
      {#each links as [route, key]}
        <a href={`#/${route === 'home' ? '' : route}`} aria-current={current(route) ? 'page' : undefined}>{t(key)}</a>
      {/each}
    </nav>
    <a class="gear" href="#/ayarlar" aria-label={t('nav.settings')} title={t('nav.settings')} aria-current={inSettings ? 'page' : undefined}><Icon name="gear" size={22} /></a>
  {/if}
</header>

<style>
  .out { margin-left: auto; display: flex; align-items: center; gap: var(--space-2); }
  .lang { font-weight: 600; color: var(--muted); }
  header {
    position: sticky; top: 0; z-index: 30;
    display: flex; align-items: center; gap: var(--space-3);
    padding: var(--space-2) var(--space-4);
    background: color-mix(in srgb, var(--bg) 88%, transparent);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--line-soft);
  }
  .logo { display: flex; align-items: center; min-height: 44px; gap: 6px; text-decoration: none; color: var(--text);
    font: 650 20px var(--font-display); }
  nav { display: flex; gap: 2px; margin-left: auto; overflow-x: auto; }
  .gear { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; color: var(--muted); flex: none; }
  .gear:hover { color: var(--text); background: var(--surface-2); }
  .gear[aria-current='page'] { color: var(--accent); background: var(--accent-soft); }
  nav a { padding: 10px 14px; border-radius: var(--radius-sm); color: var(--muted); text-decoration: none; font-weight: 700; white-space: nowrap; }
  nav a:hover { color: var(--text); }
  nav a[aria-current='page'] { background: var(--accent-soft); color: var(--accent); }
  @media (max-width: 760px) {
    header { padding: 6px var(--space-3); padding-top: max(6px, env(safe-area-inset-top)); }
    nav { display: none; } /* the bottom tab bar takes over */
    .gear { margin-left: auto; }
    .logo { font-size: 18px; }
  }
  /* Phones: the player gets the whole screen; the bottom tab bar has the navigation. */
  @media (max-width: 760px) and (orientation: portrait) { header.on-watch { display: none; } }
  @media (max-width: 760px) and (orientation: landscape) {
    nav { display: flex; margin-left: auto; }
    .gear { margin-left: 0; }
    nav a { padding: 8px 10px; font-size: 0.9rem; }
  }
</style>
