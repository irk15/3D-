// Ball and shuttlecock physics and court geometry. Metres and seconds.
// The court runs along z. Player 0 owns z > 0, player 1 owns z < 0. The net is at z = 0.
import { BAD } from './sport.js';
export { BAD };
// service: the far edge of the service box; boxNear: its near edge (badminton's short service line);
// base: where a player waits between shots
export const COURT = BAD
  ? { halfLen: 6.7, halfW: 2.59, halfWD: 3.05, service: 6.7, boxNear: 1.98, longDoubles: 5.94, netPost: 3.05, base: 3.9 }
  : { halfLen: 11.885, halfW: 4.115, halfWD: 5.485, service: 6.40, boxNear: 0, netPost: 6.4, base: 12.485 };
export const R = 0.0335, G = 9.81;
// a shuttlecock is all drag (terminal speed about 6.8 m/s), no Magnus lift, and dies where it lands
const DRAG = BAD ? 0.212 : 0.016, LIFT = BAD ? 0 : 0.0011, SPIN_DECAY = 0.12;
const E_GROUND = 0.8, GRIP = 0.62;
export const sideOf = z => z > 0 ? 0 : 1;
export const netHeight = BAD ? x => 1.524 + 0.026 * Math.min(1, (x / COURT.netPost) ** 2) : x => 0.914 + 0.156 * Math.min(1, (x / COURT.netPost) ** 2);
export const inCourt = (x, z, side) => Math.abs(x) <= COURT.halfW + R && Math.abs(z) <= COURT.halfLen + R && sideOf(z) === side;
// a serve from the server's deuce side (their right) goes cross-court
export function inServiceBox(x, z, receiver, serverX) {
  if (sideOf(z) !== receiver) return false;
  if (Math.abs(z) > COURT.service + R || Math.abs(z) < COURT.boxNear - R || Math.abs(x) > COURT.halfW + R) return false;
  return serverX > 0 ? x <= R : x >= -R;
}

export class Ball {
  constructor() { this.p = [0, 1, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; }
  set(p, v, w = [0, 0, 0]) { this.p = p.slice(); this.v = v.slice(); this.w = w.slice(); }
  // advance by dt; reports 'bounce', 'net' and 'wall' through ev(kind, x, z)
  step(dt, ev) {
    const p = this.p, v = this.v, w = this.w;
    const sp = Math.hypot(v[0], v[1], v[2]);
    // drag, gravity and Magnus lift (w x v)
    const ax = -DRAG * sp * v[0] + LIFT * (w[1] * v[2] - w[2] * v[1]);
    const ay = -G - DRAG * sp * v[1] + LIFT * (w[2] * v[0] - w[0] * v[2]);
    const az = -DRAG * sp * v[2] + LIFT * (w[0] * v[1] - w[1] * v[0]);
    v[0] += ax * dt; v[1] += ay * dt; v[2] += az * dt;
    const pz = p[2];
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    const k = 1 - SPIN_DECAY * dt; w[0] *= k; w[1] *= k; w[2] *= k;
    // net
    if ((pz > 0) !== (p[2] > 0) && Math.abs(p[0]) < COURT.netPost + 0.1 && p[1] - R < netHeight(p[0]) && (!BAD || p[1] + R > 0.79)) {
      const top = netHeight(p[0]) - (p[1] - R) < 0.06 && v[1] > -3;
      if (top) { v[2] *= 0.45; v[1] = Math.abs(v[1]) * 0.4 + 0.6; } // clipped the tape and rolled over
      else if (BAD) { p[2] = pz > 0 ? 0.05 : -0.05; v[2] *= -0.05; v[0] *= 0.2; v[1] = Math.min(v[1], 0) * 0.2; } // a shuttle dies in the net
      else { p[2] = pz > 0 ? 0.04 : -0.04; v[2] *= -0.12; v[0] *= 0.3; v[1] *= 0.25; }
      ev?.('net', p[0], p[2]);
    }
    // ground
    if (p[1] < R && v[1] < 0) {
      p[1] = R;
      if (BAD) { const vin = -v[1]; v[0] = v[1] = v[2] = 0; w[0] = w[1] = w[2] = 0; if (vin > 0.4) ev?.('bounce', p[0], p[2]); return; }
      const vin = -v[1];
      v[1] = vin > 0.4 ? vin * E_GROUND : 0;
      // friction with spin: topspin kicks forward, backspin checks up
      const sx = v[0] + w[2] * R, sz = v[2] - w[0] * R;
      v[0] -= (1 - GRIP) * 0.4 * sx; v[2] -= (1 - GRIP) * 0.4 * sz;
      w[0] *= 0.5; w[1] *= 0.7; w[2] *= 0.5;
      if (vin > 0.4) ev?.('bounce', p[0], p[2]);
      else { v[0] *= 0.985; v[2] *= 0.985; }
    }
    if (Math.abs(p[2]) > 19.5 || Math.abs(p[0]) > 10.8) {
      ev?.('wall', p[0], p[2]);
      if (Math.abs(p[2]) > 19.5) { p[2] = Math.sign(p[2]) * 19.5; v[2] *= -0.3; }
      if (Math.abs(p[0]) > 10.8) { p[0] = Math.sign(p[0]) * 10.8; v[0] *= -0.3; }
    }
  }
}

// Simulate from p,v,w until the first bounce (or 3 s). Returns { x, z, t, clear } where clear is the
// height margin over the net, or null if it never crossed.
const tmp = new Ball();
export function landing(p, v, w) {
  tmp.set(p, v, w); let out = null, clear = null, t = 0; const dt = 1 / 200;
  const startSide = sideOf(p[2]);
  while (t < (BAD ? 6 : 3) && !out) {
    const z0 = tmp.p[2];
    tmp.step(dt, (k, x, z) => { if (k === 'bounce' && !out) out = { x, z, t }; if (k === 'net') clear = -1; });
    if (clear === null && (z0 > 0) !== (tmp.p[2] > 0)) clear = tmp.p[1] - R - netHeight(tmp.p[0]);
    t += dt;
  }
  if (!out) out = { x: tmp.p[0], z: tmp.p[2], t };
  out.clear = clear; out.crossed = sideOf(out.z) !== startSide;
  return out;
}

// Find a launch velocity from p that lands at (tx, tz) with roughly horizontal speed h, clearing the net.
// maxVy caps the upward launch speed so flat shots (drives, short serves) stay flat.
export function solveShot(p, tx, tz, h, w = [0, 0, 0], minClear = 0.25, maxVy = BAD ? 14 : 18) {
  const dx = tx - p[0], dz = tz - p[2], d = Math.hypot(dx, dz) || 1;
  const ux = dx / d, uz = dz / d;
  let best = null;
  for (let tries = 0; tries < 8; tries++) {
    let lo = -14, hi = maxVy;
    for (let i = 0; i < 16; i++) {
      const vy = (lo + hi) / 2;
      const L = landing(p, [ux * h, vy, uz * h], w);
      const got = (L.x - p[0]) * ux + (L.z - p[2]) * uz;
      if (got < d) lo = vy; else hi = vy;
    }
    const v = [ux * h, (lo + hi) / 2, uz * h];
    const L = landing(p, v, w);
    best = v;
    if (BAD) {
      // a shuttle bleeds speed fast: into the net, let it rise more; still short, hit it harder
      if (L.clear !== null && L.clear < minClear) { maxVy += 2; continue; }
      if ((L.x - p[0]) * ux + (L.z - p[2]) * uz < d - 0.2) { h *= 1.2; continue; }
      break;
    }
    if (L.clear === null || L.clear >= minClear) break;
    h *= 0.86; // too flat to clear the net: slow it down so it arcs higher
  }
  return best;
}
