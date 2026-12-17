<script lang="ts">
  // Shown once per version of the KVKK notice to people who signed up with Google or had an account already.
  // It informs; it does not ask for consent.
  import { account } from '../lib/account.svelte';
  import { sync } from '../lib/sync.svelte';
  import { router, INFO_ROUTES } from '../lib/router.svelte';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import { toast } from '../lib/toast.svelte';

  let busy = $state(false);
  const show = $derived(account.needsNotice && !sync.ask && !INFO_ROUTES.includes(router.route));
  async function ok() {
    busy = true;
    try { await account.readNotice(i18n.locale); } catch { toast(t('auth.err.failed'), 'error'); } finally { busy = false; }
  }
  const focus = (el: HTMLElement) => el.focus();
</script>

{#if show}
  <div class="scrim" aria-hidden="true"></div>
  <div class="ask card" role="dialog" aria-modal="true" aria-labelledby="notice-title" tabindex="-1" {@attach focus}>
    <h2 id="notice-title">{t('notice.title')}</h2>
    <p>{t('notice.lead')}</p>
    <a class="btn" href="#/aydinlatma">{t('notice.open')}</a>
    <button class="primary" disabled={busy} onclick={ok}>{t('notice.ok')}</button>
  </div>
{/if}

<style>
  .scrim { position: fixed; inset: 0; z-index: 400; background: rgb(10 5 30 / 0.45); }
  .ask { position: fixed; z-index: 410; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(440px, calc(100vw - 32px));
    max-height: calc(100dvh - 32px); overflow: auto; display: grid; gap: var(--space-3); padding: var(--space-5) var(--space-4); outline: none; }
  h2, p { margin: 0; }
  button, .btn { min-height: 52px; font-weight: 650; font-size: 1rem; }
</style>
