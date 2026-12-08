import { describe, expect, it } from 'vitest';
import http from 'node:http';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDb, foldText } from './db.mjs';
import { createTranslateHandler } from './translate.mjs';
import { createHandler } from './lib.mjs';

describe('library (translated_videos)', () => {
  it('keeps one row per video and language: a new translation updates it, the list has each video once', () => {
    const db = openDb(':memory:');
    db.putTranslatedVideo({ vid: 'aaaaaaaaaaa', lang: 'tr', sourceLang: 'nl', title: 'Het Klokhuis', channel: 'NPO', at: 100 });
    db.putTranslatedVideo({ vid: 'bbbbbbbbbbb', lang: 'tr', sourceLang: 'en', title: 'İstanbul’da bir gün', channel: 'TED-Ed', at: 200 });
    db.putTranslatedVideo({ vid: 'aaaaaaaaaaa', lang: 'tr', sourceLang: 'nl', title: null, channel: null, at: 300 }); // again: newer, title kept
    db.putTranslatedVideo({ vid: 'aaaaaaaaaaa', lang: 'en', sourceLang: 'nl', title: 'Het Klokhuis', channel: 'NPO', at: 150 });
    const all = db.translatedVideos();
    expect(all.items.map((x) => x.vid)).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb']); // newest first, no doubles
    expect(all.items[0]).toMatchObject({ title: 'Het Klokhuis', channel: 'NPO', at: 300, langs: ['en', 'tr'], sourceLang: 'nl' });
    expect(all.more).toBe(false);
    // an older date never moves a video down
    db.putTranslatedVideo({ vid: 'aaaaaaaaaaa', lang: 'tr', at: 50 });
    expect(db.translatedVideos().items[0].at).toBe(300);
  });

  it('searches title and channel without case, accents or i/ı, and pages', () => {
    const db = openDb(':memory:');
    for (let i = 0; i < 30; i++) db.putTranslatedVideo({ vid: `v${String(i).padStart(10, '0')}`, lang: 'tr', title: `Video ${i}`, channel: 'Kanal', at: i });
    db.putTranslatedVideo({ vid: 'istanbul000', lang: 'tr', title: 'İstanbul’da bir gün', channel: 'Gezi Türkçe', at: 99 });
    expect(db.translatedVideos({ query: 'istanbul' }).items.map((x) => x.vid)).toEqual(['istanbul000']);
    expect(db.translatedVideos({ query: 'TURKCE' }).items).toHaveLength(1);
    expect(db.translatedVideos({ query: 'gezi turk' }).items).toHaveLength(1);
    expect(db.translatedVideos({ query: '100%' }).items).toHaveLength(0); // % is a letter here, not "anything"
    const p1 = db.translatedVideos({ limit: 24 }), p2 = db.translatedVideos({ offset: 24, limit: 24 });
    expect(p1.items).toHaveLength(24); expect(p1.more).toBe(true);
    expect(p2.items).toHaveLength(7); expect(p2.more).toBe(false);
    expect(new Set([...p1.items, ...p2.items].map((x) => x.vid)).size).toBe(31);
    expect(foldText('ŞIK İĞNE')).toBe('sik igne');
  });

  it('a finished shared video translation is told once; cache hits and a user’s own retry are not', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'balonca-lib-'));
    const cues = Array.from({ length: 10 }, (_, i) => ({ start: i, end: i + 1, text: `Zin ${i}.` }));
    const finished = [];
    const translate = createTranslateHandler({ cacheDir: dir, sources: { transcript: async () => cues },
      makeTranslator: () => async (texts) => texts.map((t) => t.replace('Zin', 'Cümle')), onFinished: async (x) => finished.push(x) });
    const user = { id: 7 };
    const srv = http.createServer(createHandler({ run: async () => ({ stdout: '' }), translate: (req, res, ip) => translate(req, res, ip, user) }));
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${srv.address().port}`;
    const post = (b) => fetch(`${base}/api/translate`, { method: 'POST', headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', origin: base }, body: JSON.stringify(b) }).then((r) => r.text());
    const body = { v: 'abcdefghijk', code: 'nl', kind: 'auto', to: 'tr' };
    await post(body);
    expect(finished).toEqual([{ v: 'abcdefghijk', code: 'nl', to: 'tr' }]);
    await post(body); // from the cache
    await post({ ...body, fresh: true }); // the user's own new translation
    expect(finished).toHaveLength(1);
    srv.close();
    await rm(dir, { recursive: true, force: true });
  });

  it('GET /api/kutuphane answers a page; only GET', async () => {
    const seen = [];
    const srv = http.createServer(createHandler({ run: async () => ({ stdout: '' }), library: (o) => (seen.push(o), { items: [], more: false }) }));
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const base = `http://127.0.0.1:${srv.address().port}`;
    const r = await fetch(`${base}/api/kutuphane?q=klok&offset=24`, { headers: { 'sec-fetch-site': 'same-origin' } });
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ items: [], more: false });
    expect(seen).toEqual([{ query: 'klok', offset: 24, lang: '', level: '', len: '', words: false }]);
    await fetch(`${base}/api/kutuphane?offset=-5`, { headers: { 'sec-fetch-site': 'same-origin' } });
    expect(seen[1].offset).toBe(0);
    expect((await fetch(`${base}/api/kutuphane`, { method: 'POST', headers: { 'sec-fetch-site': 'same-origin', origin: base } })).status).toBe(405);
    srv.close();
  });
});

import { libraryFilter, levelOf } from './library-levels.mjs';
import { openDb } from './db.mjs';
describe('library filters', () => {
  it('turns language, level and length into a query', () => {
    expect(libraryFilter({ lang: 'nl', level: 'a1', len: 'short' })).toMatchObject({ lang: 'nl', maxSec: 300 });
    expect(libraryFilter({ level: 'a1' }).channels).toContain('Easy Dutch');
    expect(libraryFilter({ level: 'a1' }).channels).not.toContain('NOS');
    expect(libraryFilter({ lang: 'x;drop', level: 'z9', len: '??' })).toEqual({});
    expect(levelOf('NOS Jeugdjournaal')).toBe('A2–B1');
    expect(levelOf('unknown')).toBeNull();
  });
  it('filters by spoken language, channels and length', () => {
    const db = openDb(':memory:');
    db.putTranslatedVideo({ vid: 'aaaaaaaaaaa', lang: 'tr', sourceLang: 'nl', title: 'A', channel: 'Easy Dutch', at: 1, duration: 200 });
    db.putTranslatedVideo({ vid: 'bbbbbbbbbbb', lang: 'tr', sourceLang: 'en', title: 'B', channel: 'TED-Ed', at: 2, duration: 400 });
    db.putTranslatedVideo({ vid: 'ccccccccccc', lang: 'tr', sourceLang: 'nl', title: 'C', channel: 'NOS', at: 3, duration: 1200 });
    const vids = (o) => db.translatedVideos(o).items.map((x) => x.vid);
    expect(vids({ lang: 'nl' })).toEqual(['ccccccccccc', 'aaaaaaaaaaa']);
    expect(vids(libraryFilter({ lang: 'nl', level: 'a2' }))).toEqual(['aaaaaaaaaaa']);
    expect(vids(libraryFilter({ len: 'long' }))).toEqual(['ccccccccccc']);
    expect(db.translatedVideos({}).items[0].duration).toBe(1200);
  });
});
