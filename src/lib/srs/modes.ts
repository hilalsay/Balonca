import type { SavedWord } from '../types';

/**
 * How a card asks. 'word': the word, recall its meaning. 'meaning': the meaning, recall the word (reverse).
 * 'cloze': the sentence with the word left out. 'listen': hear the word, write it (only with a voice for the language). A new word is always asked the easy way first; once it has been
 * answered right twice the three take turns (the same card the same way within a day, so a session is stable).
 */
export type CardMode = 'word' | 'meaning' | 'cloze' | 'listen';

export function cardMode(w: Pick<SavedWord, 'reps' | 'id' | 'ctx' | 'w'>, hasMeaning: boolean, day = Math.floor(Date.now() / 86_400_000), canHear = false): CardMode {
  if (w.reps < 2) return 'word';
  let h = day;
  for (const ch of w.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const modes: CardMode[] = ['word'];
  if (hasMeaning) modes.push('meaning');
  // A sentence with more in it than the word itself.
  if (w.ctx && w.ctx.trim().split(/\s+/).length >= 4) modes.push('cloze');
  if (canHear && w.reps >= 3) modes.push('listen');
  return modes[h % modes.length];
}
