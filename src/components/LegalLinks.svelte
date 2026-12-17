<script lang="ts">
  import { t } from '../lib/i18n/index.svelte';
  const links = [['#/aydinlatma', 'legal.notice'], ['#/cerezler', 'legal.cookies'], ['#/kosullar', 'legal.terms'], ['#/help', 'legal.help']] as const;
</script>

<nav class="legal" aria-label={t('legal.nav')}>
  {#each links as [href, key]}<a {href}>{t(key)}</a>{/each}
</nav>
