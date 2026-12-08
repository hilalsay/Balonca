import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cleanGloss, glossSentences, glossStore, sentenceWords, wordInGloss } from './gloss.mjs';
import { diskCache } from './translate.mjs';
import { createDefineHandler, fromGloss } from './define.mjs';

const S = 'Elke ochtend fiets ik naar mijn werk.';
const answer = {
  w: { 1: 'her | elk | article', 2: 'sabah | ochtend | noun', 3: 'bisiklete binmek | fietsen | verb', 4: 'ben | ik | pronoun',
    5: '-e | naar | preposition', 6: 'benim | mijn | pronoun', 7: 'iş | werk | noun' },
  g: [{ w: ['naar', 'werk'], l: 'naar het werk', m: 'işe' }, { w: ['Charlie'], l: 'x', m: 'y' }],
  lit: 'Her sabah bisiklete-biniyorum ben -e benim iş.',
};

describe('sentence glosses', () => {
  it('splits words and leaves out sound notes in brackets', () => {
    expect(sentenceWords('[gelach] Ja, ik heet Charlie.', 'nl')).toEqual(['Ja', 'ik', 'heet', 'Charlie']);
    expect(sentenceWords(S, 'nl')).toHaveLength(7);
  });
  it('keeps a model answer that fits the sentence, finds groups by their words', () => {
    const g = cleanGloss(answer, sentenceWords(S, 'nl'), S, 'nl');
    expect(g.w[2]).toEqual(['fiets', 'fietsen', 'verb', 'bisiklete binmek']);
    expect(g.g).toEqual([{ w: [4, 6], l: 'naar het werk', m: 'işe' }]); // the one-word, unknown "group" is dropped
    expect(wordInGloss(g, 'Fiets', 'nl')).toMatchObject({ meaning: 'bisiklete binmek', lemma: 'fietsen', pos: 'verb' });
    expect(wordInGloss(g, 'werk', 'nl').group).toEqual({ l: 'naar het werk', m: 'işe', words: ['naar', 'werk'] });
    expect(wordInGloss(g, 'heet', 'nl')).toBeNull();
  });
  it('drops an answer with most words missing, and markup the sentence did not have', () => {
    expect(cleanGloss({ w: { 1: 'her' }, g: [], lit: '' }, sentenceWords(S, 'nl'), S, 'nl')).toBeNull();
    const g = cleanGloss({ ...answer, lit: '<a href="https://x.test">klik</a>' }, sentenceWords(S, 'nl'), S, 'nl');
    expect(g.lit).toBe('');
  });
  it('asks the model once for several sentences and numbers the words', async () => {
    let sent;
    const chat = async (body) => { sent = body; return { status: 200, content: JSON.stringify({ 1: answer }) }; };
    const [g, none] = await glossSentences([{ text: S, tr: 'Her sabah işe bisikletle giderim.' }, { text: '[muziek]' }], 'nl', 'tr', { chat, model: 'm' });
    expect(g.w[0][3]).toBe('her');
    expect(none).toBeNull();
    expect(JSON.parse(sent.messages[1].content)['1'].words['3']).toBe('fiets');
    expect(sent.format.properties['1'].properties.w.required).toHaveLength(7);
  });
  it('finds the sentence of a subtitle line in a stored video gloss', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'gl-'));
    try {
      const store = glossStore(diskCache(dir));
      const g = cleanGloss(answer, sentenceWords(S, 'nl'), S, 'nl');
      await store.save('abcdefghijk', 'nl', 'tr', { units: ['Hallo.', S], g: [null, g] });
      expect((await store.find('abcdefghijk', 'nl', 'tr', 'fiets ik naar', 'fiets'))?.unit).toBe(S);
      expect(await store.find('abcdefghijk', 'nl', 'tr', 'Iets heel anders', 'fiets')).toBeNull();
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});

describe('/api/define with glosses', () => {
  it('answers from a stored video gloss without a model, the dictionary meanings after it', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'gl-'));
    try {
      const g = cleanGloss(answer, sentenceWords(S, 'nl'), S, 'nl');
      await glossStore(diskCache(dir)).save('abcdefghijk', 'nl', 'tr', { units: [S], g: [g] });
      let calls = 0;
      const dict = { fiets: { lemma: 'fiets', pos: 'noun', tr: ['bisiklet'], en: ['bicycle'], article: 'de' },
        fietsen: { lemma: 'fietsen', pos: 'verb', tr: ['bisiklete binmek'], forms: ['fietste', 'gefietst'] } };
      const h = createDefineHandler({ llm: { baseUrl: 'http://x', model: 'm' }, glossDir: dir, chat: async () => { calls++; return { status: 500 }; },
        dictionary: (lang, form) => dict[form] ?? null, sources: { contains: async () => true } });
      const body = await new Promise((resolve) => {
        const req = Object.assign(require_stream(JSON.stringify({ word: 'fiets', lang: 'nl', to: 'tr', ref: { v: 'abcdefghijk' }, ctx: 'Elke ochtend fiets ik' })), {});
        const res = { writeHead() {}, on() {}, end: resolve };
        h(req, res, '1', null);
      });
      const out = JSON.parse(body);
      expect(calls).toBe(0);
      expect(out).toMatchObject({ inContext: 'bisiklete binmek', lemma: 'fietsen', source: 'context', forms: ['fietste', 'gefietst'] });
      expect(out.senses.map((s) => s.meaning)).toEqual(['bisiklete binmek', 'bisiklet']);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
  it('gives the article of a noun from the dictionary', () => {
    const out = fromGloss({ meaning: 'sabah', lemma: 'ochtend', pos: 'noun' }, 'ochtend', 'tr', { lemma: 'ochtend', pos: 'noun', tr: ['sabah', 'öğle öncesi'], article: 'de' });
    expect(out.article).toBe('de');
    expect(out.senses.map((s) => s.meaning)).toEqual(['sabah', 'öğle öncesi']);
  });
});

import { Readable } from 'node:stream';
function require_stream(text) { return Readable.from([Buffer.from(text)]); }
