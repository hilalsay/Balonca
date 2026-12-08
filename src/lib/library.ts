import { BASE } from './account.svelte';

/** A video the server has translated (the library, /api/kutuphane). */
export interface LibraryVideo { vid: string; title: string | null; channel: string | null; at: number; langs: string[]; sourceLang: string | null; duration?: number; level?: string | null; words?: string }
export interface LibraryFilter { lang?: string; level?: string; len?: '' | 'short' | 'mid' | 'long'; words?: '1' | '' }
export interface LibraryPage { items: LibraryVideo[]; more: boolean }

export class LibraryError extends Error {}

/** One page of the library, newest first, filtered by words of the title or channel. */
export async function fetchLibrary(query: string, offset: number, signal?: AbortSignal, filter: LibraryFilter = {}): Promise<LibraryPage> {
  const q = new URLSearchParams({ q: query.trim().slice(0, 100), offset: String(offset) });
  for (const [k, v] of Object.entries(filter)) if (v) q.set(k, v);
  let r: Response;
  try { r = await fetch(`${BASE}/kutuphane?${q}`, { headers: { accept: 'application/json' }, signal }); }
  catch { throw new LibraryError(signal?.aborted ? 'cancelled' : 'network'); }
  if (!r.ok) throw new LibraryError(r.status === 429 ? 'rate-limit' : 'failed');
  const j = (await r.json().catch(() => null)) as LibraryPage | null;
  if (!j || !Array.isArray(j.items)) throw new LibraryError('failed');
  return j;
}

/** YouTube's small picture of a video (16:9, 320×180). */
export const thumbUrl = (vid: string) => `https://i.ytimg.com/vi/${encodeURIComponent(vid)}/mqdefault.jpg`;
export const youtubeUrl = (vid: string) => `https://www.youtube.com/watch?v=${encodeURIComponent(vid)}`;

/** "8 dk" / "1 sa 5 dk" from seconds. */
export const fmtLength = (sec: number, locale: string) => {
  const m = Math.max(1, Math.round(sec / 60)), h = Math.floor(m / 60);
  const [hh, mm] = locale === 'tr' ? ['sa', 'dk'] : ['h', 'min'];
  return h ? `${h} ${hh} ${m % 60} ${mm}` : `${m} ${mm}`;
};
