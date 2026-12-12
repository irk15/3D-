# Scrapyard Rumble

8-car arena combat in the browser. Guns, rams, boost, dent damage, and bots that fill every empty seat, so there is no lobby.
Original game inspired by the "vehicular combat" genre; all code and art here are new.

**Play:** https://irk15.github.io/3D-/scrapyard-rumble/

## Controls
- Drive: W A S D / arrow keys, left stick (touch), or gamepad
- Fire: Space / click (guns overheat, so fire in bursts)
- Boost + ram: Shift (boosted rams hit much harder)
- Flip upright: R
- Mute: M, performance report: F8

## How it is built
- `sim.js` + `bots.js`: the whole simulation (Rapier raycast vehicles, weapons, damage, match rules, bots). No DOM and no three.js, so it can run in a worker or on Node.
- `gfx.js`: three.js rendering. Dents are real vertex displacement where a hit lands, plus scorch darkening. Particles, tracers, sky shader and an environment map generated from that sky.
- `hud.js`, `input.js`, `audio.js`: overlay and minimap, keyboard/touch/gamepad, procedural WebAudio engine and effects.
- `main.js`: fixed 60 Hz sim step with render interpolation, dynamic resolution and a quality ladder (shadows drop last).
- No build step: plain ES modules with an import map. `vendor/` holds three.js r187 and Rapier (compat WASM build).

## Not done yet
Online multiplayer (the sim is built so a server could run it authoritatively), more maps, and proper car models.
