// Pre-translation (plan, phase 3b): videos of channels for learners of Dutch and English are translated into Turkish
// with the large model now, into the live site's shared translation cache, so they open at once (and in the large
// model's quality, see TRANSLATE_REUSE_MODELS) after the credit is gone.
//
//   node scripts/credit/pretranslate.mjs [--budget 45] [--per-channel 60] [--max-min 25] [--to tr] [--channels file]
//
// Gentle with YouTube (the live site shares this server's address): its own small call budget, background
// priority, and it stops for good at the first refusal. Resumable: finished videos are skipped. Spending goes
// to its own ledger (scripts/credit/out/usage/pretranslate).
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLlm, TINKER_DEFAULT_URL } from '../../server/llm/index.mjs';
import { chatStream, createTranslateHandler, baseLang } from '../../server/translate.mjs';
import { createYouTube } from '../../server/youtube.mjs';
import { createSources } from '../../server/sources.mjs';
import { runYtDlp } from '../../server/lib.mjs';
import { ledger } from './ledger.mjs';
import { openDb } from '../../server/db.mjs';

try { process.loadEnvFile(process.env.BALONCA_ENV_FILE ?? '/etc/balonca.env'); } catch {}
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const here = path.dirname(fileURLToPath(import.meta.url));
const API = path.join(here, '../../../balonca-api');
const BUDGET = Number(arg('budget', 45)), PER_CHANNEL = Number(arg('per-channel', 60)), MAX_SEC = Number(arg('max-min', 25)) * 60;
const TO = arg('to', 'tr');
const CHANNELS = arg('channels', path.join(here, 'channels.txt'));
const DONE_FILE = path.join(here, 'out/pretranslate-done.json');
const MODEL = process.env.TINKER_MODEL || 'thinkingmachines/Inkling';
const book = ledger('pretranslate');

const bin = process.env.YTDLP_BIN || path.join(process.env.HOME, '.local/bin/yt-dlp');
const run = (args, opts) => runYtDlp(args[0] === '--version' ? args : ['--js-runtimes', `node:${process.execPath}`, ...args], { ...opts, bin });
const yt = createYouTube({ run, cacheDir: path.join(API, '.cache/yt'),
  limits: { perMin: 2, perHour: 40, perDay: 350, newVideosPerDay: 1e6, backgroundPerHour: 20, gapMs: [4000, 9000] } });
const sources = createSources({ yt, db: null });
const llm = createLlm({
  provider: 'tinker', fallback: 'off', concurrency: 8, priceIn: 1.87, priceOut: 4.68,
  tinker: { url: process.env.TINKER_BASE_URL || TINKER_DEFAULT_URL, key: process.env.TINKER_API_KEY ?? '', model: MODEL },
  ollama: { model: 'unused', chat: chatStream }, usageDir: book.dir,
});
const db = openDb(process.env.BALONCA_DB ?? path.join(API, 'data/balonca.db'));
// Finished videos go into the library (Kütüphane), as on the live site.
const onFinished = async ({ v, code, to }) => {
  const { title, channel, duration } = await yt.cachedInfo(v);
  db.putTranslatedVideo({ vid: v, lang: to, sourceLang: baseLang(code), title, channel, duration, at: Date.now() });
};
const translate = createTranslateHandler({ onFinished, model: MODEL, cacheDir: path.join(API, '.cache/translations'), sources, pivot: 'off',
  chat: (url, body, opts) => llm.chat(url, body, opts), jobsPerHour: 1e6, jobs: 2, parallel: 4 });

// The handler speaks HTTP (streamed NDJSON): a private server on a random local port.
const srv = http.createServer((req, res) => translate(req, res, 'pretranslate', null).catch((e) => {
  if (!res.headersSent) res.writeHead(e?.status ?? 500, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ error: e?.code ?? 'failed' }));
}));
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
async function translateVideo(v, code, kind) {
  const r = await fetch(`http://127.0.0.1:${srv.address().port}/`, { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ v, code, kind, to: TO }) });
  const text = await r.text();
  if (!r.ok) throw new Error(JSON.parse(text || '{}').error ?? `http ${r.status}`);
  const events = text.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const err = events.find((e) => e.type === 'error');
  if (err) throw new Error(err.error);
  return events.find((e) => e.type === 'meta')?.total ?? 0;
}

/** The newest videos of a channel (one YouTube call): [{ id, title, duration }]. */
async function channelVideos(handle) {
  const url = handle.startsWith('http') ? handle : `https://www.youtube.com/${handle}/videos`;
  const { stdout } = await run(['--flat-playlist', '--dump-single-json', '--playlist-end', String(PER_CHANNEL * 2), '--no-warnings', url], { timeoutMs: 120_000 });
  return (JSON.parse(stdout).entries ?? []).filter((e) => e?.id && /^[A-Za-z0-9_-]{11}$/.test(e.id))
    .map((e) => ({ id: e.id, title: e.title ?? '', duration: e.duration ?? 0 }));
}

const done = JSON.parse(await readFile(DONE_FILE, 'utf8').catch(() => '{}')); // id -> 'ok' | reason
const save = () => writeFile(DONE_FILE, JSON.stringify(done));
const blocked = (e) => ['yt-blocked', 'yt-rate-limit', 'bot-check'].includes(e?.code ?? e?.message);
const lines = (await readFile(CHANNELS, 'utf8')).split('\n').map((l) => l.replace(/#.*/, '').trim()).filter(Boolean);
const stats = { ok: 0, skipped: 0, failed: 0 };
const log = (...a) => console.log(new Date().toISOString().slice(0, 16), ...a);

outer: for (const line of lines) {
  const [handle, want] = line.split(/\s+/); // want: the spoken language expected (nl | en)
  let vids;
  try { vids = await channelVideos(handle); } catch (e) { log(`channel ${handle}: ${e.message?.split('\n')[0]}`); if (blocked(e)) break; continue; }
  vids = vids.filter((x) => !x.duration || (x.duration >= 60 && x.duration <= MAX_SEC)).slice(0, PER_CHANNEL);
  log(`channel ${handle}: ${vids.length} videos`);
  for (let i = 0; i < vids.length; i++) {
    const x = vids[i];
    if ((await book.spent()) >= BUDGET) { log(`budget ${BUDGET} $ reached`); break outer; }
    if (done[x.id]) continue;
    try {
      if ((await translate.available(x.id)).some((a) => a.to === TO)) { done[x.id] = 'ready'; stats.skipped++; continue; }
      const { tracks } = await yt.list(x.id, 'pretranslate', { priority: 'background' });
      const orig = tracks.find((t) => t.kind === 'auto');
      const src = orig ? tracks.find((t) => t.kind === 'manual' && baseLang(t.code) === baseLang(orig.code)) ?? orig : tracks.find((t) => t.kind === 'manual');
      if (!src || (want && baseLang(src.code) !== want) || baseLang(src.code) === TO) { done[x.id] = `source ${src?.code ?? 'none'}`; stats.skipped++; continue; }
      const n = await translateVideo(x.id, src.code, src.kind === 'manual' ? 'manual' : 'auto');
      done[x.id] = 'ok'; stats.ok++;
      log(`ok ${x.id} ${src.code} ${n} sentences, ${(await book.spent()).toFixed(2)} $ — ${x.title.slice(0, 60)}`);
    } catch (e) {
      if (blocked(e)) { log(`YouTube refused (${e.code ?? e.message}): stopping`); break outer; }
      if (e?.code === 'yt-busy') { await new Promise((r) => setTimeout(r, 180_000)); i--; continue; } // this hour's share is used: wait
      done[x.id] = `error ${e?.code ?? e?.message}`; stats.failed++;
      log(`failed ${x.id}: ${e?.code ?? e?.message}`);
    } finally { await save(); }
  }
}
log('pretranslate:', stats, `spent ${(await book.spent()).toFixed(2)} $`);
srv.close();
process.exit(0);
