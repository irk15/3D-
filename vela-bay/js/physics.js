// Ground heights, collisions and the two vehicle models. All in map metres: x east, y north, z up.
export class Ground {
  constructor(d) {
    this.d = d; const b = atob(d.h.d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); this.H = new Uint16Array(u.buffer);
    const C = this.C = 20, k = (x, y) => Math.floor(x / C) + ',' + Math.floor(y / C); this.grid = new Map();
    const add = (x0, y0, x1, y1, o) => { for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(y0 / C); j <= Math.floor(y1 / C); j++) { const q = i + ',' + j; (this.grid.get(q) || this.grid.set(q, []).get(q)).push(o); } };
    d.col.forEach(c => add(c[0] - 2, c[1] - 2, c[2] + 2, c[3] + 2, { t: 0, c })); d.cir.forEach(c => add(c[0] - 3, c[1] - 3, c[0] + 3, c[1] + 3, { t: 1, c }));
    d.wall.forEach(c => { const n = Math.ceil(Math.hypot(c[2] - c[0], c[3] - c[1]) / 18); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, s = [c[0] + (c[2] - c[0]) * a, c[1] + (c[3] - c[1]) * a, c[0] + (c[2] - c[0]) * b, c[1] + (c[3] - c[1]) * b]; add(Math.min(s[0], s[2]) - 2, Math.min(s[1], s[3]) - 2, Math.max(s[0], s[2]) + 2, Math.max(s[1], s[3]) + 2, { t: 2, c: s }); } });
  }
  near(x, y) { return this.grid.get(Math.floor(x / this.C) + ',' + Math.floor(y / this.C)) || []; }
  field(x, y) {
    const h = this.d.h, u = Math.min(h.nx - 1.001, Math.max(0, (x - h.x0) / h.g)), v = Math.min(h.ny - 1.001, Math.max(0, (y - h.y0) / h.g)), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, n = h.nx, k = j * n + i;
    return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b) / 200 - 20;
  }
  at(x, y) {
    const d = this.d, [b0, b1] = d.bridge;
    if (x > b0 && x < b1 && Math.abs(y - 20) < 11.3) return 9 * Math.sin(Math.PI * (x - b0) / (b1 - b0)) ** 2 + .03;
    if (x > 51.8 && x < 68.2 && y > -641 && y < -440) return y < -446 ? .55 : .15 + .4 * (-440 - y) / 6;
    if (x > 30 && x < 90 && y > -700 && y <= -640) return .55;
    if (y > 783 && y < 851 && x > -2 && x < 97) { const P = d.pad; let s = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) s ^= 1; if (s) return 80; }
    if (x > -560 && x < 1010 && y > -447 && y < 401) { for (const b of d.blocks) if (x > b[0] && x < b[2] && y > b[1] && y < b[3]) return .15; if (y < -430.5 && x < 560) return .15; if (x > -552 && x < 560 && y < 362 && y > -446) return 0; if (x > 760) return 0; }
    return this.field(x, y);
  }
  surface(x, y) {                      // grip and drag
    if (x > -552 && x < 562 && y > -447 && y < 362) return 1; if (x > 552 && x < 1010 && y > -330 && y < 330) return 1; if (y < -446) return x > 29 && x < 91 && y < -600 || (x > 51 && x < 69) ? 1 : .52;
    let m = 1e9; for (const p of this.d.hill) { const q = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (q < m) m = q; } return m < 130 || (y > 783 && x > -2 && x < 97) ? 1 : .6;
  }
}
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const SPEC = {
  car: { name: 'Supercar', m: 1480, L: 2.65, h: .46, grip: 1.42, brake: 13.5, top: 92, P: 560000, F0: 15500, cd: .62, steer: .62, rad: [[1.55, 1.0], [0, 1.02], [-1.55, 1.0]], gears: [0, 21, 33, 45, 58, 71, 84, 98], rmax: 8600, half: 2.25 },
  bike: { name: 'Motorcycle', m: 300, L: 1.5, h: .62, grip: 1.28, brake: 10.5, top: 66, P: 98000, F0: 2700, cd: .36, steer: .55, rad: [[.75, .42], [-.6, .42]], gears: [0, 20, 31, 41, 51, 60, 70], rmax: 8800, half: 1.05 }
};
export class Vehicle {
  constructor(G, kind) { this.G = G; this.kind = kind; this.s = SPEC[kind]; this.reset(60, -380, 0); }
  reset(x, y, yaw) { Object.assign(this, { x, y, z: this.G.at(x, y), yaw, vx: 0, vy: 0, vz: 0, r: 0, st: 0, lean: 0, pitch: 0, roll: 0, bp: 0, br: 0, air: false, gear: 1, rpm: 1000, slip: 0, spin: 0, hit: 0, ax: 0, acc: 0 }); this.safe = [x, y, yaw]; this.safeT = 0; }
  get speed() { return Math.hypot(this.vx, this.vy); }
  // yaw 0 looks north (+y); positive turns left
  step(dt, c, others) {
    const s = this.s, G = this.G, mu = s.grip * (this.surf = G.surface(this.x, this.y)) * (c.wet ? .8 : 1), g = 9.81, v = this.vx, sp = Math.abs(v), bike = this.kind === 'bike';
    const lim = Math.atan(s.L * mu * g * (c.hand ? 1.5 : 1.02) / Math.max(v * v, 4)), mx = Math.min(s.steer, lim * 1.12 + .012);
    this.st += cl(c.steer * mx - this.st, -dt * (bike ? 1.9 : 3.2), dt * (bike ? 1.9 : 3.2));
    const fx = -Math.sin(this.yaw), fy = Math.cos(this.yaw), rx = fy, ry = -fx;
    const zf = G.at(this.x + fx * s.L / 2, this.y + fy * s.L / 2), zr = G.at(this.x - fx * s.L / 2, this.y - fy * s.L / 2), zl = bike ? 0 : G.at(this.x - rx * .8, this.y - ry * .8), zR = bike ? 0 : G.at(this.x + rx * .8, this.y + ry * .8);
    const gz = (zf + zr) / 2, slope = cl((zf - zr) / s.L, -.8, .8), bank = bike ? 0 : cl((zl - zR) / 1.6, -.6, .6);
    // engine
    let F = 0; const rev = c.brake > 0 && v < .6 && c.gas === 0;
    if (!this.air) {
      const top = s.top; if (c.gas > 0) { F = Math.min(s.F0, s.P / Math.max(sp, 3)) * c.gas * (v < 0 ? 1.3 : 1) * (sp > top ? 0 : 1); const tr = mu * s.m * g * (bike ? .92 : .8); this.spin = F > tr ? 1 : 0; F = Math.min(F, tr); } else this.spin = 0;
      if (rev) F = -s.m * 3.2 * (v < -9 ? 0 : 1) * c.brake; else if (c.brake > 0) F -= Math.sign(v) * Math.min(s.brake * mu / s.grip * s.m * c.brake, sp * s.m / dt); if (c.hand && sp > .3) F -= Math.sign(v) * s.m * 4.6;
      F -= s.m * g * slope * .92; if (c.gas === 0 && c.brake === 0) F -= Math.sign(v) * Math.min(s.m * (.5 + sp * .012), sp * s.m / dt);
      if (this.surf < .9) F -= v * s.m * (bike ? .05 : .045) + Math.sign(v) * Math.min(s.m * .8, sp * s.m / dt * .5);
    }
    F -= Math.sign(v) * s.cd * v * v;
    const ax = F / s.m; this.ax += (ax - this.ax) * Math.min(1, dt * 7);
    // tyres: slip angles front and rear with a soft limit; below walking pace use pure steering geometry
    if (!this.air) {
      const k = cl((sp - 2) / 4, 0, 1), rk = v * Math.tan(this.st) / s.L;
      const a = s.L * .5, d = Math.max(sp, 2.5), sg = Math.sign(v) || 1;
      const alF = Math.atan2(-this.vy + this.r * a, d) - this.st * sg, alR = Math.atan2(-this.vy - this.r * a, d), cv = q => -Math.tanh(q * (bike ? 15 : 12)), W = mu * g / 2, gr = c.hand ? .42 : this.spin && !bike ? .86 : 1.06;
      const aF = cv(alF) * W, aR = cv(alR) * W * gr; // leftward accelerations
      this.slip = Math.max(Math.abs(alR) * (sp > 5 ? 1 : 0), c.hand && sp > 4 ? .35 : 0, this.spin && sp < 14 ? .25 : 0);
      let r = this.r + (aF - aR) * (bike ? 1.9 : 1.35) * dt; const vy = this.vy - ((aF + aR) - this.vx * this.r) * dt; r -= r * dt * (c.hand ? .6 : 1.6);
      this.vy = vy * k; this.r = r * k + rk * (1 - k);
      this.acc = aF + aR;
    }
    this.vx += ax * dt; if (!c.gas && Math.abs(this.vx) < .08 && !rev) this.vx = 0;
    if (Math.abs(this.vy) > .01 && !this.air) this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), Math.abs(this.vy) * .28 * dt);
    this.yaw += this.r * dt;
    const wx = fx * this.vx + rx * this.vy, wy = fy * this.vx + ry * this.vy; this.x += wx * dt; this.y += wy * dt;
    // height
    this.vz -= g * 1.25 * dt; let nz = this.z + this.vz * dt; const was = this.air;
    if (nz <= gz + .02) { if (was && this.vz < -2.5) { this.land = -this.vz; this.bp += .05; } const up = (gz - this.z) / dt; this.vz = cl(up, -8, 9); nz = this.z + cl(gz - this.z, -.25, .35) * Math.min(1, dt * 28); if (gz - nz > .5) nz = gz - .5; this.air = false; } else if (nz > gz + .14) this.air = true; else if (!this.air) { nz = this.z + (gz - this.z) * Math.min(1, dt * 24); }
    this.z = nz;
    const e = 1 - Math.exp(-dt * 9); if (!this.air) { this.pitch += (Math.atan(slope) - this.pitch) * e; this.roll += (Math.atan(bank) - this.roll) * e; } else this.pitch += (cl(this.vz * .02, -.2, .2) - this.pitch) * dt;
    this.bp += (cl(this.ax * (bike ? .006 : .0042), -.07, bike ? .05 : .035) - this.bp) * Math.min(1, dt * 7); const la = this.vx * this.r;
    this.br += (cl(la * (bike ? 0 : -.0042), -.06, .06) - this.br) * Math.min(1, dt * 7); this.lean += (cl(Math.atan(la / g) * 1.02, -.95, .95) - this.lean) * Math.min(1, dt * 8);
    this.collide(others, dt);
    // gearbox for the sound and the dial
    const gs = s.gears, n = gs.length - 1; if (this.gear < n && sp > gs[this.gear] * .97) this.gear++; else if (this.gear > 1 && sp < gs[this.gear - 1] * .74) this.gear--; const tg = 1000 + (s.rmax - 1000) * cl(sp / gs[this.gear] + (this.spin ? .18 : 0), 0, 1.02); this.rpm += (Math.max(tg, c.gas > 0 && sp < 3 ? 3800 * c.gas : 1000) - this.rpm) * Math.min(1, dt * 12);
    if (!this.air && this.surf === 1 && sp < 40 && (this.safeT += dt) > 2) { this.safeT = 0; this.safe = [this.x, this.y, this.yaw]; } this.wet = gz < -2.1 && !this.air;
  }
  push(nx, ny, pen, dyn) {
    this.x += nx * pen; this.y += ny * pen; const fx = -Math.sin(this.yaw), fy = Math.cos(this.yaw), rx = fy, ry = -fx; let wx = fx * this.vx + rx * this.vy, wy = fy * this.vx + ry * this.vy; if (dyn) { wx -= dyn[0]; wy -= dyn[1]; }
    const vn = wx * nx + wy * ny; if (vn < 0) { const j = -vn * 1.22; wx += nx * j; wy += ny * j; const tx = -ny, ty = nx, vt = wx * tx + wy * ty, f = Math.min(Math.abs(vt), .18 * -vn) * Math.sign(vt); wx -= tx * f; wy -= ty * f; if (dyn) { wx += dyn[0]; wy += dyn[1]; } this.vx = wx * fx + wy * fy; this.vy = wx * rx + wy * ry; this.hit = Math.max(this.hit, -vn); return -vn; } return 0;
  }
  collide(others) {
    const fx = -Math.sin(this.yaw), fy = Math.cos(this.yaw);
    for (const [o, r] of this.s.rad) {
      const px = this.x + fx * o, py = this.y + fy * o;
      const hit = (nx, ny, pen, d) => { const v = this.push(nx, ny, pen, d); if (v > .5) this.r += (fx * ny - fy * nx) * o * v * .05; return v; };
      for (const q of this.G.near(px, py)) {
        const c = q.c;
        if (q.t === 0) { if (this.z > c[4] + .2 && c[4] < 60) continue; const nx = px < c[0] ? c[0] : px > c[2] ? c[2] : px, ny = py < c[1] ? c[1] : py > c[3] ? c[3] : py, dx = px - nx, dy = py - ny, d = Math.hypot(dx, dy); if (d < 1e-4) { const a = [px - c[0], c[2] - px, py - c[1], c[3] - py], m = a.indexOf(Math.min(...a)); hit([-1, 1, 0, 0][m], [0, 0, -1, 1][m], a[m] + r); } else if (d < r) hit(dx / d, dy / d, r - d); }
        else if (q.t === 1) { const dx = px - c[0], dy = py - c[1], d = Math.hypot(dx, dy) || 1e-4, R = r * .85 + c[2]; if (d < R) hit(dx / d, dy / d, R - d); }
        else { const ex = c[2] - c[0], ey = c[3] - c[1], t = cl(((px - c[0]) * ex + (py - c[1]) * ey) / (ex * ex + ey * ey || 1), 0, 1), dx = px - c[0] - ex * t, dy = py - c[1] - ey * t, d = Math.hypot(dx, dy) || 1e-4, R = r + .12; if (d < R) hit(dx / d, dy / d, R - d); }
      }
      if (others) for (const q of others) { const dx0 = px - q.x, dy0 = py - q.y; if (Math.abs(this.z - q.z) > 2.5 || dx0 * dx0 + dy0 * dy0 > 90) continue; for (const a of q.big ? [-4, -1.4, 1.4, 4] : [-1.25, 1.25]) { const dx = dx0 - q.dx * a, dy = dy0 - q.dy * a, d = Math.hypot(dx, dy) || 1e-4, R = r + .95; if (d < R) { const v = hit(dx / d, dy / d, R - d, [q.dx * q.v, q.dy * q.v]); q.bump = 2.5; if (v > 1) q.v *= .3; } } }
    }
    const B = [-880, 1080, -780, 980]; if (this.x < B[0]) this.push(1, 0, B[0] - this.x); if (this.x > B[1]) this.push(-1, 0, this.x - B[1]); if (this.y < B[2]) this.push(0, 1, B[2] - this.y); if (this.y > B[3]) this.push(0, -1, this.y - B[3]);
  }
}
