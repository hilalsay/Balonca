import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, sanitizeSettings, withTranslationLang, translationLang } from './settings';

describe('subtitle position', () => {
  it('defaults near the bottom for old data without it', () => {
    expect(sanitizeSettings({ subSize: 30 }).subPos).toBe(DEFAULT_SETTINGS.subPos);
  });
  it('keeps a valid value and clamps a bad one to the video', () => {
    expect(sanitizeSettings({ subPos: 20 }).subPos).toBe(20);
    expect(sanitizeSettings({ subPos: 250 }).subPos).toBe(100);
    expect(sanitizeSettings({ subPos: -5 }).subPos).toBe(0);
    expect(sanitizeSettings({ subPos: 'top' }).subPos).toBe(DEFAULT_SETTINGS.subPos);
  });
});

describe('one translation language', () => {
  const apply = (s: typeof DEFAULT_SETTINGS, l: 'tr' | 'en' | 'nl') => ({ ...s, ...withTranslationLang(s, l) });
  it('sets subtitles and meanings together', () => {
    const s = apply({ ...DEFAULT_SETTINGS, autoTranslate: 'en', meaningLang: 'en' }, 'tr');
    expect([s.autoTranslate, s.meaningLang, translationLang(s)]).toEqual(['tr', 'tr', 'tr']);
  });
  it('keeps "ask every video" and a separate meaning language: no combination is lost', () => {
    // the first choice switches translation on; "ask" chosen later on purpose stays
    const first = apply({ ...DEFAULT_SETTINGS, autoTranslate: 'ask' }, 'tr');
    expect([first.autoTranslate, first.meaningLang]).toEqual(['tr', 'tr']);
    const ask = apply({ ...DEFAULT_SETTINGS, autoTranslate: 'ask', transLang: 'en' }, 'tr');
    expect([ask.autoTranslate, ask.meaningLang]).toEqual(['ask', 'tr']);
    const split = apply({ ...DEFAULT_SETTINGS, autoTranslate: 'tr', meaningLang: 'en', separateMeaning: true }, 'nl');
    expect([split.autoTranslate, split.meaningLang]).toEqual(['nl', 'en']);
  });
  it('older settings still say what the language is', () => {
    expect(translationLang({ ...DEFAULT_SETTINGS, autoTranslate: 'en' })).toBe('en');
    expect(translationLang({ ...DEFAULT_SETTINGS, meaningLang: 'tr' })).toBe('tr');
    expect(sanitizeSettings({ fontScale: 'huge', transLang: 'xx' })).toMatchObject({ fontScale: 'normal', transLang: '' });
  });
});

import { addReview, today, dayKey } from './settings';
describe('daily activity', () => {
  const D = new Date(2026, 11, 8, 12).getTime(), DAY = 86_400_000;
  it('counts today and grows the streak day by day', () => {
    let a = sanitizeSettings({}).activity;
    a = addReview(a, D - DAY);
    a = addReview(a, D);
    a = addReview(a, D + 1000);
    expect(a).toEqual({ day: dayKey(D), n: 2, streak: 2, last: dayKey(D) });
    expect(today(a, D)).toEqual({ done: 2, streak: 2 });
    expect(today(a, D + DAY)).toEqual({ done: 0, streak: 2 }); // still alive the next day
    expect(today(a, D + 2 * DAY).streak).toBe(0);
    expect(addReview(a, D + 3 * DAY).streak).toBe(1);
  });
  it('cleans what comes from elsewhere', () => {
    expect(sanitizeSettings({ activity: { day: 'x', n: -4, streak: 'a' }, dailyGoal: 1000, learnLang: 'de', level: 'b1' }))
      .toMatchObject({ activity: { day: '', n: 0, streak: 0, last: '' }, dailyGoal: 100, learnLang: '', level: 'b1' });
  });
});
