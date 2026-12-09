<script lang="ts">
  // Backup of everything (words, texts, settings, subtitles) as one JSON file, and restoring it. Settings → Data.
  import ConfirmButton from './ConfirmButton.svelte';
  import Icon from './Icon.svelte';
  import { app } from '../lib/state.svelte';
  import { t } from '../lib/i18n/index.svelte';
  import type { MessageKey } from '../lib/i18n/tr';
  import { download } from '../lib/download';
  import { toast } from '../lib/toast.svelte';
  import { BackupError } from '../lib/storage';

  let pendingBackup = $state<string | null>(null);
  let importInput: HTMLInputElement;

  async function exportAll() {
    try {
      download(await app.exportAll(), `balonca-backup-${new Date().toISOString().slice(0, 10)}.json`);
      toast(t('backup.exported'), 'success');
    } catch { toast(t('backup.err.no-storage'), 'error'); }
  }
  async function picks(file: File | undefined) {
    if (file) pendingBackup = await file.text();
  }
  async function doImport(mode: 'merge' | 'replace') {
    try {
      const r = await app.importAll(pendingBackup!, mode);
      toast(t('backup.done', r), 'success');
      pendingBackup = null;
    } catch (e) {
      const code = e instanceof BackupError ? e.code : 'no-storage';
      toast(t(`backup.err.${code}` as MessageKey), 'error', 7000);
    }
  }
</script>

<div class="data">
  <p class="muted">{t('backup.desc')}</p>
  <div class="row">
    <button onclick={exportAll}><Icon name="download" size={18} /> {t('backup.export')}</button>
    <button onclick={() => importInput.click()}><Icon name="upload" size={18} /> {t('backup.import')}</button>
    <input bind:this={importInput} type="file" accept=".json,application/json" hidden
      onchange={(e) => { picks(e.currentTarget.files?.[0]); e.currentTarget.value = ''; }} />
  </div>
  {#if pendingBackup}
    <div class="choice">
      <div><button class="primary" onclick={() => doImport('merge')}>{t('backup.merge')}</button><p class="muted">{t('backup.merge.desc')}</p></div>
      <div><ConfirmButton onconfirm={() => doImport('replace')}>{t('backup.replace')}</ConfirmButton><p class="muted">{t('backup.replace.desc')}</p></div>
      <button onclick={() => (pendingBackup = null)}>{t('common.cancel')}</button>
    </div>
  {/if}
</div>

<style>
  .data { display: grid; gap: var(--space-3); }
  .data > p { margin: 0; font-size: 0.92rem; }
  .row { display: flex; gap: var(--space-2); flex-wrap: wrap; }
  .row button { display: inline-flex; align-items: center; gap: 8px; }
  .choice { display: grid; gap: var(--space-3); padding: var(--space-4); border-radius: var(--radius-sm); background: var(--surface-2); }
  .choice p { margin: 4px 0 0; font-size: 0.9rem; }
  .choice > button { justify-self: start; }
</style>
