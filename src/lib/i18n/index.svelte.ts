import { tr, type MessageKey } from './tr';
import { en } from './en';

export type Locale = 'tr' | 'en';
export const LOCALES: Record<Locale, Record<MessageKey, string>> = { tr, en };
export const LOCALE_LABELS: Record<Locale, string> = { tr: 'Türkçe', en: 'English' };

function initial(): Locale {
  try {
    const saved = localStorage.getItem('balonca.locale');
    if (saved === 'tr' || saved === 'en') return saved;
  } catch {}
  // Nobody chose yet: Turkish for a Turkish browser, else English (also what index.html carries, see src/prerender.ts).
  // Same rule in public/prerender-gate.js.
  return typeof navigator !== 'undefined' && /^tr\b/i.test(navigator.language ?? '') ? 'tr' : 'en';
}

export const i18n = $state({ locale: initial() });

/** The document's language and title follow the UI language. */
export function markDocument() {
  document.documentElement.lang = i18n.locale;
  document.title = t('meta.title');
}

export function setLocale(l: Locale) {
  i18n.locale = l;
  markDocument();
  try { localStorage.setItem('balonca.locale', l); } catch {}
}

export const t = (key: MessageKey, params?: Record<string, string | number>): string => {
  const msg = LOCALES[i18n.locale][key] ?? tr[key];
  return params ? msg.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : msg;
};
