<script lang="ts">
  // The KVKK notice, the cookie page and the terms: open to everyone, signed in or not.
  import Linked from '../components/Linked.svelte';
  import { router } from '../lib/router.svelte';
  import { t, i18n } from '../lib/i18n/index.svelte';
  import { legalTr } from '../lib/legal/tr';
  import { legalEn } from '../lib/legal/en';
  import { LEGAL_UPDATED, NOTICE_VERSION } from '../lib/legal/meta';
  import type { LegalId } from '../lib/legal/types';

  const doc = $derived((i18n.locale === 'en' ? legalEn : legalTr)[router.route as LegalId]);
  const date = $derived(new Date(`${LEGAL_UPDATED}T12:00:00Z`).toLocaleDateString(i18n.locale === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
</script>

{#if doc}
  <article class="info">
    <h1>{doc.title}</h1>
    <p class="muted meta">{t('legal.version', { v: NOTICE_VERSION, date })}</p>
    <p class="lead">{doc.lead}</p>
    {#each doc.sections as s}
      <section>
        <h2>{s.h}</h2>
        {#each s.body as b}
          {#if typeof b === 'string'}<p><Linked text={b} /></p>
          {:else if 'list' in b}<ul>{#each b.list as x}<li><Linked text={x} /></li>{/each}</ul>
          {:else}
            <table class="card">
              <thead><tr>{#each b.head as h}<th scope="col">{h}</th>{/each}</tr></thead>
              <tbody>
                {#each b.rows as row}
                  <tr>{#each row as cell, i}<td><span class="label" aria-hidden="true">{b.head[i]}</span>{cell}</td>{/each}</tr>
                {/each}
              </tbody>
            </table>
          {/if}
        {/each}
      </section>
    {/each}
  </article>
{/if}

<style>
  .info { max-width: 52rem; margin: 0 auto; line-height: 1.65; overflow-wrap: anywhere; }
  h1 { font-size: clamp(1.6rem, 5vw, 2.2rem); text-wrap: balance; }
  h2 { font-size: 1.25rem; margin: var(--space-6) 0 var(--space-3); }
  p { margin: 0 0 var(--space-3); max-width: 68ch; }
  .meta { margin: var(--space-2) 0 var(--space-4); font-size: 0.92rem; }
  .lead { font-size: 1.08rem; }
  ul { margin: 0 0 var(--space-3); padding-left: 1.3em; max-width: 68ch; display: grid; gap: var(--space-2); }
  table { width: 100%; border-collapse: collapse; padding: 0; margin: 0 0 var(--space-4); font-size: 0.94rem; line-height: 1.5; overflow-wrap: break-word; }
  th, td { text-align: left; vertical-align: top; padding: var(--space-3); border-top: 1px solid var(--line); }
  thead th { border-top: 0; font-weight: 700; }
  td:first-child { font-weight: 600; }
  .label { display: none; }
  @media (max-width: 760px) {
    /* Phones: each row becomes a block with its own labels. */
    table, tbody, tr, td { display: block; }
    thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    tr { padding: var(--space-3) var(--space-4); border-top: 1px solid var(--line); }
    tbody tr:first-child { border-top: 0; }
    td { border: 0; padding: var(--space-1) 0; }
    .label { display: block; font-size: 0.82rem; font-weight: 600; color: var(--muted); }
  }
</style>
