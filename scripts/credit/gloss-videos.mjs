// Sentence glosses for the library's videos (server/gloss.mjs), made with the large model while the credit lasts:
// every word's meaning in its sentence, word groups and a word-for-word translation, so word taps in these videos
// are right for the sentence and need no model afterwards.
//
//   node scripts/credit/gloss-videos.mjs [--budget 60] [--jobs 8] [--parallel 3] [--per-call 6] [--limit N] [--only nl|en] [--vid ID]
//
// Reads the finished Turkish video translations of the live cache (no YouTube calls: subtitles come from the cache
// only) and writes gl-<vid>-<lang>-tr.json next to them. Resumable; spending goes to scripts/credit/out/usage/glosses.
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLlm, TINKER_DEFAULT_URL } from '../../server/llm/index.mjs';
import { baseLang, diskCache, healed, toUnits } from '../../server/translate.mjs';
import { createYouTube } from '../../server/youtube.mjs';
import { parseSubtitles } from '../../server/gen/shared.mjs';
import { glossSentences, glossStore } from '../../server/gloss.mjs';
import { ledger } from './ledger.mjs';
import { DatabaseSync } from 'node:sqlite';

try { process.loadEnvFile(process.env.BALONCA_ENV_FILE ?? '/etc/balonca.env'); } catch {}
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const here = path.dirname(fileURLToPath(import.meta.url));
const API = process.env.BALONCA_API ?? path.join(here, '../../../balonca-api');
const BUDGET = Number(arg('budget', 60)), JOBS = Number(arg('jobs', 8)), PER_CALL = Number(arg('per-call', 6)), LIMIT = Number(arg('limit', 0));
const ONLY = arg('only', ''), VID = arg('vid', ''), PARALLEL = Number(arg('parallel', 3));
const MODEL = process.env.TINKER_MODEL || 'thinkingmachines/Inkling';
const TO = 'tr';
const book = ledger('glosses');
const llm = createLlm({
  provider: 'tinker', fallback: 'off', concurrency: JOBS, priceIn: 1.87, priceOut: 4.68,
  tinker: { url: process.env.TINKER_BASE_URL || TINKER_DEFAULT_URL, key: process.env.TINKER_API_KEY ?? '', model: MODEL },
  ollama: { model: 'unused', chat: null }, usageDir: book.dir,
});
const tdir = path.join(API, '.cache/translations');
const cache = diskCache(tdir);
const store = glossStore(cache);
const yt = createYouTube({ run: async () => { throw new Error('no network'); }, cacheDir: path.join(API, '.cache/yt') });
const chat = (body, opts) => llm.chat('', body, opts, 'glosses');

/** Finished direct Turkish translations in the cache: [{ vid, code, kind, lang, out }]. */
async function videos() {
  // Only the library's (curated) videos: users' own translations are not worked on.
  const db = new DatabaseSync(process.env.BALONCA_DB ?? path.join(API, 'data/balonca.db'), { readOnly: true });
  const inLibrary = new Set(db.prepare('SELECT vid FROM translated_videos').all().map((r) => r.vid));
  db.close();
  const seen = new Map();
  for (const f of await readdir(tdir)) {
    const m = /^yt-([A-Za-z0-9_-]{11})-[0-9a-f]+\.json$/.exec(f);
    if (!m || !inLibrary.has(m[1])) continue;
    const x = await cache.get(f.slice(0, -5)), meta = x?.meta;
    if (!meta || meta.to !== TO || meta.via || !Array.isArray(x.out) || x.out.length < meta.total) continue;
    const lang = baseLang(meta.code);
    if (lang === TO || (ONLY && lang !== ONLY) || (VID && m[1] !== VID)) continue;
    const better = meta.model === MODEL;
    if (!seen.has(m[1]) || better) seen.set(m[1], { vid: m[1], code: meta.code, kind: meta.kind, lang, out: x.out });
  }
  // Dutch first (most learners), then English.
  return [...seen.values()].sort((a, b) => (a.lang === 'nl' ? 0 : 1) - (b.lang === 'nl' ? 0 : 1));
}

async function glossVideo(v) {
  const sub = await yt.sub(v.vid, v.code, v.kind).catch(() => null);
  if (!sub) return 'no-subs';
  let cues = [];
  try { cues = parseSubtitles(sub.text).cues; } catch {}
  const units = toUnits(cues);
  const tr = healed(v.out, units);
  if (!units.length) return 'no-units';
  const old = await store.load(v.vid, v.lang, TO);
  const g = old?.units?.length === units.length && old.units.every((u, i) => u === units[i].text) ? old.g : units.map(() => null);
  if (old && g === old.g && g.every((x, i) => x || !/\p{L}/u.test(units[i].text.replace(/\[[^\]]*\]/g, '')))) return 'already done';
  const todo = units.map((u, i) => i).filter((i) => !g[i] && /\p{L}/u.test(units[i].text.replace(/\[[^\]]*\]/g, '')));
  const chunks = [];
  for (let i = 0; i < todo.length; i += PER_CALL) chunks.push(todo.slice(i, i + PER_CALL));
  let next = 0, failed = 0;
  const worker = async () => {
    while (next < chunks.length) {
      if ((await book.spent()) >= BUDGET) return;
      const part = chunks[next++];
      const items = part.map((i) => ({ text: units[i].text, tr: tr[i] }));
      try {
        const r = await glossSentences(items, v.lang, TO, { chat, model: MODEL });
        r.forEach((x, k) => { if (x) g[part[k]] = x; else failed++; });
      } catch (e) {
        // A broken batch: once more one by one.
        for (const [k, i] of part.entries()) {
          try { const [x] = await glossSentences([items[k]], v.lang, TO, { chat, model: MODEL }); if (x) g[i] = x; else failed++; }
          catch { failed++; }
        }
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(JOBS, chunks.length) }, worker));
  await store.save(v.vid, v.lang, TO, { units: units.map((u) => u.text), g, model: MODEL, at: Date.now() });
  return `${g.filter(Boolean).length}/${units.length} glossed, ${failed} failed`;
}

async function main() {
  if (!process.env.TINKER_API_KEY) throw new Error('TINKER_API_KEY not set');
  let list = await videos();
  if (LIMIT) list = list.slice(0, LIMIT);
  console.log(`${list.length} videos (${list.filter((v) => v.lang === 'nl').length} Dutch)`);
  let next = 0;
  const lane = async () => {
    while (next < list.length) {
      if ((await book.spent()) >= BUDGET) { console.log(`budget ${BUDGET} $ reached`); return; }
      const n = next++, v = list[n], t = Date.now();
      const r = await glossVideo(v).catch((e) => `error ${e.message}`);
      console.log(`${new Date().toISOString().slice(0, 16)} ${n + 1}/${list.length} ${v.vid} ${v.lang}: ${r} (${((Date.now() - t) / 1000).toFixed(0)} s, ${(await book.spent()).toFixed(2)} $)`);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, lane));
  console.log(`done, ${(await book.spent()).toFixed(2)} $`);
}
main().catch((e) => { console.error(e); process.exit(1); });
