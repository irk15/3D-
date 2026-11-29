"""Render a recipe into an animated explainer video.

Each scene is a background plus several transparent cutout assets. Every asset
animates on its own: it enters (pop, drop, slide or fade), casts a soft shadow,
floats gently and drifts with the background for depth. Scenes crossfade.

    python scripts/render.py recipes/omelet.json
    python scripts/render.py recipes/omelet.json --bg wood      # same assets, new backdrop
    python scripts/render.py recipes/omelet.json --width 960    # fast draft
"""
import argparse, json, math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from moviepy.editor import VideoClip, concatenate_videoclips, AudioFileClip, CompositeAudioClip
from moviepy.audio.fx.all import audio_loop, audio_fadeout

ap = argparse.ArgumentParser(description='Render a recipe into an animated video.')
ap.add_argument('recipe')
ap.add_argument('--bg', help='use this background name for every scene')
ap.add_argument('--width', type=int, default=1920, help='video width, height follows 16:9')
ap.add_argument('--fps', type=int, default=30)
args = ap.parse_args()

W = args.width
H = W * 9 // 16
K = H / 1080  # scales pixel constants when rendering a smaller draft
FPS = args.fps
CROSSFADE = 0.35
ENTER = 0.65  # seconds an entrance takes

recipe = json.loads(Path(args.recipe).read_text())


# ---------- easing ----------
def clamp(x):
    return max(0.0, min(1.0, x))


def out_cubic(t):
    return 1 - (1 - t) ** 3


def in_out(t):
    return t * t * (3 - 2 * t)


def out_back(t, s=1.70158):
    t -= 1
    return 1 + (s + 1) * t ** 3 + s * t ** 2


def out_bounce(t):
    n1, d1 = 7.5625, 2.75
    if t < 1 / d1:
        return n1 * t * t
    if t < 2 / d1:
        t -= 1.5 / d1
        return n1 * t * t + 0.75
    if t < 2.5 / d1:
        t -= 2.25 / d1
        return n1 * t * t + 0.9375
    t -= 2.625 / d1
    return n1 * t * t + 0.984375


# ---------- helpers ----------
def find_cutout(name, variant=None):
    options = []
    if variant:
        options.append(Path(f'cutouts/{name}-v{variant}.png'))
    options += [Path(f'cutouts/{name}.png'), Path(f'cutouts/{name}-v1.png')]
    for p in options:
        if p.exists():
            return p
    raise SystemExit(f"No cutout for asset '{name}'. Generate it in Flow and run scripts/remove_bg.py first.")


def fade(img, a):
    img = img.copy()
    img.putalpha(img.getchannel('A').point(lambda v: int(v * a)))
    return img


def make_shadow(sprite):
    pad = int(60 * K)
    alpha = sprite.getchannel('A').point(lambda v: int(v * 0.32))
    blob = Image.new('RGBA', sprite.size, (40, 28, 20, 255))
    blob.putalpha(alpha)
    sh = Image.new('RGBA', (sprite.width + 2 * pad, sprite.height + 2 * pad), (0, 0, 0, 0))
    sh.alpha_composite(blob, (pad, pad))
    return sh.filter(ImageFilter.GaussianBlur(22 * K)), pad


FONT_CANDIDATES = [
    recipe.get('font'),
    'C:/Windows/Fonts/georgiab.ttf',
    '/System/Library/Fonts/Supplemental/Georgia Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf',
]


def load_font(size):
    for f in FONT_CANDIDATES:
        if f and Path(f).exists():
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def title_sprite(text):
    font = load_font(int(44 * K))
    probe = ImageDraw.Draw(Image.new('RGBA', (10, 10)))
    l, t, r, b = probe.textbbox((0, 0), text, font=font)
    px, py = int(36 * K), int(20 * K)
    w, h = r - l + 2 * px, b - t + 2 * py
    img = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((0, 0, w - 1, h - 1), radius=h // 2, fill=(255, 252, 246, 238))
    d.text((px - l, py - t), text, font=font, fill=(58, 40, 28, 255))
    return img


class Element:
    def __init__(self, spec, index):
        cut = Image.open(find_cutout(spec['asset'], spec.get('variant'))).convert('RGBA')
        ratio = H * spec.get('scale', 0.4) / cut.height
        ratio = min(ratio, W * 0.55 / cut.width)  # never wider than 55% of the frame
        size = (max(1, int(cut.width * ratio)), max(1, int(cut.height * ratio)))
        self.sprite = cut.resize(size, Image.LANCZOS)
        self.shadow, self.pad = make_shadow(self.sprite)
        self.cx = spec.get('x', 0.5) * W
        self.cy = spec.get('y', 0.55) * H
        self.at = spec.get('at', 0.3 + 0.4 * index)
        self.enter = spec.get('enter', 'pop')
        self.depth = spec.get('depth', 1.0)
        self.float = spec.get('float', True)
        self.phase = index * 1.7

    def state(self, t):
        """Return (scale, dx, dy, alpha) at scene time t, or None before entry."""
        if t < self.at:
            return None
        p = clamp((t - self.at) / ENTER)
        s, dx, dy, a = 1.0, 0.0, 0.0, 1.0
        if self.enter == 'pop':
            s, a = max(0.01, out_back(p)), clamp(p * 3)
        elif self.enter == 'drop':
            dy, a = -(1 - out_bounce(p)) * H * 0.55, clamp(p * 4)
        elif self.enter == 'slide-left':    # enters from the left
            dx, a = -(1 - out_cubic(p)) * W * 0.35, clamp(p * 2.5)
        elif self.enter == 'slide-right':   # enters from the right
            dx, a = (1 - out_cubic(p)) * W * 0.35, clamp(p * 2.5)
        elif self.enter == 'slide-up':      # rises in from below
            dy, a = (1 - out_cubic(p)) * H * 0.35, clamp(p * 2.5)
        else:                               # fade
            a = out_cubic(p)
        return s, dx, dy, a


def make_scene(scene, index):
    dur = scene.get('duration', 5)
    voice = Path(f"audio/{scene['id']}.mp3")
    audio = None
    if voice.exists():
        audio = AudioFileClip(str(voice))
        dur = max(dur, audio.duration + 0.7)

    bg_name = args.bg or scene['background']
    bg = Image.open(f'backgrounds/{bg_name}.jpg').convert('RGB')
    big = bg.resize((int(W * 1.08), int(H * 1.08)), Image.LANCZOS)
    ex, ey = big.width - W, big.height - H
    elements = [Element(s, i) for i, s in enumerate(scene['elements'])]
    title = title_sprite(scene['title']) if scene.get('title') else None

    def frame(t):
        prog = t / dur
        d = in_out(prog)
        ox, oy = int(ex * (0.15 + 0.7 * d)), int(ey * (0.7 - 0.4 * d))
        base = big.crop((ox, oy, ox + W, oy + H))

        for el in elements:
            st = el.state(t)
            if st is None:
                continue
            s, dx, dy, a = st
            if el.float:
                settle = clamp((t - el.at - ENTER) / 0.5)
                dy += math.sin(t * 1.6 + el.phase) * 6 * K * settle
            dx += -(prog - 0.5) * 30 * K * el.depth  # parallax against the background

            w, h = max(1, int(el.sprite.width * s)), max(1, int(el.sprite.height * s))
            spr = el.sprite if (w, h) == el.sprite.size else el.sprite.resize((w, h), Image.BILINEAR)
            sw, sh_ = max(1, int(el.shadow.width * s)), max(1, int(el.shadow.height * s))
            shd = el.shadow if (sw, sh_) == el.shadow.size else el.shadow.resize((sw, sh_), Image.BILINEAR)
            if a < 1:
                spr, shd = fade(spr, a), fade(shd, a)

            x, y = int(el.cx + dx - w / 2), int(el.cy + dy - h / 2)
            sp = int(el.pad * s)
            base.paste(shd, (x - sp + int(16 * K * s), y - sp + int(26 * K * s)), shd)
            base.paste(spr, (x, y), spr)

        if title:
            pin = clamp((t - 0.2) / 0.5)
            pout = clamp((dur - t - 0.1) / 0.4)
            a = out_cubic(pin) * pout
            if a > 0:
                tt = fade(title, a) if a < 1 else title
                tx = int(W / 2 - title.width / 2)
                ty = int(H * 0.88 - title.height / 2 + (1 - out_cubic(pin)) * 30 * K)
                base.paste(tt, (tx, ty), tt)
        return np.asarray(base)

    clip = VideoClip(frame, duration=dur).set_fps(FPS)
    if audio is not None:
        clip = clip.set_audio(audio)
    if index > 0:
        clip = clip.add_mask().crossfadein(CROSSFADE)
    return clip


clips = [make_scene(sc, i) for i, sc in enumerate(recipe['scenes'])]
video = concatenate_videoclips(clips, method='compose', padding=-CROSSFADE)

music = Path('audio/music.mp3')
if music.exists():
    bed = audio_loop(AudioFileClip(str(music)).volumex(0.12), duration=video.duration)
    bed = audio_fadeout(bed, 2)
    tracks = [bed] + ([video.audio] if video.audio else [])
    video = video.set_audio(CompositeAudioClip(tracks))

Path('output').mkdir(exist_ok=True)
suffix = f'-{args.bg}' if args.bg else ''
out = f"output/{recipe['title'].lower().replace(' ', '-')}{suffix}.mp4"
video.write_videofile(out, fps=FPS, codec='libx264', audio_codec='aac')
print('video saved', out)
