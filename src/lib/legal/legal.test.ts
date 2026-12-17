import { describe, expect, it } from 'vitest';
import { splitLinks } from './links';
import { legalTr } from './tr';
import { legalEn } from './en';
import { CONTACT_URL, CONTROLLER } from './meta';
import { tr } from '../i18n/tr';
import { en } from '../i18n/en';
import { INFO_ROUTES, SIGN_IN_ROUTES, shownFor } from '../page';

describe('information pages', () => {
  it('open signed in and signed out', () => {
    for (const r of INFO_ROUTES) for (const s of ['in', 'out', 'off'] as const) expect([r, s, shownFor(r, s)]).toEqual([r, s, 'page']);
  });
  it('leave the other pages as they were', () => {
    expect(shownFor('home', 'out')).toBe('landing');
    for (const r of ['words', 'settings', 'watch', 'admin'] as const) { expect(shownFor(r, 'out')).toBe('login'); expect(shownFor(r, 'in')).toBe('page'); }
    for (const r of SIGN_IN_ROUTES) expect(shownFor(r, 'out')).toBe('login');
  });
});

describe('legal texts', () => {
  const all = { tr: JSON.stringify(legalTr), en: JSON.stringify(legalEn) };
  it('have no blanks, vague words or claims of compliance', () => {
    for (const s of Object.values(all)) expect(s).not.toMatch(/\[(\.\.\.|…)\]|undefined|TODO|uyumludur|compliant/i);
    expect(all.tr).not.toMatch(/\bgibi\b|\bvb\.|ileride başka/i);
  });
  it('say the same things in both languages', () => {
    for (const id of ['notice', 'cookies', 'terms'] as const) {
      expect(legalEn[id].sections.length).toBe(legalTr[id].sections.length);
      const rows = (d: typeof legalTr.notice) => d.sections.map((s) => s.body.map((b) => (typeof b === 'object' && 'rows' in b ? b.rows.length : typeof b === 'object' ? b.list.length : 0)).filter(Boolean));
      expect(rows(legalEn[id])).toEqual(rows(legalTr[id]));
    }
    for (const d of [legalTr, legalEn]) for (const x of Object.values(d)) for (const s of x.sections) for (const b of s.body) {
      if (typeof b === 'object' && 'rows' in b) for (const r of b.rows) expect(r.length).toBe(b.head.length);
    }
  });
  it('do not name the former AI provider anywhere', () => {
    for (const s of [all.tr, all.en, JSON.stringify(tr), JSON.stringify(en)]) expect(s).not.toMatch(/tinker|thinking machines/i);
  });
  it('offer a way to reach the controller', () => {
    for (const s of Object.values(all)) expect(s).toContain(CONTROLLER.email || CONTACT_URL);
  });
});

describe('splitLinks', () => {
  it('makes links of app pages, https and mailto only', () => {
    expect(splitLinks('Oku: [metin](#/aydinlatma).')).toEqual([{ text: 'Oku: ' }, { text: 'metin', href: '#/aydinlatma' }, { text: '.' }]);
    expect(splitLinks('[x](javascript:alert(1))')).toEqual([{ text: '[x](javascript:alert(1))' }]);
  });
});
