// The arena: a two-tier bowl around the court with suites, LED ribbon boards, a steel truss roof
// with floodlights, hanging video screens, and a baked crowd that stands up to cheer.
// Everything is generated, then drawn with a handful of meshes (instancing + one geometry per tier).
import * as THREE from 'three';

const AX = 12.6, AZ = 21.2, CR = 7; // inner edge of the stands: half-size in x and z, corner radius

// Points around a rounded rectangle pushed out by d, with outward normals. Same count for every d.
const N = 220;
const ring = (() => {
  // sample the base shape by arc length once so every offset ring lines up
  const segs = [], pts = [];
  const sx = AX - CR, sz = AZ - CR;
  const corner = (cx, cz, a0) => { for (let i = 0; i < 16; i++) { const a = a0 + (i / 16) * Math.PI / 2; pts.push([cx + Math.cos(a) * CR, cz + Math.sin(a) * CR, Math.cos(a), Math.sin(a)]); } };
  const side = (x0, z0, x1, z1, nx, nz, n) => { for (let i = 0; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, nx, nz]); } };
  side(sx + CR, -sz, sx + CR, sz, 1, 0, 30); corner(sx, sz, 0);
  side(sx, sz + CR, -sx, sz + CR, 0, 1, 14); corner(-sx, sz, Math.PI / 2);
  side(-sx - CR, sz, -sx - CR, -sz, -1, 0, 30); corner(-sx, -sz, Math.PI);
  side(-sx, -sz - CR, sx, -sz - CR, 0, -1, 14); corner(sx, -sz, Math.PI * 1.5);
  // resample to N by arc length
  const L = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = L[L.length - 1], out = [];
  for (let k = 0; k < N; k++) {
    const s = k / N * total; let i = 0; while (L[i + 1] < s) i++;
    const a = pts[i], b = pts[(i + 1) % pts.length], t = (s - L[i]) / (L[i + 1] - L[i] || 1);
    const nx = a[2] + (b[2] - a[2]) * t, nz = a[3] + (b[3] - a[3]) * t, nl = Math.hypot(nx, nz);
    out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: nx / nl, nz: nz / nl, u: s });
  }
  out.total = total; return out;
})();
const at = (i, d) => { const p = ring[(i % N + N) % N]; return [p.x + p.nx * d, p.z + p.nz * d]; };

// Sweep a 2D profile [[d, y], ...] (d = distance out from the inner edge) around the ring.
function sweep(profile, { uScale = 1, flat = false } = {}) {
  const P = profile.length, pos = [], uv = [], idx = [];
  let vacc = [0]; for (let j = 1; j < P; j++) vacc.push(vacc[j - 1] + Math.hypot(profile[j][0] - profile[j - 1][0], profile[j][1] - profile[j - 1][1]));
  for (let i = 0; i <= N; i++) {
    const p = ring[i % N], u = (i === N ? ring.total : p.u) * uScale;
    for (let j = 0; j < P; j++) { const [d, y] = profile[j]; pos.push(p.x + p.nx * d, y, p.z + p.nz * d); uv.push(u, vacc[j]); }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < P - 1; j++) {
    const a = i * P + j, b = (i + 1) * P + j;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  if (flat) { const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }
  g.computeVertexNormals(); return g;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// rows of seats painted onto the tiers (cheap, reads as thousands of seats from a distance)
function seatTex(color) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#2c3440'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = color; g.fillRect(x + 3, 6, 26, 58); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 3, 52, 26, 12); }
    g.fillStyle = '#5b6573'; g.fillRect(0, 70, w, 58);
  });
}

// ---------- the LED content that scrolls around the ribbon boards ----------
function ledTex() {
  return canvasTex(4096, 128, (g, w, h) => {
    const blocks = [
      ['#0b2a6b', '#ffd23a', 'NEON ALLEY OPEN'], ['#111', '#d7f03c', 'GRAND SLAM VR'], ['#6b0e3c', '#fff', 'IRK SPORTS'],
      ['#0d4d3a', '#fff', 'QUEST LEAGUE'], ['#1a1a2e', '#19b8ff', 'ACE  ·  WINNER  ·  ACE'], ['#30115e', '#ffd23a', 'TORONTO · CENTRE COURT'],
    ];
    let x = 0, i = 0;
    while (x < w) {
      const [bg, fg, txt] = blocks[i % blocks.length], wd = 680;
      const grd = g.createLinearGradient(x, 0, x + wd, 0); grd.addColorStop(0, bg); grd.addColorStop(0.5, '#000'); grd.addColorStop(1, bg);
      g.fillStyle = grd; g.fillRect(x, 0, wd, h);
      g.fillStyle = fg; g.font = '900 78px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + wd / 2, h / 2 + 4);
      x += wd; i++;
    }
    // LED pixel grid
    g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); for (let xx = 0; xx < w; xx += 4) g.fillRect(xx, 0, 1, h);
  });
}

function suiteTex() {
  return canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#1b2333'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) {
      const lit = Math.random();
      const grd = g.createLinearGradient(0, 18, 0, 110); grd.addColorStop(0, `rgba(255,${200 + lit * 40},${140 + lit * 60},${0.55 + lit * 0.4})`); grd.addColorStop(1, 'rgba(90,70,50,.7)');
      g.fillStyle = grd; g.fillRect(x + 4, 16, 56, 96);
      // people inside the suites
      for (let k = 0; k < 3; k++) { if (Math.random() < 0.4) continue; g.fillStyle = 'rgba(20,16,24,.85)'; const px = x + 10 + k * 16; g.beginPath(); g.arc(px + 4, 64, 5, 0, 7); g.fill(); g.fillRect(px - 1, 70, 10, 42); }
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 4, 16, 56, 6);
    }
  });
}

function loadBin(url) {
  return fetch(url).then(r => r.arrayBuffer()).then(buf => {
    const [nv, ni] = new Uint32Array(buf, 0, 2);
    let o = 8;
    const pos = new Float32Array(buf, o, nv * 3); o += nv * 12;
    const shade = new Uint8Array(buf, o, nv); o += Math.ceil(nv / 4) * 4;
    const idx = new Uint16Array(buf, o, ni);
    const col = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = shade[i] / 255;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(idx.slice(), 1));
    g.computeVertexNormals(); return g;
  });
}
export { loadBin };


// a very light stand-in person for the back rows (about 50 triangles), seated or standing with arms up
function farPerson(standing) {
  const parts = [];
  const add = (geo, shade, x, y, z, rx = 0) => { geo.rotateX(rx); geo.translate(x, y, z); const g = geo.toNonIndexed(); const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(shade), 3)); parts.push(g); };
  if (!standing) {
    add(new THREE.BoxGeometry(0.38, 0.52, 0.22), 1, 0, 0.82, -0.05, -0.12);
    add(new THREE.OctahedronGeometry(0.13), 0.9, 0, 1.22, -0.08);
    add(new THREE.BoxGeometry(0.34, 0.14, 0.44), 0.28, 0, 0.55, 0.15);
    add(new THREE.BoxGeometry(0.3, 0.5, 0.12), 0.28, 0, 0.27, 0.36);
  } else {
    add(new THREE.BoxGeometry(0.38, 0.55, 0.22), 1, 0, 1.2, 0);
    add(new THREE.OctahedronGeometry(0.13), 0.9, 0, 1.62, 0);
    add(new THREE.BoxGeometry(0.32, 0.9, 0.18), 0.28, 0, 0.47, 0);
    add(new THREE.BoxGeometry(0.5, 0.55, 0.08), 1, 0, 1.85, 0);
  }
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const arr = []; for (const p of parts) arr.push(...p.attributes[name].array);
    out.setAttribute(name, new THREE.Float32BufferAttribute(arr, 3));
  }
  return out;
}

export function buildArena(scene, high) {
  const group = new THREE.Group(); scene.add(group);
  const concrete = new THREE.MeshStandardMaterial({ color: '#8a93a3', roughness: 0.85, metalness: 0.05 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1a2230', roughness: 0.6, metalness: 0.2 });
  const steel = new THREE.MeshStandardMaterial({ color: '#d9dee6', roughness: 0.35, metalness: 0.85 });

  // ---- lower tier: 18 stepped rows ----
  const L_ROWS = 18, L_DEPTH = 0.86, L_RISE = 0.44, L_Y0 = 1.25, L_D0 = 1.4;
  const lowerProfile = [[0, 0], [0, L_Y0]];
  for (let r = 0; r < L_ROWS; r++) { const d = L_D0 + r * L_DEPTH, y = L_Y0 + r * L_RISE; lowerProfile.push([d, y], [d, y + L_RISE]); }
  const lowerGeo = sweep(lowerProfile, { uScale: 1 / 2.4, flat: true });
  const seatsA = seatTex('#1f5fbf'); seatsA.repeat.set(1, 1 / (L_DEPTH + L_RISE));
  const lower = new THREE.Mesh(lowerGeo, new THREE.MeshStandardMaterial({ map: seatsA, roughness: 0.8 })); group.add(lower);
  const lowerTop = L_Y0 + L_ROWS * L_RISE, lowerOut = L_D0 + (L_ROWS - 1) * L_DEPTH;

  // ---- concourse wall + suites with glowing windows ----
  const suiteMap = suiteTex(); suiteMap.repeat.set(1, 1 / 2.2);
  const suites = new THREE.Mesh(sweep([[lowerOut + 0.4, lowerTop + 0.2], [lowerOut + 0.4, lowerTop + 2.4]], { uScale: 1 / 8 }),
    new THREE.MeshStandardMaterial({ map: suiteMap, emissive: '#ffffff', emissiveMap: suiteMap, emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.3 }));
  suites.material.side = THREE.DoubleSide; group.add(suites);
  const wallBack = new THREE.Mesh(sweep([[lowerOut + 0.1, lowerTop], [lowerOut + 0.4, lowerTop + 0.2], [lowerOut + 0.4, lowerTop], [lowerOut + 2, lowerTop]]), dark); group.add(wallBack);

  // ---- LED ribbon board on the upper-tier fascia ----
  const led = ledTex(); led.repeat.set(1, 1 / 1.2);
  const U_D0 = lowerOut + 1.2, U_Y0 = lowerTop + 3.4;
  const ribbon = new THREE.Mesh(sweep([[U_D0, U_Y0 - 1.15], [U_D0, U_Y0 + 0.05]], { uScale: 1 / 30 }), new THREE.MeshBasicMaterial({ map: led, toneMapped: false, side: THREE.DoubleSide }));
  group.add(ribbon);
  // a second ribbon around the court-level wall
  const led2 = led.clone(); led2.repeat.set(1, 1 / 0.85); led2.needsUpdate = true;
  const ribbon2 = new THREE.Mesh(sweep([[-0.02, 0.15], [-0.02, 1.0]], { uScale: 1 / 22 }), new THREE.MeshBasicMaterial({ map: led2, toneMapped: false, side: THREE.DoubleSide }));
  group.add(ribbon2);
  const fascia = new THREE.Mesh(sweep([[U_D0 - 0.02, U_Y0 - 1.2], [U_D0 + 1.5, U_Y0 - 1.6], [U_D0 + 2.5, lowerTop + 2.4]]), dark); group.add(fascia);

  // ---- upper tier: 16 steeper rows ----
  const U_ROWS = high ? 16 : 12, U_DEPTH = 0.82, U_RISE = 0.56;
  const upperProfile = [[U_D0, U_Y0 + 0.05]];
  for (let r = 0; r < U_ROWS; r++) { const d = U_D0 + 0.4 + r * U_DEPTH, y = U_Y0 + 0.3 + r * U_RISE; upperProfile.push([d, y], [d, y + U_RISE]); }
  const seatsB = seatTex('#a8243b'); seatsB.repeat.set(1, 1 / (U_DEPTH + U_RISE));
  const upper = new THREE.Mesh(sweep(upperProfile, { uScale: 1 / 2.4, flat: true }), new THREE.MeshStandardMaterial({ map: seatsB, roughness: 0.8 })); group.add(upper);
  const upperTop = U_Y0 + 0.3 + U_ROWS * U_RISE, upperOut = U_D0 + 0.4 + (U_ROWS - 1) * U_DEPTH;
  const backWall = new THREE.Mesh(sweep([[upperOut, upperTop], [upperOut + 0.5, upperTop + 1.5], [upperOut + 3, upperTop + 1.5], [upperOut + 3, 0]]), concrete); group.add(backWall);

  // ---- roof: space-truss ring, membrane canopy and floodlights, open above the court ----
  const R_IN = 9.5, R_OUT = upperOut + 3, R_Y = upperTop + 6.5;
  const canopy = new THREE.Mesh(sweep([[R_IN, R_Y - 0.6], [(R_IN + R_OUT) / 2, R_Y + 0.6], [R_OUT, R_Y + 0.2]], { uScale: 1 / 6 }),
    new THREE.MeshStandardMaterial({ color: '#e9edf2', roughness: 0.55, metalness: 0.1, side: THREE.DoubleSide }));
  group.add(canopy);
  // truss: top chord, bottom chord, and diagonals between them as one instanced cylinder mesh
  const strut = new THREE.CylinderGeometry(0.07, 0.07, 1, 6); strut.translate(0, 0.5, 0); strut.rotateX(Math.PI / 2);
  const members = [];
  const A = new THREE.Vector3(), Bv = new THREE.Vector3();
  const chord = (d, y) => (i) => { const [x, z] = at(i, d); return new THREE.Vector3(x, y, z); };
  const topIn = chord(R_IN, R_Y - 0.65), botIn = chord(R_IN + 1.6, R_Y - 3.2), topMid = chord(R_IN + 6, R_Y - 0.1), botMid = chord(R_IN + 6, R_Y - 2.4);
  const step = high ? 2 : 4;
  for (let i = 0; i < N; i += step) {
    const j = i + step;
    members.push([topIn(i), topIn(j)], [botIn(i), botIn(j)], [botIn(i), topIn(j)], [topIn(i), botIn(i)], [botMid(i), botMid(j)], [botIn(i), botMid(i)], [topIn(i), botMid(j)], [botMid(i), topMid(i)]);
  }
  const truss = new THREE.InstancedMesh(strut, steel, members.length);
  const m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3(1, 0, 0);
  members.forEach(([a, b], k) => { const dy = Math.abs(b.y - a.y) / (a.distanceTo(b) || 1); m4.lookAt(b, a, dy > 0.98 ? side : up); m4.scale(new THREE.Vector3(1, 1, a.distanceTo(b))); m4.setPosition(a); truss.setMatrixAt(k, m4); });
  group.add(truss);
  // floodlight banks hung from the inner truss, aimed at the court
  const lampGeo = new THREE.BoxGeometry(1.1, 0.5, 0.25);
  const lampCount = Math.floor(N / 4);
  const lamps = new THREE.InstancedMesh(lampGeo, new THREE.MeshBasicMaterial({ color: '#fffaf0', toneMapped: false }), lampCount);
  const glowPos = [];
  for (let k = 0; k < lampCount; k++) {
    const [x, z] = at(k * 4, R_IN + 1.7); const p = new THREE.Vector3(x, R_Y - 3.5, z);
    m4.lookAt(p, new THREE.Vector3(0, 0, 0), up); m4.setPosition(p); lamps.setMatrixAt(k, m4); glowPos.push(p.x, p.y, p.z);
  }
  group.add(lamps);
  const glowTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.2, 'rgba(255,246,225,.5)'); r.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.Float32BufferAttribute(glowPos, 3));
  const glows = new THREE.Points(glowGeo, new THREE.PointsMaterial({ map: glowTex, size: 5, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }));
  group.add(glows);

  // vomitory tunnels into the lower tier (dark portals with a lit inside)
  const portalMat = new THREE.MeshBasicMaterial({ color: '#0a0d14' });
  const portals = new THREE.InstancedMesh(new THREE.BoxGeometry(2.4, 2.4, 2.6), portalMat, 12);
  const pq = new THREE.Quaternion(), ps = new THREE.Vector3(1, 1, 1);
  for (let k = 0; k < 12; k++) {
    const i = Math.round((k + 0.5) / 12 * N), p = ring[i % N], d = L_D0 + 9 * L_DEPTH, y = L_Y0 + 9 * L_RISE + 1.0;
    pq.setFromAxisAngle(up, Math.atan2(p.nx, p.nz)); m4.compose(new THREE.Vector3(p.x + p.nx * d, y, p.z + p.nz * d), pq, ps); portals.setMatrixAt(k, m4);
  }
  group.add(portals);

  // ---- crowd: baked seated people, one instanced mesh per detail level, plus a standing copy for cheers ----
  const crowd = { cheer() {}, update() {} };
  const seatsNear = [], seatsFar = [];
  const fillTier = (list, rows, d0, depth, y0, rise, occ, gapEvery) => {
    for (let r = 0; r < rows; r++) {
      const d = d0 + r * depth - depth * 0.45, y = y0 + r * rise;
      for (let i = 0; i < N; i++) {
        // aisles every few columns
        if (i % gapEvery === 0) continue;
        if (Math.random() > occ) continue;
        for (let s = 0; s < 2; s++) { // two seats per column step
          const p = ring[i], q = ring[(i + 1) % N], t = 0.25 + s * 0.5;
          const x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, nx = p.nx, nz = p.nz;
          if (Math.random() > 0.85) continue;
          list.push([x + nx * d, y, z + nz * d, Math.atan2(-nx, -nz)]);
        }
      }
    }
  };
  const vomitory = (r) => r >= 7 && r <= 11;
  // front rows get the detailed people, everyone further back the light version
  const NEAR = 6;
  fillTier(seatsNear, NEAR, L_D0, L_DEPTH, L_Y0, L_RISE, high ? 0.8 : 0.45, 11);
  fillTier(seatsFar, L_ROWS - NEAR, L_D0 + NEAR * L_DEPTH, L_DEPTH, L_Y0 + NEAR * L_RISE, L_RISE, high ? 0.68 : 0.35, 11);
  for (let k = seatsFar.length - 1; k >= 0; k--) { const r = Math.round((seatsFar[k][1] - L_Y0) / L_RISE); if (vomitory(r) && Math.random() < 0.5) seatsFar.splice(k, 1); }
  fillTier(seatsFar, U_ROWS, U_D0 + 0.4, U_DEPTH, U_Y0 + 0.3, U_RISE, high ? 0.6 : 0.3, 13);

  const shirts = ['#f2f2f2', '#ff4f6e', '#3b82f6', '#ffd23a', '#22c55e', '#1f2937', '#f97316', '#a855f7', '#0ea5e9', '#ffffff', '#e11d48', '#14b8a6', '#fde68a', '#94a3b8'];
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  Promise.all(['crowd-sit', 'crowd-cheer'].map(n => loadBin('./assets/' + n + '.bin'))).then(([sit, cheer]) => {
    const sitF = farPerson(false), cheerF = farPerson(true);
    const make = (geo, seats) => {
      const im = new THREE.InstancedMesh(geo, mat, seats.length), c = new THREE.Color(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      seats.forEach(([x, y, z, ry], i) => { q.setFromAxisAngle(up, ry); s.setScalar(0.92 + Math.random() * 0.16); m4.compose(new THREE.Vector3(x, y - 0.04, z), q, s); im.setMatrixAt(i, m4); im.setColorAt(i, c.set(shirts[(i * 7 + (i >> 3)) % shirts.length])); });
      im.frustumCulled = false; group.add(im); return im;
    };
    const lists = [[make(sit, seatsNear), make(cheer, seatsNear), seatsNear], [make(sitF, seatsFar), make(cheerF, seatsFar), seatsFar]];
    for (const [, st] of lists) { st.count = 0; }
    let cheerT = 0;
    const standing = lists.map(() => []);
    crowd.cheer = (s = 1) => {
      cheerT = 2.6 * s;
      lists.forEach(([seat, stand, seats], li) => {
        // a share of the crowd jumps up; standing copies get the same transforms
        const up = []; for (let i = 0; i < seats.length; i++) if (Math.random() < 0.45 + 0.25 * (s - 1)) up.push(i);
        standing[li] = up; stand.count = up.length;
        up.forEach((i, k) => { seat.getMatrixAt(i, m4); stand.setMatrixAt(k, m4); stand.setColorAt(k, seat.instanceColor ? new THREE.Color().fromArray(seat.instanceColor.array, i * 3) : new THREE.Color()); seat.setMatrixAt(i, m4.clone().scale(new THREE.Vector3(0, 0, 0))); });
        stand.instanceMatrix.needsUpdate = seat.instanceMatrix.needsUpdate = true; if (stand.instanceColor) stand.instanceColor.needsUpdate = true;
        stand.userData.base = up.map((_, k) => { stand.getMatrixAt(k, m4); return m4.elements[13]; });
      });
    };
    crowd.update = (dt, t) => {
      if (cheerT <= 0) return;
      cheerT -= dt;
      lists.forEach(([seat, stand, seats], li) => {
        const up = standing[li]; if (!up.length) return;
        if (cheerT <= 0) { // sit back down
          up.forEach((i, k) => { stand.getMatrixAt(k, m4); m4.elements[13] = stand.userData.base[k]; const p = new THREE.Vector3().setFromMatrixPosition(m4); const q = new THREE.Quaternion().setFromRotationMatrix(m4); m4.compose(p, q, new THREE.Vector3(1, 1, 1)); seat.setMatrixAt(i, m4); });
          stand.count = 0; seat.instanceMatrix.needsUpdate = true; standing[li] = []; return;
        }
        const base = stand.userData.base, amp = Math.min(1, cheerT) * 0.18;
        for (let k = 0; k < up.length; k += 1) { stand.getMatrixAt(k, m4); m4.elements[13] = base[k] + Math.max(0, Math.sin(t * 10 + k * 1.7)) * amp; stand.setMatrixAt(k, m4); }
        stand.instanceMatrix.needsUpdate = true;
      });
    };
  });

  // ---- video screens hanging from the roof at each end ----
  const screens = [];
  for (const s of [-1, 1]) {
    const Z = s * (AZ + 9.8), Y = R_Y - 9;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(13.4, 7.4, 0.6), dark); frame.position.set(0, Y, Z); group.add(frame);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 6.8)); screen.position.set(0, Y, Z - s * 0.31); screen.rotation.y = s > 0 ? Math.PI : 0; group.add(screen);
    for (const x of [-5, 5]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 5.4, 4), steel); c.position.set(x, R_Y - 2.7, Z); group.add(c); }
    screens.push(screen);
  }

  const update = (dt, t) => { led.offset.x = (led.offset.x + dt * 0.012) % 1; led2.offset.x = (led2.offset.x - dt * 0.02) % 1; crowd.update(dt, t); };
  return { group, crowd, screens, update, roofY: R_Y };
}
