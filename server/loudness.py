"""Evens out speech: perceived loudness (ITU-R BS.1770, LUFS) instead of peak level, peaks held below full scale, and
a short silence at the end. numpy only; mono float arrays in -1..1.

Piper scales every sentence to the same peak, but voices differ in how peaky they are, so some languages sounded up to
9 dB quieter than others.
"""
import numpy as np

TARGET_LUFS = -18.0   # about the middle of the voices before levelling, so the limiter only touches short peaks
CEILING_DB = -1.5     # true peak
TAIL_SECONDS = 0.15
MAX_GAIN_DB = 30.0    # (near) silence is not blown up
FADE_SECONDS = 0.005
LOOK_SECONDS = 0.005  # the limiter starts to turn down this long before a peak


def _k_weight(x, rate):
    """The two BS.1770 filters, applied through the spectrum (no sample-by-sample loop)."""
    n = 1 << int(np.ceil(np.log2(len(x) + rate)))
    z = np.exp(-2j * np.pi * np.fft.rfftfreq(n))
    k, q = np.tan(np.pi * 1681.974450955533 / rate), 0.7071752369554196
    vh = 10 ** (3.999843853973347 / 20)
    vb = vh ** 0.4996667741545416
    shelf = ((vh + vb * k / q + k * k) + 2 * (k * k - vh) * z + (vh - vb * k / q + k * k) * z ** 2) / (
        (1 + k / q + k * k) + 2 * (k * k - 1) * z + (1 - k / q + k * k) * z ** 2)
    k, q = np.tan(np.pi * 38.13547087602444 / rate), 0.5003270373238773
    high = (1 - 2 * z + z ** 2) / (1 + (2 * (k * k - 1) * z + (1 - k / q + k * k) * z ** 2) / (1 + k / q + k * k))
    return np.fft.irfft(np.fft.rfft(x, n) * shelf * high, n)[:len(x)]


def loudness(x, rate):
    """Integrated loudness in LUFS, pauses left out by the standard's two gates; -inf for silence."""
    size, hop = int(0.4 * rate), int(0.1 * rate)
    if len(x) < size:
        x = np.pad(x, (0, size - len(x)))
    total = np.concatenate([[0.0], np.cumsum(_k_weight(x, rate) ** 2)])
    starts = np.arange(0, len(x) - size + 1, hop)
    power = np.maximum(total[starts + size] - total[starts], 0) / size
    with np.errstate(divide='ignore'):
        power = power[-0.691 + 10 * np.log10(power) > -70]
        if not len(power):
            return -np.inf
        gate = -0.691 + 10 * np.log10(power.mean()) - 10
        return float(-0.691 + 10 * np.log10(power[-0.691 + 10 * np.log10(power) > gate].mean()))


def _peaks(x):
    """Peak around every sample, including those between samples (4x oversampled)."""
    n = len(x)
    pad = 64  # the spectrum wraps around: keep the ends apart
    y = np.pad(x, pad)
    m = len(y)
    spec = np.fft.rfft(y)
    if m % 2 == 0:
        spec[-1] /= 2
    up = np.abs(np.fft.irfft(spec, 4 * m) * 4)
    near = np.maximum(up, np.maximum(np.roll(up, 1), np.roll(up, -1)))
    return near.reshape(m, 4).max(axis=1)[pad:pad + n]


def limit(x, rate, ceiling_db=CEILING_DB):
    """Turns short peaks down smoothly; everything below the ceiling stays as it is."""
    need = np.minimum(1.0, 10 ** (ceiling_db / 20) / np.maximum(_peaks(x), 1e-9))
    if need.min() >= 1:
        return x
    r = max(1, int(LOOK_SECONDS * rate))
    low = np.lib.stride_tricks.sliding_window_view(np.pad(need, 2 * r, constant_values=1.0), 2 * r + 1).min(axis=1)
    win = np.hanning(2 * r + 3)[1:-1]
    return x * np.convolve(low, win / win.sum(), 'valid')


def level(x, rate, target=TARGET_LUFS):
    """`x` at the target loudness with its peaks below the ceiling."""
    x = np.asarray(x, dtype=np.float64)
    now = loudness(x, rate)
    if not np.isfinite(now):
        return x
    gain, out = 0.0, x
    for _ in range(4):  # limiting takes a little loudness away: make up for it
        gain = min(MAX_GAIN_DB, gain + target - now)
        out = limit(x * 10 ** (gain / 20), rate)
        now = loudness(out, rate)
        if abs(target - now) < 0.1:
            break
    return out


def finish(x, rate):
    """Ends in silence: a few ms of fade (no click where the voice stops abruptly), then TAIL_SECONDS of nothing."""
    x = np.array(x, dtype=np.float64)
    n = min(len(x), int(FADE_SECONDS * rate))
    if n:
        x[-n:] *= np.linspace(1, 0, n)
    return np.concatenate([x, np.zeros(int(round(TAIL_SECONDS * rate)))])
