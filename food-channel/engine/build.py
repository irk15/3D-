#!/usr/bin/env python3
"""build.py <episode.json> <workdir> : Kokoro narration per scene -> workdir/audio/sNN.wav, timeline.json, captions.srt"""
import json, os, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
EP = json.load(open(sys.argv[1])); WD = sys.argv[2]; os.makedirs(f'{WD}/audio', exist_ok=True)
M = os.environ.get('KOKORO_DIR', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models')); SR = 24000
k = Kokoro(f'{M}/kokoro-v1.0.onnx', f'{M}/voices-v1.0.bin'); V = EP['voice']
LEAD, GAP, TAIL = 0.7, 0.32, 1.0
scenes, t0, srt = [], 0.0, []
def ts(x): h=int(x//3600); m=int(x%3600//60); s=x%60; return f'{h:02d}:{m:02d}:{s:06.3f}'.replace('.',',')
for i, sc in enumerate(EP['scenes']):
    parts, starts, cur = [], [], LEAD
    for ln in sc['lines']:
        a, _ = k.create(ln, voice=V['name'], speed=V['speed'], lang='en-us'); a = a.astype(np.float32)
        starts.append(cur); parts.append((cur, a)); srt.append((t0 + cur, t0 + cur + len(a) / SR, ln)); cur += len(a) / SR + GAP
    dur = max(sc['min'], cur - GAP + TAIL); N = int(round(dur * SR)); out = np.zeros(N, np.float32)
    for st, a in parts: i0 = int(st * SR); out[i0:i0 + len(a)] += a[:N - i0]
    sf.write(f'{WD}/audio/s{i:02d}.wav', out, SR)
    scenes.append({'kind': sc['kind'], 'start': round(t0, 4), 'dur': round(dur, 4), 'starts': starts, 'cue': {c: round(f * dur, 3) for c, f in sc.get('cues', {}).items()}, 'lines': sc['lines']})
    t0 += dur; print(i, sc['kind'], round(dur, 1), flush=True)
json.dump({'scenes': scenes, 'total': round(t0, 4), 'meta': EP['meta']}, open(f'{WD}/timeline.json', 'w'))
open(f'{WD}/captions.srt', 'w').write('\n'.join(f'{n+1}\n{ts(a)} --> {ts(b)}\n{t}\n' for n, (a, b, t) in enumerate(srt)))
print('total', round(t0, 1))
