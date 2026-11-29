import json, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter
SR = 24000; WD = sys.argv[1]; J = json.load(open(f'{WD}/timeline.json')); T = J['scenes']; total = J['total']; N = int(round(total * SR)); rng = np.random.default_rng(11)
voice = np.concatenate([sf.read(f'{WD}/audio/s{i:02d}.wav')[0].astype(np.float32) for i in range(len(T))]); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
t = np.arange(N) / SR
def bp(x, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x).astype(np.float32)
def lp(x, fc): return lfilter([1 - np.exp(-2 * np.pi * fc / SR)], [1, -np.exp(-2 * np.pi * fc / SR)], x).astype(np.float32)
def hp(x, fc): return (x - lp(x, fc)).astype(np.float32)
def noise(n): return rng.standard_normal(n).astype(np.float32)
sfx = np.zeros(N, np.float32)
def put(at, x, g=1.0):
    i = int(at * SR)
    if i < 0 or i >= N: return
    e = min(N, i + len(x)); sfx[i:e] += x[:e - i] * g
def env(n, a=.005, d=8.0): tt = np.arange(n) / SR; return np.minimum(1, tt / a) * np.exp(-tt * d)
def bell(f, dur=1.0, amp=1.0): tt = np.arange(int(dur * SR)) / SR; return (amp * (np.sin(2*np.pi*f*tt) + .35*np.sin(2*np.pi*f*2.01*tt) + .12*np.sin(2*np.pi*f*3.02*tt)) * np.exp(-tt * 5) * np.minimum(1, tt / .004)).astype(np.float32)
def thud(f=160, dur=.3, amp=1.0): tt = np.arange(int(dur * SR)) / SR; return (amp * np.sin(2*np.pi*f*tt*(1 - .3*tt/dur)) * np.exp(-tt * 14)).astype(np.float32)
def crack():
    n = int(.25 * SR); x = bp(noise(n), 1800, 6500) * env(n, .001, 38) * 1.2 + thud(210, .25, .8)[:n]
    for d in (.03, .06, .09): j = int(d * SR); x[j:j+300] += bp(noise(300), 2500, 7000) * np.hanning(300) * .5
    return x
def plop(): n = int(.3 * SR); tt = np.arange(n) / SR; return (np.sin(2*np.pi*(380 - 700*tt)*tt) * np.exp(-tt * 18) * .8 + lp(noise(n), 900) * env(n, .002, 20) * .4).astype(np.float32)
def sprinkle(dur): n = int(dur * SR); x = hp(noise(n), 5000) * (np.abs(noise(n)) > 1.6) * 1.0; return lp(x, 9000) * np.hanning(n) * 1.2
def swish(dur=.14, f0=900, f1=3500): n = int(dur * SR); return bp(noise(n), f0, f1) * np.hanning(n) * 1.1
def sizzle(dur, amp=1.0):
    n = int(dur * SR); x = hp(bp(noise(n), 3000, 9500), 2500) * (.35 + .65 * np.abs(lp(noise(n), 30)) * 6); pops = (rng.random(n) > .9993).astype(np.float32); x += bp(pops * 6, 1500, 8000) * 2.5
    return (x * np.clip(np.minimum(np.arange(n) / (.8 * SR), np.arange(n)[::-1] / (.6 * SR)), 0, 1) * amp).astype(np.float32)
def pour(dur): n = int(dur * SR); x = lp(noise(n), 1400) * (.6 + .4 * lp(noise(n), 14) * 8); return (x * np.hanning(n) * 1.3).astype(np.float32)
def clink(): tt = np.arange(int(.5 * SR)) / SR; return ((np.sin(2*np.pi*3100*tt) + .6*np.sin(2*np.pi*4650*tt) + .3*np.sin(2*np.pi*6200*tt)) * np.exp(-tt * 14) * .7).astype(np.float32)
FUN = J['meta'].get('theme') == 'fun'
for i, sc in enumerate([] if FUN else T):
    S = sc['start']; q = sc['cue']; k = sc['kind']; D = sc['dur']
    put(S + .02, swish(.5, 300, 2200), .35)
    if k == 'title': put(S + .7, bell(880, 1.8, .9)); put(S + .85, bell(1318.5, 1.8, .55)); put(S + 1.8, swish(.7, 500, 4000), .4)
    elif k == 'ingredients':
        for j in range(5): put(S + .9 + j * .22 + .3, plop(), .7)
        for j in range(5): put(S + sc['starts'][j + 1] + .1, bell(1046.5 + j * 120, .7, .5))
    elif k == 'whisk':
        for e in ('e1', 'e2', 'e3'): put(S + q[e] + .38, crack(), 1.0); put(S + q[e] + .5, plop(), .6)
        put(S + q['salt'] - .1, sprinkle(1.3), .8)
        tt = q['w0']
        while tt < q['w1']: put(S + tt, swish(.13 + .03 * rng.random(), 700, 3800), .55 + .3 * rng.random()); tt += .15 + .05 * rng.random()
        put(S + q['w1'] + .1, bell(1318.5, .9, .6))
    elif k == 'heat':
        put(S + q['drop'] + .22, thud(120, .35, 1.0)); put(S + q['drop'] + .22, lp(noise(9000), 700) * env(9000, .002, 20), .5)
        put(S + q['melt'], sizzle(D - q['melt'], .75)); put(S + q['settle'], bell(1568, .9, .6)); put(S + q['settle'] + .12, bell(2093, .9, .4))
    elif k == 'pour':
        put(S + q['p0'], pour(q['p1'] - q['p0'] + .4), .9); put(S + q['p0'], sizzle(D - q['p0'], 1.2))
        tt = q['s0']
        while tt < q['s1']: put(S + tt, swish(.35, 600, 2600), .5); tt += .62
        put(S + q['s1'], bell(1318.5, .9, .5))
    elif k == 'fold':
        put(S + q['ch'], sprinkle(1.0), .8); put(S + q['f0'], swish(.5, 400, 2600), .8); put(S + q['f1'], thud(140, .3, 1.0)); put(S + q['f1'], lp(noise(7000), 900) * env(7000, .002, 18), .5)
        put(S + q['rest'], sizzle(D - q['rest'], .5)); put(S + q['rest'], bell(1174.7, .8, .5))
    elif k == 'plate':
        put(S + q['slide'], swish(1.0, 300, 2400), .9); put(S + q['slide'] + 1.05, clink(), .9); put(S + q['slide'] + 1.07, thud(110, .3, .7))
        for j in range(8): put(S + q['chives'] + j * .1, bp(noise(1200), 3000, 8000) * env(1200, .001, 60), .5)
        for j in range(4): put(S + q['spark'] + j * .16, bell(1318.5 * 2 ** (j / 4 * .6), .9, .5))
    elif k == 'tips':
        for j in range(3): put(S + sc['starts'][j + 1] + .02, bell(987.8 + j * 160, .9, .6)); put(S + sc['starts'][j + 1], plop(), .5)
    elif k == 'outro': put(S + .3, bell(659.3, 2.2, .8)); put(S + .45, bell(880, 2.2, .6)); put(S + .6, bell(1318.5, 2.2, .5))

def pop(f=900): n = int(.09 * SR); tt = np.arange(n) / SR; return (np.sin(2*np.pi*(f + 1400*tt*9)*tt) * np.exp(-tt * 45) * .6).astype(np.float32)
def tick(): n = int(.04 * SR); tt = np.arange(n) / SR; return (np.sin(2*np.pi*1500*tt) * np.exp(-tt * 110) * .5).astype(np.float32)
def boing(): n = int(.5 * SR); tt = np.arange(n) / SR; return (np.sin(2*np.pi*(300 + 260*np.sin(tt*28)*np.exp(-tt*4))*tt*2) * np.exp(-tt * 5) * .5).astype(np.float32)
def partypop(): n = int(.4 * SR); return (bp(noise(n), 800, 7000) * env(n, .001, 14) * 1.0).astype(np.float32)
def whoosh(d=.6): n = int(d * SR); return (bp(noise(n), 300, 3200) * np.hanning(n) * (np.linspace(.4, 1, n))).astype(np.float32)
def glug(d): n = int(d * SR); tt = np.arange(n) / SR; x = lp(noise(n), 700) * (.5 + .5 * np.sin(2*np.pi*7*tt + 3*np.sin(tt*2))); return (x * np.hanning(n) * 1.4).astype(np.float32)
rr_ = np.random.default_rng(5)
for i, sc in enumerate(T if FUN else []):
    S = sc['start']; q = sc['cue']; k = sc['kind']; D = sc['dur']
    put(S + .02, swish(.4, 400, 3000), .3)
    if k == 'title':
        for j, ch in enumerate('FLUFFY'): put(S + .5 + j * .055 + .5, pop(700 + 60 * j), .7); 
        for j in range(8): put(S + 1.1 + j * .055 + .5, pop(500 + 70 * j), .7)
        put(S + .5, whoosh(.9), .5); put(S + 2.0, partypop(), .8)
        for j in range(4): put(S + 2.1 + j * .11, bell(1046.5 * 2 ** (j / 4), .8, .5))
    elif k == 'ingredients':
        for j in range(3): put(S + .9 + j * .25 + .45, boing(), .6); put(S + sc['starts'][j] + .05, bell(1174.7 + j * 150, .8, .55))
    elif k == 'mixdry':
        for j, ti in enumerate(('i1', 'i2', 'i3', 'i4')): put(S + q[ti] + .4, lp(noise(9000), 1500) * env(9000, .004, 9), .8); put(S + q[ti] + .45, sprinkle(.5), .6); put(S + q[ti] + .5, bell(1046.5 + j * 130, .5, .45))
        tt = q['w0']
        while tt < q['w1']: put(S + tt, swish(.13 + .03 * rr_.random(), 700, 3800), .55 + .3 * rr_.random()); tt += .15 + .05 * rr_.random()
        put(S + q['w1'] + .1, bell(1318.5, .9, .6))
    elif k == 'mixwet':
        put(S + q['milk'], pour(1.0), .8); put(S + q['egg'] + .38, crack(), 1.0); put(S + q['egg'] + .5, plop(), .6); put(S + q['butter'] + .3, plop(), .8)
        tt = q['m0']
        while tt < q['m1']: put(S + tt, swish(.3, 500, 2600), .5); tt += .55
        put(S + q['st'] + .1, boing(), .9); put(S + q['st'] + .15, bell(1568, .8, .6))
    elif k == 'rest':
        tt = q['r0']; n2 = 0
        while tt < q['r1']: put(S + tt, tick(), .5 if n2 % 2 else .8); tt += .5; n2 += 1
        for j in range(30): put(S + 2 + rr_.random() * (D - 3.5), pop(900 + 600 * rr_.random()), .4 + .3 * rr_.random())
        put(S + q['r1'] + .1, bell(1318.5, 1, .7)); put(S + q['r1'] + .25, bell(1760, 1, .5))
    elif k == 'cook':
        put(S + q['pour'], pour(1.6), .9); put(S + q['pour'], sizzle(D - q['pour'], 1.1))
        for j in range(26): put(S + q['b0'] + rr_.random() * (q['flip'] - q['b0'] - .5), pop(700 + 800 * rr_.random()), .5)
        put(S + q['flip'] - .4, swish(.5, 400, 2400), .8); put(S + q['flip'] + .1, whoosh(.9), .9); put(S + q['flip'] + 1.0, thud(130, .35, 1.0)); put(S + q['flip'] + 1.0, lp(noise(7000), 800) * env(7000, .002, 18), .5)
        put(S + q['gold'], bell(1318.5, 1, .7)); put(S + q['gold'] + .12, bell(1760, 1, .5))
    elif k == 'stack':
        put(S + .5, clink(), .6)
        for j in range(5): a = S + q['p%d' % (j + 1)] + .55; put(a, thud(110 + 6 * j, .3, .9)); put(a, lp(noise(5000), 900) * env(5000, .002, 20), .45)
        put(S + q['butter'] + .55, plop(), .9); put(S + q['butter'] + .55, thud(180, .2, .6))
        put(S + q['s0'], glug(q['s1'] - q['s0'] + .6), .95)
        for j in range(11): put(S + q['s0'] + 1.0 + rr_.random() * (q['s1'] - q['s0'] + 1.5), pop(600 + 300 * rr_.random()), .4)
        for j in range(4): put(S + q['berry'] + j * .08 + .55, thud(260 + 40 * j, .2, .6)); put(S + q['berry'] + j * .08 + .55, pop(1000 + 200 * j), .6)
        put(S + q['berry'] + .9, partypop(), .7)
        for j in range(5): put(S + q['spark'] + j * .14, bell(1318.5 * 2 ** (j / 5 * .6), .9, .5))
    elif k == 'tips':
        for j in range(3): put(S + sc['starts'][j + 1] + .02, bell(987.8 + j * 160, .9, .6)); put(S + sc['starts'][j + 1], boing(), .6)
    elif k == 'outro':
        put(S + .5, partypop(), .9)
        for j in range(5): put(S + .6 + j * .12, bell(784 * 2 ** (j / 5 * .9), 1.3, .55))
        for j in range(3): put(S + .5 + j * .5 + .55, pop(600 + 150 * j), .8)
# ---- music
BPM = 108 if FUN else 76; beat = 60 / BPM
def ks(f, dur=1.6, amp=1.0):
    n = int(dur * SR); P = max(2, int(SR / f)); buf = rng.uniform(-1, 1, P).astype(np.float32); out = np.zeros(n, np.float32)
    for i in range(n):
        out[i] = buf[i % P]; buf[i % P] = .5 * (buf[i % P] + buf[(i + 1) % P]) * .9965
    return lp(out, 2600) * amp * np.minimum(1, np.arange(n) / (.004 * SR))
chords = [[130.8, 164.8, 196.0, 261.6], [98.0, 123.5, 146.8, 196.0], [110.0, 130.8, 164.8, 220.0], [87.3, 110.0, 130.8, 174.6]] if FUN else [[130.8, 164.8, 196.0, 246.9], [110.0, 164.8, 196.0, 261.6], [87.3, 130.8, 174.6, 220.0, 261.6], [98.0, 146.8, 196.0, 246.9, 329.6]]
mus = np.zeros(N, np.float32); cl = 4 * beat
for b in range(int(total / beat) + 4):
    ch = chords[(b // 4) % 4]; bar_t = (b // 4) * cl; pat = [0, 2, 1, 3, 2, 1, 3, 2]; at = b * beat
    for sub in range(2):
        f = ch[pat[(b % 4) * 2 + sub] % len(ch)] * (2 if sub or b % 4 == 2 else 1); tt = at + sub * beat / 2
        if tt < total:
            x = ks(f, 1.4, .8 if sub == 0 else .55); i0 = int(tt * SR); e = min(N, i0 + len(x)); mus[i0:e] += x[:e - i0]
if FUN:
    for b in range(int(total / beat) + 2):
        ch = chords[(b // 4) % 4]; tt = b * beat
        if b % 2 == 0 and tt < total: x = ks(ch[0] / 2, .6, 1.2); i0 = int(tt * SR); e = min(N, i0 + len(x)); mus[i0:e] += lp(x, 500)[:e - i0] * 1.3
        for h in (.5,):
            t2 = tt + h * beat
            if t2 < total: n = int(.05 * SR); x = hp(noise(n), 6000) * env(n, .001, 70) * .25; i0 = int(t2 * SR); e = min(N, i0 + n); mus[i0:e] += x[:e - i0]
pad = np.zeros(N, np.float32)
for k in range(int(total / cl) + 2):
    ch = chords[k % 4]; i0 = int((k * cl - .6) * SR); i1 = min(N, int(((k + 1) * cl + .8) * SR))
    if i0 < 0: i0 = 0
    if i1 <= i0: continue
    tt = np.arange(i0, i1) / SR; e = np.sin(np.clip((tt - (k * cl - .6)) / 1.4, 0, 1) * np.pi / 2) * np.sin(np.clip(((k + 1) * cl + .8 - tt) / 1.4, 0, 1) * np.pi / 2)
    s = sum((np.sin(2*np.pi*f*tt) + .25*np.sin(4*np.pi*f*tt)) for f in ch[:3]) * e; pad[i0:i1] += s.astype(np.float32)
pad = lp(pad, 1500); pad /= np.abs(pad).max() + 1e-9; mus /= np.abs(mus).max() + 1e-9
vrms = np.sqrt(np.mean(voice ** 2) + 1e-12); envv = lp(np.abs(voice), 4.0); envv = envv / (np.percentile(envv, 95) + 1e-9); duck = 1 - .5 * np.clip(envv, 0, 1)
fade = np.clip(t / 2.0, 0, 1) * np.clip((total - t) / 3.0, 0, 1)
music = (mus * .8 + pad * .35) * duck * fade; music *= vrms * 10 ** (-17 / 20) / (np.sqrt(np.mean(music ** 2)) + 1e-9)
sfx *= vrms * 10 ** (-12 / 20) / (np.sqrt(np.mean(sfx ** 2)) + 1e-9) * .55
mix = voice + music + sfx; mix /= max(1.0, np.abs(mix).max() / .95); sf.write(f'{WD}/audio/mix.wav', mix, SR)
print('voice dB', 20 * np.log10(vrms), 'music dB', 20 * np.log10(np.sqrt(np.mean(music ** 2))), 'sfx dB', 20 * np.log10(np.sqrt(np.mean(sfx ** 2))), 'peak', np.abs(mix).max())
