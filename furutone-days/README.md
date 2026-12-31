# Furutone Days (古利根日和)

A walkable 3D town built from the real map of central Kasukabe, Saitama. Static files, no build step.

- `index.html`, `js/`: the game. `worker.js` builds houses and streets, `shaders.js` and `paint.js` make the painted look, `walk.js` handles movement, `vr.js` is the Quest 3 (WebXR) mode with its own controls and a lighter quality level.
- `data/`: generated town data and baked light for morning, evening and night.
- `tools/`: `merge.py` joins raw OpenStreetMap downloads into `osm.json`; `gen.mjs` turns that into `data/`. After running it, store `ground.bin` as base64 in `terrain.json` (`{"b64": ...}`). Needs `earcut`, `polygon-clipping` and `sharp`.

Map data © OpenStreetMap contributors, ODbL. House details, walls and shop names are imagined. An unofficial fan project, not connected with the makers of Crayon Shin-chan.
