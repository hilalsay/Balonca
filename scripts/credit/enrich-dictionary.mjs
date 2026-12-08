// Adds what the Wiktionary extract knows for free to the Dutch dictionary (no model, no credit):
//   forms: a verb's past tense and past participle (fietsen -> fietste, gefietst; brengen -> bracht, gebracht)
//   alt:   other words a form also belongs to (fiets: the noun "bicycle", and also "I cycle", a form of fietsen),
//          with their meanings from the lemma's own entry, so the dictionary alone no longer says "noun" for a verb.
//
//   node scripts/credit/enrich-dictionary.mjs [--dry]          (BALONCA_DB=<copy> to try it on a copy first)
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../../server/db.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const DRY = process.argv.includes('--dry');
const POS = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb', pron: 'pronoun', prep: 'preposition', conj: 'conjunction', num: 'numeral', intj: 'interjection', det: 'determiner', article: 'article' };
const same = (tags, want) => Array.isArray(tags) && tags.length === want.length && want.every((t) => tags.includes(t));

const forms = new Map(); // verb lemma -> [past, participle]
const alts = new Map(); // form -> Map(lemma -> pos)
const rl = createInterface({ input: createReadStream(path.join(here, 'out/kaikki/Dutch.jsonl')), crlfDelay: Infinity });
for await (const line of rl) {
  let d;
  try { d = JSON.parse(line); } catch { continue; }
  const w = d.word, pos = POS[d.pos];
  if (typeof w !== 'string' || w.includes(' ') || !pos) continue;
  if (pos === 'verb' && Array.isArray(d.forms) && !forms.has(w)) {
    const past = d.forms.find((f) => same(f.tags, ['past', 'singular', 'third-person']))?.form;
    const part = d.forms.find((f) => same(f.tags, ['participle', 'past']))?.form;
    if (past && part && !past.includes(' ') && !part.includes(' ')) forms.set(w, [past, part]);
  }
  for (const s of d.senses ?? []) {
    for (const f of s.form_of ?? []) {
      const lemma = f?.word;
      if (typeof lemma !== 'string' || lemma.includes(' ') || lemma === w) continue;
      const key = w.toLocaleLowerCase('nl');
      if (!alts.has(key)) alts.set(key, new Map());
      if (!alts.get(key).has(lemma)) alts.get(key).set(lemma, pos);
    }
  }
}
console.log(`verbs with forms: ${forms.size}, forms of other words: ${alts.size}`);

const db = openDb(process.env.BALONCA_DB ?? path.join(here, '../../../balonca-api/data/balonca.db'));
const rows = db.raw.prepare("SELECT form, lemma, data, source FROM dictionary WHERE lang = 'nl' AND form NOT LIKE '% %'").all();
const put = db.raw.prepare("UPDATE dictionary SET data = ? WHERE lang = 'nl' AND form = ?");
let withForms = 0, withAlt = 0, changed = 0;
db.raw.exec('BEGIN');
for (const r of rows) {
  let e;
  try { e = JSON.parse(r.data); } catch { continue; }
  if (e.skip) continue;
  const before = JSON.stringify(e);
  const lemma = e.lemma || r.form;
  if (e.pos === 'verb' && forms.has(lemma)) { e.forms = forms.get(lemma); withForms++; }
  const others = [...(alts.get(r.form)?.entries() ?? [])].filter(([l, p]) => l !== lemma || p !== e.pos).slice(0, 2);
  const alt = [];
  for (const [l, p] of others) {
    if (l === lemma && p === e.pos) continue;
    const row = db.raw.prepare("SELECT data FROM dictionary WHERE lang = 'nl' AND form = ?").get(l);
    let le = null;
    try { le = row ? JSON.parse(row.data) : null; } catch {}
    if (!le || le.skip || !Array.isArray(le.tr) || !le.tr.length) continue;
    // Only a different part of speech or a different word: "fiets" (noun) is also a form of the verb "fietsen".
    if (l === lemma && (le.pos ?? p) === e.pos) continue;
    alt.push({ lemma: l, pos: le.pos ?? p, tr: le.tr.slice(0, 2), ...(Array.isArray(le.en) ? { en: le.en.slice(0, 2) } : {}),
      ...(le.pos === 'verb' && forms.has(l) ? { forms: forms.get(l) } : {}) });
  }
  if (alt.length) { e.alt = alt; withAlt++; } else delete e.alt;
  if (JSON.stringify(e) !== before) {
    changed++;
    if (!DRY) put.run(JSON.stringify(e), r.form);
    else if (changed <= 8) console.log(r.form, JSON.stringify({ forms: e.forms, alt: e.alt }));
  }
}
db.raw.exec(DRY ? 'ROLLBACK' : 'COMMIT');
console.log(`${rows.length} entries: ${withForms} verbs got forms, ${withAlt} got other readings, ${changed} changed${DRY ? ' (dry run)' : ''}`);
