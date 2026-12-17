// Keeping no more than the KVKK notice says (src/lib/legal): expired sessions and password links, the marks of
// deleted words and texts, and the cached files made for one user alone.
import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import { logError } from './redact.mjs';

const DAY = 86_400_000;
/** A deleted word or text leaves an empty mark, so other devices delete it too. */
export const TOMBSTONE_DAYS = 90;
/** Translations, meanings and speech made from a user's own texts are made again when they are older than this. */
export const OWN_FILE_DAYS = 90;

/**
 * Whose file this is: lib-<user>-… and s2-<user>-… (own texts), u<user>-… (meanings, grammar, speech) and
 * yt-<video>-<hash>-u<user>.json ("try a new translation"). 0: shared by everyone.
 */
export function fileOwner(name) {
  const m = /^(?:lib|s2)-(\d+)-/.exec(name) ?? /^u(\d+)-/.exec(name) ?? /^yt-[\w-]{11}-[0-9a-z]+-u(\d+)\.json/.exec(name);
  return m ? Number(m[1]) : 0;
}

/** Deletes the files in `dirs` that `test(name, file)` picks; returns how many, throws when some could not be deleted. */
async function removeFiles(dirs, test) {
  let removed = 0;
  const failed = [];
  for (const dir of dirs.filter(Boolean)) {
    let names;
    try { names = await readdir(dir); } catch (e) { if (e.code !== 'ENOENT') failed.push(e.code); continue; }
    for (const name of names) {
      const file = path.join(dir, name);
      try { if (await test(name, file)) { await unlink(file); removed++; } } catch (e) { if (e.code !== 'ENOENT') failed.push(e.code ?? 'error'); }
    }
  }
  if (failed.length) throw new Error(`${failed.length} cached files could not be deleted (${[...new Set(failed)].join(', ')})`);
  return removed;
}

/** Everything cached for one user alone (their account was deleted). */
export const forgetUserFiles = (id, dirs) => removeFiles(dirs, (name) => fileOwner(name) === id);

/** One round: the database, then the files. Never throws: a problem is written to the log, without any content. */
export async function cleanUp({ db, dirs = [], speechDir = '', now = Date.now() }) {
  try {
    db.deleteExpiredSessions(now);
    db.deleteOldResets(now);
    db.scrubDeleted();
    db.deleteTombstones(now - TOMBSTONE_DAYS * DAY);
  } catch (e) { logError(`cleanup: database: ${e.message}`); }
  const old = async (file) => now - (await stat(file)).mtimeMs > OWN_FILE_DAYS * DAY;
  try {
    // Also what was left behind for an account that is gone (a file that could not be deleted then).
    await removeFiles(dirs, async (name, file) => { const id = fileOwner(name); return id > 0 && (!db.userById(id) || await old(file)); });
    if (speechDir) await removeFiles([speechDir], async (name, file) => name.endsWith('.wav') && await old(file));
  } catch (e) { logError(`cleanup: ${e.message}`); }
}

/** At start and once a day. */
export function startCleanup(opts) {
  void cleanUp(opts);
  const timer = setInterval(() => void cleanUp({ ...opts, now: Date.now() }), DAY);
  timer.unref?.();
  return () => clearInterval(timer);
}
