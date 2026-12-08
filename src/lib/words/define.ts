import type { WordMeaning } from '../types';

const BASE = (import.meta.env.VITE_SUBS_API as string | undefined) ?? '/api';
export const DEFINE_ENABLED = BASE !== 'off';

export type DefineErrorCode = 'unavailable' | 'rate-limit' | 'network' | 'failed' | 'cancelled';
export class DefineError extends Error {
  constructor(public readonly code: DefineErrorCode) { super(code); this.name = 'DefineError'; }
}

/** Where the word was seen: the server only uses the sentence when it finds it there (phase 2). */
export type DefineRef = { v: string } | { libraryId: string } | { wordId: string };

/**
 * Meaning of a word, explained in `to`, from Balonca's server (dictionary + model). `ctx` is the sentence on
 * screen; `flush` syncs once when the server does not know a just-saved word yet.
 */
export async function defineWord(opts: {
  word: string; lang: string; to: string; ctx: string; ref: DefineRef; signal?: AbortSignal; fetchImpl?: typeof fetch; flush?: () => Promise<void>;
  fast?: boolean; // only what the server knows at once (no model): null when it has nothing yet
}): Promise<WordMeaning | null> {
  const doFetch = opts.fetchImpl ?? fetch.bind(globalThis);
  const ask = async () => {
    try {
      return await doFetch(`${BASE}/define`, {
        method: 'POST', signal: opts.signal, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ word: opts.word, lang: opts.lang, to: opts.to, ctx: opts.ctx, ref: opts.ref, ...(opts.fast ? { fast: true } : {}) }),
      });
    } catch {
      throw new DefineError(opts.signal?.aborted ? 'cancelled' : 'network');
    }
  };
  let res = await ask();
  if (res.status === 404 && opts.flush) { await opts.flush().catch(() => {}); res = await ask(); }
  const body = (await res.json().catch(() => null)) as (Partial<WordMeaning> & { error?: string; pending?: boolean }) | null;
  if (res.ok && body?.pending) return null;
  if (!res.ok || !body) {
    const e = body?.error;
    throw new DefineError(e === 'rate-limit' ? 'rate-limit' : e?.startsWith('llm-unreachable') || e === 'llm-model-missing' || !body ? 'unavailable' : 'failed');
  }
  if (!Array.isArray(body.senses) || typeof body.inContext !== 'string') throw new DefineError('failed');
  const str = (x: unknown, n: number) => (typeof x === 'string' && x ? x.slice(0, n) : undefined);
  const g = body.group;
  return {
    lemma: body.lemma ?? opts.word, inContext: body.inContext, senses: body.senses,
    source: body.source === 'ai' ? 'ai' : body.source === 'context' ? 'context' : 'dictionary', ctx: opts.ctx || undefined,
    ...(body.temporary ? { temporary: true } : {}), ...(body.quick ? { quick: true } : {}),
    ...(str(body.article, 8) ? { article: str(body.article, 8) } : {}),
    ...(Array.isArray(body.forms) ? { forms: body.forms.filter((f) => typeof f === 'string').slice(0, 4) } : {}),
    ...(g && typeof g.l === 'string' && typeof g.m === 'string' && Array.isArray(g.words) ? { group: { l: g.l, m: g.m, words: g.words.filter((x) => typeof x === 'string') } } : {}),
    ...(str(body.lit, 400) ? { lit: str(body.lit, 400) } : {}),
    at: Date.now(),
  };
}

const POS = ['noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition', 'conjunction', 'interjection', 'numeral', 'article', 'determiner', 'particle', 'proper noun', 'phrase'] as const;
/** i18n key for an English part-of-speech label, or null for one we do not translate. */
export const posKey = (pos: string) => {
  const p = pos.toLowerCase().trim();
  return (POS as readonly string[]).includes(p) ? (`pos.${p.replace(' ', '-')}` as const) : null;
};

/**
 * Meanings saved before sentence glosses (December 2026) may carry words of another sentence ("Charlie adında olmak")
 * or the wrong part of speech: they are looked up again once, unless the learner wrote them.
 */
export const MEANINGS_FIXED_AT = Date.UTC(2026, 11, 8, 20);
export const staleMeaning = (m: WordMeaning) => !m.edited && (m.at ?? 0) < MEANINGS_FIXED_AT;
