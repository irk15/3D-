import json, sys
from pathlib import Path
from moviepy.editor import (ImageClip, CompositeVideoClip, concatenate_videoclips,
                            AudioFileClip, CompositeAudioClip)

FPS = 30
recipe = json.loads(Path(sys.argv[1]).read_text())
clips = []

for step in recipe['steps']:
    dur = step.get('duration', 5)
    base = ImageClip(f"scenes/{step['id']}.png").set_duration(dur)
    zoom = base.resize(lambda t: 1.0 + 0.06 * (t / dur))
    clip = CompositeVideoClip([zoom.set_position('center')], size=(1920, 1080))
    clip = clip.set_duration(dur).fadein(0.4).fadeout(0.4)
    voice = Path(f"audio/{step['id']}.mp3")
    if voice.exists():
        clip = clip.set_audio(AudioFileClip(str(voice)))
    clips.append(clip)

video = concatenate_videoclips(clips, method='compose')
music = Path('audio/music.mp3')
if music.exists():
    bed = AudioFileClip(str(music)).volumex(0.12).set_duration(video.duration)
    tracks = [bed] + ([video.audio] if video.audio else [])
    video = video.set_audio(CompositeAudioClip(tracks))

Path('output').mkdir(exist_ok=True)
out = f"output/{recipe['title'].lower().replace(' ', '-')}.mp4"
video.write_videofile(out, fps=FPS, codec='libx264', audio_codec='aac')
print('video saved', out)
