// Scrapyard Rumble - game protocol on top of the room link (net.js).
// Host is authoritative: it runs the full sim (bots fill empty seats, friends take a seat over).
// Guests send inputs, get compact snapshots, and simulate only their own car locally so driving feels instant.
import { NAMES } from './sim.js';
import { cleanName } from './net.js';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const rd = (a) => a.map(r2);
function packEvent(e) { const o = { ...e }; for (const k of ['from', 'to', 'pos', 'p']) if (o[k]) o[k] = rd(o[k]); if (o.dmg !== undefined) o.dmg = r1(o.dmg); if (o.amt !== undefined) o.amt = r3(o.amt); if (o.power !== undefined) o.power = r1(o.power); return o; }

export class HostNet {
  constructor(sim, ui) { this.sim = sim; this.ui = ui; this.guests = []; this.beat = 0; this.last = 0; this.lastCheck = 0; }
  seat() { for (let i = 1; i < this.sim.cars.length; i++) if (!this.guests.some(g => g.id === i)) return i; return -1; }
  names() { return [...NAMES]; }
  broadcastNames() { for (const g of this.guests) g.conn.send({ t: 'names', names: this.names() }); this.ui.changed(this.guests); }
  onData(conn, d) {
    const now = performance.now(), sim = this.sim; let g = this.guests.find(x => x.conn === conn);
    if (d.t === 'hello' && !g) {
      const id = this.seat(); if (id < 0) { conn.send({ t: 'full' }); return; }
      const name = cleanName(d.name).toUpperCase(); g = { conn, id, name, seen: now, ev: [], first: true }; this.guests.push(g);
      sim.becomeHuman(id, name); const c = sim.cars[id]; c.kills = 0; c.deaths = 0;
      conn.send({ t: 'welcome', you: id, names: this.names() }); this.broadcastNames(); this.ui.joined(name);
    } else if (g && d.t === 'in') {
      g.seen = now; const i = sim.cars[g.id].input; i.steer = clamp(+d.s || 0, -1, 1); i.throttle = clamp(+d.th || 0, -1, 1); i.fire = !!d.f; i.boost = !!d.b; i.flip = !!d.r;
    } else if (g && d.t === 'ping') { g.seen = now; conn.send({ t: 'pong', c: d.c }); }
    else if (g && d.t === 'bye') this.onLeave(conn);
  }
  onLeave(conn) {
    const g = this.guests.find(x => x.conn === conn); if (!g) return;
    this.guests = this.guests.filter(x => x !== g); this.sim.becomeBot(g.id); this.broadcastNames(); this.ui.left(g.name); try { conn.close(); } catch (e) { /* already closed */ }
  }
  // called once per rendered frame with the events the sim produced since last call
  flush(events, now) {
    if (now - this.lastCheck > 1000) { this.lastCheck = now; for (const g of [...this.guests]) if (now - g.seen > 8000) this.onLeave(g.conn); }
    if (!this.guests.length) return; const pe = events.map(packEvent); for (const g of this.guests) for (const e of pe) g.ev.push(e);
    if (now - this.last < 62) return; this.last = now; this.beat++;
    const sim = this.sim, m = sim.match;
    const c = sim.cars.map((car) => { const p = car.body.translation(), q = car.body.rotation(), v = car.body.linvel(); return [r2(p.x), r2(p.y), r2(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w), r1(v.x), r1(v.y), r1(v.z), r1(car.hp), r2(car.steer), r2(car.boost), r2(car.heat), (car.alive ? 1 : 0) | (car.boosting ? 2 : 0) | (car.locked ? 4 : 0), car.kills, car.deaths, r1(car.respawnT), car.grounded]; });
    const snap = { t: 's', st: Math.round(sim.time * 1000) / 1000, m: [m.state === 'over' ? 1 : 0, r1(m.t), m.winner, r1(m.overT)], pk: sim.pickups.map(p => Math.round(p.cd * 10) / 10), c };
    for (const g of this.guests) { if (g.conn.relay && this.beat % 2) continue; g.conn.send({ ...snap, e: g.ev }); g.ev = []; }
  }
  closeAll() { for (const g of this.guests) { try { g.conn.send({ t: 'bye' }); g.conn.close(); } catch (e) { /* ignore */ } } this.guests = []; }
}

export class ClientNet {
  constructor(sim, room, me, ui) {
    this.sim = sim; this.room = room; this.me = me; this.ui = ui; this.snaps = []; this.off = null; this.events = []; this.rtt = 0.08; this.pingT = 0; this.sendT = 0; this.latest = null; this.recvAt = 0; this.forceOwn = true; this.age = 0;
    sim.setNet(me);
  }
  get interp() { return this.room.relay ? 0.24 : 0.1; }
  onData(d) {
    if (d.t === 's') this.onSnap(d);
    else if (d.t === 'names') { d.names.forEach((n, i) => this.sim.setName(i, cleanName(n).toUpperCase())); this.ui.changed(); }
    else if (d.t === 'pong') this.rtt = this.rtt * 0.7 + ((performance.now() - d.c) / 1000) * 0.3;
    else if (d.t === 'bye') this.ui.closed();
  }
  onSnap(d) {
    const rt = performance.now() / 1000, s = rt - d.st; if (this.off === null || s < this.off) this.off = s; else this.off += (s - this.off) * 0.01;
    this.snaps.push(d); if (this.snaps.length > 20) this.snaps.shift(); this.latest = d; this.recvAt = rt;
    for (const e of d.e || []) this.events.push(e);
    const sim = this.sim, m = d.m; sim.match.state = m[0] ? 'over' : 'play'; sim.match.t = m[1]; sim.match.winner = m[2]; sim.match.overT = m[3];
    d.pk.forEach((cd, i) => { if (sim.pickups[i]) sim.pickups[i].cd = cd; });
    for (const car of sim.cars) {
      const s = d.c[car.id]; if (!s) continue; const fl = s[14], alive = !!(fl & 1);
      car.hp = s[10]; car.boost = s[12]; car.heat = s[13]; car.boosting = !!(fl & 2); car.locked = !!(fl & 4); car.kills = s[15]; car.deaths = s[16]; car.respawnT = s[17]; car.grounded = s[18]; if (car.remote) car.steer = s[11];
      if (car.alive && !alive) { car.alive = false; car.body.setEnabled(false); }
      else if (!car.alive && alive) { car.alive = true; car.body.setEnabled(true); car.body.setTranslation({ x: s[0], y: s[1], z: s[2] }, true); car.body.setRotation({ x: s[3], y: s[4], z: s[5], w: s[6] }, true); car.body.setLinvel({ x: 0, y: 0, z: 0 }, true); car.prevP = [s[0], s[1], s[2]]; car.prevQ = [s[3], s[4], s[5], s[6]]; if (car.id === this.me) this.forceOwn = true; }
    }
  }
  sample(i, T) {
    const b = this.snaps; if (!b.length) return null; let a = null, c = null;
    for (let k = b.length - 1; k >= 0; k--) if (b[k].st <= T) { a = b[k]; c = b[k + 1] || null; break; }
    if (!a) return b[0].c[i];
    const sa = a.c[i]; if (!c) { const dt = Math.min(0.2, T - a.st); return [sa[0] + sa[7] * dt, sa[1] + sa[8] * dt, sa[2] + sa[9] * dt, sa[3], sa[4], sa[5], sa[6]]; }
    const sc = c.c[i], f = clamp((T - a.st) / Math.max(0.001, c.st - a.st), 0, 1);
    if (Math.hypot(sc[0] - sa[0], sc[2] - sa[2]) > 15) return f < 0.5 ? sa : sc;
    let dot = sa[3] * sc[3] + sa[4] * sc[4] + sa[5] * sc[5] + sa[6] * sc[6], sg = dot < 0 ? -1 : 1; const q = [0, 0, 0, 0]; let l = 0;
    for (let k = 0; k < 4; k++) { q[k] = sa[3 + k] + (sg * sc[3 + k] - sa[3 + k]) * f; l += q[k] * q[k]; } l = Math.sqrt(l) || 1;
    return [sa[0] + (sc[0] - sa[0]) * f, sa[1] + (sc[1] - sa[1]) * f, sa[2] + (sc[2] - sa[2]) * f, q[0] / l, q[1] / l, q[2] / l, q[3] / l];
  }
  // run before each sim.stepClient()
  preTick(dt) {
    if (!this.latest || this.off === null) return; const sim = this.sim, now = performance.now() / 1000, T = now - this.off - this.interp, L = this.latest;
    for (const car of sim.cars) {
      if (!car.alive) continue; const b = car.body;
      if (car.remote) {
        const t = this.sample(car.id, T); if (!t) continue; const p = b.translation(), q = b.rotation(); car.prevP = [p.x, p.y, p.z]; car.prevQ = [q.x, q.y, q.z, q.w];
        if (Math.hypot(t[0] - p.x, t[2] - p.z) > 6) { b.setTranslation({ x: t[0], y: t[1], z: t[2] }, true); b.setRotation({ x: t[3], y: t[4], z: t[5], w: t[6] }, true); car.prevP = [t[0], t[1], t[2]]; car.prevQ = [t[3], t[4], t[5], t[6]]; }
        else { b.setNextKinematicTranslation({ x: t[0], y: t[1], z: t[2] }); b.setNextKinematicRotation({ x: t[3], y: t[4], z: t[5], w: t[6] }); }
        const s = L.c[car.id], f = { x: 2 * (t[3] * t[5] + t[6] * t[4]), y: 2 * (t[4] * t[5] - t[6] * t[3]), z: 1 - 2 * (t[3] * t[3] + t[4] * t[4]) }; car.fwdSpeed = s[7] * f.x + s[8] * f.y + s[9] * f.z; car.speed = Math.hypot(s[7], s[8], s[9]);
      } else {
        const s = L.c[car.id], lat = Math.min(0.4, this.rtt / 2 + 0.03) + (now - this.recvAt), tx = s[0] + s[7] * lat, ty = s[1] + s[8] * lat, tz = s[2] + s[9] * lat, p = b.translation(), err = Math.hypot(tx - p.x, ty - p.y, tz - p.z);
        if (err > 6 || this.forceOwn) { this.forceOwn = false; b.setTranslation({ x: tx, y: ty, z: tz }, true); b.setRotation({ x: s[3], y: s[4], z: s[5], w: s[6] }, true); b.setLinvel({ x: s[7], y: s[8], z: s[9] }, true); b.setAngvel({ x: 0, y: 0, z: 0 }, true); car.prevP = [tx, ty, tz]; car.prevQ = [s[3], s[4], s[5], s[6]]; }
        else { const k = 0.07, lv = b.linvel(), q = b.rotation(); b.setTranslation({ x: p.x + (tx - p.x) * k, y: p.y + (ty - p.y) * k, z: p.z + (tz - p.z) * k }, true); b.setLinvel({ x: lv.x + (s[7] - lv.x) * k, y: lv.y + (s[8] - lv.y) * k, z: lv.z + (s[9] - lv.z) * k }, true);
          let dot = q.x * s[3] + q.y * s[4] + q.z * s[5] + q.w * s[6], sg = dot < 0 ? -1 : 1, kq = 0.05, nx = q.x + (sg * s[3] - q.x) * kq, ny = q.y + (sg * s[4] - q.y) * kq, nz = q.z + (sg * s[5] - q.z) * kq, nw = q.w + (sg * s[6] - q.w) * kq, nl = Math.hypot(nx, ny, nz, nw) || 1; b.setRotation({ x: nx / nl, y: ny / nl, z: nz / nl, w: nw / nl }, true); }
      }
    }
    void dt;
  }
  // send inputs and pings; called every frame
  send(inp, now, dt) {
    this.sendT -= dt; if (this.sendT <= 0) { this.sendT = this.room.relay ? 1 / 15 : 1 / 30; this.room.send({ t: 'in', s: r2(inp.steer), th: r2(inp.throttle), f: inp.fire ? 1 : 0, b: inp.boost ? 1 : 0, r: inp.flip ? 1 : 0 }); }
    this.pingT -= dt; if (this.pingT <= 0) { this.pingT = 1.5; this.room.send({ t: 'ping', c: performance.now() }); }
  }
}
