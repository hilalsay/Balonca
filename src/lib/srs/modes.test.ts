import { describe, expect, it } from 'vitest';
import { cardMode } from './modes';

describe('cardMode', () => {
  const w = { id: 'nl:fiets', w: 'fiets', reps: 0, ctx: 'Elke ochtend fiets ik naar mijn werk.' };
  it('asks a new word the easy way', () => expect(cardMode(w, true)).toBe('word'));
  it('takes turns between the three ways once a word is known a little', () => {
    const seen = new Set(Array.from({ length: 30 }, (_, d) => cardMode({ ...w, reps: 3 }, true, d)));
    expect(seen).toEqual(new Set(['word', 'meaning', 'cloze']));
  });
  it('adds listening once a word is well on its way, only with a voice', () => {
    const seen = new Set(Array.from({ length: 40 }, (_, d) => cardMode({ ...w, reps: 4 }, true, d, true)));
    expect(seen.has('listen')).toBe(true);
    expect(new Set(Array.from({ length: 40 }, (_, d) => cardMode({ ...w, reps: 4 }, true, d, false))).has('listen')).toBe(false);
  });
  it('never asks by meaning without one, nor a gap in a one-word sentence', () => {
    for (let d = 0; d < 20; d++) expect(cardMode({ ...w, reps: 3, ctx: 'fiets' }, false, d)).toBe('word');
  });
});
