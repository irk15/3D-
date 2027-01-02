// Traffic that obeys the lights, and people on the pavements.
import * as THREE from 'three';
const R = Math.random, KINDS = ['sedan', 'hatch', 'suv', 'sedan', 'van', 'suv', 'sedan', 'bus'];
const COL = [0xd9dcdf, 0x17181b, 0x8d9297, 0x9c1717, 0x1b3f7a, 0xe9e6dc, 0x245243, 0x5a6470, 0xc77a12];
export class Traffic {
  constructor(scene, city, d, n, peds) {
    this.d = d; this.cars = []; this.t = 0; const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const c = { kind: KINDS[i % KINDS.length], x: 0, y: 0, z: 0, v: 8, max: 9 + R() * 5, dx: 0, dy: 1, bump: 0, yaw: 0, col: new THREE.Color(i % 7 === 3 ? 0xe8a90c : COL[(R() * COL.length) | 0]) }; if (c.kind === 'bus') { c.big = 1; c.max = 9; c.col.set(0xb5202a); } this.spawn(c, null); this.cars.push(c); }
    this.mesh = {}; for (const k of new Set(KINDS)) { const N = this.cars.filter(c => c.kind === k).length; this.mesh[k] = city.get(k, 0).map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, N); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; }); let i = 0; for (const c of this.cars) if (c.kind === k) { c.i = i++; for (const im of this.mesh[k]) im.setColorAt(c.i, c.col); } }
    // light heads on the signal masts
    this.bulbs = [0, 1].map(ax => { const P = d.place.tl.filter(p => (Math.abs(Math.sin(p[3])) > .5) === (ax === 0)), g = new THREE.CircleGeometry(.13, 12), sets = [.42, .05, -.32].map(h => { const im = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x222222, toneMapped: false }), P.length * 2); let i = 0; for (const p of P) for (const [ly, lz] of [[-5.2, 5.25], [-2.6, 5.1]]) { const c = Math.cos(p[3]), s = Math.sin(p[3]), lx = -.215; m4.makeRotationY(p[3] - Math.PI / 2).setPosition(p[0] + lx * c - ly * s, p[2] + lz + h, -(p[1] + lx * s + ly * c)); im.setMatrixAt(i++, m4); } im.frustumCulled = false; scene.add(im); return im; }); return sets; });
    // people
    this.P = []; const g = city.get('ped', 0)[0]; this.pm = new THREE.InstancedMesh(g[0], g[1], peds); this.pm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(peds * 3), 3); this.pm.frustumCulled = false; this.pm.castShadow = true; scene.add(this.pm);
    const SH = [0x8c2f39, 0x2b4c7e, 0xd8c99b, 0x3d5a45, 0xe0e0dc, 0x222428, 0xc98a2b, 0x6b4a7a]; for (let i = 0; i < peds; i++) { this.P.push({ b: null, s: 0, dir: R() < .5 ? 1 : -1, v: 1.1 + R() * .7, off: 2.1 + R() * 1.6, h: .92 + R() * .16, dodge: 0 }); this.pm.setColorAt(i, new THREE.Color(SH[i % 8])); }
  }
  // state of the lights: 0 north-south green, 1 north-south amber, 2 east-west green, 3 east-west amber
  phase(i, j) { const t = (this.t + (i + j) * 3.5) % 30; return t < 12.5 ? 0 : t < 15 ? 1 : t < 27.5 ? 2 : 3; }
  lane(h) { return h > 7 ? (R() < .5 ? h * .26 : h * .62) : h * .36; }
  leg(c) {   // straight run from node (i,j) in direction c.h to the next node
    const d = this.d, [ux, uy] = [[0, 1], [1, 0], [0, -1], [-1, 0]][c.h], ni = c.i0 + ux, nj = c.j0 + uy, ver = c.h % 2 === 0, hw = ver ? d.ah[c.i0] : d.sh[c.j0], l = this.lane(hw), rx = uy, ry = -ux;
    const A = [d.av[c.i0], d.st[c.j0]], B = [d.av[ni], d.st[nj]], ha = ver ? d.sh[c.j0] : d.ah[c.i0], hb = ver ? d.sh[nj] : d.ah[ni];
    return { a: [A[0] + rx * l + ux * (ha + 5), A[1] + ry * l + uy * (ha + 5)], b: [B[0] + rx * l - ux * (hb + 7), B[1] + ry * l - uy * (hb + 7)], ni, nj, u: [ux, uy] };
  }
  opts(i, j, h) { const d = this.d, o = []; for (let k = 0; k < 4; k++) { if (h !== undefined && k === (h + 2) % 4) continue; const a = i + [0, 1, 0, -1][k], b = j + [1, 0, -1, 0][k]; if (a >= 0 && b >= 0 && a < d.av.length && b < d.st.length) o.push(k); } return o; }
  spawn(c, pl) {
    const d = this.d; for (let t = 0; t < 30; t++) { c.i0 = (R() * d.av.length) | 0; c.j0 = (R() * d.st.length) | 0; const o = this.opts(c.i0, c.j0); c.h = o[(R() * o.length) | 0]; c.L = this.leg(c); c.len = Math.hypot(c.L.b[0] - c.L.a[0], c.L.b[1] - c.L.a[1]); c.s = R() * c.len * .8; c.x = c.L.a[0] + c.L.u[0] * c.s; c.y = c.L.a[1] + c.L.u[1] * c.s; if (this.cars.every(q => q === c || Math.hypot(q.x - c.x, q.y - c.y) > 14) && (!pl || (Math.hypot(pl.x - c.x, pl.y - c.y) > 170 && Math.hypot(pl.x - c.x, pl.y - c.y) < 420))) break; } c.turn = null; c.v = c.max * .7;
  }
  next(c) { const o = this.opts(c.L.ni, c.L.nj, c.h), h = o[(R() * o.length) | 0], n = { i0: c.L.ni, j0: c.L.nj, h }, L = this.leg(n), a = c.L.b, b = L.a, u = c.L.u, w = L.u, k = Math.hypot(b[0] - a[0], b[1] - a[1]) * .5; c.turn = { a, b, c1: [a[0] + u[0] * k, a[1] + u[1] * k], c2: [b[0] - w[0] * k, b[1] - w[1] * k], len: k * 2.15, n, L }; c.s = 0; }
  update(dt, pl, G, cam) {
    this.t += dt; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    const ph = this.phase(0, 0); for (let ax = 0; ax < 2; ax++) { const s = (ph >> 1) === ax ? (ph % 2 ? 1 : 2) : 0; this.bulbs[ax].forEach((im, k) => im.material.color.setRGB(...(k !== s ? [.03, .03, .03] : [[2.4, .12, .06], [2.2, 1.1, .05], [.1, 1.9, .5]][k]))); }
    for (const c of this.cars) {
      if (Math.hypot(pl.x - c.x, pl.y - c.y) > 480) this.spawn(c, pl);
      let lim = c.max; c.bump -= dt; if (c.bump > 0) lim = 0;
      const dx = c.dx, dy = c.dy; const ahead = (x, y, r, pad) => { const a = (x - c.x) * dx + (y - c.y) * dy, b = Math.abs((x - c.x) * dy - (y - c.y) * dx); if (a > 0 && a < 26 && b < r) lim = Math.min(lim, Math.max(0, (a - pad) * .8)); };
      for (const o of this.cars) if (o !== c && Math.abs(o.x - c.x) < 28 && Math.abs(o.y - c.y) < 28 && o.dx * dx + o.dy * dy > -.4) ahead(o.x, o.y, 1.9, 6.5 + (o.big ? 4 : 0) + (c.big ? 4 : 0)); ahead(pl.x, pl.y, 2.1, c.big ? 11 : 7);
      if (!c.turn) { const rest = c.len - c.s, pz = this.phase(0, 0), ok = c.h % 2 === 0 ? pz === 0 : pz === 2; if (!ok && rest < 30 && rest > .3) lim = Math.min(lim, Math.max(0, (rest - .4) * .75)); } else lim = Math.min(lim, 6.5);
      c.v += Math.max(-9 * dt, Math.min(2.6 * dt, lim - c.v)); if (c.v < .03) c.v = 0; c.s += c.v * dt; let nx, ny;
      if (c.turn) { const T = c.turn, t = Math.min(1, c.s / T.len), i = 1 - t; nx = i * i * i * T.a[0] + 3 * i * i * t * T.c1[0] + 3 * i * t * t * T.c2[0] + t * t * t * T.b[0]; ny = i * i * i * T.a[1] + 3 * i * i * t * T.c1[1] + 3 * i * t * t * T.c2[1] + t * t * t * T.b[1]; if (t >= 1) { Object.assign(c, T.n); c.L = T.L; c.len = Math.hypot(c.L.b[0] - c.L.a[0], c.L.b[1] - c.L.a[1]); c.s = 0; c.turn = null; } }
      else { nx = c.L.a[0] + c.L.u[0] * c.s; ny = c.L.a[1] + c.L.u[1] * c.s; if (c.s >= c.len) this.next(c); }
      const mx = nx - c.x, my = ny - c.y, md = Math.hypot(mx, my); if (md > .004) { const k = Math.min(1, md * .7 + .05); c.dx += (mx / md - c.dx) * k; c.dy += (my / md - c.dy) * k; const n = Math.hypot(c.dx, c.dy) || 1; c.dx /= n; c.dy /= n; } c.x = nx; c.y = ny;
      c.yaw = Math.atan2(-c.dx, c.dy); q.setFromEuler(e.set(0, c.yaw + Math.PI, 0)); m4.compose(p3.set(c.x, 0, -c.y), q, one); for (const im of this.mesh[c.kind]) im.setMatrixAt(c.i, m4);
    }
    for (const k in this.mesh) for (const im of this.mesh[k]) im.instanceMatrix.needsUpdate = true;
    const B = this.d.blocks; this.P.forEach((p, i) => {
      if (!p.b || Math.hypot(p.x - pl.x, p.y - pl.y) > 150) { const near = B.filter(b => b[2] - b[0] > 40 && Math.max(b[0] - pl.x, pl.x - b[2], b[1] - pl.y, pl.y - b[3]) < 95); if (!near.length) { p.b = null; p.x = p.y = 1e5; m4.makeScale(0, 0, 0); this.pm.setMatrixAt(i, m4); return; } p.b = near[(R() * near.length) | 0]; p.s = R() * 400; p.dodge = 0; }
      const o = p.off + p.dodge, [x0, y0, x1, y1] = p.b, w = x1 - x0 - 2 * o, h = y1 - y0 - 2 * o, per = 2 * (w + h); p.s = ((p.s + p.dir * p.v * (p.dodge > .3 ? 2.2 : 1) * dt) % per + per) % per; let s = p.s, x, y, a;
      if (s < w) { x = x0 + o + s; y = y0 + o; a = -Math.PI / 2; } else if ((s -= w) < h) { x = x1 - o; y = y0 + o + s; a = 0; } else if ((s -= h) < w) { x = x1 - o - s; y = y1 - o; a = Math.PI / 2; } else { s -= w; x = x0 + o; y = y1 - o - s; a = Math.PI; }
      const dd = Math.hypot(x - pl.x, y - pl.y), sp = Math.abs(pl.vx); p.dodge += ((dd < 5 + sp * .5 && sp > 1 ? 2.3 : 0) - p.dodge) * Math.min(1, dt * 5); p.x = x; p.y = y; let yaw = a + (p.dir < 0 ? Math.PI : 0); p.yw = p.yw === undefined ? yaw : p.yw + Math.atan2(Math.sin(yaw - p.yw), Math.cos(yaw - p.yw)) * Math.min(1, dt * 8);
      // people never stand in the vehicle: they step clear of it
      if (dd < 2) { const k = (2 - dd) / (dd || 1); x += (x - pl.x) * k; y += (y - pl.y) * k; }
      q.setFromEuler(e.set(0, p.yw + Math.PI, 0)); m4.compose(p3.set(x, .15, -y), q, one.setScalar(p.h)); this.pm.setMatrixAt(i, m4);
    }); this.pm.instanceMatrix.needsUpdate = true;
  }
}
