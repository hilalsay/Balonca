// Build-time entry (vite build --ssr src/prerender.ts): renders the landing page for a signed-out visitor.
import { render } from 'svelte/server';
import Prerender from './Prerender.svelte';
import { account } from './lib/account.svelte';
import { i18n } from './lib/i18n/index.svelte';

export function renderLanding(): string {
  i18n.locale = 'en'; // the language of index.html; Turkish visitors get the app's own Turkish page (prerender-gate.js)
  account.status = 'out';
  account.google = true; // live has Google sign-in; the app corrects this from /api/me on start
  return render(Prerender).body;
}
