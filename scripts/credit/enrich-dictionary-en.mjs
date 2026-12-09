// The English twin of enrich-dictionary.mjs: free, from the Wiktionary extract (no model, no credit).
//   forms: a verb's past tense and past participle (go -> went, gone)
//   alt:   other readings of a form with their Turkish meanings from Wiktionary's translation tables
//          ("places" is a verb in the dictionary, and also the plural of the noun "place" = yer), so that without
//          Tinker the word card can still offer the reading the sentence uses.
//
//   node scripts/credit/enrich-dictionary-en.mjs [--dry]          (BALONCA_DB=<copy> to try it on a copy first)
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from '../../server/db.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const DRY = process.argv.includes('--dry');
const POS = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb' };
const has = (tags, want) => Array.isArray(tags) && want.every((t) => tags.includes(t));
const OLD = ['obsolete', 'archaic', 'dialectal', 'rare', 'nonstandard', 'poetic', 'alternative', 'misspelling', 'pronunciation-spelling', 'Scotland', 'UK-dialectal'];
const current = (tags) => !(tags ?? []).some((t) => OLD.includes(t));
const single = (w) => typeof w === 'string' && w.length > 0 && !/[\s,;()]/.test(w);

const forms = new Map(); // verb lemma -> [past, participle]
const alts = new Map(); // form -> Map("lemma|pos" -> true)
const firstVerb = new Set();
const trs = new Map(); // "word|pos" -> { tr: [..], en: [..] }
const rl = createInterface({ input: createReadStream(path.join(here, 'out/kaikki/English.jsonl')), crlfDelay: Infinity });
let lines = 0;
for await (const line of rl) {
  if (++lines % 500_000 === 0) console.log(`${lines} lines`);
  let d;
  try { d = JSON.parse(line); } catch { continue; }
  const w = d.word, pos = POS[d.pos];
  if (d.lang_code !== 'en' || !single(w) || !pos) continue;
  const key = `${w}|${pos}`;
  // only the word's first verb entry (the common one): modal "can" has no forms, "to can" (preserve) has "canned"
  if (pos === 'verb' && !firstVerb.has(w) && (firstVerb.add(w), Array.isArray(d.forms))) {
    const past = d.forms.find((f) => has(f.tags, ['past']) && !has(f.tags, ['participle']) && current(f.tags))?.form;
    const part = d.forms.find((f) => has(f.tags, ['participle', 'past']) && current(f.tags))?.form;
    if (single(past) && single(part)) forms.set(w, [past, part]);
  }
  const tr = [...(d.translations ?? []), ...(d.senses ?? []).flatMap((s) => s.translations ?? [])]
    .filter((t) => t?.lang_code === 'tr' && typeof t.word === 'string' && t.word.length < 30).map((t) => t.word.trim());
  if (tr.length && !trs.has(key)) {
    const gloss = (d.senses ?? []).map((s) => s.glosses?.[0]).filter((g) => typeof g === 'string' && g.length < 60);
    trs.set(key, { tr: [...new Set(tr)].slice(0, 3), en: gloss.slice(0, 2) });
  }
  for (const s of d.senses ?? []) {
    if (!current(s.tags) || !current(d.tags)) continue;
    for (const f of s.form_of ?? []) {
      const lemma = f?.word;
      if (!single(lemma) || lemma === w) continue;
      const k = w.toLowerCase();
      if (!alts.has(k)) alts.set(k, new Map());
      alts.get(k).set(`${lemma}|${pos}`, true);
    }
  }
}
console.log(`verbs with forms: ${forms.size}, forms of other words: ${alts.size}, words with Turkish: ${trs.size}`);

const db = openDb(process.env.BALONCA_DB ?? path.join(here, '../../../balonca-api/data/balonca.db'));
const rows = db.raw.prepare("SELECT form, lemma, data FROM dictionary WHERE lang = 'en' AND form NOT LIKE '% %'").all();
const put = db.raw.prepare("UPDATE dictionary SET data = ? WHERE lang = 'en' AND form = ?");
const getTr = db.raw.prepare("SELECT data FROM dictionary WHERE lang = 'en' AND form = ?");
const lemmaTr = (l) => { try { const d = JSON.parse(getTr.get(l)?.data ?? '{}'); return Array.isArray(d.tr) ? d.tr : []; } catch { return []; } };
let withForms = 0, withAlt = 0, changed = 0;
db.raw.exec('BEGIN');
for (const r of rows) {
  let e;
  try { e = JSON.parse(r.data); } catch { continue; }
  if (e.skip) continue;
  const before = JSON.stringify(e);
  const lemma = e.lemma || r.form;
  if (e.pos === 'verb' && forms.has(lemma)) { e.forms = forms.get(lemma); withForms++; }
  // the form's other readings: what it is a form of, and the form as a word of its own
  const cands = new Set(alts.get(r.form)?.keys() ?? []);
  for (const p of Object.values(POS)) if (trs.has(`${r.form}|${p}`)) cands.add(`${r.form}|${p}`);
  const alt = [];
  for (const c of cands) {
    const [l, p] = c.split('|');
    if (p === e.pos) continue; // only another part of speech: the entry already has this one's meanings
    if (alt.some((a) => a.pos === p)) continue;
    const t = trs.get(c);
    if (!t) continue;
    // Wiktionary lists translations by sense, not by use: the ones the dictionary's own entry for the word also
    // has come first ("place": yer before meydan)
    const own = new Set(lemmaTr(l));
    const tr = [...t.tr].sort((a, b) => Number(own.has(b)) - Number(own.has(a)));
    alt.push({ lemma: l, pos: p, tr: tr.slice(0, 2), ...(t.en.length ? { en: t.en.slice(0, 1) } : {}), ...(p === 'verb' && forms.has(l) ? { forms: forms.get(l) } : {}) });
  }
  // nouns and verbs first: those are the mix-ups learners meet ("places", "watches", "can")
  alt.sort((a, b) => ['noun', 'verb', 'adjective', 'adverb'].indexOf(a.pos) - ['noun', 'verb', 'adjective', 'adverb'].indexOf(b.pos));
  if (alt.length) { e.alt = alt.slice(0, 2); withAlt++; } else delete e.alt;
  if (JSON.stringify(e) !== before) {
    changed++;
    if (!DRY) put.run(JSON.stringify(e), r.form);
    else if (['places', 'watches', 'can', 'light', 'went', 'called', 'left', 'saw', 'book', 'run'].includes(r.form)) console.log(r.form, e.pos, JSON.stringify({ forms: e.forms, alt: e.alt }));
  }
}
db.raw.exec(DRY ? 'ROLLBACK' : 'COMMIT');
console.log(`${rows.length} entries: ${withForms} verbs got forms, ${withAlt} got other readings, ${changed} changed${DRY ? ' (dry run)' : ''}`);
