// Scrapyard Rumble - visual-only set dressing (no physics). Everything is merged or instanced to keep draw calls low.
// Nothing here sits inside the drivable area except flat decals and details bolted onto collidable objects.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/three/BufferGeometryUtils.js';
import { ARENA } from './sim.js';

const TAU = Math.PI * 2;
const rnd = (seed) => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
function tex(w, h, draw, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
function put(geo, x, y, z, ry = 0, rx = 0, rz = 0) { E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); M4.compose(V.set(x, y, z), Q, S1); return geo.applyMatrix4(M4); }
function merged(list) { return list.length ? mergeGeometries(list, false) : null; }
function add(scene, geo, mat, cast = true, recv = true) { if (!geo) return null; const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; scene.add(m); return m; }

// ---------------------------------------------------------------- textures
function sponsorTexture(name, bg, fg, accent) {
  return tex(512, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); const r = rnd(name.length * 31);
    for (let i = 0; i < 2600; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${0.04 + r() * 0.1})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    g.fillStyle = accent; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
    g.fillStyle = fg; g.font = '900 78px "Arial Black", Impact, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, h / 2 + 4);
    for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(120,70,30,${0.08 + r() * 0.16})`; g.fillRect(r() * w, r() * h, 2 + r() * 8, 8 + r() * 40); } // rust streaks
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (const x of [10, w - 10]) for (const y of [20, h - 20]) { g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  });
}
function chainTexture() {
  return tex(128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(190,196,204,0.95)'; g.lineWidth = 3;
    for (let i = -h; i < w + h; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
  }, false);
}
function windowTexture(seed) {
  return tex(256, 256, (g, w, h) => {
    const r = rnd(seed); g.fillStyle = '#6c6f73'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) { const lit = r() < 0.22; g.fillStyle = lit ? 'rgba(255,214,140,0.95)' : 'rgba(20,26,34,0.9)'; g.fillRect(x + 6, y + 8, 20, 14); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * w, r() * h, 2, 2); }
  });
}
function glowTexture() {
  return tex(128, 128, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,236,190,0.75)'); gr.addColorStop(0.5, 'rgba(255,200,120,0.18)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
}
function beamTexture() {
  return tex(32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(120,255,190,0.95)'); gr.addColorStop(1, 'rgba(120,255,190,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}

export function buildDetail(gfx) {
  const scene = gfx.scene, A = ARENA, R = rnd(20261213);
  const dark = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.55, metalness: 0.75 });
  const rustMetal = new THREE.MeshStandardMaterial({ color: 0x6d4a35, roughness: 0.8, metalness: 0.55 });
  const lampOn = new THREE.MeshBasicMaterial({ color: 0xffc457, toneMapped: false });
  const redOn = new THREE.MeshBasicMaterial({ color: 0xff3b2e, toneMapped: false });
  const reflectorMat = new THREE.MeshBasicMaterial({ color: 0xff7a1a, toneMapped: false });
  const glowTex = glowTexture();

  // ---------- 1. perimeter: sponsor boards, hazard kerb, chain-link fence, posts
  const boardNames = [['VOLTEX', '#16181c', '#ffb02e', '#ffb02e'], ['GRITOIL', '#b3261e', '#ffffff', '#111'], ['SCRAPCO', '#1d4f91', '#ffffff', '#f4c20d'], ['NITROLUX', '#101010', '#46d37b', '#46d37b'], ['IRONHIDE', '#e8e2d2', '#16181c', '#b3261e'], ['TORQ', '#6b2fa0', '#ffffff', '#ffb02e']];
  const boardMats = boardNames.map(([n, b, f, a]) => new THREE.MeshStandardMaterial({ map: sponsorTexture(n, b, f, a), roughness: 0.7, metalness: 0.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  const boardGeos = boardMats.map(() => []);
  const kerb = [], fencePosts = [], rails = [];
  const hazMat = new THREE.MeshStandardMaterial({ map: gfx.hazard, roughness: 0.6, metalness: 0.2 });
  const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]]; // outward normals
  for (const [nx, nz] of sides) {
    const along = nx ? [0, 1] : [1, 0]; const len = 30, n = Math.floor((A * 2 - 28) / len); // skip corner diagonals
    for (let i = 0; i < n; i++) {
      const t = -((n - 1) / 2) * len + i * len, bg = new THREE.PlaneGeometry(len - 0.6, 1.9); const ry = Math.atan2(-nx, -nz);
      put(bg, nx * (A - 0.04) + along[0] * t, 2.2, nz * (A - 0.04) + along[1] * t, ry); boardGeos[(i + (nx + 2 * nz + 4)) % boardMats.length].push(bg);
    }
    const kg = new THREE.BoxGeometry(nx ? 0.3 : A * 2, 0.5, nx ? A * 2 : 0.3); put(kg, nx * (A - 0.17), 0.28, nz * (A - 0.17)); { const p = kg.attributes.position, u = kg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) * 0.9, p.getY(i) * 2); } kerb.push(kg);
    for (let t = -A; t <= A; t += 7.5) { const p = new THREE.CylinderGeometry(0.09, 0.11, 4.4, 6); put(p, nx * (A + 0.55) + along[0] * t, 7.2, nz * (A + 0.55) + along[1] * t); fencePosts.push(p); }
    const rl = new THREE.CylinderGeometry(0.06, 0.06, A * 2 + 4, 6); rl.rotateZ(Math.PI / 2); if (nz) put(rl, 0, 9.35, nz * (A + 0.55)); else put(rl, nx * (A + 0.55), 9.35, 0, Math.PI / 2); rails.push(rl);
  }
  boardGeos.forEach((l, i) => add(scene, merged(l), boardMats[i], false, true));
  add(scene, merged(kerb), hazMat, false, true);
  add(scene, merged(fencePosts), dark); add(scene, merged(rails), dark, false, false);
  const chain = chainTexture(); const chainMat = new THREE.MeshStandardMaterial({ map: chain, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.8 }); chain.repeat.set(1, 1);
  for (const [nx, nz] of sides) { const g = new THREE.PlaneGeometry(A * 2 + 4, 4.6); g.attributes.uv.array.forEach((v, k, a) => { a[k] = k % 2 ? v * 9.2 : v * 368; }); if (nz) put(g, 0, 7.2, nz * (A + 0.55)); else put(g, nx * (A + 0.55), 7.2, 0, Math.PI / 2); add(scene, g, chainMat, false, false); }

  // ---------- 2. details bolted onto layout objects (containers, pillars, barriers, ramps)
  const cdet = [], beacons = [], reflectors = [], bolts = [];
  for (const o of gfx.sim.layout) {
    if (o.kind === 'container') {
      for (const s of [-1, 1]) {
        for (const door of [-0.5, 0.5]) { const d = new THREE.BoxGeometry(o.hx * 0.92, o.hy * 1.78, 0.07); put(d, door * o.hx * 0.95, 0, s * (o.hz + 0.02)); cdet.push(this_rot(d, o)); }
        for (const bx of [-0.65, -0.22, 0.22, 0.65]) { const b = new THREE.CylinderGeometry(0.03, 0.03, o.hy * 1.7, 5); put(b, bx * o.hx, 0, s * (o.hz + 0.09)); cdet.push(this_rot(b, o)); }
        for (const hx of [-1, 1]) for (const hy of [-1, 1]) { const c = new THREE.BoxGeometry(0.34, 0.34, 0.34); put(c, hx * (o.hx - 0.1), hy * (o.hy - 0.1), s * (o.hz - 0.1)); cdet.push(this_rot(c, o)); }
      }
      for (const hy of [-1, 1]) for (const sx of [-1, 1]) { const r = new THREE.BoxGeometry(0.16, 0.16, o.hz * 2); put(r, sx * o.hx, hy * (o.hy - 0.08), 0); cdet.push(this_rot(r, o)); }
    } else if (o.kind === 'pillar') {
      const lamp = new THREE.SphereGeometry(0.34, 8, 6); put(lamp, o.x, o.y + o.hy + 0.28, o.z); beacons.push(lamp);
      const cap = new THREE.BoxGeometry(o.hx * 2 + 0.3, 0.25, o.hz * 2 + 0.3); put(cap, o.x, o.y + o.hy + 0.05, o.z, o.ry); cdet.push(cap);
      for (let k = 0; k < 4; k++) { const b = new THREE.BoxGeometry(0.34, 0.3, 0.34); const a = k * Math.PI / 2 + o.ry + Math.PI / 4; put(b, o.x + Math.cos(a) * o.hx * 1.5, 0.15, o.z - Math.sin(a) * o.hx * 1.5, o.ry); cdet.push(b); }
    } else if (o.kind === 'barrier') {
      for (const s of [-1, 1]) { const rf = new THREE.BoxGeometry(0.08, 0.14, 0.6); const p = new THREE.Vector3(0, o.hy * 0.4, s * (o.hz - 0.4)); E.set(0, o.ry, 0, 'YXZ'); p.applyEuler(E); put(rf, o.x + p.x, o.y + p.y + 0.55, o.z + p.z, o.ry); reflectors.push(rf); }
    }
  }
  add(scene, merged(cdet), dark); add(scene, merged(beacons), lampOn, false, false); add(scene, merged(reflectors), reflectorMat, false, false);
  function this_rot(geo, o) { E.set(o.rx, o.ry, 0, 'YXZ'); Q.setFromEuler(E); M4.compose(V.set(o.x, o.y, o.z), Q, S1); return geo.applyMatrix4(M4); }

  // ---------- 3. glossy puddles, oil stains and manhole covers on the ground
  const puddle = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.92, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false });
  const pg = [];
  for (let i = 0; i < 16; i++) { const x = (R() * 2 - 1) * 70, z = (R() * 2 - 1) * 70; if (Math.hypot(x, z) < 16) continue; const c = new THREE.CircleGeometry(1.4 + R() * 3.2, 24); c.rotateX(-Math.PI / 2); c.scale(1 + R() * 0.8, 1, 1); put(c, x, 0.02 + i * 0.0004, z, R() * TAU); pg.push(c); }
  const pm = add(scene, merged(pg), puddle, false, true); if (pm) pm.renderOrder = 2;
  const man = []; for (const [x, z] of [[-14, 20], [18, -14], [44, 8], [-52, -8], [8, 52], [-8, -54]]) { const c = new THREE.CylinderGeometry(0.62, 0.62, 0.05, 20); put(c, x, 0.03, z); man.push(c); }
  add(scene, merged(man), new THREE.MeshStandardMaterial({ color: 0x3c3d40, roughness: 0.5, metalness: 0.8 }), false, true);

  // ---------- 4. spectator stands with an instanced crowd
  const standGeo = [], railGeo = [], crowdSpots = [];
  const rows = 9, rowH = 1.05, rowD = 1.7, d0 = A + 5;
  for (const [nx, nz] of sides) {
    const along = nx ? [0, 1] : [1, 0], ry = Math.atan2(nx, nz), span = A * 2 - 6;
    for (let r = 0; r < rows; r++) {
      const tier = new THREE.BoxGeometry(span, rowH * (r + 1), rowD); const dist = d0 + r * rowD + rowD / 2; put(tier, nx * dist, rowH * (r + 1) / 2, nz * dist, ry); standGeo.push(tier);
      const count = Math.floor(span / 1.05);
      for (let k = 0; k < count; k++) { if (R() < 0.18) continue; const t = -span / 2 + 0.6 + k * 1.05 + (R() - 0.5) * 0.25; crowdSpots.push([nx * (dist + 0.1) + along[0] * t, rowH * (r + 1) + 0.55, nz * (dist + 0.1) + along[1] * t, 0.7 + R() * 0.45]); }
    }
    const rg = new THREE.BoxGeometry(span, 0.08, 0.08); put(rg, nx * (d0 + 0.2), 1.2, nz * (d0 + 0.2), ry); railGeo.push(rg);
    for (let t = -span / 2; t <= span / 2; t += 6) { const p = new THREE.CylinderGeometry(0.05, 0.05, 1.2, 5); put(p, nx * (d0 + 0.2) + along[0] * t, 0.6, nz * (d0 + 0.2) + along[1] * t); railGeo.push(p); }
  }
  const concreteTone = new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: 0.95, metalness: 0, map: gfx.concrete });
  const sg = merged(standGeo); if (sg) { const pos = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + pos.getZ(i)) * 0.1, pos.getY(i) * 0.3); }
  add(scene, sg, concreteTone, false, true); add(scene, merged(railGeo), dark, false, false);
  const crowd = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.2, 0.42, 2, 5), new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 }), crowdSpots.length), cc = new THREE.Color();
  const jersey = [0xc0392b, 0x2c6fbb, 0xe8c547, 0xf1f1ee, 0x3b8f5c, 0x222427, 0xd96b27, 0x7a4fb0, 0x8a8f96];
  crowdSpots.forEach((s, i) => { M4.compose(V.set(s[0], s[1], s[2]), Q.identity(), new THREE.Vector3(1, s[3], 1)); crowd.setMatrixAt(i, M4); crowd.setColorAt(i, cc.setHex(jersey[(R() * jersey.length) | 0]).multiplyScalar(0.55 + R() * 0.5)); });
  crowd.frustumCulled = false; scene.add(crowd); gfx.crowd = crowd;
  // stand canopy roof on two long sides (steel trusses)
  const roof = [];
  for (const nz of [1, -1]) { const top = d0 + rows * rowD; const sh = new THREE.BoxGeometry(A * 2 - 6, 0.25, 9); put(sh, 0, 14, nz * (top - 1), 0, nz * 0.12); roof.push(sh); for (let t = -A + 4; t <= A - 4; t += 16) { const p = new THREE.BoxGeometry(0.5, 14, 0.5); put(p, t, 7, nz * (top + 3.2)); roof.push(p); const br = new THREE.BoxGeometry(0.3, 0.3, 11); put(br, t, 13.7, nz * (top - 1), 0, nz * 0.12); roof.push(br); } }
  add(scene, merged(roof), new THREE.MeshStandardMaterial({ color: 0x4d5258, roughness: 0.55, metalness: 0.7 }));

  // ---------- 5. industrial skyline beyond the stands: silos, stacks, warehouses
  const silos = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 18), new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.6, map: gfx.rib }), 14), stacks = [], stackLamps = [];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + R() * 0.3, d = 175 + R() * 70, rad = 4 + R() * 5, h = 14 + R() * 20; M4.compose(V.set(Math.cos(a) * d, h / 2, Math.sin(a) * d), Q.identity(), new THREE.Vector3(rad, h, rad)); silos.setMatrixAt(i, M4); silos.setColorAt(i, cc.setHex([0xb9b6ac, 0x8e9aa6, 0xc6a86a, 0x9a4b3a][i % 4])); }
  silos.castShadow = false; scene.add(silos);
  for (const a of [0.5, 2.2, 3.7, 5.3]) { const d = 230, h = 70, x = Math.cos(a) * d, z = Math.sin(a) * d; const s = new THREE.CylinderGeometry(2.2, 3.4, h, 12); put(s, x, h / 2, z); stacks.push(s); const l = new THREE.SphereGeometry(0.9, 6, 5); put(l, x, h + 0.6, z); stackLamps.push(l); }
  add(scene, merged(stacks), new THREE.MeshStandardMaterial({ color: 0x7b4a3a, roughness: 0.85, metalness: 0.2 }), false, false); add(scene, merged(stackLamps), redOn, false, false);
  const shedTex = windowTexture(5); shedTex.repeat.set(6, 1.5); const shedMat = new THREE.MeshStandardMaterial({ map: shedTex, roughness: 0.85, metalness: 0.2 }); const shed = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.2 + R() * 0.2, d = 205 + R() * 40, w = 30 + R() * 30, h = 8 + R() * 10, g = new THREE.BoxGeometry(w, h, 16 + R() * 16); put(g, Math.cos(a) * d, h / 2, Math.sin(a) * d, -a + Math.PI / 2 + (R() - 0.5) * 0.3); shed.push(g); }
  { const sg2 = merged(shed); const pos = sg2.attributes.position, uv = sg2.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + pos.getZ(i)) * 0.06, pos.getY(i) * 0.09); add(scene, sg2, shedMat, false, false); }

  // ---------- 6. scrap heaps beyond the stands: stacked wrecks (instanced)
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(4.3, 1.05, 1.9), new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.55 }), 90), cabins = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.8, 1.7), new THREE.MeshStandardMaterial({ roughness: 0.65, metalness: 0.5, color: 0x4a4c50 }), 90);
  let wi = 0; const rust = [0x7d4a30, 0x5e6a73, 0x8a2f26, 0x3c5a7a, 0x8f8a7a, 0x4a4036];
  for (const [cx, cz] of [[-A - 34, -A - 20], [A + 34, A + 22], [A + 30, -A - 28], [-A - 30, A + 30], [0, -A - 62], [0, A + 62]]) {
    for (let k = 0; k < 15 && wi < 90; k++) { const lvl = k % 3, x = cx + ((k / 3) | 0) % 5 * 5.3 - 10 + (R() - 0.5) * 1.5, z = cz + (R() - 0.5) * 12, y = 0.55 + lvl * 1.15, ry = (R() - 0.5) * 0.7 + (cx === 0 ? Math.PI / 2 : 0), tilt = (R() - 0.5) * 0.12;
      E.set(tilt, ry, (R() - 0.5) * 0.15, 'YXZ'); Q.setFromEuler(E); M4.compose(V.set(x, y, z), Q, S1); bodies.setMatrixAt(wi, M4); bodies.setColorAt(wi, cc.setHex(rust[(R() * rust.length) | 0]));
      const off = new THREE.Vector3(-0.2, 0.9, 0).applyQuaternion(Q); M4.compose(V.set(x + off.x, y + off.y, z + off.z), Q, S1); cabins.setMatrixAt(wi, M4); wi++; }
  }
  bodies.count = cabins.count = wi; bodies.castShadow = true; scene.add(bodies, cabins);

  // ---------- 7. floodlight glow sprites + pickup beams
  const glowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xffe6b0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false, toneMapped: false });
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const s = new THREE.Sprite(glowMat); s.position.set(sx * (A - 3), 26.5, sz * (A - 3)); s.scale.setScalar(26); scene.add(s); }
  for (const m of [lampOn, redOn]) m.fog = false;
  const beamMat = new THREE.MeshBasicMaterial({ map: beamTexture(), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (const g of gfx.pickups) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 7, 14, 1, true), beamMat); b.position.y = 3.6 - 0.9; g.add(b); const disc = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ color: 0x35e89a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = -0.85; g.add(disc); }

  // ---------- 8. a warm point light low over the centre so the platform reads, no shadow cost
  const fill = new THREE.PointLight(0xffb870, 120, 70, 2); fill.position.set(0, 9, 0); scene.add(fill);
}
