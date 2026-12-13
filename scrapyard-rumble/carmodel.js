// Scrapyard Rumble - car model. Lofted bodywork (dentable), glass greenhouse, merged trim/lamps/interior, detailed wheels.
// Car local frame: +z nose, +y up, origin = physics body centre. Wheel centres sit at y = -0.55, ground is at y = -0.97.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/three/BufferGeometryUtils.js';
import { CAR } from './sim.js';

const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
const place = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E); M.compose(P.set(x, y, z), Q, ONE); return g.applyMatrix4(M); };

// loft a closed superellipse ring along z. prof(z) -> {w, yb, yt, n}
function loft(z0, z1, S, R, prof, paintColors = true) {
  const pos = [], idx = [];
  for (let j = 0; j <= S; j++) {
    const z = z0 + (z1 - z0) * j / S, { w, yb, yt, n } = prof(z), yc = (yb + yt) / 2, hh = Math.max(0.001, (yt - yb) / 2);
    for (let i = 0; i < R; i++) { const th = (i / R) * Math.PI * 2; pos.push(spow(Math.sin(th), 2 / n) * w, yc + spow(-Math.cos(th), 2 / n) * hh, z); }
  }
  for (let j = 0; j < S; j++) for (let i = 0; i < R; i++) { const a = j * R + i, b = j * R + (i + 1) % R, c = (j + 1) * R + i, d = (j + 1) * R + (i + 1) % R; idx.push(a, b, c, b, d, c); }
  const caps = [];
  for (const j of [0, S]) { const z = z0 + (z1 - z0) * j / S, { yb, yt } = prof(z); pos.push(0, (yb + yt) / 2, z); caps.push([j, pos.length / 3 - 1]); }
  for (const [j, c] of caps) for (let i = 0; i < R; i++) { const a = j * R + i, b = j * R + (i + 1) % R; if (j === 0) idx.push(c, b, a); else idx.push(c, a, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  // make sure winding faces outwards
  g.computeVertexNormals(); const n = g.attributes.normal, p = g.attributes.position; let dot = 0; const cy = (prof((z0 + z1) / 2).yb + prof((z0 + z1) / 2).yt) / 2;
  for (let i = 0; i < R; i++) { const k = Math.floor(S / 2) * R + i; dot += n.getX(k) * p.getX(k) + n.getY(k) * (p.getY(k) - cy); }
  if (dot < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
  if (paintColors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  const uv = new Float32Array(p.count * 2); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const lowerProf = (z) => {
  const a = Math.abs(z), e = a > 1.7 ? Math.min(1, (a - 1.7) / 0.45) : 0, e2 = e * e;
  const hood = z > 0 ? 0.22 - 0.07 * sstep(0.9, 2.1, z) : 0.2 - 0.09 * sstep(-1.4, -2.15, z), mid = 0.2;
  const yt = (z > 0.9 || z < -1.4 ? hood : mid) - 0.12 * e2 + (z > 0.2 && z <= 0.9 ? 0 : 0);
  return { w: 0.935 * (1 - 0.14 * e2) * (1 - 0.025 * (1 - Math.min(1, a / 1.5))), yb: -0.7 + 0.22 * e2, yt, n: 3.4 };
};
const cabProf = (z) => {
  const f = Math.min(sstep(-1.45, -0.98, z), 1 - sstep(0.12, 0.78, z)), hf = Math.pow(f, 0.85);
  return { w: 0.82 * (0.5 + 0.5 * hf) , yb: 0.15, yt: 0.15 + 0.46 * hf, n: 2.7 };
};
const roofProf = (z) => { const c = cabProf(z); return { w: c.w * 0.97 + 0.005, yb: c.yt - 0.05, yt: c.yt + 0.012, n: c.n }; };

// ---------- shared resources
let SH = null;
function shared() {
  if (SH) return SH;
  const tex = (draw, s = 128) => { const c = document.createElement('canvas'); c.width = c.height = s; draw(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const tyreNorm = tex((g, s) => { g.fillStyle = '#0a0a0b'; g.fillRect(0, 0, s, s); g.fillStyle = '#1b1b1d'; for (let i = 0; i < s; i += 8) g.fillRect(i, 0, 4, s); });
  SH = {
    dark: new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.55, metalness: 0.5 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xd9dde3, roughness: 0.12, metalness: 1, envMapIntensity: 1.6 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0xffe9b8, emissiveIntensity: 2.2, roughness: 0.15 }),
    tail: new THREE.MeshStandardMaterial({ color: 0xff2418, emissive: 0xff1608, emissiveIntensity: 2.0, roughness: 0.25 }),
    amber: new THREE.MeshStandardMaterial({ color: 0xffa21a, emissive: 0xff8a00, emissiveIntensity: 1.4, roughness: 0.3 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x24262b, roughness: 0.85, metalness: 0 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xe9e6da, roughness: 0.5 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x0d0d0f, roughness: 0.9, metalness: 0, bumpMap: tyreNorm, bumpScale: 0.6 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.22, metalness: 1, envMapIntensity: 1.5 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x8b8f96, roughness: 0.45, metalness: 0.9 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: 0.4, metalness: 0.3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a121a, roughness: 0.04, metalness: 0.0, transparent: true, opacity: 0.62, envMapIntensity: 2.2, vertexColors: true, clearcoat: 1, clearcoatRoughness: 0.03 }),
    liner: new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 1, metalness: 0 }),
  };
  // tyre: lathe profile with rounded shoulders and a slightly bulged sidewall, axis = x
  const R = CAR.wheelR, hw = 0.19, pr = [[R * 0.62, -hw * 0.9], [R * 0.78, -hw * 1.02], [R * 0.93, -hw * 1.0], [R * 0.985, -hw * 0.78], [R, -hw * 0.4], [R, hw * 0.4], [R * 0.985, hw * 0.78], [R * 0.93, hw * 1.0], [R * 0.78, hw * 1.02], [R * 0.62, hw * 0.9]];
  const tire = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 28); tire.rotateZ(-Math.PI / 2); SH.tireGeo = tire;
  // rim: barrel + 6 spokes + cap + lugs + brake disc (all spin with the wheel). Built for the +x (outer) side, mirrored by flipping x.
  const parts = [], rr = R * 0.62;
  const barrel = new THREE.CylinderGeometry(rr, rr, hw * 1.7, 24, 1, true); barrel.rotateZ(Math.PI / 2); parts.push(barrel);
  const lip = new THREE.TorusGeometry(rr, 0.018, 6, 24); lip.rotateY(Math.PI / 2); place(lip, hw * 0.85, 0, 0); parts.push(lip);
  const face = new THREE.CircleGeometry(rr * 0.2, 14); face.rotateY(Math.PI / 2); place(face, hw * 0.72, 0, 0); parts.push(face);
  const cap = new THREE.CylinderGeometry(0.06, 0.07, 0.04, 12); cap.rotateZ(Math.PI / 2); place(cap, hw * 0.78, 0, 0); parts.push(cap);
  for (let s = 0; s < 6; s++) { const sp = new THREE.BoxGeometry(0.04, rr * 0.92, 0.075); place(sp, hw * 0.74, rr * 0.5, 0); const a = s * Math.PI / 3; const rot = new THREE.Matrix4().makeRotationX(a); sp.applyMatrix4(rot); parts.push(sp); }
  for (let s = 0; s < 5; s++) { const a = s * Math.PI * 2 / 5, l = new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6); l.rotateZ(Math.PI / 2); place(l, hw * 0.8, Math.cos(a) * 0.1, Math.sin(a) * 0.1); parts.push(l); }
  SH.rimGeo = mergeGeometries(parts.map(g => g.index ? g : g.toNonIndexed()).map(g => { if (g.index) g = g.toNonIndexed(); return g; }), false);
  const dg = new THREE.CylinderGeometry(R * 0.55, R * 0.55, 0.03, 24); dg.rotateZ(Math.PI / 2); place(dg, -hw * 0.35, 0, 0); SH.discGeo = dg;
  const cal = new THREE.BoxGeometry(0.07, 0.2, 0.12); place(cal, -hw * 0.35, R * 0.38, 0.14); SH.calGeo = cal;
  SH.flare = new THREE.CylinderGeometry(R + 0.075, R + 0.075, 0.36, 22, 1, true, 0.25, Math.PI - 0.5); SH.flare.rotateZ(Math.PI / 2); SH.flare.rotateX(0);
  return SH;
}

function numberTexture(n, color) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.clearRect(0, 0, 128, 128);
  g.fillStyle = '#f3f0e6'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill(); g.lineWidth = 7; g.strokeStyle = '#' + new THREE.Color(color).getHexString(); g.stroke();
  g.fillStyle = '#15171a'; g.font = '900 74px "Arial Black", Impact, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function buildCarModel(car) {
  const S = shared(), root = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: car.color, metalness: 0.6, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, vertexColors: true, envMapIntensity: 1.25 });
  const paintFlat = paint.clone(); paintFlat.vertexColors = false;
  const body = new THREE.Mesh(loft(-2.15, 2.15, 64, 28, lowerProf), paint), cabin = new THREE.Mesh(loft(-1.45, 0.8, 30, 22, cabProf), S.glass);
  body.castShadow = cabin.castShadow = true; root.add(body, cabin);
  const bag = { dark: [], chrome: [], lamp: [], tail: [], amber: [], seat: [], plate: [], liner: [], paint: [], caliper: [] };
  const G = (k, g) => { bag[k].push(g.index ? g.toNonIndexed() : g); };
  const box = (k, w, h, l, x, y, z, rx = 0, ry = 0, rz = 0) => G(k, place(new THREE.BoxGeometry(w, h, l), x, y, z, rx, ry, rz));
  const cyl = (k, r1, r2, len, x, y, z, rx = 0, ry = 0, rz = 0, seg = 10) => G(k, place(new THREE.CylinderGeometry(r1, r2, len, seg), x, y, z, rx, ry, rz));
  const strut = (k, a, b, r) => { const d = new THREE.Vector3().subVectors(b, a), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, 6); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); M.compose(a.clone().add(b).multiplyScalar(0.5), q, ONE); g.applyMatrix4(M); G(k, g); };
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // roof panel (painted, not dentable) + A/B/C pillars
  const roof = loft(-1.02, 0.14, 18, 22, roofProf, false); G('paint', roof);
  for (const s of [-1, 1]) { strut('paint', v3(s * 0.68, 0.6, 0.12), v3(s * 0.8, 0.16, 0.76), 0.03); strut('paint', v3(s * 0.66, 0.6, -0.98), v3(s * 0.8, 0.16, -1.42), 0.035); strut('dark', v3(s * 0.74, 0.54, -0.42), v3(s * 0.8, 0.16, -0.42), 0.022); }
  // interior seen through the glass
  for (const s of [-1, 1]) { box('seat', 0.42, 0.34, 0.1, s * 0.34, 0.26, -0.64, -0.12); box('seat', 0.42, 0.08, 0.46, s * 0.34, 0.12, -0.36); box('seat', 0.42, 0.34, 0.1, s * 0.34, 0.26, -1.02, -0.1); }
  box('dark', 1.5, 0.16, 0.34, 0, 0.2, 0.56, -0.2); cyl('dark', 0.15, 0.15, 0.025, 0.34, 0.3, 0.38, 1.1, 0, 0, 16);
  // roll cage hoop + light bar
  cyl('dark', 0.025, 0.025, 1.3, 0, 0.64, -0.2, 0, 0, Math.PI / 2); for (const s of [-1, 1]) strut('dark', v3(s * 0.64, 0.6, -0.2), v3(s * 0.76, 0.18, -0.2), 0.022);
  box('dark', 1.16, 0.07, 0.12, 0, 0.7, 0.02); for (let i = -2; i <= 2; i++) box('lamp', 0.16, 0.05, 0.02, i * 0.22, 0.7, 0.09);
  // front: headlights, DRL, grille, splitter, push bar, guns
  for (const s of [-1, 1]) {
    box('dark', 0.4, 0.17, 0.08, s * 0.6, 0.0, 2.04, 0, -s * 0.12); box('lamp', 0.3, 0.09, 0.05, s * 0.6, 0.0, 2.1, 0, -s * 0.12); box('amber', 0.1, 0.05, 0.045, s * 0.86, -0.08, 1.97, 0, s * 0.8);
    cyl('dark', 0.05, 0.065, 0.85, s * 0.5, 0.3, 1.72, Math.PI / 2); cyl('chrome', 0.035, 0.035, 0.28, s * 0.5, 0.3, 2.2, Math.PI / 2); cyl('dark', 0.05, 0.05, 0.06, s * 0.5, 0.3, 2.36, Math.PI / 2); cyl('chrome', 0.075, 0.075, 0.16, s * 0.5, 0.3, 1.5, Math.PI / 2, 0, 0, 8);
    strut('dark', v3(s * 0.5, -0.5, 2.1), v3(s * 0.52, 0.04, 2.3), 0.035); cyl('dark', 0.075, 0.075, 0.12, s * 0.88, 0.14, 1.52, 0, 0, Math.PI / 2, 6);
  }
  box('dark', 0.78, 0.2, 0.1, 0, -0.14, 2.06); for (const y of [-0.2, -0.14, -0.08]) box('chrome', 0.72, 0.016, 0.03, 0, y, 2.125); box('lamp', 0.5, 0.022, 0.03, 0, 0.0, 2.1);
  box('dark', 1.62, 0.07, 0.55, 0, -0.66, 2.02); cyl('dark', 0.03, 0.03, 1.2, 0, 0.02, 2.3, 0, 0, Math.PI / 2); cyl('dark', 0.03, 0.03, 1.2, 0, -0.3, 2.3, 0, 0, Math.PI / 2); box('plate', 0.46, 0.14, 0.015, 0, -0.35, 2.19);
  box('dark', 0.14, 0.12, 0.5, 0, 0.27, 1.55); // bonnet scoop
  // rear: tail strip, exhaust, spoiler, diffuser, plate
  for (const s of [-1, 1]) { box('dark', 0.42, 0.16, 0.06, s * 0.6, 0.02, -2.15, 0, s * 0.1); box('tail', 0.36, 0.1, 0.04, s * 0.6, 0.02, -2.18, 0, s * 0.1); box('lamp', 0.08, 0.06, 0.03, s * 0.3, -0.1, -2.17); cyl('chrome', 0.065, 0.06, 0.26, s * 0.42, -0.58, -2.2, Math.PI / 2, 0, 0, 12); cyl('liner', 0.045, 0.045, 0.27, s * 0.42, -0.58, -2.2, Math.PI / 2, 0, 0, 10); strut('dark', v3(s * 0.62, 0.24, -1.9), v3(s * 0.62, 0.68, -1.96), 0.025); }
  box('tail', 0.8, 0.04, 0.03, 0, 0.04, -2.18); box('paint', 1.86, 0.05, 0.4, 0, 0.7, -2.02, 0.06); for (const s of [-1, 1]) box('paint', 0.04, 0.17, 0.44, s * 0.93, 0.7, -2.02);
  box('dark', 1.5, 0.07, 0.5, 0, -0.68, -2.0); box('plate', 0.46, 0.14, 0.015, 0, -0.18, -2.19);
  // flanks: skirts, door shut-lines, crease, handles, mirrors, fuel cap
  for (const s of [-1, 1]) {
    const x = s * 0.945; box('dark', 0.07, 0.11, 1.9, s * 0.93, -0.66, -0.15);
    for (const z of [0.78, -0.3, -1.1]) box('dark', 0.012, 0.74, 0.012, x, -0.24, z);
    box('dark', 0.012, 0.014, 2.5, x, 0.04, -0.2); box('dark', 0.012, 0.014, 1.0, x, -0.5, -0.15);
    box('chrome', 0.04, 0.04, 0.2, s * 0.955, -0.02, 0.4); box('chrome', 0.04, 0.04, 0.2, s * 0.955, -0.02, -0.55);
    box('dark', 0.1, 0.03, 0.03, s * 0.8, 0.28, 0.56); box('paint', 0.07, 0.12, 0.2, s * 0.9, 0.3, 0.55, 0, s * 0.2);
    cyl('dark', 0.05, 0.05, 0.03, s * 0.945, 0.06, -1.62, 0, 0, Math.PI / 2, 10);
  }
  // wheel arches: dark well, painted flare
  for (let k = 0; k < 4; k++) { const s = k % 2 === 0 ? 1 : -1, z = k < 2 ? CAR.wheelZ : -CAR.wheelZ;
    const well = new THREE.CircleGeometry(CAR.wheelR + 0.07, 24); place(well, s * 0.936, -0.55, z, 0, s * Math.PI / 2); G('liner', well);
    const fl = S.flare.clone(); place(fl, s * 1.0, -0.55, z); G('paint', fl); }
  // merge details by material
  const mats = { dark: S.dark, chrome: S.chrome, lamp: S.lamp, tail: S.tail, amber: S.amber, seat: S.seat, plate: S.plate, liner: S.liner, paint: paintFlat };
  for (const k of Object.keys(mats)) { if (!bag[k].length) continue; const m = new THREE.Mesh(mergeGeometries(bag[k], false), mats[k]); m.castShadow = k !== 'lamp' && k !== 'tail' && k !== 'plate'; if (k === 'liner') { m.material = S.liner.clone(); m.material.side = THREE.DoubleSide; m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -2; } root.add(m); }
  // racing number roundels (doors + roof)
  const nm = new THREE.MeshStandardMaterial({ map: numberTexture(car.id + 1, car.color), transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), ng = [];
  for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.5, 0.5); place(g, s * 0.953, -0.18, 0.02, 0, s * Math.PI / 2); ng.push(g); }
  { const g = new THREE.PlaneGeometry(0.62, 0.62); place(g, 0, cabProf(-0.4).yt + 0.018, -0.42, -Math.PI / 2, 0, 0); ng.push(g); }
  root.add(new THREE.Mesh(mergeGeometries(ng, false), nm));
  // wheels
  const wheels = [];
  for (let k = 0; k < 4; k++) {
    const side = k % 2 === 0 ? 1 : -1, steer = new THREE.Group(), spin = new THREE.Group();
    const t = new THREE.Mesh(S.tireGeo, S.tire); t.castShadow = true; spin.add(t);
    const rim = new THREE.Mesh(S.rimGeo, S.rim), disc = new THREE.Mesh(S.discGeo, S.disc); spin.add(rim, disc);
    if (side < 0) { spin.scale.x = -1; }
    const cal = new THREE.Mesh(S.calGeo, S.caliper); cal.scale.x = side; steer.add(cal);
    steer.add(spin); root.add(steer); wheels.push({ steer, spin });
  }
  return { root, body, cabin, paint, wheels };
}
