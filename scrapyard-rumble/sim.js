// Scrapyard Rumble - simulation (Rapier only, no DOM, no three.js).
// Same code can run in the page, a worker or Node.
import RAPIER from './vendor/rapier.mjs';
import { botThink, makeBrain } from './bots.js';

export const DT = 1 / 60;
export const ARENA = 90; // half size
export const CAR = { hx: 0.95, hy: 0.42, hz: 2.1, wheelR: 0.42, wheelX: 0.98, wheelY: -0.2, wheelZ: 1.35, susRest: 0.5 };
export const MAX_HP = 100;
export const KILL_LIMIT = 10;
export const NAMES = ['YOU', 'Rustler', 'Vandal', 'Grinder', 'Mauler', 'Scrap', 'Viper', 'Hex'];
export const DEFAULT_NAMES = [...NAMES];
export const COLORS = [0xff7a00, 0xd62828, 0x2a9d8f, 0xf4d35e, 0x6c5ce7, 0x8ecae6, 0xe56b9f, 0x9ad65b];

const ENGINE = 3300, BRAKE = 2600;

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// quaternion helpers (x,y,z,w objects)
export function qrot(q, x, y, z, o = [0, 0, 0]) {
  const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x);
  o[0] = x + q.w * tx + (q.y * tz - q.z * ty); o[1] = y + q.w * ty + (q.z * tx - q.x * tz); o[2] = z + q.w * tz + (q.x * ty - q.y * tx); return o;
}
export function qrotInv(q, x, y, z, o = [0, 0, 0]) { return qrot({ x: -q.x, y: -q.y, z: -q.z, w: q.w }, x, y, z, o); }
export function eulerYX(ry, rx) { // YXZ order: yaw then pitch
  const cy = Math.cos(ry / 2), sy = Math.sin(ry / 2), cx = Math.cos(rx / 2), sx = Math.sin(rx / 2);
  return { x: cy * sx, y: sy * cx, z: -sy * sx, w: cy * cx };
}

// ---------- arena layout (shared with gfx) ----------
export function buildLayout() {
  const R = rng(1987), L = [], A = ARENA;
  const add = (o) => (L.push(o), o);
  const wall = (x, z, hx, hz) => add({ kind: 'wall', x, y: 2.5, z, hx, hy: 2.5, hz, ry: 0, rx: 0 });
  wall(0, A + 1, A + 2, 1); wall(0, -A - 1, A + 2, 1); wall(A + 1, 0, 1, A + 2); wall(-A - 1, 0, 1, A + 2);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) add({ kind: 'wall', x: sx * (A - 8), y: 2.5, z: sz * (A - 8), hx: 1.2, hy: 2.5, hz: 14, ry: sx * sz > 0 ? 3 * Math.PI / 4 : Math.PI / 4, rx: 0 });
  // central platform with four ramps
  const PH = 2.4;
  add({ kind: 'platform', x: 0, y: PH / 2, z: 0, hx: 12, hy: PH / 2, hz: 12, ry: 0, rx: 0 });
  const ramp = (bx, bz, dirx, dirz, len, wid, rise, kind = 'ramp') => {
    const th = Math.asin(rise / len), c = Math.cos(th), hy = rise / c / 2 + 0.05, /* solid wedge: nothing to drive under */ ry = Math.atan2(dirx, dirz);
    const hl = len * c / 2; // horizontal half length
    add({ kind, x: bx + dirx * hl, y: rise / 2 - hy * c, z: bz + dirz * hl, hx: wid / 2, hy, hz: len / 2, ry, rx: -th });
  };
  ramp(0, -12 - 15, 0, 1, 15.5, 11, PH); ramp(0, 12 + 15, 0, -1, 15.5, 11, PH);
  ramp(-12 - 15, 0, 1, 0, 15.5, 11, PH); ramp(12 + 15, 0, -1, 0, 15.5, 11, PH);
  // kicker ramps
  for (const [x, z, dx, dz] of [[-48, -48, 1, 1], [48, 48, -1, -1], [-48, 48, 1, -1], [48, -48, -1, 1]]) { const n = Math.hypot(dx, dz); ramp(x, z, dx / n, dz / n, 11, 8, 2.2, 'kicker'); }
  // pillars ring
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + 0.26; add({ kind: 'pillar', x: Math.cos(a) * 40, y: 3, z: Math.sin(a) * 40, hx: 1.3, hy: 3, hz: 1.3, ry: a, rx: 0 }); }
  // containers
  const spots = [[-25, -60, 0], [30, -66, 1.4], [62, -20, 1.57], [66, 28, 1.57], [-62, 24, 1.57], [-66, -26, 1.2], [20, 62, 0.1], [-30, 66, 0], [-70, 60, 0.7], [70, -62, 0.7]];
  const colors = [0xb23a2e, 0x2e6fb2, 0xc98a1d, 0x3f8f5a, 0x7a4fb0];
  spots.forEach((s, i) => { const o = add({ kind: 'container', x: s[0], y: 1.3, z: s[1], hx: 1.3, hy: 1.3, hz: 6, ry: s[2], rx: 0 }); o.color = colors[i % 5]; if (i % 3 === 0) { const o2 = add({ kind: 'container', x: s[0], y: 3.9, z: s[1], hx: 1.3, hy: 1.3, hz: 6, ry: s[2] + 0.12, rx: 0 }); o2.color = colors[(i + 2) % 5]; } });
  // jersey barriers (two chicanes)
  for (let i = 0; i < 7; i++) { add({ kind: 'barrier', x: -18 + i * 6, y: 0.65, z: 38 + (i % 2) * 7, hx: 0.5, hy: 0.65, hz: 3, ry: 0.15 * (i % 2 ? 1 : -1), rx: 0 }); add({ kind: 'barrier', x: 18 - i * 6, y: 0.65, z: -38 - (i % 2) * 7, hx: 0.5, hy: 0.65, hz: 3, ry: 0.15 * (i % 2 ? -1 : 1), rx: 0 }); }
  for (let i = 0; i < 14; i++) { const x = (R() * 2 - 1) * 70, z = (R() * 2 - 1) * 70; if (Math.hypot(x, z) < 22 || Math.hypot(x, z) > 80) continue; add({ kind: 'block', x, y: 0.7, z, hx: 1 + R(), hy: 0.7, hz: 1 + R(), ry: R() * 3, rx: 0 }); }
  return L.filter(o => !['container', 'block', 'barrier', 'pillar', 'kicker'].includes(o.kind) || SPAWNS.every(sp => Math.hypot(o.x - sp.x, o.z - sp.z) > 13));
}
export const SPAWNS = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.39, r = 66; const x = Math.sin(a) * r, z = Math.cos(a) * r; return { x, z, ry: Math.atan2(-x, -z) }; });
export const PICKUPS = [[30, 30, 0.7], [-30, 30, 0.7], [30, -30, 0.7], [-30, -30, 0.7], [0, 0, 3.1], [0, 62, 0.7], [0, -62, 0.7]];

export class Sim {
  constructor(opts = {}) {
    this.R = RAPIER; this.mode = 'host'; this.me = 0; this.time = 0; this.events = []; this.cars = []; this.hcar = new Map(); this.kills = [];
    this.layout = buildLayout();
    this.match = { state: 'play', t: 0, winner: -1, overT: 0 };
    this.pickups = PICKUPS.map(p => ({ x: p[0], y: p[2], z: p[1], cd: 0 }));
    this.world = new RAPIER.World({ x: 0, y: -22, z: 0 }); this.world.timestep = DT;
    this.eq = new RAPIER.EventQueue(true); this.pairCd = new Map();
    this.buildStatic();
    const n = opts.cars || 8;
    for (let i = 0; i < n; i++) this.addCar(i, i === 0 && opts.player !== false);
  }
  buildStatic() {
    const w = this.world, A = ARENA;
    w.createCollider(RAPIER.ColliderDesc.cuboid(A + 6, 1, A + 6).setTranslation(0, -1, 0).setFriction(1.2));
    for (const o of this.layout) {
      const q = eulerYX(o.ry, o.rx);
      w.createCollider(RAPIER.ColliderDesc.cuboid(o.hx, o.hy, o.hz).setTranslation(o.x, o.y, o.z).setRotation(q).setFriction(o.kind === 'ramp' || o.kind === 'kicker' || o.kind === 'platform' ? 1.2 : 0.35).setRestitution(0.1));
    }
  }
  addCar(i, isPlayer) {
    const w = this.world, sp = SPAWNS[i], y = 1.6;
    const b = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(sp.x, y, sp.z).setRotation(eulerYX(sp.ry, 0)).setLinearDamping(0.3).setAngularDamping(1.6).setCcdEnabled(true));
    const col = w.createCollider(RAPIER.ColliderDesc.cuboid(CAR.hx, CAR.hy, CAR.hz).setDensity(110).setFriction(0.15).setRestitution(0.18)
      .setActiveEvents(RAPIER.ActiveEvents.CONTACT_FORCE_EVENTS).setContactForceEventThreshold(8000), b);
    w.createCollider(RAPIER.ColliderDesc.cuboid(0.55, 0.12, 1.1).setTranslation(0, -0.5, 0).setDensity(550).setSensor(false).setFriction(0.1).setCollisionGroups(0), b);
    const vc = w.createVehicleController(b);
    const pts = [[CAR.wheelX, CAR.wheelZ], [-CAR.wheelX, CAR.wheelZ], [CAR.wheelX, -CAR.wheelZ], [-CAR.wheelX, -CAR.wheelZ]];
    for (const p of pts) vc.addWheel({ x: p[0], y: CAR.wheelY, z: p[1] }, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }, CAR.susRest, CAR.wheelR);
    for (let k = 0; k < 4; k++) { vc.setWheelSuspensionStiffness(k, 34); vc.setWheelSuspensionCompression(k, 2.6); vc.setWheelSuspensionRelaxation(k, 3.4); vc.setWheelMaxSuspensionTravel(k, 0.45); vc.setWheelMaxSuspensionForce(k, 60000); vc.setWheelFrictionSlip(k, k < 2 ? 5.5 : 5.0); vc.setWheelSideFrictionStiffness(k, 1.2); }
    const car = {
      id: i, name: NAMES[i], color: COLORS[i], isPlayer, body: b, col, vc, hp: MAX_HP, alive: true, respawnT: 0, kills: 0, deaths: 0,
      input: { steer: 0, throttle: 0, fire: false, boost: false, flip: false }, steer: 0, boost: 1, boosting: false, heat: 0, locked: false, cd: 0,
      lastHit: -1, lastHitT: -99, wallCd: 0, upT: 0, speed: 0, fwdSpeed: 0, grounded: 4, prevP: [sp.x, y, sp.z], prevQ: [0, 0, 0, 1], brain: isPlayer ? null : makeBrain(i), vPre: [0, 0, 0], smoke: 0, streak: 0,
    };
    this.hcar.set(col.handle, car); this.cars.push(car); this.respawn(car, i);
    return car;
  }
  respawn(car, slot) {
    let best = SPAWNS[slot % 8], bd = -1;
    if (slot === undefined || slot < 0) for (const sp of SPAWNS) { let d = 1e9; for (const o of this.cars) if (o !== car && o.alive) { const p = o.body.translation(); d = Math.min(d, Math.hypot(p.x - sp.x, p.z - sp.z)); } if (d > bd) { bd = d; best = sp; } }
    const b = car.body; b.setEnabled(true); b.setTranslation({ x: best.x, y: 1.7, z: best.z }, true); b.setRotation(eulerYX(best.ry, 0), true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    car.hp = MAX_HP; car.alive = true; car.boost = 1; car.heat = 0; car.locked = false; car.steer = 0; car.upT = 0; car.invuln = 2.0; car.lastHit = -1;
    car.prevP = [best.x, 1.7, best.z]; const q = b.rotation(); car.prevQ = [q.x, q.y, q.z, q.w];
    this.events.push({ t: 'respawn', car: car.id });
  }
  carPos(car) { const p = car.body.translation(); return p; }
  // ---------- main tick ----------
  step() {
    if (this.mode === 'client') return this.stepClient();
    const dt = DT; this.time += dt; this.match.t += dt;
    for (const [k, v] of this.pairCd) { if (v - dt <= 0) this.pairCd.delete(k); else this.pairCd.set(k, v - dt); }
    const over = this.match.state === 'over';
    if (over) { this.match.overT += dt; if (this.match.overT > 9) this.restart(); }
    for (const car of this.cars) {
      const b = car.body;
      if (!car.alive) { car.respawnT -= dt; if (car.respawnT <= 0 && !over) this.respawn(car, -1); continue; }
      const p = b.translation(), q = b.rotation(); car.prevP = [p.x, p.y, p.z]; car.prevQ = [q.x, q.y, q.z, q.w];
      const lv = b.linvel(); car.vPre = [lv.x, lv.y, lv.z];
      car.invuln = Math.max(0, (car.invuln || 0) - dt); car.wallCd = Math.max(0, car.wallCd - dt);
      if (car.brain) { if (over) { car.input.throttle = 0; car.input.steer = 0; car.input.fire = false; car.input.boost = false; } else botThink(this, car, dt); }
      this.drive(car, dt); this.weapons(car, dt);
      if (p.y < -6 || Math.abs(p.x) > ARENA + 4 || Math.abs(p.z) > ARENA + 4) this.damage(car, 999, -1, null);
    }
    this.world.step(this.eq);
    this.contacts();
    for (const car of this.cars) if (car.alive) { const lv = car.body.linvel(), q = car.body.rotation(); const f = qrot(q, 0, 0, 1); car.fwdSpeed = lv.x * f[0] + lv.y * f[1] + lv.z * f[2]; car.speed = Math.hypot(lv.x, lv.y, lv.z); }
    for (const pk of this.pickups) {
      pk.cd = Math.max(0, pk.cd - dt); if (pk.cd > 0) continue;
      for (const car of this.cars) { if (!car.alive || car.hp >= MAX_HP) continue; const p = car.body.translation(); if (Math.hypot(p.x - pk.x, p.z - pk.z) < 3 && Math.abs(p.y - pk.y) < 3) { car.hp = Math.min(MAX_HP, car.hp + 45); pk.cd = 14; this.events.push({ t: 'pickup', car: car.id, pos: [pk.x, pk.y, pk.z] }); break; } }
    }
  }
  drive(car, dt) {
    const b = car.body, vc = car.vc, inp = car.input, q = b.rotation(), lv = b.linvel();
    const f = qrot(q, 0, 0, 1), up = qrot(q, 0, 1, 0);
    const sf = lv.x * f[0] + lv.y * f[1] + lv.z * f[2], spd = Math.abs(sf);
    let grounded = 0; for (let k = 0; k < 4; k++) if (vc.wheelIsInContact(k)) grounded++; car.grounded = grounded;
    const maxSteer = 0.62 - clamp(spd * 0.0125, 0, 0.4);
    car.steer += (clamp(inp.steer, -1, 1) * maxSteer - car.steer) * Math.min(1, dt * 9);
    vc.setWheelSteering(0, car.steer); vc.setWheelSteering(1, car.steer);
    const t = clamp(inp.throttle, -1, 1); let force = 0, brake = 0;
    car.boosting = !!(inp.boost && car.boost > 0.03 && t >= 0);
    if (t > 0.05) { if (sf < -1.5) brake = BRAKE * t; else force = ENGINE * t; } else if (t < -0.05) { if (sf > 1.5) brake = BRAKE * -t; else force = ENGINE * 0.65 * t; } else brake = 140;
    if (car.boosting) { force = ENGINE * 1.9; car.boost = Math.max(0, car.boost - dt * 0.42); b.setLinearDamping(0.12); } else { car.boost = Math.min(1, car.boost + dt * 0.1); b.setLinearDamping(0.3); }
    if (Math.abs(sf) > 62) force = 0;
    for (let k = 0; k < 4; k++) { vc.setWheelEngineForce(k, force); vc.setWheelBrake(k, brake); }
    vc.updateVehicle(dt);
    // downforce, air control, self-right
    const m = b.mass();
    if (grounded) b.applyImpulse({ x: 0, y: -m * 5 * (spd / 40) * (spd / 40) * dt * 22, z: 0 }, true);
    else b.applyTorqueImpulse({ x: -up[2] * 2600 * dt, y: clamp(inp.steer, -1, 1) * 1800 * dt, z: up[0] * 2600 * dt }, true);
    // unflip
    if (up[1] < 0.25 && car.speed < 6) car.upT += dt; else car.upT = 0;
    if ((inp.flip && up[1] < 0.6) || car.upT > 2.2) { const yaw = Math.atan2(f[0], f[2]); const p = b.translation(); b.setTranslation({ x: p.x, y: p.y + 1.6, z: p.z }, true); b.setRotation(eulerYX(yaw, 0), true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); car.upT = 0; this.events.push({ t: 'flip', car: car.id }); }
  }
  weapons(car, dt) {
    car.cd -= dt; const inp = car.input;
    if (car.locked) { car.heat = Math.max(0, car.heat - dt * 0.35); if (car.heat < 0.35) car.locked = false; } else car.heat = Math.max(0, car.heat - dt * (inp.fire ? 0.05 : 0.32));
    if (!inp.fire || car.locked || car.cd > 0) return;
    car.cd = 0.075; car.heat += 0.03; if (car.heat >= 1) { car.heat = 1; car.locked = true; this.events.push({ t: 'overheat', car: car.id }); }
    const q = car.body.rotation(), p = car.body.translation(), f = qrot(q, 0, 0, 1), up = qrot(q, 0, 1, 0), side = (car.id + this.time * 40 | 0) % 2 ? 0.55 : -0.55, r = qrot(q, side, 0.35, 2.3);
    const o = { x: p.x + r[0], y: p.y + r[1], z: p.z + r[2] }, sp = 0.012 + car.heat * 0.02;
    const d = { x: f[0] + (Math.random() - 0.5) * sp * 2 + up[0] * 0.01, y: f[1] + (Math.random() - 0.5) * sp * 2 + up[1] * 0.01, z: f[2] + (Math.random() - 0.5) * sp * 2 };
    const dl = Math.hypot(d.x, d.y, d.z); d.x /= dl; d.y /= dl; d.z /= dl;
    const hit = this.world.castRay(new RAPIER.Ray(o, d), 90, true, undefined, undefined, undefined, car.body);
    const toi = hit ? hit.timeOfImpact : 90, hp = [o.x + d.x * toi, o.y + d.y * toi, o.z + d.z * toi];
    let hc = null; if (hit) hc = this.hcar.get(hit.collider.handle) || null;
    this.events.push({ t: 'shot', car: car.id, from: [o.x, o.y, o.z], to: hp, hit: !!hit, hitCar: hc ? hc.id : -1 });
    if (hc && hc.alive) { this.damage(hc, 3.4, car.id, hp); hc.body.applyImpulseAtPoint({ x: d.x * 90, y: d.y * 30, z: d.z * 90 }, { x: hp[0], y: hp[1], z: hp[2] }, true); }
  }
  worldToLocal(car, p) { const t = car.body.translation(); return qrotInv(car.body.rotation(), p[0] - t.x, p[1] - t.y, p[2] - t.z); }
  damage(car, amt, by, wpos, dentAmt) {
    if (!car.alive || this.match.state === 'over' && amt < 900) return;
    if (car.invuln > 0 && amt < 900) return;
    car.hp -= amt; if (by >= 0 && by !== car.id) { car.lastHit = by; car.lastHitT = this.time; }
    this.events.push({ t: 'hit', car: car.id, by, dmg: amt });
    if (wpos) this.events.push({ t: 'dent', car: car.id, p: this.worldToLocal(car, wpos), amt: dentAmt !== undefined ? dentAmt : amt * 0.012, big: amt > 8 });
    if (car.hp <= 0) this.kill(car);
  }
  kill(car) {
    if (!car.alive) return; car.alive = false; car.hp = 0; car.deaths++; car.respawnT = 3.6; car.streak = 0;
    const p = car.body.translation(); this.events.push({ t: 'boom', car: car.id, pos: [p.x, p.y, p.z], color: car.color });
    let killer = (car.lastHit >= 0 && this.time - car.lastHitT < 7) ? this.cars[car.lastHit] : null;
    if (killer && killer !== car) { killer.kills++; killer.streak++; if (this.match.state === 'play' && killer.kills >= KILL_LIMIT) { this.match.state = 'over'; this.match.winner = killer.id; this.match.overT = 0; this.events.push({ t: 'over', winner: killer.id }); } }
    else if (!killer) car.kills = Math.max(0, car.kills - 1);
    this.kills.push({ killer: killer ? killer.id : -1, victim: car.id, time: this.time }); this.events.push({ t: 'kill', killer: killer ? killer.id : -1, victim: car.id });
    car.body.setLinvel({ x: 0, y: 0, z: 0 }, true); car.body.setTranslation({ x: 0, y: -80, z: 0 }, true); car.body.setEnabled(false);
  }
  restart() { this.match = { state: 'play', t: 0, winner: -1, overT: 0 }; for (const c of this.cars) { c.kills = 0; c.deaths = 0; c.streak = 0; } this.cars.forEach((c, i) => { c.alive = false; this.respawn(c, i); }); this.events.push({ t: 'restart' }); }
  contacts() {
    this.eq.drainContactForceEvents((ev) => {
      const a = this.hcar.get(ev.collider1()), b = this.hcar.get(ev.collider2());
      if (a && b) {
        if (!a.alive || !b.alive) return; const key = Math.min(a.id, b.id) * 16 + Math.max(a.id, b.id); if (this.pairCd.has(key)) return; this.pairCd.set(key, 0.4);
        const pa = a.body.translation(), pb = b.body.translation(); let dx = pb.x - pa.x, dy = pb.y - pa.y, dz = pb.z - pa.z; const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl;
        const sA = a.vPre[0] * dx + a.vPre[1] * dy + a.vPre[2] * dz, sB = -(b.vPre[0] * dx + b.vPre[1] * dy + b.vPre[2] * dz), cl = sA + sB;
        if (cl < 4.5) return;
        const base = clamp((cl - 3.5) * 1.5, 0, 75), fa = clamp(sA / cl, 0, 1), fb = clamp(sB / cl, 0, 1);
        const mid = [(pa.x + pb.x) / 2, (pa.y + pb.y) / 2, (pa.z + pb.z) / 2];
        const dB = base * (0.25 + 0.75 * fa) * (a.boosting ? 1.4 : 1), dA = base * (0.25 + 0.75 * fb) * (b.boosting ? 1.4 : 1);
        this.damage(b, dB, a.id, [pb.x - dx * 1.2, pb.y, pb.z - dz * 1.2], dB * 0.016); this.damage(a, dA, b.id, [pa.x + dx * 1.2, pa.y, pa.z + dz * 1.2], dA * 0.016);
        this.events.push({ t: 'crash', pos: mid, power: cl });
      } else if (a || b) {
        const c = a || b; if (!c.alive || c.wallCd > 0) return;
        const lv = c.body.linvel(), post = Math.hypot(lv.x, lv.y, lv.z), pre = Math.hypot(c.vPre[0], c.vPre[1], c.vPre[2]), drop = pre - post;
        if (drop < 7) return; c.wallCd = 0.35;
        const p = c.body.translation(), vx = c.vPre[0], vz = c.vPre[2], vl = Math.hypot(vx, vz) || 1;
        const d = clamp((drop - 6) * 1.4, 0, 28);
        this.damage(c, d, -2, [p.x + vx / vl * 1.6, p.y, p.z + vz / vl * 1.6], d * 0.014);
        this.events.push({ t: 'crash', pos: [p.x + vx / vl * 1.6, p.y, p.z + vz / vl * 1.6], power: drop });
      }
    });
  }
  // ---------- multiplayer helpers ----------
  setName(id, name) { NAMES[id] = name; this.cars[id].name = name; }
  becomeHuman(id, name) { const c = this.cars[id]; c.brain = null; c.isPlayer = true; c.human = true; c.input = { steer: 0, throttle: 0, fire: false, boost: false, flip: false }; this.setName(id, name); }
  becomeBot(id) { const c = this.cars[id]; c.brain = makeBrain(id); c.isPlayer = false; c.human = false; c.input = { steer: 0, throttle: 0, fire: false, boost: false, flip: false }; this.setName(id, DEFAULT_NAMES[id]); }
  // client mode: only my own car is simulated locally (for instant response); everyone else follows the host
  setNet(me) {
    this.mode = 'client'; this.me = me;
    for (const c of this.cars) { c.brain = null; c.isPlayer = c.id === me; if (c.id !== me) { c.remote = true; c.wheelRot = 0; c.body.setBodyType(RAPIER.RigidBodyType.KinematicPositionBased, true); } else c.remote = false; }
  }
  stepClient() {
    const dt = DT; this.time += dt; const car = this.cars[this.me];
    if (car.alive) { const p = car.body.translation(), q = car.body.rotation(); car.prevP = [p.x, p.y, p.z]; car.prevQ = [q.x, q.y, q.z, q.w]; this.drive(car, dt); }
    for (const c of this.cars) if (!c.alive) c.respawnT = Math.max(0, c.respawnT - dt);
    this.world.step(this.eq); this.eq.drainContactForceEvents(() => {}); this.events.length = 0;
    if (car.alive) { const lv = car.body.linvel(), q = car.body.rotation(), f = qrot(q, 0, 0, 1); car.fwdSpeed = lv.x * f[0] + lv.y * f[1] + lv.z * f[2]; car.speed = Math.hypot(lv.x, lv.y, lv.z); }
  }
  // helper for bots
  ray(o, d, max, exclude) { return this.world.castRay(new RAPIER.Ray(o, d), max, true, undefined, undefined, undefined, exclude); }
  drain() { const e = this.events; this.events = []; return e; }
}
export async function createSim(opts) { await RAPIER.init(); return new Sim(opts); }
