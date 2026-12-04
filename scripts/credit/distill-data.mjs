// Training data for the small local model (plan, phase 3b: distillation). Every finished video translation the
// large model made (shared translation cache) is cut into the same batches, with the same system prompt and JSON
// the server sends to the local model (translate.mjs, ollamaTranslator), so the small model learns exactly the
// task it will get. About 5 % of the videos (by id) are held out for the comparison.
//
//   node scripts/credit/distill-data.mjs [--out ../balonca-distill/data] [--model thinkingmachines/Inkling]
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { batches, baseLang, healed, languageName, systemPrompt, toUnits } from '../../server/translate.mjs';
import { parseSubtitles } from '../../server/gen/shared.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const here = path.dirname(fileURLToPath(import.meta.url));
const API = path.join(here, '../../../balonca-api');
const OUT = arg('out', path.join(here, '../../../balonca-distill/data'));
const MODEL = arg('model', 'thinkingmachines/Inkling');
const trDir = path.join(API, '.cache/translations'), ytDir = path.join(API, '.cache/yt');

const heldOut = (v) => createHash('sha256').update(v).digest()[0] < 13; // ≈ 5 %
const rows = { train: [], eval: [] };
const seen = new Set();
let videos = 0;
for (const f of (await readdir(trDir)).filter((f) => /^yt-[A-Za-z0-9_-]{11}-[0-9a-f]+\.json$/.test(f))) {
  const x = JSON.parse(await readFile(path.join(trDir, f), 'utf8').catch(() => 'null'));
  const m = x?.meta;
  if (!m || m.model !== MODEL || m.via !== '' || !Array.isArray(x.out) || x.out.length < m.total) continue;
  const v = f.slice(3, 14);
  let sub;
  try { sub = await readFile(path.join(ytDir, v.slice(0, 2), v, (await readdir(path.join(ytDir, v.slice(0, 2), v))).find((n) => n.startsWith(`sub.${m.kind}.${m.code}.`))), 'utf8'); } catch { continue; }
  const units = toUnits(parseSubtitles(sub).cues);
  const out = healed(x.out, units);
  if (units.length !== m.total || out.length < units.length) continue;
  const from = languageName(baseLang(m.code)), to = languageName(m.to);
  videos++;
  for (const b of batches(units)) {
    const texts = b.map((i) => units[i].text), first = b[0];
    const key = texts.join('\n');
    if (seen.has(key)) continue; // intros and outros repeat from video to video
    seen.add(key);
    const context = units.slice(Math.max(0, first - 3), first).map((u) => u.text);
    rows[heldOut(v) ? 'eval' : 'train'].push({
      v, from: baseLang(m.code), to: m.to,
      messages: [
        { role: 'system', content: systemPrompt(from, to) },
        { role: 'user', content: JSON.stringify({ context, translate: Object.fromEntries(texts.map((t, i) => [String(i + 1), t])) }) },
        { role: 'assistant', content: JSON.stringify(Object.fromEntries(b.map((i, k) => [String(k + 1), out[i]]))) },
      ],
    });
  }
}
await mkdir(OUT, { recursive: true });
for (const [name, list] of Object.entries(rows)) await writeFile(path.join(OUT, `${name}.jsonl`), list.map((r) => JSON.stringify(r)).join('\n') + '\n');
const by = (list) => Object.entries(list.reduce((a, r) => ((a[`${r.from}>${r.to}`] = (a[`${r.from}>${r.to}`] ?? 0) + 1), a), {}));
console.log(`videos ${videos}; train ${rows.train.length} batches ${JSON.stringify(by(rows.train))}; eval ${rows.eval.length}`);
