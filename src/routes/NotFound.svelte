<script lang="ts">
  import EmptyState from '../components/EmptyState.svelte';
  import { t } from '../lib/i18n/index.svelte';
</script>

<div class="card"><EmptyState title={t('notfound')} text={t('state.notfound.d')}><a class="btn primary" href="#/">{t('notfound.back')}</a></EmptyState></div>
