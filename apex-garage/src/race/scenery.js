// Scenery realism pass for race mode: PBR facades, skyline, terrain, ocean, vegetation, port detail, clouds, road wear.
// Everything is procedural (no downloads) and built from instanced or merged geometry to keep draw calls low.
import * as THREE from 'three';
import { detail } from './pbr.js';

const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// seeded value noise + fBm
function noiseFn(seed) {
  const r = rng(seed), T = new Float32Array(65536);
  for (let i = 0; i < T.length; i++) T[i] = r();
  const at = (x, y) => T[((y & 255) << 8) | (x & 255)], sm = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), xf), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), xf), yf);
  };
}
const fbm = (n, x, y, o = 5) => { let a = 0.5, f = 1, s = 0; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f); f *= 2; a *= 0.5; } return s; };

function tex(w, h, draw, { srgb = true, repeat, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(...repeat);
  return t;
}

/* ───────── PBR building facade: albedo + roughness/metalness + emissive windows, tiled by building size ───────── */
export function facadeMaterial(lit = 0.32, facadeCol = '#16171d') {
  const r = rng(Math.floor(lit * 1000) + facadeCol.length * 7 + facadeCol.charCodeAt(2));
  const CELL = 64, N = 8;
  const albedo = tex(512, 512, (g) => {
    g.fillStyle = facadeCol; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.035})`; g.fillRect(r() * 512, r() * 512, 2, 2); }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x * CELL, Y = y * CELL;
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(X, Y + CELL - 6, CELL, 6); // floor slab
      const gr = g.createLinearGradient(0, Y + 10, 0, Y + 54);
      gr.addColorStop(0, '#1d3049'); gr.addColorStop(0.55, '#0d1624'); gr.addColorStop(1, '#070b12');
      g.fillStyle = '#2d333d'; g.fillRect(X + 6, Y + 8, CELL - 12, 46); // frame
      g.fillStyle = gr; g.fillRect(X + 9, Y + 11, CELL - 18, 40);
      g.fillStyle = 'rgba(190,220,255,.10)'; g.beginPath(); g.moveTo(X + 9, Y + 38); g.lineTo(X + 30, Y + 11); g.lineTo(X + 42, Y + 11); g.lineTo(X + 9, Y + 51); g.fill(); // sky glint
      g.fillStyle = '#2d333d'; g.fillRect(X + CELL / 2 - 1, Y + 11, 2, 40); // mullion
      const k = r();
      if (k < 0.14) { g.fillStyle = 'rgba(210,205,190,.55)'; g.fillRect(X + 9, Y + 11, CELL - 18, 10 + r() * 22); for (let b = 0; b < 40; b += 4) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(X + 9, Y + 12 + b, CELL - 18, 1); } }
      else if (k < 0.2) { g.fillStyle = `hsla(${r() * 360},40%,40%,.4)`; g.fillRect(X + 9, Y + 11, CELL - 18, 40); }
    }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(0,0,0,${0.05 + r() * 0.08})`; g.fillRect(r() * 512, 0, 1 + r() * 3, 120 + r() * 392); } // rain streaks
  });
  const orm = tex(512, 512, (g) => {
    g.fillStyle = 'rgb(255,214,30)'; g.fillRect(0, 0, 512, 512); // wall: rough, dielectric
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { g.fillStyle = 'rgb(255,30,225)'; g.fillRect(x * CELL + 9, y * CELL + 11, CELL - 18, 40); } // glass: smooth, metal-like
  }, { srgb: false });
  const win = tex(512, 512, (g) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const k = r();
      if (k < lit) {
        g.fillStyle = k < 0.05 * lit / 0.3 ? '#7fe9ff' : k < 0.08 * lit / 0.3 ? '#ff7ad9' : `hsl(${32 + r() * 18},${70 + r() * 20}%,${48 + r() * 28}%)`;
        g.fillRect(x * 32 + 8, y * 32 + 7, 16, 18);
        g.fillStyle = 'rgba(0,0,0,.35)'; if (r() < 0.3) g.fillRect(x * 32 + 8, y * 32 + 7, 16, 5 + r() * 8); // blinds
      }
    }
  });
  // height map aligned with the albedo: recessed glass, raised frames/mullions/slabs, so facades catch light at grazing angles
  const bump = tex(512, 512, (g) => {
    g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const X = x * CELL, Y = y * CELL;
      g.fillStyle = '#c8c8c8'; g.fillRect(X, Y + CELL - 6, CELL, 6);
      g.fillStyle = '#dcdcdc'; g.fillRect(X + 6, Y + 8, CELL - 12, 46);
      g.fillStyle = '#383838'; g.fillRect(X + 9, Y + 11, CELL - 18, 40);
      g.fillStyle = '#e6e6e6'; g.fillRect(X + CELL / 2 - 1, Y + 11, 2, 40);
    }
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},.05)`; g.fillRect(r() * 512, r() * 512, 2, 2); }
  }, { srgb: false });
  const mat = new THREE.MeshStandardMaterial({ map: albedo, bumpMap: bump, bumpScale: 2.2, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, emissiveMap: win, emissive: new THREE.Color(1.7, 1.7, 1.7), envMapIntensity: 1.1 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 bs = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vec2 bo = instanceMatrix[3].xz * 0.0137;
      #else
        vec3 bs = vec3(1.0); vec2 bo = vec2(0.0);
      #endif
      vec3 bn = abs(normal);
      vec2 buv = bn.y > 0.5 ? vec2(0.01) : (bn.x > 0.5 ? vec2(uv.x * bs.z, uv.y * bs.y) : vec2(uv.x * bs.x, uv.y * bs.y));
      buv = buv / vec2(32.0, 32.0) + bo;
      #ifdef USE_MAP
        vMapUv = buv * 2.0;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv = buv * 2.0;
      #endif
      #ifdef USE_METALNESSMAP
        vMetalnessMapUv = buv * 2.0;
      #endif
      #ifdef USE_EMISSIVEMAP
        vEmissiveMapUv = buv;
      #endif
      #ifdef USE_BUMPMAP
        vBumpMapUv = buv * 2.0;
      #endif`);
  };
  return detail(mat, { scale: 0.035, amp: 0.18, rough: 0.2, bump: 0.25, bumpScale: 6, grime: 0.9 });
}

/* ───────── shipping container paint, ribs, rust and ID stencil ───────── */
export function containerMaterial() {
  const r = rng(42);
  const map = tex(512, 128, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 10) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 6, 3, h - 12); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 3, 6, 2, h - 12); }
    g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${90 + r() * 60},${40 + r() * 20},10,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 3); }
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 15px Arial'; g.fillText('APXU 482913 4', 40, 30); g.fillRect(w - 80, 26, 40, 3);
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(w / 2 - 1, 8, 2, h - 16);
  });
  const bump = tex(512, 128, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { g.fillStyle = '#202020'; g.fillRect(x, 6, 3, h - 12); g.fillStyle = '#e0e0e0'; g.fillRect(x + 3, 6, 2, h - 12); } }, { srgb: false });
  return detail(new THREE.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.55, metalness: 0.5, envMapIntensity: 0.9 }), { scale: 0.4, amp: 0.2, rough: 0.35, bump: 0.3, bumpScale: 30, grime: 0.5 });
}

/* ───────── helpers ───────── */
function stripMesh(c, a, b, ya, yb, mat, vLen, o = {}) {
  const { P, L, N, SEG } = c.tr;
  const pos = new Float32Array((N + 1) * 6), uv = new Float32Array((N + 1) * 4), idx = [];
  for (let i = 0; i <= N; i++) {
    const p = P[i % N], l = L[i % N], v = (i * SEG) / vLen;
    pos.set([p.x + l.x * a, (o.abs ? 0 : p.y) + ya, p.z + l.z * a, p.x + l.x * b, (o.absB ? 0 : p.y) + yb, p.z + l.z * b], i * 6);
    uv.set(o.vertical ? [v, 0, v, 1] : [0, v, 1, v], i * 4);
    if (i < N) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; c.scene.add(m);
  return m;
}
const mat4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), vA = new THREE.Vector3(), vS = new THREE.Vector3(), yAxis = new THREE.Vector3(0, 1, 0), eul = new THREE.Euler();
const put = (mesh, i, x, y, z, ry, sx, sy = sx, sz = sx, rx = 0, rz = 0) => {
  quat.setFromEuler(eul.set(rx, ry, rz)); mesh.setMatrixAt(i, mat4.compose(vA.set(x, y, z), quat, vS.set(sx, sy, sz)));
};
function mergeGeoms(list) { // minimal merge for non-indexed position/normal/color
  let n = 0; for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of list) {
    const cnt = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    if (g.attributes.color) col.set(g.attributes.color.array, o * 3); else col.fill(1, o * 3, (o + cnt) * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    o += cnt;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  m.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return m;
}
function paint(geom, hex) { const c = new THREE.Color(hex), a = new Float32Array(geom.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); geom.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geom; }
function bake(geom) { return geom.index ? geom.toNonIndexed() : geom; }

/* ───────── effects shared by every theme ───────── */
function roadWear(c) {
  const r = rng(7);
  const wear = tex(256, 1024, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    // two rubbered racing lines with marbles at the edges, patches and cracks
    for (const cx of [0.37, 0.63]) { const gr = g.createLinearGradient((cx - 0.09) * w, 0, (cx + 0.09) * w, 0); gr.addColorStop(0, '#000'); gr.addColorStop(0.5, '#6a6a6a'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect((cx - 0.09) * w, 0, 0.18 * w, h); }
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.18})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 26; y += 8 + r() * 24; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.15})`; g.fillRect(r() * w * 0.8, r() * h, 30 + r() * 80, 20 + r() * 70); }
  }, { srgb: false });
  const m = new THREE.MeshStandardMaterial({ color: 0x000000, alphaMap: wear, transparent: true, opacity: 0.55, roughness: 0.75, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  stripMesh(c, -7.6, 7.6, 0.045, 0.045, m, 30);
}

function clouds(c, tint, opacity = 0.9) {
  const n = noiseFn(11);
  const t = tex(512, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = (y / h); let v = fbm(n, x / 45, y / 30, 5); v = clamp((v - 0.46) * 3.2, 0, 1) * Math.sin(e * Math.PI) ** 0.6;
      const k = (y * w + x) * 4; img.data[k] = 255; img.data[k + 1] = 255; img.data[k + 2] = 255; img.data[k + 3] = v * 255;
    }
    g.putImageData(img, 0, 0);
  }, { aniso: 2 });
  const m = new THREE.MeshBasicMaterial({ map: t, color: tint, transparent: true, opacity, depthWrite: false, fog: false, side: THREE.BackSide });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1440, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42), m);
  dome.position.set(c.cx, -20, c.cz); dome.renderOrder = -1; c.scene.add(dome);
  return dome;
}

function waveNormal() {
  const n = noiseFn(5), H = 256, hgt = new Float32Array(H * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) hgt[y * H + x] = fbm((a, b) => n(a, b), x / 24, y / 24, 4) * 0.6 + fbm(n, x / 7 + 40, y / 7, 3) * 0.4;
  const t = tex(H, H, (g) => {
    const img = g.createImageData(H, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) {
      const dx = hgt[y * H + ((x + 1) % H)] - hgt[y * H + ((x + H - 1) % H)], dy = hgt[((y + 1) % H) * H + x] - hgt[((y + H - 1) % H) * H + x];
      const k = (y * H + x) * 4; img.data[k] = 128 + dx * 900; img.data[k + 1] = 128 + dy * 900; img.data[k + 2] = 235; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false, repeat: [90, 90] });
  return t;
}

/* ───────── city ───────── */
function cityExtras(c, spots) {
  const r = rng(21);
  const { scene, th } = c;
  const shop = facadeMaterial(0.6, '#262a33');
  const boxG = new THREE.BoxGeometry(1, 1, 1); boxG.translate(0, 0.5, 0);
  // podium: a wider glassy base with lit shopfronts
  const podium = new THREE.InstancedMesh(boxG, shop, spots.length);
  const crowns = spots.filter((s) => s.h > 70);
  const crown = new THREE.InstancedMesh(boxG, facadeMaterial(0.4, '#1a1c22'), Math.max(1, crowns.length));
  const spire = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.5, 1, 6, 1), new THREE.MeshStandardMaterial({ color: 0x9aa3b5, metalness: 0.9, roughness: 0.3 }), Math.max(1, crowns.length));
  const units = new THREE.InstancedMesh(boxG, new THREE.MeshStandardMaterial({ color: 0x555a63, roughness: 0.8, metalness: 0.4 }), spots.length * 3);
  const col = new THREE.Color();
  spots.forEach((s, i) => {
    put(podium, i, s.x, 0, s.z, s.rot ?? 0, s.w * 1.16, 5.5 + r() * 3, s.d * 1.16);
    podium.setColorAt(i, col.setHSL(0.6 + r() * 0.1, 0.1, 0.55 + r() * 0.3));
    for (let k = 0; k < 3; k++) put(units, i * 3 + k, s.x + (r() - 0.5) * s.w * 0.6, s.h, s.z + (r() - 0.5) * s.d * 0.6, r() * 3, 1.6 + r() * 2.4, 0.8 + r() * 1.2, 1.6 + r() * 2.4);
  });
  crowns.forEach((s, i) => {
    const ch = 8 + r() * 14;
    put(crown, i, s.x, s.h, s.z, s.rot ?? 0, s.w * 0.62, ch, s.d * 0.62);
    crown.setColorAt(i, col.setHSL(0.6, 0.12, 0.6));
    const sh = 14 + r() * 26; put(spire, i, s.x, s.h + ch + sh / 2, s.z, 0, 1, sh, 1);
  });
  podium.receiveShadow = true;
  scene.add(podium, crown, spire, units);

  // distant skyline: a dense ring beyond the fog distance, drawn unfogged with baked haze so the horizon reads as a real city
  const sky = new THREE.InstancedMesh(boxG, (() => {
    const t = tex(128, 256, (g, w, h) => {
      g.fillStyle = '#10101c'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 8; x++) if (r() < 0.38) { g.fillStyle = r() < 0.15 ? '#ffe8b0' : `hsl(${30 + r() * 20},70%,${55 + r() * 25}%)`; g.fillRect(x * 16 + 4, y * 8 + 2, 8, 4); }
    });
    return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.15, 1.1, 1.3), fog: false });
  })(), 420);
  for (let i = 0; i < 420; i++) {
    const a = r() * Math.PI * 2, dist = 1050 + r() * 420, h = 50 + Math.pow(r(), 2.2) * 330, w = 24 + r() * 50;
    put(sky, i, c.cx + Math.cos(a) * dist, -2, c.cz + Math.sin(a) * dist, -a, w, h, w);
    const mm = sky.instanceMatrix; // texture repeats per instance via scale: keep subtle variety through colour
    sky.setColorAt(i, col.setHSL(0.64 + r() * 0.06, 0.25, 0.55 + r() * 0.35));
  }
  scene.add(sky);

  // street trees along both kerbs, lit warm by the lamps
  const n = Math.floor(c.LEN / 26), { P, L, N } = c.tr;
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 3.4, 6).translate(0, 1.7, 0), new THREE.MeshStandardMaterial({ color: 0x2f2418, roughness: 1 }), n);
  const crownG = new THREE.IcosahedronGeometry(2.3, 1); crownG.translate(0, 5, 0);
  const leaf = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: 0x2c5a2e, roughness: 0.9, flatShading: true }), n);
  let k = 0;
  for (let j = 0; j < n; j++) {
    const i = Math.floor((j * N) / n), side = j % 2 ? 1 : -1, p = P[i], l = L[i], off = c.WALL + 3.4;
    const x = p.x + l.x * side * off, z = p.z + l.z * side * off;
    if (c.distTrack(x, z) < c.WALL + 1.5) continue;
    put(trunk, k, x, p.y, z, 0, 1); put(leaf, k, x, p.y, z, r() * 6, 0.9 + r() * 0.4, 0.9 + r() * 0.35, 0.9 + r() * 0.4); leaf.setColorAt(k, col.setHSL(0.27 + r() * 0.06, 0.4, 0.22 + r() * 0.12)); k++;
  }
  trunk.count = leaf.count = k; trunk.castShadow = leaf.castShadow = false; scene.add(trunk, leaf);

  // sidewalk with kerb and paving
  const pave = tex(128, 128, (g, w, h) => { g.fillStyle = '#3a3b42'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 2, 2); } });
  const pm = detail(new THREE.MeshStandardMaterial({ map: pave, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { scale: 0.08, amp: 0.25, bump: 0.8, bumpScale: 26 });
  for (const s of [1, -1]) {
    const a = s > 0 ? c.WALL + 0.2 : -c.WALL - 6.2, b = s > 0 ? c.WALL + 6.2 : -c.WALL - 0.2;
    stripMesh(c, a, b, 0.2, 0.2, pm, 4);
    stripMesh(c, s > 0 ? c.WALL : -c.WALL - 0.2, s > 0 ? c.WALL + 0.2 : -c.WALL, 0, 0.2, pm, 4, { vertical: true });
  }
}

/* ───────── coast ───────── */
function buildPalmGeometry(r) {
  const parts = [];
  const trunkSeg = 7, bend = (r() - 0.5) * 0.9;
  let x = 0, y = 0, z = 0;
  for (let s = 0; s < trunkSeg; s++) {
    const g = new THREE.CylinderGeometry(0.2 - s * 0.013, 0.24 - s * 0.013, 1.35, 7, 1, true);
    g.translate(0, 0.675, 0); g.rotateZ(-bend * 0.1 * s * 0.5); g.translate(x, y, z);
    parts.push(paint(bake(g), s % 2 ? '#7a5a3a' : '#6a4c30'));
    y += 1.35 * Math.cos(bend * 0.05 * s); x += 1.35 * Math.sin(bend * 0.05 * s) * 0.6;
  }
  // fronds: curved blades drooping from the crown
  for (let f = 0; f < 11; f++) {
    const a = (f / 11) * Math.PI * 2 + r() * 0.3, len = 3.6 + r() * 1.4, pitch = 0.5 + r() * 0.5;
    const pts = [], seg = 5;
    const g = new THREE.BufferGeometry(), pos = [], nor = [], col = [];
    for (let s = 0; s <= seg; s++) {
      const t = s / seg, d = t * len, up = Math.sin(t * pitch * 2.2) * 1.5 - t * t * 2.4, w = 0.5 * Math.sin(Math.PI * (0.15 + t * 0.85)) + 0.05;
      const cx = Math.cos(a) * d, cz = Math.sin(a) * d, sx = -Math.sin(a) * w, sz = Math.cos(a) * w;
      pos.push(x + cx - sx, y + up, z + cz - sz, x + cx + sx, y + up, z + cz + sz);
      const shade = lerp(0.35, 0.95, t); col.push(0.12 * shade + 0.04, 0.42 * shade, 0.1 * shade, 0.12 * shade + 0.04, 0.42 * shade, 0.1 * shade);
      nor.push(0, 1, 0, 0, 1, 0);
    }
    const idx = []; for (let s = 0; s < seg; s++) { const k = s * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); parts.push(bake(g));
  }
  const m = mergeGeoms(parts.map((p) => { if (!p.attributes.normal) p.computeVertexNormals(); return p; }));
  return m;
}

function coastExtras(c, ground, water) {
  const { scene, th, tr } = c, { P, L, N } = tr, r = rng(33), col = new THREE.Color();
  const embY = (p, off) => p.y * clamp(1 - (off - c.WALL) / 26, 0, 1);
  // ocean with scrolling wave normals and sun glint
  if (water) {
    const wn = waveNormal();
    water.material.dispose();
    water.material = new THREE.MeshStandardMaterial({ color: 0x14465e, roughness: 0.09, metalness: 0.15, normalMap: wn, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.8, transparent: true, opacity: 0.94 });
    c.anim.push((dt, t) => { wn.offset.set(t * 0.006, t * 0.0035); });
  }
  // distant headlands with colour banding by height and baked atmospheric haze
  const nz = noiseFn(77);
  const RA = 128, RR = 34, r0 = c.landR + 120, r1 = c.landR + 1300, pos = [], colr = [], idx = [];
  const haze = new THREE.Color(th.fog[0]);
  for (let ir = 0; ir <= RR; ir++) for (let ia = 0; ia <= RA; ia++) {
    const a = (ia / RA) * Math.PI * 2, u = ir / RR, rad = lerp(r0, r1, u ** 1.15);
    const mask = clamp((fbm(nz, Math.cos(a) * 1.7 + 4, Math.sin(a) * 1.7 + 4, 3) - 0.38) * 4.5, 0, 1); // gaps leave open sea
    const ridge = 1 - Math.abs(fbm(nz, Math.cos(a) * 3 + u * 5, Math.sin(a) * 3 + u * 5, 5) * 2 - 1);
    const h = mask * (Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5) * (60 + ridge * 280) * (0.35 + u)) - 8 + (1 - mask) * -6;
    pos.push(c.cx + Math.cos(a) * rad, h, c.cz + Math.sin(a) * rad);
    const k = clamp((h + 8) / 260, 0, 1), base = k < 0.12 ? col.set('#c9b184') : k < 0.45 ? col.set('#7b8a4a').lerp(col.set('#5b6b3a'), k) : col.set('#7e6a58').lerp(col.set('#a89a8a'), k);
    const f = clamp(u * 1.1, 0, 0.82); base.lerp(haze, f * f);
    colr.push(base.r, base.g, base.b);
  }
  for (let ir = 0; ir < RR; ir++) for (let ia = 0; ia < RA; ia++) { const a = ir * (RA + 1) + ia, b = a + RA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); mg.setIndex(idx); mg.computeVertexNormals();
  scene.add(new THREE.Mesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: false })));

  // grass tufts and shrubs on the embankment and verges
  const tuftTex = tex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 22; i++) { const x = 8 + r() * 48, hh = 22 + r() * 36; g.strokeStyle = `hsl(${60 + r() * 30},${40 + r() * 25}%,${28 + r() * 22}%)`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + (r() - 0.5) * 22, h - hh * 0.6, x + (r() - 0.5) * 30, h - hh); g.stroke(); } });
  const q1 = new THREE.PlaneGeometry(1.6, 1.2).translate(0, 0.6, 0), q2 = q1.clone().rotateY(Math.PI / 2);
  const tg = mergeGeoms([bake(q1), bake(q2)]);
  const NT = 3600;
  const tufts = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ map: tuftTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, color: 0xd8d8a8 }), NT);
  let k = 0;
  for (let j = 0; j < NT; j++) {
    const i = (r() * N) | 0, side = r() < 0.5 ? 1 : -1, p = P[i], l = L[i], off = c.WALL + 1.2 + r() * 22;
    const x = p.x + l.x * side * off, z = p.z + l.z * side * off;
    if (c.distTrack(x, z) < c.WALL + 0.8) continue;
    put(tufts, k, x, embY(p, off) - 0.05, z, r() * 3, 1 + r() * 1.4, 0.8 + r() * 1.4, 1 + r() * 1.4); tufts.setColorAt(k, col.setHSL(0.14 + r() * 0.1, 0.35, 0.45 + r() * 0.2)); k++;
  }
  tufts.count = k; scene.add(tufts);
  // boulders
  const rockM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 0.95, flatShading: true }), 220);
  k = 0;
  for (let j = 0; j < 220; j++) {
    const i = (r() * N) | 0, side = r() < 0.5 ? 1 : -1, p = P[i], l = L[i], off = c.WALL + 3 + r() * 20;
    const x = p.x + l.x * side * off, z = p.z + l.z * side * off;
    if (c.distTrack(x, z) < c.WALL + 2) continue;
    const s = 0.5 + Math.pow(r(), 3) * 2.8; put(rockM, k, x, embY(p, off) + s * 0.25, z, r() * 6, s * (1 + r() * 0.6), s * (0.6 + r() * 0.5), s * (1 + r() * 0.6), r(), r()); rockM.setColorAt(k, col.setHSL(0.08 + r() * 0.04, 0.12 + r() * 0.1, 0.35 + r() * 0.2)); k++;
  }
  rockM.count = k; rockM.castShadow = true; scene.add(rockM);
  // palms (single merged mesh, instanced)
  const palmG = buildPalmGeometry(r), NP = Math.floor(c.LEN / 15);
  const palms = new THREE.InstancedMesh(palmG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), NP);
  k = 0;
  for (let j = 0; j < NP; j++) {
    const i = Math.floor((j * N) / NP + r() * 5) % N, side = r() < 0.55 ? 1 : -1, p = P[i], l = L[i], off = c.WALL + 3.5 + r() * 9;
    const x = p.x + l.x * side * off, z = p.z + l.z * side * off;
    if (c.distTrack(x, z) < c.WALL + 2.5) continue;
    const s = 0.8 + r() * 0.55; put(palms, k, x, embY(p, off) - 0.2, z, r() * 6.28, s, s * (0.9 + r() * 0.3), s, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08); k++;
  }
  palms.count = k; palms.castShadow = true; scene.add(palms);
  // surf line where the sand meets the water
  const foam = new THREE.Mesh(new THREE.RingGeometry(c.landR + 10, c.landR + 44, 96), new THREE.MeshBasicMaterial({ map: tex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, opacity: 0.5, depthWrite: false, fog: true }));
  foam.rotation.x = -Math.PI / 2; foam.position.set(c.cx, -0.5, c.cz); scene.add(foam);
  c.anim.push((dt, t) => { foam.material.opacity = 0.35 + Math.sin(t * 0.9) * 0.18; foam.scale.setScalar(1 + Math.sin(t * 0.9) * 0.004); });
}

/* ───────── docks ───────── */
function docksExtras(c, ground, water) {
  const { scene, tr } = c, r = rng(55), col = new THREE.Color();
  // concrete yard texture: painted lanes, oil stains, joints
  const yard = tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#34363c'; g.fillRect(0, 0, w, h);
    const n = noiseFn(3); const img = g.getImageData(0, 0, w, h);
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = (fbm(n, x / 40, y / 40, 4) - 0.5) * 36 + (r() - 0.5) * 10; const k = (y * w + x) * 4; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) { const q = ((y + dy) * w + x + dx) * 4; img.data[q] = clamp(img.data[k] + v, 0, 255); img.data[q + 1] = clamp(img.data[k + 1] + v, 0, 255); img.data[q + 2] = clamp(img.data[k + 2] + v, 0, 255); } }
    g.putImageData(img, 0, 0);
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 3; for (let i = 0; i <= w; i += 256) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.fillStyle = 'rgba(235,200,40,.8)'; for (let i = 0; i < w; i += 256) for (let y = 0; y < h; y += 64) g.fillRect(i + 126, y, 6, 36);
    for (let i = 0; i < 40; i++) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30 + r() * 50); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(r() * w, r() * h); g.scale(1, 0.6 + r() * 0.5); g.fillStyle = gr; g.fillRect(-90, -90, 180, 180); g.restore(); }
  }, { repeat: [48, 48] });
  ground.material.map = yard; ground.material.roughness = 0.82; ground.material.needsUpdate = true;
  if (water) {
    const wn = waveNormal(); water.material.dispose();
    water.material = new THREE.MeshStandardMaterial({ color: 0x0b1626, roughness: 0.07, metalness: 0.3, normalMap: wn, normalScale: new THREE.Vector2(0.4, 0.4), envMapIntensity: 1.6 });
    c.anim.push((dt, t) => { wn.offset.set(t * 0.004, -t * 0.003); });
  }
  // yard floodlight masts
  const NM = 22, mast = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.32, 24, 8).translate(0, 12, 0), new THREE.MeshStandardMaterial({ color: 0x2a2d33, metalness: 0.8, roughness: 0.4 }), NM);
  const lamp = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 0.5, 1.2).translate(0, 24.4, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(c.th.lamp).multiplyScalar(8) }), NM);
  const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(46, 46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: c.glowTex, color: new THREE.Color(c.th.lamp).multiplyScalar(0.3), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), NM);
  let k = 0;
  for (let j = 0; j < 90 && k < NM; j++) {
    const a = r() * Math.PI * 2, rad = r() * (c.landR - 40), x = c.cx + Math.cos(a) * rad, z = c.cz + Math.sin(a) * rad;
    if (c.distTrack(x, z) < c.WALL + 14 || k > 0 && false) continue;
    put(mast, k, x, 0, z, 0, 1); put(lamp, k, x, 0, z, r() * 6, 1); put(pool, k, x, 0.1, z, 0, 1); k++;
  }
  mast.count = lamp.count = pool.count = k; scene.add(mast, lamp, pool);
  // bollards and mooring along the quay edge, chain-link fence behind them
  const NB = 180, bol = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 0.9, 8).translate(0, 0.45, 0), new THREE.MeshStandardMaterial({ color: 0x1b1d22, metalness: 0.7, roughness: 0.5 }), NB);
  for (let j = 0; j < NB; j++) { const a = (j / NB) * Math.PI * 2; put(bol, j, c.cx + Math.cos(a) * (c.landR - 3), 0, c.cz + Math.sin(a) * (c.landR - 3), 0, 1); }
  scene.add(bol);
  const chain = tex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(200,205,215,.9)'; g.lineWidth = 1.5; for (let i = -h; i < w; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }, { repeat: [260, 1] });
  const fence = new THREE.Mesh(new THREE.CylinderGeometry(c.landR - 7, c.landR - 7, 2.6, 128, 1, true), new THREE.MeshStandardMaterial({ map: chain, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.6, roughness: 0.5 }));
  fence.position.set(c.cx, 1.3, c.cz); scene.add(fence);
  // cargo ships moored out in the water
  const hullM = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.6, metalness: 0.5 }), redM = new THREE.MeshStandardMaterial({ color: 0x8a2a24, roughness: 0.7 }), whiteM = new THREE.MeshStandardMaterial({ color: 0xdadde3, roughness: 0.6 });
  const cm = containerMaterial(), box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  for (const [ang, dist, rot] of [[0.6, c.landR + 130, 0], [3.0, c.landR + 190, 1], [4.5, c.landR + 110, 0.4]]) {
    const g = new THREE.Group();
    const hull = new THREE.Mesh(box, hullM); hull.scale.set(26, 9, 150); hull.position.y = -3; g.add(hull);
    const stripe = new THREE.Mesh(box, redM); stripe.scale.set(26.2, 1.4, 150.2); stripe.position.y = 5.6; g.add(stripe);
    const bridge = new THREE.Mesh(box, whiteM); bridge.scale.set(22, 16, 12); bridge.position.set(0, 6, -58); g.add(bridge);
    const stacks = new THREE.InstancedMesh(box, cm, 150); let n = 0;
    for (let z = -44; z < 70 && n < 150; z += 12.6) for (let x = -9; x <= 9 && n < 150; x += 3) for (let y = 0; y < 3 && n < 150; y++) { put(stacks, n, x, 6 + y * 2.7, z, 0, 2.5, 2.6, 12.2); stacks.setColorAt(n, col.setHSL(r(), 0.5, 0.45)); n++; }
    g.add(stacks);
    for (const zz of [-60, 70]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: zz < 0 ? 0xff3b30 : 0x39ff7a })); l.position.set(zz < 0 ? 4 : -4, 26, zz); g.add(l); }
    g.position.set(c.cx + Math.cos(ang) * dist, 0, c.cz + Math.sin(ang) * dist); g.rotation.y = ang + Math.PI / 2 + rot; scene.add(g);
  }
}

/* ───────── entry point ───────── */
export function enhance(ctx) {
  const c = { ...ctx, anim: [] };
  roadWear(c);
  if (c.def.theme === 'city') { clouds(c, new THREE.Color('#6a4a8a'), 0.35); cityExtras(c, ctx.citySpots || []); }
  if (c.def.theme === 'coast') { clouds(c, new THREE.Color('#ffb08a'), 0.85); coastExtras(c, ctx.ground, ctx.water); }
  if (c.def.theme === 'docks') { clouds(c, new THREE.Color('#b86a8a'), 0.6); docksExtras(c, ctx.ground, ctx.water); }
  let t = 0;
  return { update(dt) { t += dt; for (const f of c.anim) f(dt, t); } };
}
