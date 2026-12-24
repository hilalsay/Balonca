<!-- Build-time only (scripts/prerender.mjs): the signed-out front page as plain HTML, so the first response
     already has its headings, text and links. Same components as the app; layout rules for the wrapper live in
     base.css ([data-prerendered]) because this file's own styles never reach the client bundle. -->
<script lang="ts">
  import Header from './components/Header.svelte';
  import Landing from './routes/Landing.svelte';
  import LegalLinks from './components/LegalLinks.svelte';
  import MoreProjects from './components/MoreProjects.svelte';
  import { t } from './lib/i18n/index.svelte';
</script>

<Header />
<main><div class="page"><Landing /></div></main>
<footer><small class="muted">{t('footer.note')}</small><LegalLinks /><MoreProjects /></footer>
