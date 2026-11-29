#!/usr/bin/env python3
"""run.py <episode.json> --out DIR [--workers N] : narration -> render scenes in parallel -> concat -> mix -> video.mp4 (+captions.srt)"""
import argparse, json, os, subprocess, sys, concurrent.futures as cf
H = os.path.dirname(os.path.abspath(__file__)); ap = argparse.ArgumentParser(); ap.add_argument('episode'); ap.add_argument('--out', required=True); ap.add_argument('--workers', type=int, default=os.cpu_count() or 2); ap.add_argument('--skip-render', action='store_true'); ap.add_argument('--skip-voice', action='store_true'); a = ap.parse_args()
out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
def run(*c): print('+', ' '.join(map(str, c))[:160], flush=True); subprocess.run(list(map(str, c)), check=True)
if not a.skip_voice: run(sys.executable, f'{H}/build.py', a.episode, out)
sc = json.load(open(f'{out}/timeline.json'))['scenes']
if not a.skip_render:
    bins = [[0, []] for _ in range(a.workers)]
    for i in sorted(range(len(sc)), key=lambda i: -sc[i]['dur']): b = min(bins, key=lambda b: b[0]); b[0] += sc[i]['dur']; b[1].append(i)
    with cf.ThreadPoolExecutor(a.workers) as ex:
        for f in [ex.submit(run, 'node', f'{H}/render.js', out, ','.join(map(str, b[1]))) for b in bins if b[1]]: f.result()
open(f'{out}/list.txt', 'w').write(''.join(f"file 'scenes/s{i}.mp4'\n" for i in range(len(sc))))
run('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{out}/list.txt', '-c', 'copy', f'{out}/video_only.mp4')
run(sys.executable, f'{H}/mix.py', out)
run('ffmpeg', '-v', 'error', '-y', '-i', f'{out}/video_only.mp4', '-i', f'{out}/audio/mix.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', f'{out}/video.mp4')
print('DONE', f'{out}/video.mp4')
