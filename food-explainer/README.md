# food-explainer

Flow makes single illustrated assets on white. The pipeline cuts them out and animates each one over a background.

## Run

From this folder, with `python flow-bridge/server.py` running and a Flow tab open:

1. `python scripts/queue_recipe.py recipes/omelet.json` sends every asset prompt to Flow (assets you already have are skipped).
2. `python scripts/remove_bg.py` turns the images in `inbox/` into transparent PNGs in `cutouts/`.
3. `python scripts/render.py recipes/omelet.json` renders `output/omelet.mp4`.

Useful flags for render.py: `--bg wood` swaps every backdrop, `--width 960` makes a fast draft.

If Flow returns several images per prompt they are saved as `name-v1.png`, `name-v2.png`. The renderer uses `-v1` unless an element sets `"variant": 2`.

## Recipe format

- `style_prefix`: added to every asset prompt so the whole set matches.
- `assets`: `name -> what to draw`. One object per asset, reused across scenes and videos.
- `scenes`: each has `id`, `title`, `narration`, `background`, `duration` and `elements`.
- element: `asset`, `x` and `y` (0 to 1, centre of the asset), `scale` (height as a fraction of the frame), `enter` (`pop`, `drop`, `slide-left`, `slide-right`, `slide-up`, `fade`), `at` (seconds into the scene), optional `depth` for parallax and `float` (true by default).

Put narration in `audio/<scene id>.mp3` (a scene stretches to fit it) and a music bed in `audio/music.mp3`.
