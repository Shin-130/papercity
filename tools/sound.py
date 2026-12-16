#!/usr/bin/env python3
"""Music and sound effects for a film, made from the film's own events (window.soundEvents in the engine).

Called by:  python3 tools/render.py <film folder> video --sound
Needs numpy. Every sound is synthesised here; nothing is sampled, so there is nothing to license.
"""
import sys, wave
import numpy as np

SR = 48000
PENTA = [261.63, 293.66, 329.63, 392.0, 440.0]                       # C major pentatonic: anything struck on it fits the chords
CHORDS = [[130.81, 196.0, 329.63], [110.0, 164.81, 261.63], [87.31, 174.61, 261.63], [98.0, 196.0, 293.66]]  # C Am F G
note = lambda k: PENTA[k % 5] * 2 ** (k // 5)
T = lambda d: np.arange(int(d * SR)) / SR

def marimba(f, d=.9): t = T(d); return (np.sin(2*np.pi*f*t)*np.exp(-t/.28) + .35*np.sin(2*np.pi*f*4*t)*np.exp(-t/.06) + .12*np.sin(2*np.pi*f*10*t)*np.exp(-t/.02)) * np.minimum(t/.003, 1) * np.minimum((d-t)/.05, 1)
def glock(f, d=1.4): t = T(d); return (np.sin(2*np.pi*f*t) + .4*np.sin(2*np.pi*f*2.76*t)*np.exp(-t/.1)) * np.exp(-t/.36) * np.minimum(t/.002, 1)
def wood(f): t = T(.22); return (np.sin(2*np.pi*f*t) + .5*np.sin(2*np.pi*f*2.9*t)*np.exp(-t/.012)) * np.exp(-t/.055) * np.minimum(t/.001, 1)
def bubble(f): t = T(.16); return np.sin(2*np.pi*np.cumsum(f*(1 + 1.1*np.minimum(t/.06, 1)))/SR) * np.exp(-t/.045) * np.minimum(t/.002, 1)
def thud(): t = T(.4); return np.sin(2*np.pi*np.cumsum(48 + 70*np.exp(-t*16))/SR) * np.exp(-t/.1) * np.minimum(t/.002, 1)
def pad(fs, d): t = T(d); return sum(np.sin(2*np.pi*f*t + i) + .3*np.sin(4*np.pi*f*t) + .25*np.sin(2*np.pi*f*1.003*t) for i, f in enumerate(fs)) / len(fs) * np.minimum(t/.7, 1) * np.minimum((d-t)/.8, 1)
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1/SR); return np.fft.irfft(X / (1 + (lo/np.maximum(f, 1))**4) / (1 + (f/hi)**4), len(x))

def score(S, seed=84):
    D, beat = S['duration'], 60 / S['bpm']; bar = beat * 4; N = int(D * SR); rng = np.random.default_rng(seed); out = np.zeros((N, 2)); E = S['events']
    def add(x, t, g, pan=0.):
        i = int(t * SR); k = max(0, -i); i = max(0, i); n = min(len(x) - k, N - i)
        if n > 0: a = (pan * .8 + 1) * np.pi / 4; out[i:i+n] += x[k:k+n, None] * g * 1.41 * np.array([np.cos(a), np.sin(a)])
    def env(points): return np.interp(np.arange(N) / SR, [p[0] for p in points], [p[1] for p in points])
    noise = lambda: rng.standard_normal(N)
    grow = next((e for e in E if e['kind'] == 'spread'), None); hits = [e['t'] for e in E if e['kind'] in ('label', 'ding')] + [e['end'] for e in E if e['kind'] == 'cut']
    grown = max([e['t'] + .25 for e in E if e['kind'] == 'rise'] or [grow['end'] if grow else 0]) if grow else 0   # the last building you can see is up
    start = np.ceil(grown / beat - .2) * beat                 # the tune waits for that: while the city grows, the city is the tune
    bars = int(S['last'] or max(1, np.floor((D - 1.1) / bar)))                  # the last chord falls on a bar line and rings out
    for b in range(bars): add(pad(CHORDS[(b - bars) % 4], bar + .7), b * bar, .085 if b * bar >= start - .1 else .06)
    end = bars * bar; tail = D - end
    if tail > .4:
        add(pad(CHORDS[0], tail + .6), end, .1); add(marimba(PENTA[0] / 2, 1.6), end, .34)
        for i, k in enumerate((5, 7, 8, 10)): add(glock(note(k), 1.8), end + i * beat / 4, .10, (-.3, .3)[i % 2])
    k = 2
    for b in range(bars):
        for q in range(8):
            t = b * bar + q * beat / 2; strong = q % 2 == 0; go = rng.random() < (.5 if strong else .2); k = int(np.clip(k + rng.integers(-2, 3), 0, 8)); pan = rng.uniform(-.3, .3)
            if t < start - .05 or t > end - .05 or not go or any(abs(t - h) < beat * .4 for h in hits): continue  # leave room for what the picture is doing
            add(marimba(note(k)), t, .20, pan)
        if b * bar >= start + .3: add(marimba(CHORDS[(b - bars) % 4][0], 1.2), b * bar, .24)
    if grow: add(marimba(CHORDS[(int((start + .05) // bar) - bars) % 4][0], 1.4), start, .34); add(thud(), start, .22); [add(marimba(note(q)), start, .14, p) for q, p in ((2, -.3), (4, .3))]  # the city is standing: the tune comes in
    # ---- the picture
    rise = [e for e in E if e['kind'] == 'rise']; big = max([e['size'] for e in rise] or [1]); last = -9; step = 0
    for e in rise:                                                              # buildings: wooden notes climbing up the scale, bigger ones louder and lower
        if e['t'] - last < .055: continue
        last = e['t']; u = min(1, (e['t'] - grow['t']) / max(.5, start - grow['t'])); step += 1; s = (e['size'] / big) ** .5
        add(wood(note(int(3 + 7 * u + (step % 3)) - (2 if s > .6 else 0))), e['t'], (.10 + .17 * s) * (1 - .45 * u), e['pan'])
    last = -9
    for e in E:
        t, kind, pan = e['t'], e['kind'], e.get('pan', 0)
        if kind == 'tree' and t - last > .13: last = t; add(wood(1900 + rng.uniform(-200, 400)), t, .025, pan)
        elif kind in ('label', 'ding'): n = int(round(t / (beat / 2))); add(bubble(330), t, .22, pan); add(glock(note([10, 12, 11, 13][n % 4])), t + .03, .15, pan)
        elif kind == 'pop': add(bubble(e.get('f', 420)), t, .2, pan); add(wood(note(e.get('n', 9))), t, .12, pan)
        elif kind == 'cut':
            d = e['end'] - t + .12; w = T(d); x = band(rng.standard_normal(len(w)), 350, 3200); add(x * np.sin(np.pi * np.minimum(w / (d * .8), 1) ** 1.6) ** 2, t - .06, .16); add(thud(), e['end'] - .02, .42)
        elif kind == 'lights':                                                    # windows come on: small bells, thinning out, on the half beats
            g = beat / 2; a, b = np.ceil(t / g) * g, min(e['end'] + beat * 2, end - .05); m = 0
            while a < b: add(glock(note(int(rng.choice([10, 11, 12, 13, 14, 15]))), 1.6), a, .055 if m % 2 else .08, rng.uniform(-.7, .7)); a += g * (1 if rng.random() < .6 else 2); m += 1
        elif kind == 'sweep': d = e['end'] - t; w = T(d); add(band(rng.standard_normal(len(w)), 900, 5000) * np.sin(np.pi * w / d) ** 2, t, .05, pan); add(glock(note(e.get('n', 12))), e['end'] - .05, .08, pan)
    # ---- beds: paper while it spreads, the street by day, crickets by night, a train or water when the film has them
    dark = np.interp(np.arange(N) / SR, np.arange(len(S['dusk'])) / 4, S['dusk']); indoors = np.ones(N)
    for a, b in S['board']: indoors *= env([(0, 1), (a, 1), (a + .5, .12), (b + .1, .12), (b + .7, 1), (D + 1, 1)]) if a > 0 else 1
    here = env([(0, 0), (grow['t'], 0), (start, 1), (D + 1, 1)]) if grow else np.ones(N); amb = here * indoors
    if grow: a, b = grow['t'], start; x = band(noise(), 900, 3600); x /= x.std(); out += (x * env([(0, 0), (a, 0), (a + (b - a) * .45, 1), (b - .1, .25), (b + .15, 0), (D + 1, 0)]) * .0075)[:, None]
    street = band(noise(), 90, 480); street /= street.std(); out += (street * amb * (.0105 - .004 * dark) * (1 + .35 * np.sin(2 * np.pi * .17 * np.arange(N) / SR)))[:, None] * np.array([1, .9])
    c = np.arange(N) / SR; cr = np.sin(2 * np.pi * 4200 * c) * (np.sin(2 * np.pi * 21 * c) > 0) * (np.sin(2 * np.pi * .9 * c) > .1); cr = band(cr, 2500, 7000); out += (cr * amb * np.clip(dark * 1.6 - .6, 0, 1) * .010)[:, None] * np.array([.6, 1])
    for _ in range(int(D * .7)):
        t = rng.uniform(0, D - 1); i = int(t * SR)
        if dark[i] > .15 or amb[i] < .6: continue
        for j in range(rng.integers(2, 5)): w = T(.07); add(np.sin(2*np.pi*np.cumsum(3200 + 900*np.sin(2*np.pi*14*w) + rng.uniform(-300, 300))/SR) * np.sin(np.pi*w/.07)**2, t + j * .11, .02, rng.uniform(-.7, .7))
    for e in E:
        if e['kind'] == 'train':
            a, b = e['t'], e['end']; p = e.get('peak', (a + b) / 2); v = env([(0, 0), (a, 0), (p, 1), (b, 0), (D + 1, 0)]) ** 1.5; x = band(noise(), 60, 900); x /= x.std(); w = env([(0, -1), (a, -.8), (b, .8), (D + 1, 1)]); out += (x * v * .030)[:, None] * np.stack([1 - .5 * w, 1 + .5 * w], 1); t = np.ceil(a / (beat / 2)) * beat / 2
            while t < b: g = v[min(N - 1, int(t * SR))] * .10; [add(wood(f), t + dt, g, w[min(N - 1, int(t * SR))] * .6) for dt, f in ((0, 210), (.09, 180))]; t += beat / 2
        if e['kind'] == 'water': a, b = e['t'], e['end']; x = band(noise(), 350, 1500); x /= x.std(); out += (x * env([(0, 0), (a, 0), (a + 1.2, 1), (b - .6, 1), (b, .3), (D + 1, 0)]) * (.55 + .45 * np.sin(2 * np.pi * .42 * c)) * .011)[:, None] * np.array([1, .8])
    n = int(.9 * SR); out[-n:] *= (np.cos(np.linspace(0, np.pi, n)) * .5 + .5)[:, None]
    out *= 10 ** (-18.5 / 20) / np.sqrt(np.mean(out ** 2)); return np.tanh(out * 1.15) / 1.15 * .98   # steady level, peaks rounded off

def write(path, S, seed=84):
    x = score(S, seed)
    with wave.open(str(path), 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())

if __name__ == '__main__': sys.exit(__doc__)
