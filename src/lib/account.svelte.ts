/**
 * The signed-in account. The server says whether accounts are on: /api/me answers 200 (signed in),
 * 401 (accounts on, signed out) or 404 (no accounts: the app works locally as before).
 */
import { NOTICE_VERSION } from './legal/meta';

export const BASE = (import.meta.env.VITE_SUBS_API as string | undefined) ?? '/api';

export interface Me { email: string; displayName: string | null; isAdmin: boolean; /** false: show the KVKK notice once */ noticeSeen?: boolean }
export type AccountStatus = 'unknown' | 'off' | 'out' | 'in';
export type AuthError = 'bad-login' | 'bad-email' | 'short-password' | 'bad-invite' | 'email-taken' | 'bad-reset' | 'notice-required' | 'rate-limit' | 'network' | 'failed'
  | 'need-invite' | 'google-failed' | 'google-cancelled' | 'signup-limit' | 'bad-confirm'; // the last three come back from Google in the address (?hata=)

class Account {
  status = $state<AccountStatus>('unknown');
  me = $state<Me | null>(null);
  /** The server offers "Continue with Google". */
  google = $state(false);

  async check() {
    try {
      const r = await fetch(`${BASE}/me`, { headers: { accept: 'application/json' } });
      if (r.ok) { this.me = await r.json(); this.status = 'in'; }
      else if (r.status === 401) {
        this.google = !!((await r.json().catch(() => null)) as { google?: boolean } | null)?.google;
        this.me = null; this.status = 'out';
      }
      else this.status = 'off'; // no account service (or not reachable): the app works on this device only
    } catch { this.status = 'off'; }
    return this.status;
  }

  private async post(path: string, body: unknown): Promise<Me | { ok: true }> {
    let r: Response;
    try {
      r = await fetch(`${BASE}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    } catch { throw new AccountError('network'); }
    const j = (await r.json().catch(() => null)) as (Me & { error?: string }) | null;
    if (!r.ok) {
      const known: AuthError[] = ['bad-login', 'bad-email', 'short-password', 'bad-invite', 'email-taken', 'bad-reset', 'notice-required', 'rate-limit'];
      throw new AccountError(known.includes(j?.error as AuthError) ? (j!.error as AuthError) : 'failed');
    }
    return j as Me;
  }

  async login(email: string, password: string) { this.signedIn(await this.post('/auth/login', { email, password }) as Me); }
  /** `lang`: the language in which the KVKK notice was read (the form's box was ticked). */
  async register(email: string, password: string, invite: string, lang: string) {
    this.signedIn(await this.post('/auth/register', { email, password, invite, notice: NOTICE_VERSION, lang }) as Me);
  }
  async reset(token: string, password: string) { this.signedIn(await this.post('/auth/reset', { token, password }) as Me); }
  async changePassword(current: string, password: string) { await this.post('/auth/password', { current, password }); }
  /** Signed in, but has not read the KVKK notice in force yet. */
  get needsNotice() { return this.status === 'in' && this.me?.noticeSeen === false; }
  async readNotice(lang: string) {
    await this.post('/me/notice', { version: NOTICE_VERSION, lang });
    if (this.me) this.me.noticeSeen = true;
  }
  /** Everything the server keeps about this account, as a JSON file. */
  async exportData(): Promise<Blob> {
    let r: Response;
    try { r = await fetch(`${BASE}/me/export`); } catch { throw new AccountError('network'); }
    if (!r.ok) throw new AccountError(r.status === 429 ? 'rate-limit' : 'failed');
    return new Blob([JSON.stringify(await r.json(), null, 2)], { type: 'application/json' });
  }
  /** Deletes the account and all its data on the server; `confirm` is the account's e-mail typed again. */
  async deleteAccount(confirm: string) {
    let r: Response;
    try {
      r = await fetch(`${BASE}/me`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ confirm }) });
    } catch { throw new AccountError('network'); }
    if (!r.ok) {
      const j = (await r.json().catch(() => null)) as { error?: string } | null;
      throw new AccountError(j?.error === 'bad-confirm' ? 'bad-confirm' : 'failed');
    }
    this.me = null; this.status = 'out';
  }
  async logout() {
    await this.post('/auth/logout', {}).catch(() => {});
    this.me = null; this.status = 'out';
  }
  private signedIn(me: Me) { this.me = me; this.status = 'in'; }
}

export class AccountError extends Error {
  constructor(public readonly code: AuthError) { super(code); }
}

export const account = new Account();

// Accounts can be switched on while a tab is open: look again when the tab comes back, and whenever the server
// answers "login-required".
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && account.status !== 'in') void account.check(); });
  const orig = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (...a: Parameters<typeof fetch>) => {
    const r = await orig(...a);
    if (r.status === 401 && account.status !== 'out' && String(a[0]).includes('/api/') && !String(a[0]).includes('/api/me')) void account.check();
    return r;
  };
}
