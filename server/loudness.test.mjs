// server/loudness.py, run with a Python that has numpy (NLP_PYTHON, the service's pyenv or python3); skipped without one.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = fileURLToPath(new URL('.', import.meta.url));
const run = (py, code) => spawnSync(py, ['-B', '-c', code], { cwd: here, encoding: 'utf8' });
const python = [process.env.NLP_PYTHON, fileURLToPath(new URL('../pyenv/bin/python', import.meta.url)), 'python3']
  .find((p) => p && run(p, 'import numpy').status === 0);

const CODE = `
import json, numpy as np
from loudness import *
rate = 22050
t = np.arange(rate * 3) / rate
peak = lambda x: 20 * np.log10(np.abs(x).max())
def voice(spiky):  # a tone with pauses and, when spiky, short loud peaks: same peak, very different loudness
    x = 0.1 * np.sin(2 * np.pi * 220 * t) * (np.sin(2 * np.pi * 1.5 * t) > -0.5)
    if spiky: x[::2205] = 1.0
    return x / np.abs(x).max()
out = {'sine': loudness(np.sin(2 * np.pi * 997 * t), rate)}
for name, x in (('even', voice(False)), ('spiky', voice(True))):
    y = level(x, rate)
    out[name] = {'before': loudness(x, rate), 'after': loudness(y, rate), 'peak': peak(y), 'same': len(y) == len(x)}
short = level(0.2 * np.sin(2 * np.pi * 220 * t[:rate // 4]), rate)
out['short'] = {'after': loudness(short, rate), 'peak': peak(short)}
out['silence'] = float(np.abs(level(np.zeros(rate), rate)).max())
e = finish(np.ones(rate), rate)
out['end'] = {'added': (len(e) - rate) / rate, 'tail': float(np.abs(e[rate:]).max()), 'last': float(e[rate - 1]), 'body': float(e[rate // 2])}
print(json.dumps(out))
`;

describe.skipIf(!python)('speech loudness', () => {
  const r = python ? run(python, CODE) : null;
  const o = r?.status === 0 ? JSON.parse(r.stdout) : null;
  it('runs', () => expect(r.stderr).toBe(''));
  it('measures LUFS like the standard (997 Hz at full scale, one channel: -3.01)', () => expect(o.sine).toBeCloseTo(-3.01, 1));
  it('brings sounds with the same peak but different loudness to one level, without clipping', () => {
    expect(o.even.before - o.spiky.before).toBeGreaterThan(4);
    for (const x of [o.even, o.spiky]) {
      expect(Math.abs(x.after + 18)).toBeLessThan(0.5);
      expect(x.peak).toBeLessThanOrEqual(-1.4);
      expect(x.same).toBe(true);
    }
  });
  it('handles a word shorter than one measuring block, and silence', () => {
    expect(Math.abs(o.short.after + 18)).toBeLessThan(0.5);
    expect(o.short.peak).toBeLessThanOrEqual(-1.4);
    expect(o.silence).toBe(0);
  });
  it('ends with 150 ms of silence after a short fade', () => {
    expect(o.end.added).toBeCloseTo(0.15, 3);
    expect(o.end).toMatchObject({ tail: 0, last: 0, body: 1 });
  });
});
