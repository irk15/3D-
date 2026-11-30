# lib/ — shared 3D pieces
- `atmosphere.js` — physical sky with clouds, stars and moon, real sun path for a latitude/date, seasons (autumn leaves, bare winter trees, snow cover), weather (clear, cloudy, rain, snow, fog), wet-road shading, texel-snapped sun shadows, sky-based reflections. Ported from `montreal/`. `liveWeather()` reads current conditions from Open-Meteo.
- `relaypeer.js` (with `mqtt-lite.js`, `relay-audio.js`) — PeerJS-compatible multiplayer and voice with an encrypted, no-login backup relay through free public MQTT brokers. Needs a `peerjs` import-map entry; pass `relayKey` and share it in the invite link. Used by `bumper-brawl/` and `air-hockey/`.
- `mirror.js` — planar lake/river mirror (desktop).
Used by `toronto-city/`. Montréal and the other cities can import these instead of keeping their own copies.
