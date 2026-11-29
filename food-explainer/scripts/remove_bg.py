import sys, time
from pathlib import Path
from rembg import remove, new_session
from PIL import Image

INBOX = Path('inbox')
OUT = Path('cutouts')
OUT.mkdir(exist_ok=True)
session = new_session('isnet-general-use')

def process(path):
    out = OUT / (path.stem + '.png')
    if out.exists():
        return
    img = Image.open(path).convert('RGBA')
    cut = remove(img, session=session, alpha_matting=True,
                 alpha_matting_foreground_threshold=240,
                 alpha_matting_background_threshold=10)
    cut = cut.crop(cut.getbbox())
    cut.save(out)
    print('cutout saved', out)

def run_once():
    for p in sorted(INBOX.glob('*')):
        if p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.webp'):
            process(p)

if __name__ == '__main__':
    run_once()
    if '--watch' in sys.argv:
        while True:
            time.sleep(3)
            run_once()
