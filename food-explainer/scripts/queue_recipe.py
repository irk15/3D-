import json, sys, urllib.request
from pathlib import Path

recipe = json.loads(Path(sys.argv[1]).read_text())
items = [{'id': s['id'], 'prompt': f"{recipe['style_prefix']}, {s['prompt']}"}
         for s in recipe['steps']]
req = urllib.request.Request('http://127.0.0.1:5757/queue',
                             data=json.dumps({'items': items}).encode(),
                             headers={'Content-Type': 'application/json'})
print(urllib.request.urlopen(req).read().decode())
