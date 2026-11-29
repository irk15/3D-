# Food channel (code-rendered)
Same technique as ielts-channel: a canvas page (`engine/page.html`) is screenshotted per frame into ffmpeg, Kokoro `af_heart` narration, synthesized SFX + music (`engine/mix.py`).
Run: `python3 engine/run.py episodes/ep001-perfect-omelet.json --out out/ep001`
Brand name in `episodes/*.json` (`meta.brand`) is a placeholder.
## Asset credit
3D icons in `engine/assets/` are Microsoft Fluent UI Emoji (MIT License, https://github.com/microsoft/fluentui-emoji). Fonts: Inter, Gelasio, Lora (SIL OFL).
