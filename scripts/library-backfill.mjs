// Fills the library (translated_videos) from the translation cache: every finished, shared video translation,
// dated by its file. Safe to run again (a row is only updated, never doubled; the newer date wins).
//
//   node scripts/library-backfill.mjs [--api ../balonca-api]
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../server/db.mjs';
import { baseLang } from '../server/translate.mjs';
import { createYouTube } from '../server/youtube.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const API = arg('api', path.join(path.dirname(fileURLToPath(import.meta.url)), '../../balonca-api'));
const trDir = path.join(API, '.cache/translations');
const db = openDb(process.env.BALONCA_DB ?? path.join(API, 'data/balonca.db'));
// Only what is saved is read: no YouTube call is ever made (run refuses).
const yt = createYouTube({ run: async () => { throw new Error('no calls'); }, cacheDir: path.join(API, '.cache/yt') });

let n = 0;
for (const f of await readdir(trDir)) {
  if (!/^yt-[A-Za-z0-9_-]{11}-[0-9a-f]+\.json$/.test(f)) continue; // a user's own retry ends in -u<id>
  const file = path.join(trDir, f);
  const x = JSON.parse(await readFile(file, 'utf8').catch(() => 'null'));
  const m = x?.meta;
  if (!m?.to || !Array.isArray(x.out) || x.out.length < m.total) continue;
  const vid = f.slice(3, 14);
  const { title, channel, duration } = await yt.cachedInfo(vid);
  db.putTranslatedVideo({ vid, lang: m.to, sourceLang: baseLang(m.code ?? ''), title, channel, duration, at: Math.round((await stat(file)).mtimeMs) });
  n++;
}
console.log(`library: ${n} translations, ${db.translatedVideos({ limit: 100000 }).items.length} videos`);
