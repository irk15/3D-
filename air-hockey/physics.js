// Table units: x across, z along. Even slots defend +z, odd slots defend -z.
export const W = 10, L = 18, PR = 0.45, MR = 0.75, GOAL = 3.8, WIN = 7;
const MAXP = 28, MAXM = 40;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const team = s => s % 2;
export const side = s => (s % 2 ? -1 : 1);
export const home = s => ({ x: s < 2 ? 0 : 2.6, z: side(s) * (s < 2 ? 6.8 : 4.5) * 1 });

export function bound(s, x, z) {
  const d = side(s);
  return {
    x: clamp(x, -W / 2 + MR, W / 2 - MR),
    z: d * clamp(z * d, MR, L / 2 - MR)
  };
}

export function newState() {
  return { puck: { x: 0, z: 2.5, vx: 0, vz: 0 }, mallets: [0, 1, 2, 3].map(s => ({ ...home(s), tx: home(s).x, tz: home(s).z, vx: 0, vz: 0, on: false })), score: [0, 0], pause: 1, winner: -1 };
}

export function step(S, dt, emit) {
  const N = 8, h = dt / N, p = S.puck;
  if (S.pause > 0) S.pause -= dt;
  for (let i = 0; i < N; i++) {
    for (let s = 0; s < 4; s++) {
      const m = S.mallets[s];
      if (!m.on) continue;
      const t = bound(s, m.tx, m.tz);
      let dx = t.x - m.x, dz = t.z - m.z;
      const d = Math.hypot(dx, dz), max = MAXM * h;
      if (d > max) { dx *= max / d; dz *= max / d; }
      m.x += dx; m.z += dz; m.vx = dx / h; m.vz = dz / h;
    }
    if (S.pause > 0 || S.winner >= 0) continue;
    p.x += p.vx * h; p.z += p.vz * h;
    for (const m of S.mallets) {
      if (!m.on) continue;
      const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1e-4, min = PR + MR;
      if (d >= min) continue;
      const nx = dx / d, nz = dz / d;
      p.x = m.x + nx * min; p.z = m.z + nz * min;
      const rel = (p.vx - m.vx) * nx + (p.vz - m.vz) * nz;
      if (rel < 0) {
        p.vx -= 1.9 * rel * nx; p.vz -= 1.9 * rel * nz;
        if (rel < -2) emit('hit', Math.min(1, -rel / 25));
      }
    }
    walls(p, emit);
    // A mallet pinning the puck against a wall gives way instead of overlapping it.
    for (let s = 0; s < 4; s++) {
      const m = S.mallets[s];
      if (!m.on) continue;
      const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz) || 1e-4;
      if (d < PR + MR - 1e-3) { m.x = p.x + dx / d * (PR + MR); m.z = p.z + dz / d * (PR + MR); }
    }
    const sp = Math.hypot(p.vx, p.vz);
    if (sp > MAXP) { p.vx *= MAXP / sp; p.vz *= MAXP / sp; }
    p.vx *= 1 - 0.12 * h; p.vz *= 1 - 0.12 * h;
    if (Math.abs(p.z) > L / 2 + PR) {
      const scorer = p.z < 0 ? 0 : 1;
      S.score[scorer]++;
      emit('goal', scorer);
      if (S.score[scorer] >= WIN) S.winner = scorer;
      Object.assign(p, { x: 0, z: scorer === 0 ? -2.5 : 2.5, vx: 0, vz: 0 });
      S.pause = 1.4;
    }
  }
}

function walls(p, emit) {
  const xm = W / 2 - PR, zm = L / 2 - PR;
  const bonk = v => { if (Math.abs(v) > 2) emit('wall', Math.min(1, Math.abs(v) / 25)); };
  if (Math.abs(p.x) > xm) { p.x = Math.sign(p.x) * xm; bonk(p.vx); p.vx = -p.vx * 0.92; }
  if (Math.abs(p.z) > zm) {
    if (Math.abs(p.x) > GOAL / 2) { p.z = Math.sign(p.z) * zm; bonk(p.vz); p.vz = -p.vz * 0.92; }
    else if (Math.abs(p.z) > L / 2) { // inside the goal mouth: keep off the posts
      const lim = GOAL / 2 - PR;
      if (Math.abs(p.x) > lim) { p.x = Math.sign(p.x) * lim; p.vx = -p.vx * 0.5; }
    } else { // clip the goal posts
      for (const gx of [-GOAL / 2, GOAL / 2]) {
        const gz = Math.sign(p.z) * L / 2, dx = p.x - gx, dz = p.z - gz, d = Math.hypot(dx, dz) || 1e-4;
        if (d < PR) {
          const nx = dx / d, nz = dz / d, v = p.vx * nx + p.vz * nz;
          p.x = gx + nx * PR; p.z = gz + nz * PR;
          if (v < 0) { p.vx -= 1.9 * v * nx; p.vz -= 1.9 * v * nz; }
        }
      }
    }
  }
}

export function botThink(S, s, dt) {
  const m = S.mallets[s], p = S.puck, d = side(s);
  let x = clamp(p.x, -2, 2), z = d * 7.2;
  if (p.z * d > 0.2 && Math.hypot(p.vx, p.vz) < 12) {
    const behind = (p.z - m.z) * d < -0.2; // puck is further from our goal than the mallet
    if (behind) { x = p.x; z = p.z - d * 0.4; }
    else { x = p.x + (p.x >= 0 ? 1.4 : -1.4); z = p.z + d * 1.8; }
  }
  const max = 11 * dt, dx = x - m.tx, dz = z - m.tz, l = Math.hypot(dx, dz);
  const k = l > max ? max / l : 1;
  m.tx += dx * k; m.tz += dz * k;
}
