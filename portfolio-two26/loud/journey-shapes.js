// Where every pixel goes at each stop. Each shape returns N points (x, y, z) in a space about 4 units
// across, its numbered parts (spots: [x, y, z, radius to light up, height of the number]), plus a "tone" per point: 0 quiet, 1 bright, 2 accent, 3 accent that travels (the flight path).
import land from './land.js?v=81';

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const jit = s => (rnd() - .5) * s;
const D = Math.PI / 180;

const dots = Uint8Array.from(atob(land), c => c.charCodeAt(0));
const view = new DataView(dots.buffer);
const LAND = Array.from({length: dots.length / 4}, (_, i) => [view.getInt16(i * 4, true) / 100, view.getInt16(i * 4 + 2, true) / 100]);

const AHMEDABAD = [23.02, 72.57], KINGSTON = [44.23, -76.49];
const onGlobe = (lat, lon, r) => [r * Math.cos(lat * D) * Math.sin(lon * D), r * Math.sin(lat * D), r * Math.cos(lat * D) * Math.cos(lon * D)];
// turn the globe so that (lat, lon) faces the viewer
function face([x, y, z], lat, lon) {
  const a = -lon * D, b = lat * D;
  const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a);
  return [x1, y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)];
}
const MID = (() => {
  const a = onGlobe(...AHMEDABAD, 1), b = onGlobe(...KINGSTON, 1), m = a.map((v, i) => v + b[i]), l = Math.hypot(...m);
  return [Math.asin(m[1] / l) / D, Math.atan2(m[0], m[2]) / D];
})();
const far = (lat1, lon1, lat2, lon2) => Math.hypot(lat1 - lat2, (lon1 - lon2) * Math.cos(lat1 * D));

function filler(N) {
  const pos = new Float32Array(N * 3), tone = new Float32Array(N);
  let n = 0;
  return {
    pos, tone,
    add(p, t) { if (n < N) { pos.set(p, n * 3); tone[n] = t; n++; } },
    left: () => N - n,
    // whatever is left becomes loose dust around the scene
    dust(spread = 5) { while (n < N) this.add([jit(spread), jit(spread * .65), jit(spread * .6) - .6], 0); return {pos, tone}; }
  };
}

function globe(N, lat, lon, {arc = false} = {}) {
  const f = filler(N), R = 1.28;
  const pin = (p, spread, count) => {
    for (let i = 0; i < count; i++) {
      const h = rnd();
      f.add(face(onGlobe(p[0] + jit(spread), p[1] + jit(spread), R * (1.004 + (i % 3 ? 0 : h * (arc ? .05 : .22)))), lat, lon), 2);
    }
  };
  pin(AHMEDABAD, 3, N * .02 | 0);
  if (arc) {
    pin(KINGSTON, 3, N * .02 | 0);
    const a = onGlobe(...AHMEDABAD, 1), b = onGlobe(...KINGSTON, 1);
    const w = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), M = N * .09 | 0;
    for (let i = 0; i < M; i++) {
      const t = i / M, s1 = Math.sin((1 - t) * w) / Math.sin(w), s2 = Math.sin(t * w) / Math.sin(w);
      const lift = R * (1.01 + Math.sin(t * Math.PI) * .3);
      const p = [0, 1, 2].map(k => (a[k] * s1 + b[k] * s2) * lift + jit(.018));
      f.add(face(p, lat, lon), 3 + t * .999);
    }
  }
  const share = Math.min(1, (f.left() * .82) / LAND.length);
  const copies = Math.max(1, Math.floor((f.left() * .82) / LAND.length));
  for (let c = 0; c < copies; c++) for (const [la, lo] of LAND) {
    if (c === 0 && rnd() > share) continue;
    const home = !arc && far(la, lo, 22, 79) < 11;
    f.add(face(onGlobe(la + jit(c ? 1 : .2), lo + jit(c ? 1 : .2), R), lat, lon), home ? 2 : 1);
  }
  while (f.left() > N * .05) { const y = rnd() * 2 - 1, r = Math.sqrt(1 - y * y), a = rnd() * 6.283; f.add([r * Math.cos(a) * R * .99, y * R * .99, r * Math.sin(a) * R * .99], 0); }
  return f.dust(5.5);
}

// draw with canvas 2D, then turn the inked pixels into points. Red ink means accent.
function ink(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true});
  paint(g);
  const d = g.getImageData(0, 0, w, h).data, out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] > 128) out.push([x, y, d[i] > 200 && d[i + 1] < 120 ? 2 : 1]);
  }
  return out;
}
function scatter(f, pts, count, place) {
  for (let i = 0; i < count && pts.length; i++) { const [x, y, t] = pts[(rnd() * pts.length) | 0]; f.add(place(x + jit(.9), y + jit(.9)), t); }
}

// ---- drawing kit: everything below is built from these ----
function kit(N) {
  const f = filler(N), n = share => N * share | 0;
  const line = (a, b, count, t, j = .01) => { for (let i = 0; i < count; i++) { const k = rnd(); f.add([a[0] + (b[0] - a[0]) * k + jit(j), a[1] + (b[1] - a[1]) * k + jit(j), a[2] + (b[2] - a[2]) * k + jit(j)], t); } };
  // a run of lines sharing `count` points by length
  const path = (pts, count, t, closed = false) => {
    const P = closed ? [...pts, pts[0]] : pts, L = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1], p[2] - P[i][2]));
    const sum = L.reduce((a, b) => a + b, 0);
    L.forEach((l, i) => line(P[i], P[i + 1], Math.round(count * l / sum), t));
  };
  const ring = (cx, cy, cz, rx, rz, count, t, ry = 0) => { for (let i = 0; i < count; i++) { const a = rnd() * 6.283; f.add([cx + Math.cos(a) * rx + jit(.01), cy + Math.sin(a) * ry + jit(.01), cz + Math.sin(a) * rz + jit(.01)], t); } };
  const box = (cx, cy, cz, w, h, d, count, t, edge = .7) => {
    for (let i = 0; i < count; i++) {
      const p = [jit(1), jit(1), jit(1)], axis = (rnd() * 3) | 0;
      p[axis] = rnd() < .5 ? -.5 : .5;
      if (rnd() < edge) p[(axis + 1) % 3] = rnd() < .5 ? -.5 : .5;
      f.add([cx + p[0] * w, cy + p[1] * h, cz + p[2] * d], t);
    }
  };
  const lathe = (profile, cx, cy, cz, count, band) => {
    for (let i = 0; i < count; i++) {
      const k = rnd() * (profile.length - 1), j = k | 0, u = k - j, a = rnd() * 6.283;
      const r = profile[j][0] + (profile[j + 1][0] - profile[j][0]) * u, y = profile[j][1] + (profile[j + 1][1] - profile[j][1]) * u;
      f.add([cx + r * Math.cos(a), cy + y, cz + r * Math.sin(a)], band && y > band[0] && y < band[1] ? 2 : 1);
    }
  };
  // a flat drawing (W x H canvas pixels, s units per pixel) placed in space, optionally turned
  const art = (W, H, paint, count, s, cx, cy, cz, turn = 0) => {
    const pts = ink(W, H, g => { g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.textAlign = 'center'; g.textBaseline = 'middle'; paint(g); });
    for (let i = 0; i < count && pts.length; i++) {
      const [x, y, t] = pts[(rnd() * pts.length) | 0], dx = (x + jit(.8) - W / 2) * s;
      f.add([cx + dx * Math.cos(turn), cy - (y + jit(.8) - H / 2) * s, cz - dx * Math.sin(turn) + jit(.008)], t);
    }
  };
  const floor = (y, w, d, count) => { for (let i = 0; i < count; i++) f.add([jit(w), y, jit(d)], 0); };
  return {f, n, line, path, ring, box, lathe, art, floor};
}
const RED = '#f40';
const rect = (g, x, y, w, h, r = 6) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
const fill = (g, x, y, w, h, red) => { g.fillStyle = red ? RED : '#fff'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; };
const text = (g, s, x, y, size, red) => { g.font = `800 ${size}px system-ui, sans-serif`; g.fillStyle = red ? RED : '#fff'; g.fillText(s, x, y); g.fillStyle = '#fff'; };
const disc = (g, x, y, r, red) => { g.fillStyle = red ? RED : '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; };
const stroke = (g, pts, red) => { g.strokeStyle = red ? RED : '#fff'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.strokeStyle = '#fff'; };
const browser = (g, W, H) => { rect(g, 3, 3, W - 6, H - 6, 10); fill(g, 3, 24, W - 6, 2); for (let i = 0; i < 3; i++) disc(g, 16 + i * 11, 14, 3); };

// Ahmedabad: the globe, a drawing board and the first tools
function ahmedabad(N) {
  const k = kit(N), {f} = k;
  const R = .92, cx = -1.2, cy = .12, place = p => { const q = face(p, 18, 74); return [q[0] + cx, q[1] + cy, q[2]]; };
  for (let i = 0; i < k.n(.2); i++) { const [la, lo] = LAND[(rnd() * LAND.length) | 0]; f.add(place(onGlobe(la + jit(.7), lo + jit(.7), R)), far(la, lo, 22, 79) < 11 ? 2 : 1); }
  for (let i = 0; i < k.n(.06); i++) { const g = i % 2, a = (rnd() * 12 | 0) * 30, b = rnd() * 360 - 180; f.add(place(g ? onGlobe(rnd() * 160 - 80, a, R * .995) : onGlobe((rnd() * 5 | 0) * 30 - 60, b, R * .995)), 0); }
  for (let i = 0; i < k.n(.035); i++) f.add(place(onGlobe(AHMEDABAD[0] + jit(2.5), AHMEDABAD[1] + jit(2.5), R * (1.005 + (i % 3 ? 0 : rnd() * .24)))), 2);
  k.ring(cx, cy, 0, R * 1.3, R * 1.3, k.n(.025), 0, R * .3);
  // drawing board with letterforms and construction lines
  k.art(240, 170, g => {
    rect(g, 3, 3, 234, 164, 8); text(g, 'Aa', 76, 74, 76);
    g.lineWidth = 1.4; for (const y of [44, 100]) stroke(g, [[14, y], [226, y]], true);
    for (const r of [34, 21, 13]) { g.beginPath(); g.arc(178, 72, r, 0, 7); g.stroke(); }
    stroke(g, [[144, 106], [212, 38]], true);
    for (let i = 0; i < 4; i++) fill(g, 18, 118 + i * 11, i % 2 ? 94 : 124, 3);
    rect(g, 158, 118, 62, 36, 3); stroke(g, [[158, 154], [178, 132], [192, 144], [204, 128], [220, 154]]);
  }, k.n(.27), .0075, .65, .05, .1, -.18);
  k.path([[-.2, -.62, .25], [1.5, -.62, -.06]], k.n(.018), 1);
  for (const x of [0, 1.3]) k.path([[x, -.62, .2 - x * .1], [x - .12, -1.35, .25]], k.n(.012), 1);
  // the toolkit: colour wheel, pen curve, pencil
  for (let i = 0; i < k.n(.06); i++) { const s = (rnd() * 12) | 0, a = (s + .12 + rnd() * .76) / 12 * 6.283, r = .17 + rnd() * .17; f.add([1.78 + Math.cos(a) * r, .95 + Math.sin(a) * r, 0], s % 3 === 0 ? 2 : s % 2 ? 1 : 0); }
  k.art(200, 90, g => { g.beginPath(); g.moveTo(12, 70); g.bezierCurveTo(50, -4, 130, 110, 188, 20); g.stroke(); stroke(g, [[28, 30], [96, 36]], true); for (const [x, y] of [[12, 70], [188, 20], [62, 33]]) rect(g, x - 6, y - 6, 12, 12, 1); disc(g, 28, 30, 5, true); disc(g, 96, 36, 5, true); }, k.n(.05), .0065, .62, 1.12, .2);
  k.art(30, 150, g => { rect(g, 6, 18, 18, 100, 3); stroke(g, [[6, 118], [15, 144], [24, 118]], true); fill(g, 6, 6, 18, 10, true); stroke(g, [[15, 18], [15, 118]]); }, k.n(.025), .0075, 1.82, -.42, .15);
  k.floor(-1.36, 4.2, 1.2, k.n(.03));
  return Object.assign(f.dust(5.6), {spots: {study: [.65, .05, .15, 1.0, .88], craft: [1.7, .95, 0, .6, 1.38], city: [...place(onGlobe(...AHMEDABAD, R * 1.12)), .7]}});
}

// TCS: layers of enterprise screens, and the team they ran through
function screens(N) {
  const k = kit(N), {f} = k;
  k.art(300, 200, g => { browser(g, 300, 200); for (let i = 0; i < 6; i++) fill(g, 14, 38 + i * 19, 38, 5, i === 1); fill(g, 62, 26, 2, 170); for (let i = 0; i < 3; i++) { rect(g, 74 + i * 74, 36, 64, 38, 5); text(g, ['A', 'B', 'C'][i], 88 + i * 74, 55, 15, i === 2); fill(g, 100 + i * 74, 50, 30, 4); fill(g, 100 + i * 74, 60, 20, 3); }
    [30, 52, 42, 70, 58, 84].forEach((h, i) => fill(g, 76 + i * 20, 178 - h, 11, h, i === 5)); stroke(g, [[200, 160], [220, 140], [236, 148], [256, 112], [284, 94]], true); fill(g, 74, 84, 90, 6); }, k.n(.23), .0066, .12, .42, -.4);
  k.art(150, 220, g => { browser(g, 150, 220); rect(g, 16, 34, 118, 46, 4); stroke(g, [[20, 76], [52, 50], [76, 68], [96, 44], [130, 76]]); disc(g, 112, 46, 6, true); fill(g, 30, 90, 90, 8); for (let i = 0; i < 6; i++) fill(g, 18, 108 + i * 11, i % 3 === 2 ? 76 : 114, 3); fill(g, 40, 178, 70, 18, true); for (let i = 0; i < 4; i++) disc(g, 51 + i * 16, 207, 4); }, k.n(.19), .0072, -1.45, .02, .3, .45);
  k.art(180, 210, g => { browser(g, 180, 210); for (let i = 0; i < 4; i++) { disc(g, 30 + i * 40, 42, 7, i < 2); if (i < 3) fill(g, 40 + i * 40, 41, 20, 2); } text(g, 'RENEWAL', 62, 68, 17); for (let i = 0; i < 3; i++) { fill(g, 18, 84 + i * 31, 40, 4); rect(g, 18, 92 + i * 31, 144, 17, 4); } rect(g, 18, 180, 54, 18, 4); fill(g, 98, 180, 64, 18, true); }, k.n(.2), .0072, 1.4, .02, .35, -.45);
  // the team the work went through
  const nodes = [['DESIGN', -1.05], ['CODE', -.35], ['QA', .35], ['BUSINESS', 1.05]];
  k.path(nodes.map(([, x]) => [x, -1.18, .45]), k.n(.02), 0);
  nodes.forEach(([s, x], i) => { k.art(120, 44, g => { rect(g, 3, 3, 114, 38, 18); text(g, s, 60, 23, 19, i === 0); }, k.n(.026), .0052, x, -1.18, .46); k.line([x, -1.05, .45], [.12, -.3, -.3], k.n(.006), 0); });
  k.floor(-1.45, 4.2, 1.6, k.n(.025));
  return Object.assign(f.dust(5.6), {spots: {email: [-1.45, .12, .3, .75, .98], renewal: [1.4, .1, .35, .75, .96], bank: [.12, .75, -.4, .8, 1.24], kerala: [0, -1.18, .45, .95, -.9]}});
}

// College: the building, the UX double diamond and the marketing funnel
function college(N) {
  const k = kit(N), {f} = k;
  k.box(-1.25, -.55, -.2, 1.25, .9, .45, k.n(.07), 1, .88);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (const x of [-1.65 + i * .15, -1.13 + i * .15]) k.box(x, -.75 + j * .34, .04, .08, .16, .01, k.n(.0032), (i + j) % 3 ? 1 : 2, 1);
  k.path([[-1.62, -.1, .12], [-1.25, .22, .12], [-.88, -.1, .12]], k.n(.028), 2, true);
  for (let i = 0; i < 4; i++) k.line([-1.47 + i * .147, -1, .14], [-1.47 + i * .147, -.1, .14], k.n(.007), 1);
  k.art(250, 34, g => text(g, 'ST. LAWRENCE', 125, 18, 25), k.n(.045), .0055, -1.25, -1.22, .2);
  // double diamond
  const dia = (x0, t) => { const L = [x0, .68, .1], R = [x0 + 1.1, .68, .1], T = [x0 + .55, 1.14, .1], B = [x0 + .55, .22, .1]; k.path([L, T, R, B], k.n(.05), t, true); k.line(T, B, k.n(.008), 0); k.path([L, [x0 + .55, .68, .55], R, [x0 + .55, .68, -.35]], k.n(.018), 0, true); };
  dia(-.35, 1); dia(.75, 2);
  k.art(380, 30, g => ['DISCOVER', 'DEFINE', 'DEVELOP', 'DELIVER'].forEach((s, i) => text(g, s, 48 + i * 95, 16, 16, i > 1)), k.n(.075), .0061, .75, 1.38, .1);
  // funnel
  [['REACH', .8], ['ENGAGE', .58], ['CONVERT', .37]].forEach(([s, r], i) => {
    const y = -.28 - i * .38;
    k.ring(.75, y, 0, r, r * .45, k.n(.035), i === 2 ? 2 : 1);
    k.art(130, 30, g => text(g, s, 65, 16, 24, i === 2), k.n(.032), .0056, .75, y - .2, r * .45 + .06);
    if (i < 2) for (const sx of [-1, 1]) k.line([.75 + sx * r, y, 0], [.75 + sx * [.58, .37][i], y - .38, 0], k.n(.007), 0);
  });
  for (let i = 0; i < k.n(.035); i++) { const u = rnd(), r = (1 - u) * .6 * rnd(), a = rnd() * 6.283; f.add([.75 + r * Math.cos(a), -.2 - u * 1.0, r * Math.sin(a) * .5], 2); }
  // a persona card
  k.art(130, 100, g => { rect(g, 3, 3, 124, 94, 8); disc(g, 30, 32, 14, true); fill(g, 54, 22, 60, 6); fill(g, 54, 35, 44, 4); for (let i = 0; i < 3; i++) fill(g, 18, 60 + i * 12, 94 - i * 16, 4); }, k.n(.04), .0062, -1.45, .8, .1, .25);
  k.floor(-1.45, 4.2, 1.4, k.n(.025));
  return Object.assign(f.dust(5.6), {spots: {program: [-1.25, -.45, 0, .9, .36], ux: [.75, .75, .1, 1.15, .68], marketing: [.75, -.75, 0, .9, -.08]}});
}

// Studio: SpikeShields up front, then Q-Bite, the air cooler, Butterlicious and the local businesses
function studio(N) {
  const k = kit(N), {f} = k;
  // the featured storefront, biggest and placed first so it gets all of its dots
  k.art(260, 190, g => {
    browser(g, 260, 190); text(g, 'SPIKESHIELDS', 130, 56, 33, true); fill(g, 70, 78, 120, 4);
    g.beginPath(); g.moveTo(40, 98); g.lineTo(100, 98); g.lineTo(88, 170); g.lineTo(52, 170); g.closePath(); g.stroke();
    disc(g, 70, 134, 13, true);
    fill(g, 124, 104, 110, 7); fill(g, 124, 120, 84, 6); fill(g, 124, 134, 96, 6); fill(g, 124, 152, 74, 20, true);
  }, k.n(.27), .0063, -.98, .42, .15, .16);
  // Butterlicious, a smaller set
  k.lathe([[0, 0], [.15, 0], [.16, .04], [.16, .47], [.12, .56], [.055, .61], [.055, .69], [.075, .69], [.075, .79], [0, .79]], -1.38, -1.05, .3, k.n(.045), [.14, .35]);
  k.lathe([[0, 0], [.18, 0], [.19, .03], [.19, .19], [.2, .2], [.2, .28], [0, .28]], -.99, -1.05, .48, k.n(.035), [.05, .14]);
  k.lathe([[0, 0], [.11, 0], [.11, .14], [.12, .15], [.12, .2], [0, .2]], -.68, -1.05, .3, k.n(.017), [.03, .09]);
  // Q-Bite storefront
  k.art(220, 190, g => { rect(g, 6, 8, 208, 176, 6); text(g, 'Q-BITE', 110, 36, 34, true); fill(g, 6, 62, 208, 3); for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(19 + i * 26, 66, 13, 0, Math.PI); g.stroke(); if (i % 2 === 0) fill(g, 7 + i * 26, 62, 24, 6, true); } rect(g, 22, 96, 104, 58, 4); fill(g, 22, 125, 104, 2); for (let i = 0; i < 3; i++) disc(g, 42 + i * 32, 114, 8); rect(g, 146, 92, 52, 92, 3); disc(g, 156, 140, 3, true); }, k.n(.11), .0044, .38, .62, -.4);
  // air cooler with its fan
  k.box(.8, -.55, .1, .56, .98, .36, k.n(.07), 1, .86);
  for (const r of [.2, .12]) k.ring(.8, -.3, .3, r, 0, k.n(.018), 1, r);
  for (let i = 0; i < k.n(.025); i++) { const u = rnd(), a = (rnd() * 4 | 0) * 1.571 + u * 1.2; f.add([.8 + Math.cos(a) * u * .17 + jit(.03), -.3 + Math.sin(a) * u * .17 + jit(.03), .3], 2); }
  for (let i = 0; i < 6; i++) k.line([.6, -.62 - i * .06, .29], [1, -.62 - i * .06, .29], k.n(.006), 1);
  for (const x of [.58, 1.02]) k.ring(x, -1.08, .28, .045, 0, k.n(.004), 1, .045);
  for (let i = 0; i < 3; i++) for (let j = 0; j < k.n(.008); j++) { const u = rnd(); f.add([1.14 + u * .42, -.3 - (i - 1) * .13 + Math.sin(u * 9) * .035, .3], 0); }
  // the local businesses
  ['KLAVER', 'G&J', 'SOLAREZ'].forEach((s, i) => k.art(130, 70, g => { rect(g, 3, 3, 124, 64, 7); disc(g, 18, 18, 6, true); text(g, s, 65, 36, 23); fill(g, 34, 54, 62, 3); }, k.n(.036), .0058, 1.52, .98 - i * .46, 0, -.28));
  k.floor(-1.12, 4.2, 1.4, k.n(.03));
  return Object.assign(f.dust(5.6), {spots: {spike: [-.98, .42, .15, .9, 1.2], qbite: [.38, .62, -.4, .55, .1], cooler: [.8, -.55, .15, .7, .1], butter: [-1.05, -.7, .35, .55, -.2], small: [1.52, .52, 0, .75, 1.36]}});
}

// Toronto: skyline and CN Tower behind, a furniture shoot in front
// The employer's own logo, from the supplied image, laid out as a grid of dots in its own colours.
// Tones below zero are those fixed colours: -1 yellow, -2 black, -3 red.
function badge(f, img, count, cx, cy, cz, width) {
  const w = 240, h = Math.round(w * img.height / img.width);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const inside = d.reduce((n, v, i) => n + (i % 4 === 3 && v > 128 ? 1 : 0), 0);
  const step = Math.sqrt(inside / count);
  for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
    const i = ((y | 0) * w + (x | 0)) * 4, [r, gr, b, a] = d.subarray(i, i + 4);
    if (a < 128) continue;
    const tone = r + gr + b < 260 ? -2 : gr < 140 ? -3 : -1;
    f.add([cx + (x / w - .5) * width + jit(.002), cy - (y - h / 2) / w * width + jit(.002), cz], tone);
  }
}

function toronto(N, logo) {
  const k = kit(N), {f} = k, base = -1.05;
  // the employer's logo, lit above the skyline; placed first so it always gets all of its dots
  if (logo) badge(f, logo, k.n(.13), -.9, 1.1, .25, .84);
  const tube = (r0, r1, y0, y1, cx, cz, count, t) => { for (let i = 0; i < count; i++) { const u = rnd(), r = r0 + (r1 - r0) * u, a = rnd() * 6.283; f.add([cx + r * Math.cos(a), y0 + (y1 - y0) * u, cz + r * Math.sin(a)], t); } };
  const tx = .5, tz = -.8;
  tube(.17, .06, base, .62, tx, tz, k.n(.055), 1);
  tube(.07, .27, .62, .73, tx, tz, k.n(.018), 2);
  tube(.27, .2, .73, .87, tx, tz, k.n(.025), 2);
  tube(.055, .045, .87, 1.22, tx, tz, k.n(.01), 1);
  tube(.09, .07, 1.22, 1.29, tx, tz, k.n(.006), 1);
  tube(.02, .004, 1.29, 1.82, tx, tz, k.n(.012), 1);
  [[-1.85, .85, .3], [-1.48, 1.35, .28], [-1.12, 1.0, .32], [-.7, 1.65, .3], [-.3, 1.15, .34], [.08, .72, .24], [.98, 1.28, .3], [1.36, .9, .3], [1.76, 1.15, .3]].forEach(([x, h, w], i) => {
    const z = -1.0 - (i % 3) * .14;
    k.box(x, base + h / 2, z, w, h, .28, k.n(.012 * h), 0, .93);
    for (let y = base + .14; y < base + h - .08; y += .13) for (let c = -1; c <= 1; c++) if (rnd() < .55) k.box(x + c * w * .26, y, z + .15, .045, .05, .005, k.n(.0009), rnd() < .22 ? 2 : 1, 1);
  });
  // sofa with a floor lamp
  const sx = -.75, sz = .7, S = (x, y, z, w, h, d, share, t = 2) => k.box(sx + x * .7, base - .12 + y * .7, sz + z * .7, w * .7, h * .7, d * .7, k.n(share * .7), t, .75);
  S(0, .18, 0, 1.5, .2, .6, .045); S(0, .48, -.27, 1.5, .44, .16, .038); S(-.84, .3, 0, .18, .44, .64, .022); S(.84, .3, 0, .18, .44, .64, .022);
  S(-.37, .34, .04, .7, .12, .5, .018); S(.37, .34, .04, .7, .12, .5, .018);
  for (const x of [-.78, .78]) for (const z of [-.2, .22]) S(x, .035, z, .07, .09, .07, .0025, 1);
  k.line([-1.65, base - .15, .55], [-1.65, .1, .55], k.n(.012), 1);
  k.lathe([[.2, 0], [.1, .22]], -1.65, .08, .55, k.n(.018));
  // automation: two gears turning work through
  const gear = (x, y, z, r, teeth, t) => {
    k.ring(x, y, z, r, 0, k.n(.1 * r), t, r);
    k.ring(x, y, z, r * .38, 0, k.n(.035 * r), 1, r * .38);
    for (let i = 0; i < teeth; i++) { const a = i / teeth * 6.283, c = Math.cos(a), n = Math.sin(a); k.path([[x + c * r - n * .035, y + n * r + c * .035, z], [x + c * (r + .09), y + n * (r + .09), z], [x + c * r + n * .035, y + n * r - c * .035, z]], k.n(.0045), t); }
  };
  gear(.36, -.52, .8, .24, 10, 2);
  gear(.64, -.86, .8, .15, 8, 1);
  // the code editor
  k.art(240, 170, g => {
    browser(g, 240, 170); text(g, '</>', 202, 150, 30, true);
    [[0, 58], [1, 92], [2, 74], [2, 112], [1, 46], [1, 86], [0, 30]].forEach(([indent, w], i) => { fill(g, 16, 36 + i * 17, 8, 5); fill(g, 34 + indent * 18, 36 + i * 17, w * .5, 6, i % 3 === 1); fill(g, 40 + indent * 18 + w * .5, 36 + i * 17, w * .6, 6); });
  }, k.n(.13), .0051, 1.42, -.36, .65, -.3);
  k.floor(base - .2, 4.4, 2.1, k.n(.025));
  return Object.assign(f.dust(5.6), {spots: {brand: [-.9, 1.1, .25, .55, .72], code: [1.42, -.36, .65, .75, .18], automation: [.46, -.66, .8, .5, -.16], sofa: [-.75, -.85, .75, .75, -.36], city: [.5, .85, -.8, 1.0, 1.2]}});
}

export function build(N, want, logo) {
  seed = 7;
  const scenes = {0: ahmedabad, 2: screens, 4: college, 6: studio, 7: toronto};
  return want.map(i => scenes[i](N, logo));
}
