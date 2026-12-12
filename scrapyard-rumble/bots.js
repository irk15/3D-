// Scrapyard Rumble - bot driver (DOM-free; runs inside the sim tick)
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function makeBrain(i) {
  const r = (n) => { const x = Math.sin(i * 91.7 + n * 13.1) * 43758.5453; return x - Math.floor(x); };
  return { skill: 0.55 + r(1) * 0.4, aggr: 0.35 + r(2) * 0.6, strafe: r(3) > 0.5 ? 1 : -1, target: -1, retarget: 0, mode: 'gun', stuckT: 0, reverseT: 0, revSteer: 1, avoid: 0, avoidT: 0, blocked: 0, tick: i * 3, heal: null, losT: 0, los: false };
}

function qrotInv(q, x, y, z) {
  const cx = -q.x, cy = -q.y, cz = -q.z, w = q.w;
  const tx = 2 * (cy * z - cz * y), ty = 2 * (cz * x - cx * z), tz = 2 * (cx * y - cy * x);
  return [x + w * tx + (cy * tz - cz * ty), y + w * ty + (cz * tx - cx * tz), z + w * tz + (cx * ty - cy * tx)];
}
function qrot(q, x, y, z) {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  return [x + q.w * tx + (q.y * tz - q.z * ty), y + q.w * ty + (q.z * tx - q.x * tz), z + q.w * tz + (q.x * ty - q.y * tx)];
}

export function botThink(sim, car, dt) {
  const br = car.brain, inp = car.input, b = car.body, p = b.translation(), q = b.rotation();
  br.tick++; br.retarget -= dt;
  // ----- choose target -----
  let tgt = br.target >= 0 ? sim.cars[br.target] : null;
  if (!tgt || !tgt.alive || br.retarget <= 0) {
    br.retarget = 2.5 + Math.random() * 2.5; let best = null, bs = 1e9;
    for (const o of sim.cars) { if (o === car || !o.alive) continue; const op = o.body.translation(); let d = Math.hypot(op.x - p.x, op.z - p.z); d *= 0.75 + Math.random() * 0.6; if (o.isPlayer) d *= 0.9; if (d < bs) { bs = d; best = o; } }
    tgt = best; br.target = best ? best.id : -1; br.mode = Math.random() < br.aggr ? 'ram' : 'gun'; br.strafe = Math.random() < 0.5 ? 1 : -1;
  }
  // ----- heal detour -----
  br.heal = null;
  if (car.hp < 42) { let bd = 55; for (const pk of sim.pickups) { if (pk.cd > 0) continue; const d = Math.hypot(pk.x - p.x, pk.z - p.z); if (d < bd) { bd = d; br.heal = pk; } } }
  let gx, gz, dist = 99, ang = 0, tp = null, tv = null;
  if (br.heal) { gx = br.heal.x; gz = br.heal.z; }
  else if (tgt) { tp = tgt.body.translation(); tv = tgt.body.linvel(); const lead = br.mode === 'ram' ? 0.4 : 0.15; gx = tp.x + tv.x * lead; gz = tp.z + tv.z * lead; }
  else { gx = 0; gz = 0; }
  const dx = gx - p.x, dz = gz - p.z, loc = qrotInv(q, dx, 0, dz);
  dist = Math.hypot(dx, dz); ang = Math.atan2(loc[0], loc[2]);
  let steer = clamp(ang * (1.8 + br.skill * 1.2), -1, 1), thr = 1;
  const noise = Math.sin(sim.time * 1.7 + car.id * 5) * 0.12 * (1 - br.skill); steer += noise;
  const fwd = qrot(q, 0, 0, 1);
  // gun mode: keep distance and circle
  if (!br.heal && br.mode === 'gun' && tgt) { if (dist < 22) { steer = clamp(steer * 0.5 + br.strafe * 0.55 * (dist < 12 ? 1 : 0.6), -1, 1); thr = dist < 10 ? 0.75 : 1; } }
  if (Math.abs(ang) > 1.3 && dist < 14) thr = 0.7;
  // separation: nudge away from crowding cars ahead
  for (const o of sim.cars) { if (o === car || !o.alive || o === tgt) continue; const op = o.body.translation(), ox = op.x - p.x, oz = op.z - p.z; if (ox * ox + oz * oz > 64) continue; const l = qrotInv(q, ox, 0, oz); if (l[2] > 0 && Math.abs(l[0]) < 3.5) steer += l[0] > 0 ? -0.6 : 0.6; }
  // ----- obstacle avoidance (every 2nd tick) -----
  if (br.tick % 2 === 0) {
    const o = { x: p.x, y: p.y + 0.15, z: p.z }, len = 7 + car.speed * 0.45;
    const rf = sim.ray(o, { x: fwd[0], y: 0, z: fwd[2] }, len, b);
    const fh = rf && !sim.hcar.has(rf.collider.handle) ? rf.timeOfImpact : 99;
    br.blocked = fh;
    if (fh < len) {
      const l = qrot(q, Math.sin(0.55), 0, Math.cos(0.55)), r = qrot(q, -Math.sin(0.55), 0, Math.cos(0.55));
      const hl = sim.ray(o, { x: l[0], y: 0, z: l[2] }, len, b), hr = sim.ray(o, { x: r[0], y: 0, z: r[2] }, len, b);
      const dl = hl ? hl.timeOfImpact : 99, drr = hr ? hr.timeOfImpact : 99;
      br.avoid = dl >= drr ? 1 : -1; br.avoidT = 0.5;
    }
  }
  br.avoidT -= dt;
  if (br.avoidT > 0) { steer = clamp(br.avoid * (0.9), -1, 1); if (br.blocked < 3.2 && car.speed < 5) thr = 0.4; else if (br.blocked < 9) thr = Math.min(thr, 0.85); }
  // ----- stuck / reverse -----
  if (car.speed < 1.4 && thr > 0.25 && car.alive) br.stuckT += dt; else br.stuckT = Math.max(0, br.stuckT - dt * 2);
  if (br.stuckT > 0.9 && br.reverseT <= 0) { br.reverseT = 1.1; br.revSteer = Math.random() < 0.5 ? 1 : -1; br.stuckT = 0; }
  if (br.reverseT > 0) { br.reverseT -= dt; thr = -1; steer = br.revSteer; }
  // ----- weapons -----
  let fire = false, boost = false;
  if (tgt && !br.heal && br.reverseT <= 0) {
    const tolerance = 0.07 + (1 - br.skill) * 0.05 + (dist < 25 ? 0.04 : 0);
    br.losT -= dt;
    if (br.losT <= 0) { br.losT = 0.12; const o = { x: p.x, y: p.y + 0.5, z: p.z }, d = { x: tp.x - p.x, y: tp.y - p.y, z: tp.z - p.z }, dl = Math.hypot(d.x, d.y, d.z) || 1; d.x /= dl; d.y /= dl; d.z /= dl; const h = dist < 70 ? sim.ray(o, d, 75, b) : null; br.los = !!(h && sim.hcar.get(h.collider.handle) === tgt); }
    fire = br.los && dist < 62 && Math.abs(ang) < tolerance + (dist < 25 ? 0.05 : 0);
    if (br.mode === 'ram' && Math.abs(ang) < 0.18 && dist > 9 && dist < 34 && car.boost > 0.35) boost = true;
  }
  if (br.heal && car.boost > 0.7 && Math.abs(ang) < 0.2 && dist > 20) boost = true;
  inp.steer = steer; inp.throttle = thr; inp.fire = fire; inp.boost = boost; inp.flip = false;
}
