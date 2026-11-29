import json, sys, urllib.request
from pathlib import Path

# Queue every asset in a recipe for Flow. Assets that already have an image
# in inbox/ or cutouts/ are skipped, so shared assets are only generated once.
# Use --all to queue everything again.

recipe = json.loads(Path(sys.argv[1]).read_text())
force = '--all' in sys.argv


def have(name):
    return any(Path(d).glob(f'{name}*.png') for d in ('inbox', 'cutouts'))


items = []
for name, prompt in recipe['assets'].items():
    if have(name) and not force:
        print('skip (already have)', name)
        continue
    items.append({'id': name, 'prompt': f"{recipe['style_prefix']}, {prompt}"})

if not items:
    print('nothing to queue')
    sys.exit(0)

req = urllib.request.Request('http://127.0.0.1:5757/queue',
                             data=json.dumps({'items': items}).encode(),
                             headers={'Content-Type': 'application/json'})
print('queued', len(items), 'assets:', urllib.request.urlopen(req).read().decode())
