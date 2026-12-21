// Rendering-free race simulation: track constraints, laps, contact, drafting. Shared by the game and tests.
import { step } from './physics.js';
import { WALL, HALF_W } from './tracks.js';

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

export function placeOnGrid(r, track, slot, lanes = 2) {
  const { P, L, T, N } = track;
  const row = Math.floor(slot / lanes), col = slot % lanes;
  const i = (N - 6 - row * 7) % N;
  const off = lanes === 2 ? (col ? -3.6 : 3.6) : (col - (lanes - 1) / 2) * 4.2;
  const p = P[i], l = L[i], t = T[i];
  const s = r.st;
  s.x = p.x + l.x * off; s.z = p.z + l.z * off; s.y = p.y;
  s.h = Math.atan2(t.x, t.z);
  s.vx = s.vz = s.r = s.u = s.v = 0; s.ax = s.ay = 0; s.lean = 0; s.gear = 1; s.crashT = 0; s.dr = null; s.driftArm = 0;
  r.idx = i; r.lap = 0; r.half = true; r.progress = i - N; r.finished = false; r.finishTime = 0;
  r.bestLap = Infinity; r.lapStartT = 0; r.lapTimes = []; r.nitro = 1; r.wallHits = 0;
}

export function resetToTrack(r, track, keepSpeed = 0) {
  const { P, T } = track;
  r.idx = track.nearestGlobal(r.st.x, r.st.z);
  const p = P[r.idx], t = T[r.idx], s = r.st;
  s.x = p.x; s.z = p.z; s.y = p.y; s.h = Math.atan2(t.x, t.z);
  s.vx = t.x * keepSpeed; s.vz = t.z * keepSpeed; s.r = 0; s.lean = 0; s.crashT = 0; s.dr = null; s.driftArm = 0;
}

// Road surface from the lateral offset: asphalt, a rumble kerb at the edge, then grass (half the grip, heavy drag)
function surface(s, d) {
  const o = Math.abs(d);
  if (o <= HALF_W - 0.4) { s.surf = 1; s.rr = 1; s.kerb = 0; }
  else if (o <= HALF_W + 0.7) { s.surf = 0.93; s.rr = 1.6; s.kerb = 1; }
  else { s.surf = 0.52; s.rr = 7; s.kerb = 0; }
}

// Contact between a body and a fixed or moving point: impulse along the normal n (pointing into the body) at offset
// (rx, rz) from the centre, including the yaw response and Coulomb friction. Returns the approach speed.
function impulse(r, rx, rz, nx, nz, e, mu) {
  const s = r.st, p = r.p;
  const px = s.vx + s.r * rz, pz = s.vz - s.r * rx; // velocity of the contact point
  const vn = px * nx + pz * nz;
  if (vn >= 0) return 0;
  const rn = rz * nx - rx * nz, tx = -nz, tz = nx, rt = rz * tx - rx * tz;
  const I = p.I / (p.spinK || 1); // grip presets resist spinning from contact
  const j = -(1 + e) * vn / (1 / p.m + (rn * rn) / I);
  s.vx += (nx * j) / p.m; s.vz += (nz * j) / p.m; s.r += (rn * j) / I;
  // friction: scrape along the surface, limited by mu * normal impulse
  const vt = px * tx + pz * tz;
  const jt = clamp(-vt / (1 / p.m + (rt * rt) / I), -mu * j, mu * j);
  s.vx += (tx * jt) / p.m; s.vz += (tz * jt) / p.m; s.r += (rt * jt) / I;
  return -vn;
}

// advance one racer through physics + track constraints. Returns an event code (0 none, 1 wall hit, 2 crash).
export function advance(r, track, inp, dt, hooks) {
  const s = r.st;
  if (s.crashT > 0) { s.crashT -= dt; if (s.crashT <= 0) { resetToTrack(r, track, 12); hooks?.onRespawn?.(r); } }
  // road under the car: surface grip, and the grade along the car's heading (hills slow it down and speed it up)
  surface(s, r.off || 0);
  const t0 = track.T[r.idx];
  s.grade = (track.slope[r.idx] || 0) * (t0.x * Math.sin(s.h) + t0.z * Math.cos(s.h));
  step(s, r.p, inp, dt);
  let ev = 0;
  const { P, L, T, N } = track;
  const prev = r.idx;
  r.idx = track.nearest(s.x, s.z, r.idx, 40);
  const p = P[r.idx], l = L[r.idx];
  const d = (s.x - p.x) * l.x + (s.z - p.z) * l.z;
  r.off = d;
  // walls: test the four corners of the body, push the car out and apply a real impulse at the worst corner
  const hw = r.sz.x * (r.p.bike ? 0.2 : 0.5), hl = r.sz.z * 0.5;
  const sh = Math.sin(s.h), ch = Math.cos(s.h);
  let worst = 0, wx = 0, wz = 0, wsg = 0;
  for (const cl of [-1, 1]) for (const cw of [-1, 1]) {
    // corner offset in world space: forward (sh, ch), right (ch, -sh)
    const rx = sh * cl * hl + ch * cw * hw, rz = ch * cl * hl - sh * cw * hw;
    const dc = d + rx * l.x + rz * l.z, pen = Math.abs(dc) - WALL;
    if (pen > worst) { worst = pen; wx = rx; wz = rz; wsg = Math.sign(dc); }
  }
  s.wallT = Math.max(0, (s.wallT || 0) - dt);
  if (worst > 0) {
    s.x -= l.x * wsg * worst; s.z -= l.z * wsg * worst;
    const vn = impulse(r, wx, wz, -l.x * wsg, -l.z * wsg, r.p.bike ? 0.1 : 0.2, r.p.spinK < 1 ? 0.16 : 0.32);
    s.wallT = 0.4;
    // grip presets: a glancing hit swings the nose along the rail, so you keep going instead of pinning the car
    if (r.p.spinK < 1 && !r.p.bike) {
      const tt = T[r.idx], fwd = sh * tt.x + ch * tt.z, dir = fwd >= 0 ? 1 : -1;
      let dh = Math.atan2(tt.x * dir, tt.z * dir) - s.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      if (Math.abs(dh) < 1.3) s.h += dh * Math.min(1, dt * 9) * (1 - r.p.spinK);
    }
    if (vn > 0) {
      s.vx *= 0.995; s.vz *= 0.995;
      if (s.dr && vn > 4) { s.dr = null; s.driftArm = 0; }
      r.lastImpact = vn;
      if (vn > 2) { ev = 1; r.wallHits++; }
      if (r.p.bike && s.crashT <= 0 && vn > 7 * r.p.H.crash) { s.crashT = 2; ev = 2; }
    }
  }
  // nose pinned in the rail at a crawl: swing the car round to face along the road so the throttle frees it
  if (r.p.spinK < 1 && !r.p.bike && s.wallT > 0 && Math.abs(s.u) < 4 && inp.gas > 0.1) {
    const tt = T[r.idx], dir = sh * tt.x + ch * tt.z >= 0 ? 1 : -1;
    let dh = Math.atan2(tt.x * dir, tt.z * dir) - s.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    s.h += clamp(dh, -2.6 * dt, 2.6 * dt);
  }
  if (r.p.bike && !r.p.ai && s.crashT <= 0 && s.overGrip > 0.3 && r.p.H.id === 'sim') { s.crashT = 2; ev = 2; }
  s.y = track.heightAt(r.idx, s.x, s.z);
  // laps (half-way checkpoint stops cutting back over the line)
  if (r.idx > N * 0.4 && r.idx < N * 0.6) r.half = true;
  if (prev > N * 0.8 && r.idx < N * 0.2) {
    if (r.half) { r.lap++; r.half = false; hooks?.onLap?.(r); }
  } else if (prev < N * 0.2 && r.idx > N * 0.8) { r.lap--; r.half = true; }
  r.progress = r.lap * N + r.idx - N;
  return ev;
}

// circle-pair contact between two racers (both simulated locally). Equal and opposite impulses at the contact point
// carry linear and yaw momentum, so a hit near a corner spins the car. Returns impact speed.
export function contact(a, b, kinematicB = false) {
  let hit = 0;
  const A = a.st, B = b.st;
  if (Math.abs(A.y - B.y) > 3) return 0;
  const imA = 1 / a.p.m, imB = kinematicB ? 0 : 1 / b.p.m, iiA = (a.p.spinK || 1) / a.p.I, iiB = kinematicB ? 0 : (b.p.spinK || 1) / b.p.I;
  for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    const ka = a.sz.z * 0.27, kb = b.sz.z * 0.27;
    const ax = A.x + Math.sin(A.h) * sa * ka, az = A.z + Math.cos(A.h) * sa * ka;
    const bx = B.x + Math.sin(B.h) * sb * kb, bz = B.z + Math.cos(B.h) * sb * kb;
    const dx = bx - ax, dz = bz - az, d = Math.hypot(dx, dz);
    const min = (a.sz.x + b.sz.x) * 0.5;
    if (d > 0.001 && d < min) {
      const nx = dx / d, nz = dz / d, push = min - d;
      const wa = kinematicB ? 1 : b.p.m / (a.p.m + b.p.m), wb = 1 - wa;
      A.x -= nx * push * wa; A.z -= nz * push * wa;
      if (!kinematicB) { B.x += nx * push * wb; B.z += nz * push * wb; }
      // contact point halfway between the two circle centres
      const cx = (ax + bx) / 2, cz = (az + bz) / 2;
      const rax = cx - A.x, raz = cz - A.z, rbx = cx - B.x, rbz = cz - B.z;
      const vax = A.vx + A.r * raz, vaz = A.vz - A.r * rax, vbx = B.vx + B.r * rbz, vbz = B.vz - B.r * rbx;
      const rel = (vbx - vax) * nx + (vbz - vaz) * nz;
      if (rel < 0) {
        const rna = raz * nx - rax * nz, rnb = rbz * nx - rbx * nz;
        const e = a.p.bike || b.p.bike ? 0.15 : 0.3;
        const j = -(1 + e) * rel / (imA + imB + rna * rna * iiA + rnb * rnb * iiB);
        // friction along the contact (paint scraping paint), limited by mu * j
        const tx = -nz, tz = nx, rta = raz * tx - rax * tz, rtb = rbz * tx - rbx * tz;
        const vt = (vbx - vax) * tx + (vbz - vaz) * tz;
        const jt = clamp(-vt / (imA + imB + rta * rta * iiA + rtb * rtb * iiB), -0.25 * j, 0.25 * j);
        A.vx -= (nx * j + tx * jt) * imA; A.vz -= (nz * j + tz * jt) * imA; A.r -= (rna * j + rta * jt) * iiA;
        if (!kinematicB) { B.vx += (nx * j + tx * jt) * imB; B.vz += (nz * j + tz * jt) * imB; B.r += (rnb * j + rtb * jt) * iiB; }
        hit = Math.max(hit, -rel);
      }
    }
  }
  return hit;
}

// slipstream: 0..1 when tucked in behind another racer
export function draftFactor(r, others) {
  const s = r.st, sh = Math.sin(s.h), ch = Math.cos(s.h);
  if (s.u < 20) return 0;
  let best = 0;
  for (const o of others) {
    if (o === r || o.ghost) continue;
    const dx = o.st.x - s.x, dz = o.st.z - s.z;
    const fwd = dx * sh + dz * ch, side = dx * ch - dz * sh;
    if (fwd > 3 && fwd < 32 && Math.abs(side) < 2.4) best = Math.max(best, 1 - (fwd - 3) / 29);
  }
  return clamp(best, 0, 1);
}

export function standings(racers) {
  return [...racers].filter((r) => !r.ghost).sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}
