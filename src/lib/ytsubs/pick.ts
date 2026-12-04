import type { RemoteTrack } from './filter';

/** "nl-orig" / "pt-BR" -> "nl" / "pt": the code word bags and our language list use. */
export const baseLang = (code: string) => code.replace(/-orig$/i, '').split('-')[0].toLowerCase();

/**
 * The subtitle language to prefer when a video does not say which language is spoken (no "-orig" auto-caption).
 * Change it here; the server allows YouTube's machine translation only into this language (youtube.mjs, YT_LIMITS).
 */
export const PREFERRED_LANG = 'en';

export type SourceReason = 'spoken-manual' | 'spoken-auto' | 'preferred-manual' | 'preferred-auto' | 'preferred-translated' | 'first';
export interface SourceChoice { track: RemoteTrack; reason: SourceReason }

/**
 * The subtitles to learn from, best first. The spoken language (YouTube's "-orig" auto-caption tells us which one
 * it is) comes first, a hand-made track in it before the automatic one; then nothing else is offered. Without
 * it: a hand-made PREFERRED_LANG track, an automatic one, YouTube's machine translation into it, and last the
 * first hand-made track of the list. Later choices are fallbacks when an earlier one cannot be fetched.
 */
export function sourceChoices(tracks: RemoteTrack[], preferred = PREFERRED_LANG): SourceChoice[] {
  const orig = tracks.find((t) => t.kind === 'auto');
  if (orig) {
    const spoken = baseLang(orig.code);
    const manual = tracks.find((t) => t.kind === 'manual' && baseLang(t.code) === spoken);
    return [manual ? { track: manual, reason: 'spoken-manual' } : { track: orig, reason: 'spoken-auto' }];
  }
  const out: SourceChoice[] = [];
  const add = (track: RemoteTrack | undefined, reason: SourceReason) => {
    if (track && !out.some((c) => c.track === track)) out.push({ track, reason });
  };
  add(tracks.find((t) => t.kind === 'manual' && baseLang(t.code) === preferred), 'preferred-manual');
  add(tracks.find((t) => t.kind === 'auto' && baseLang(t.code) === preferred), 'preferred-auto');
  add(tracks.find((t) => t.kind === 'auto-translated' && baseLang(t.code) === preferred), 'preferred-translated');
  add(tracks.find((t) => t.kind === 'manual'), 'first');
  return out;
}

/** The best subtitle to learn from (the first of sourceChoices), or null. */
export const pickSource = (tracks: RemoteTrack[]): RemoteTrack | null => sourceChoices(tracks)[0]?.track ?? null;

/** For the log: which subtitle was taken and why. */
export const describeChoice = (c: SourceChoice) =>
  `${c.track.code} (${c.track.kind === 'manual' ? 'elle' : c.track.kind === 'auto' ? 'otomatik' : 'YouTube çevirisi'}; ${c.reason})`;

/** A hand-made YouTube subtitle in `lang`, which beats a machine translation. */
export const pickManual = (tracks: RemoteTrack[], lang: string) =>
  tracks.find((t) => t.kind === 'manual' && baseLang(t.code) === lang) ?? null;
