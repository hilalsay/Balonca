import type { AccountStatus } from './account.svelte';
import type { Route } from './router.svelte';

/** Sign-in pages: only for people who are not signed in. */
export const SIGN_IN_ROUTES: Route[] = ['login', 'invite', 'reset'];
/** Information pages: open to everyone, signed in or not. */
export const INFO_ROUTES: Route[] = ['notice', 'cookies', 'terms', 'help'];
/** Pages someone who is not signed in may see. */
export const PUBLIC_ROUTES: Route[] = [...SIGN_IN_ROUTES, ...INFO_ROUTES];

/** What an address shows: the front page, the sign-in form, or the page itself. */
export function shownFor(route: Route, status: AccountStatus): 'landing' | 'login' | 'page' {
  if (status === 'out' && route === 'home') return 'landing';
  if (SIGN_IN_ROUTES.includes(route)) return 'login';
  return status === 'out' && !PUBLIC_ROUTES.includes(route) ? 'login' : 'page';
}
