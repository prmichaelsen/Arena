# The synthesised hit sounds, three for each family of guns, written to ../<name>.wav. Needs numpy. Run: python3 synth.py
# Every sound is made from the same few parts: a tone that slides, a set of ringing partials, and filtered noise.
import os, wave
import numpy as np
RATE = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
rng = np.random.default_rng(7)

def secs(t): return np.arange(int(t * RATE)) / RATE
def fall(t, tau): return np.exp(-t / tau)
def tone(t, a, b, slide, tau): # a sine that slides from a to b Hz, `slide` being how fast
    return np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-t / slide)) / RATE) * fall(t, tau)
def ring(t, parts): # parts: (Hz, loudness, seconds to fall)
    return sum(v * np.sin(2 * np.pi * f * t) * fall(t, tau) for f, v, tau in parts)
def band(x, lo, hi): # keeps lo to hi Hz, with soft edges
    f, s = np.fft.rfftfreq(len(x), 1 / RATE), np.fft.rfft(x)
    return np.fft.irfft(s / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4), len(x))
def noise(t, lo, hi, tau):
    n = band(rng.standard_normal(len(t)), lo, hi)
    return n / np.abs(n).max() * fall(t, tau)
def later(x, by): # the same sound, `by` seconds on
    k = int(by * RATE); return np.concatenate([np.zeros(k), x[:len(x) - k]])
def grit(t, rate, tau): # crackle: short random clicks, `rate` a second
    n = np.where(rng.random(len(t)) < rate / RATE, rng.uniform(-1, 1, len(t)), 0)
    return np.convolve(n, np.exp(-np.arange(60) / 12) * np.cos(np.arange(60) * 0.9))[:len(t)] * fall(t, tau)

def ballistic_1(): t = secs(0.10); return noise(t, 1800, 7000, 0.010) + 0.9 * tone(t, 420, 150, 0.012, 0.028)
def ballistic_2(): t = secs(0.12); return ring(t, [(2130, 0.7, 0.030), (3410, 0.6, 0.022), (5270, 0.45, 0.014), (7900, 0.3, 0.008)]) + 0.7 * noise(t, 3000, 12000, 0.003) + 0.35 * tone(t, 500, 260, 0.01, 0.015)
def ballistic_3(): t = secs(0.10); return ring(t, [(640, 1.0, 0.020), (1180, 0.7, 0.014), (1930, 0.5, 0.009)]) + 0.5 * noise(t, 1000, 5000, 0.004) + 0.6 * tone(t, 240, 170, 0.02, 0.022)
def energy_1(): t = secs(0.20); return 0.7 * noise(t, 2500, 9000, 0.045) * (0.45 + 0.55 * np.abs(np.sin(2 * np.pi * 58 * t))) + 1.6 * grit(t, 900, 0.06) + 0.4 * tone(t, 1500, 380, 0.03, 0.04)
def energy_2(): t = secs(0.14); f = 260 + 3000 * np.exp(-t / 0.022); return np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.25 * np.sin(2 * np.pi * 180 * t))) / RATE)) * fall(t, 0.038) + 0.5 * noise(t, 3000, 11000, 0.012)
def energy_3():
    t = secs(0.22); f = 1150 + 950 * np.exp(-t / 0.05); p = 2 * np.pi * np.cumsum(f) / RATE
    return np.sin(p + 2.2 * fall(t, 0.05) * np.sin(2.76 * p)) * fall(t, 0.055) + 0.22 * noise(t, 5000, 12000, 0.05)
def beam_1(): t = secs(0.045); return tone(t, 1700, 1250, 0.006, 0.007) + 0.25 * noise(t, 2000, 6000, 0.002)
def beam_2(): t = secs(0.07); return tone(t, 780, 1650, 0.022, 0.018)
def beam_3(): t = secs(0.07); return band(np.tanh(4 * np.sin(2 * np.pi * 310 * t)), 200, 1800) * fall(t, 0.018)
def thump(t, a, b, slide, tau, drive=5): return (np.tanh(drive * tone(t, a, b, slide, tau) + 0.8 * fall(t, tau)) - np.tanh(0.8 * fall(t, tau))) # driven, so that small speakers have overtones to play
def explosive_1(): t = secs(0.28); return thump(t, 210, 52, 0.030, 0.075) + 0.9 * noise(t, 500, 2600, 0.016) + 0.5 * tone(t, 520, 190, 0.02, 0.035)
def explosive_2(): t = secs(0.28); return 0.9 * thump(t, 170, 58, 0.025, 0.060) + 1.3 * noise(t, 300, 2200, 0.040) + 2.6 * later(grit(t, 260, 0.06), 0.02)
def explosive_3(): t = secs(0.26); return ring(t, [(88, 1.0, 0.075), (140, 0.7, 0.050), (188, 0.5, 0.040), (232, 0.4, 0.030), (410, 0.25, 0.015)]) + 1.0 * tone(t, 480, 150, 0.018, 0.030) + 0.9 * noise(t, 900, 3500, 0.008)
def impact_1(): t = secs(0.24); hit = 1.8 * noise(t, 250, 1500, 0.024) + 0.9 * thump(t, 160, 70, 0.02, 0.045); return hit + 1.2 * later(noise(t, 700, 3200, 0.018), 0.028)
def impact_2(): t = secs(0.28); return ring(t, [(312, 0.9, 0.070), (527, 0.7, 0.055), (871, 0.5, 0.040), (1393, 0.4, 0.028), (2240, 0.25, 0.015)]) + 0.9 * thump(t, 190, 75, 0.02, 0.05) + 0.5 * noise(t, 1200, 6000, 0.004)
def impact_3(): t = secs(0.20); k = ring(t, [(228, 1.0, 0.030), (455, 0.8, 0.022), (980, 0.6, 0.010)]) + 0.7 * noise(t, 1200, 5000, 0.003); return 0.55 * k + later(k, 0.026) + 0.3 * thump(t, 130, 80, 0.02, 0.04)

def level(x): # the loudest 30 ms at one level for all of them as the ear weighs it (little below 250 Hz), and no peak over 0.95
    n = int(0.03 * RATE); e = np.convolve(band(x, 250, 9000) ** 2, np.ones(n) / n)[:len(x)]
    return x * min(0.25 / np.sqrt(e.max()), 0.95 / np.abs(x).max())

if __name__ == '__main__':
    for name in [f'{f}-{i}' for f in ('ballistic', 'energy', 'beam', 'explosive', 'impact') for i in (1, 2, 3)]:
        x = globals()[name.replace('-', '_')]()
        end = int(0.006 * RATE); x[-end:] *= np.linspace(1, 0, end); x[:22] *= np.linspace(0, 1, 22)
        x = level(x)
        with wave.open(os.path.join(OUT, f'{name}.wav'), 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((x * 32767).astype('<i2').tobytes())
        s = np.abs(np.fft.rfft(x, 16384)) ** 2; f = np.fft.rfftfreq(16384, 1 / RATE); share = lambda a, b: round(100 * s[(f >= a) & (f < b)].sum() / s.sum())
        print(f'{name:12} {len(x) / RATE * 1000:4.0f} ms  peak {np.abs(x).max():.2f}  low {share(0, 250)}%  mid {share(250, 2000)}%  high {share(2000, 22050)}%')
