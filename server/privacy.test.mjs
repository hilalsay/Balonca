import { describe, expect, it } from 'vitest';
import http from 'node:http';
import { mkdtemp, readdir, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openDb } from './db.mjs';
import { createAuth } from './auth.mjs';
import { createSync, cleanLibrary } from './sync.mjs';
import { createHandler } from './lib.mjs';
import { createAdmin } from './admin.mjs';
import { cleanUp, fileOwner, forgetUserFiles } from './cleanup.mjs';
import { NOTICE_VERSION } from './gen/shared.mjs';

const DAY = 86_400_000;
const PW = 'long enough pw';

async function server({ onDelete } = {}) {
  const db = openDb(':memory:');
  const auth = createAuth({ db, secure: false, onDelete });
  const srv = http.createServer(createHandler({ auth, sync: createSync({ db }), admin: createAdmin({ db, auth }), ratePerMinute: 1000, run: async () => ({ stdout: '{}' }) }));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = () => {
    let cookie = '';
    return async (p, body, method = body ? 'POST' : 'GET') => {
      const r = await fetch(base + p, { method, body: body ? JSON.stringify(body) : undefined, headers: { 'sec-fetch-site': 'same-origin', origin: base, 'user-agent': 'TestBrowser/1', ...(cookie ? { cookie } : {}) } });
      const set = r.headers.get('set-cookie');
      if (set) cookie = set.split(';')[0];
      return { status: r.status, body: await r.json().catch(() => null) };
    };
  };
  const signUp = async (email) => {
    const call = browser();
    const r = await call('/api/auth/register', { email, password: PW, invite: auth.createInvite(), notice: NOTICE_VERSION, lang: 'en' });
    expect(r.status).toBe(200);
    return { call, id: db.userByEmail(email).id };
  };
  return { db, auth, browser, signUp, close: () => srv.close() };
}

/** Every table with a user_id, and how many rows it holds for this user. */
const rowsOf = (db, id) => Object.fromEntries(db.raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()
  .filter(({ name }) => db.raw.prepare(`PRAGMA table_info(${name})`).all().some((c) => c.name === 'user_id'))
  .map(({ name }) => [name, db.raw.prepare(`SELECT COUNT(*) n FROM ${name} WHERE user_id = ?`).get(id).n]));

describe('the KVKK notice', () => {
  it('refuses an invited sign-up without the ticked box, and leaves the invite usable', async () => {
    const s = await server();
    const invite = s.auth.createInvite(), b = s.browser();
    for (const notice of [undefined, false, true, '0.1']) {
      const r = await b('/api/auth/register', { email: 'a@example.com', password: PW, invite, notice });
      expect([r.status, r.body]).toEqual([400, { error: 'notice-required' }]);
    }
    expect(s.db.userByEmail('a@example.com')).toBeNull();
    const ok = await b('/api/auth/register', { email: 'a@example.com', password: PW, invite, notice: NOTICE_VERSION, lang: 'en' });
    expect(ok.body.noticeSeen).toBe(true);
    expect(s.db.accountRecords(s.db.userByEmail('a@example.com').id).noticesRead).toEqual([{ version: NOTICE_VERSION, lang: 'en', at: expect.any(Number) }]);
    s.close();
  });

  it('is asked once of an account that has not seen it', async () => {
    const s = await server();
    const { hashPassword } = await import('./auth.mjs');
    const id = s.db.createUser({ email: 'old@example.com', passHash: await hashPassword(PW), now: 1 });
    const b = s.browser();
    expect((await b('/api/me/notice', { version: NOTICE_VERSION, lang: 'tr' })).status).toBe(401);
    expect((await b('/api/auth/login', { email: 'old@example.com', password: PW })).body.noticeSeen).toBe(false);
    expect((await b('/api/me/notice', { version: 'other', lang: 'tr' })).body).toEqual({ error: 'notice-version' });
    for (let i = 0; i < 2; i++) expect((await b('/api/me/notice', { version: NOTICE_VERSION, lang: 'tr' })).status).toBe(200);
    expect((await b('/api/me')).body.noticeSeen).toBe(true);
    expect(rowsOf(s.db, id).privacy_records).toBe(1);
    s.close();
  });
});

describe('download my data', () => {
  it('holds this user’s data only, without the password hash and session tokens', async () => {
    const s = await server();
    const a = await s.signUp('ayse@example.com'), b = await s.signUp('bora@example.com');
    const put = (who, w) => who.call('/api/sync', { words: [{ id: `nl:${w}`, lang: 'nl', updatedAt: Date.now(), data: { w } }],
      library: [{ id: 'doc1', kind: 'text', title: `Over ${w}`, body: `Mijn ${w}.`, updatedAt: Date.now() }] });
    await put(a, 'huis'); await put(b, 'geheim');
    await a.call('/api/events', { type: 'video_open' });
    expect((await s.browser()('/api/me/export')).status).toBe(401);
    const { status, body } = await a.call('/api/me/export');
    expect(status).toBe(200);
    expect(body.account).toMatchObject({ email: 'ayse@example.com', hasPassword: true });
    expect(body.sessions).toEqual([{ createdAt: expect.any(Number), expiresAt: expect.any(Number), browser: 'TestBrowser/1' }]);
    expect(body.usage.map((e) => e.type)).toEqual(['register', 'video_open']);
    expect(body.noticesRead).toHaveLength(1);
    expect(body.textsAndVideos[0].text).toBe('Mijn huis.');
    const text = JSON.stringify(body);
    expect(text).not.toMatch(/bora|geheim|scrypt\$/);
    for (const { token_hash } of s.db.raw.prepare('SELECT token_hash FROM sessions').all()) expect(text).not.toContain(token_hash);
    s.close();
  });
});

const own = (id) => [`lib-${id}-ab12.json`, `s2-${id}-ab12.json`, `u${id}-p2-ab12.json`, `u${id}-ab12.wav`, `yt-abc-_fghijk-0a1b2c-u${id}.json`];
const shared = ['yt-abc-_fghijk-0a1b2c.json', 'gl-abcdefg-u12-nl-tr.json', 'p2-ab12.json', 'ab12cd.wav', 's-ab12.json', 's2-0-ab12.json'];
async function folder(names) {
  const dir = await mkdtemp(path.join(tmpdir(), 'bal-priv-'));
  for (const f of names) await writeFile(path.join(dir, f), '{}');
  return dir;
}

describe('deleting an account', () => {
  it('leaves no row and no file of the user, and nothing of others is touched', async () => {
    const dir = await folder([...own(1), ...own(2), ...own(11), ...shared]);
    const s = await server({ onDelete: (id) => forgetUserFiles(id, [dir]) });
    const a = await s.signUp('weg@example.com'), b = await s.signUp('blijft@example.com');
    expect([a.id, b.id]).toEqual([1, 2]);
    for (const x of [a, b]) {
      await x.call('/api/sync', { words: [{ id: 'nl:huis', lang: 'nl', updatedAt: Date.now(), data: { w: 'huis' } }], known: [{ lang: 'nl', w: 'de', updatedAt: Date.now() }],
        settings: { data: { theme: 'dark' }, updatedAt: Date.now() }, library: [{ id: 'doc1', kind: 'text', body: 'Mijn huis.', updatedAt: Date.now() }] });
      await x.call('/api/events', { type: 'video_open' });
      s.auth.createReset(x.id);
    }
    s.db.event(b.id, 'admin_disable', Date.now(), { user: a.id });
    const before = rowsOf(s.db, b.id);
    expect(Object.entries(rowsOf(s.db, a.id)).filter(([t, n]) => !n && t !== 'llm_usage')).toEqual([]); // the test fills every table
    expect((await a.call('/api/me', { confirm: 'weg@example.com' }, 'DELETE')).status).toBe(200);
    expect(Object.values(rowsOf(s.db, a.id)).every((n) => n === 0)).toBe(true);
    expect(rowsOf(s.db, b.id)).toEqual({ ...before, events: before.events - 1 });
    expect(JSON.stringify(s.db.raw.prepare('SELECT * FROM invites').all())).not.toContain('weg@');
    expect((await readdir(dir)).sort()).toEqual([...own(2), ...own(11), ...shared].sort());
    s.close();
  });

  it('still deletes the account when a file cannot be deleted', async () => {
    const s = await server({ onDelete: async () => { throw new Error('2 cached files could not be deleted (EACCES)'); } });
    const a = await s.signUp('weg@example.com');
    expect((await a.call('/api/me', { confirm: 'weg@example.com' }, 'DELETE')).status).toBe(200);
    expect(s.db.userById(a.id)).toBeNull();
    s.close();
  });
});

describe('the daily cleanup', () => {
  it('knows whose file is whose', () => {
    for (const f of own(7)) expect([f, fileOwner(f)]).toEqual([f, 7]);
    for (const f of shared) expect([f, fileOwner(f)]).toEqual([f, 0]);
  });

  it('drops expired sessions, password links, old marks and their content', async () => {
    const db = openDb(':memory:'), now = Date.now();
    const u = db.createUser({ email: 'a@example.com', passHash: 'x', now });
    db.createSession('old', u, 1, now - 1, 'x'); db.createSession('live', u, 1, now + DAY, 'x');
    db.createReset('old', u, 1, now - 1); db.createReset('used', u, 1, now + DAY); db.useReset('used', now); db.createReset('live', u, 1, now + DAY);
    const word = (id, age, deleted) => db.putWord(u, { id, lang: 'nl', data: '{"w":"x"}', updatedAt: now - age * DAY, deleted });
    word('nl:a', 100, false); word('nl:b', 100, true); word('nl:c', 10, true);
    db.putLibrary(u, { id: 'd', kind: 'text', title: 'T', url: 'https://x', body: 'B', meta: '{}', createdAt: 1, updatedAt: now - DAY, deleted: true });
    db.putKnown(u, { lang: 'nl', w: 'de', updatedAt: now - 100 * DAY, deleted: true });
    await cleanUp({ db, now });
    const col = (sql) => db.raw.prepare(sql).all().map((r) => Object.values(r)[0]);
    expect(col('SELECT token_hash FROM sessions')).toEqual(['live']);
    expect(col('SELECT token_hash FROM resets')).toEqual(['live']);
    expect(col('SELECT id || data FROM words ORDER BY id')).toEqual(['nl:a{"w":"x"}', 'nl:c{}']);
    expect(col('SELECT COUNT(*) FROM known_words')).toEqual([0]);
    expect(db.raw.prepare('SELECT title, url, body, meta FROM library').get()).toEqual({ title: null, url: null, body: null, meta: null });
  });

  it('drops own files after 90 days and those of accounts that are gone', async () => {
    const db = openDb(':memory:');
    db.createUser({ email: 'a@example.com', passHash: 'x', now: 1 });
    const dir = await folder([...own(1), ...own(2), ...shared, 'lib-1-old.json', 'old.wav']);
    const old = new Date(Date.now() - 91 * DAY);
    for (const f of ['lib-1-old.json', 'old.wav', 'p2-ab12.json']) await utimes(path.join(dir, f), old, old);
    await cleanUp({ db, dirs: [dir], speechDir: dir });
    expect((await readdir(dir)).sort()).toEqual([...own(1), ...shared].sort());
  });

  it('keeps nothing but the mark of a deleted text, whatever the browser sends', () => {
    expect(cleanLibrary({ id: 'd', kind: 'youtube', vid: 'abcdefghijk', title: 'T', url: 'https://x', body: 'B', meta: { a: 1 }, updatedAt: 5, deleted: true }, 10))
      .toEqual({ id: 'd', kind: 'youtube', vid: null, url: null, body: null, meta: null, title: null, createdAt: 5, openedAt: null, updatedAt: 5, deleted: true });
  });
});
