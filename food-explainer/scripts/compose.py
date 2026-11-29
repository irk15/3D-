import json, sys
from pathlib import Path
from PIL import Image, ImageFilter

W, H = 1920, 1080
recipe = json.loads(Path(sys.argv[1]).read_text())
OUT = Path('scenes')
OUT.mkdir(exist_ok=True)

def place(bg, cut, scale=0.62):
    target_h = int(H * scale)
    ratio = target_h / cut.height
    cut = cut.resize((int(cut.width * ratio), target_h), Image.LANCZOS)
    shadow = Image.new('RGBA', bg.size, (0, 0, 0, 0))
    alpha = cut.split()[3].point(lambda a: int(a * 0.35))
    blob = Image.new('RGBA', cut.size, (0, 0, 0, 255))
    blob.putalpha(alpha)
    x = (W - cut.width) // 2
    y = (H - cut.height) // 2
    shadow.paste(blob, (x + 18, y + 28), blob)
    shadow = shadow.filter(ImageFilter.GaussianBlur(26))
    bg = Image.alpha_composite(bg, shadow)
    bg.paste(cut, (x, y), cut)
    return bg

for step in recipe['steps']:
    cut = Image.open(f"cutouts/{step['id']}.png").convert('RGBA')
    bg = Image.open(f"backgrounds/{step['background']}.jpg").convert('RGBA').resize((W, H))
    place(bg, cut).convert('RGB').save(OUT / f"{step['id']}.png")
    print('scene saved', step['id'])
