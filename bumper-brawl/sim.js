// Pure game simulation (runs on the host only).
export const DT = 1/60, CAR_R = 1.15, START_R = 21, MIN_R = 7.5, WIN_SCORE = 3;
export const COLORS = [0x19e6ff,0xff2d88,0xffc21a,0x7dff4a,0x9b5cff,0xff6a2a,0x2f7bff,0xf4f6ff];
export const BOT_NAMES = ['Turbo','Nova','Blitz','Pixel','Rex','Zippy','Vega','Moose'];
export const PTYPES = ['turbo','titan','shock'];

export class Sim {
  constructor(roster, rnd = Math.random) {
    this.rnd = rnd; this.round = 0; this.events = [];
    this.cars = roster.map((p, i) => ({ id:i, name:p.name, bot:!!p.bot, score:0, input:{x:0,y:0,b:0} }));
    this.startRound();
  }
  startRound() {
    this.round++; this.phase = 'countdown'; this.timer = 3.2; this.time = 0;
    this.radius = START_R; this.pickups = []; this.nextPickup = 4; this.winner = -1;
    const n = this.cars.length, off = this.rnd()*6.28;
    this.cars.forEach((c, i) => {
      const a = off + i/n*Math.PI*2;
      Object.assign(c, { x:Math.cos(a)*13, z:Math.sin(a)*13, y:0, vx:0, vz:0, vy:0,
        h:Math.atan2(-Math.cos(a), -Math.sin(a)), alive:true, out:false, dmg:0, cool:0, boost:0,
        turbo:0, titan:0, lastHit:-1, lastHitT:-9, think:0, tx:0, tz:0 });
    });
    this.events.push({ t:'round', n:this.round });
  }
  setInput(id, x, y, b) {
    const c = this.cars[id]; if (!c) return;
    x = Number(x)||0; y = Number(y)||0;
    const m = Math.hypot(x,y); if (m > 1) { x/=m; y/=m; }
    c.input.x = x; c.input.y = y; if (b) c.input.b = 1;
  }
  botThink(c) {
    const dist = Math.hypot(c.x, c.z);
    let best = null, bd = 1e9;
    for (const o of this.cars) if (o !== c && o.alive) {
      // prefer close targets that are near the edge
      const d = Math.hypot(o.x-c.x, o.z-c.z) - Math.hypot(o.x,o.z)*0.4;
      if (d < bd) { bd = d; best = o; }
    }
    const p = this.pickups[0];
    let tx = 0, tz = 0, boost = 0;
    if (p && Math.hypot(p.x-c.x, p.z-c.z) < 9) { tx = p.x-c.x; tz = p.z-c.z; }
    else if (best) {
      tx = best.x + best.vx*0.25 - c.x; tz = best.z + best.vz*0.25 - c.z;
      const d = Math.hypot(tx,tz);
      const facing = (Math.sin(c.h)*tx + Math.cos(c.h)*tz)/(d||1);
      if (d < 7 && facing > 0.92 && Math.hypot(best.x,best.z) > dist && this.rnd() < 0.22) boost = 1;
    }
    let m = Math.hypot(tx,tz)||1; tx/=m; tz/=m;
    // edge avoidance, looking ahead along velocity
    const fd = Math.hypot(c.x + c.vx*0.55, c.z + c.vz*0.55);
    const danger = Math.max(0, Math.min(1, (fd - (this.radius-7))/4));
    if (danger > 0) {
      tx = tx*(1-danger) - c.x/(dist||1)*danger; tz = tz*(1-danger) - c.z/(dist||1)*danger;
      if (danger > 0.5) boost = 0;
    }
    c.tx = tx + (this.rnd()-0.5)*0.35; c.tz = tz + (this.rnd()-0.5)*0.35;
    if (boost) c.input.b = 1;
  }
  step(dt = DT) {
    if (this.phase === 'countdown') {
      this.timer -= dt;
      if (this.timer <= 0) { this.phase = 'play'; this.events.push({t:'go'}); }
      for (const c of this.cars) c.input.b = 0;
      return;
    }
    if (this.phase === 'over') return;
    if (this.phase === 'end') {
      this.timer -= dt;
      if (this.timer <= 0) { this.startRound(); return; }
    } else {
      this.time += dt;
      if (this.time > 14) this.radius = Math.max(MIN_R, this.radius - dt*0.28);
      // sudden death: after the floor is smallest it keeps closing
      if (this.time > 75) this.radius = Math.max(1.5, this.radius - dt*0.45);
      this.nextPickup -= dt;
      if (this.nextPickup <= 0 && this.pickups.length < 2) {
        const a = this.rnd()*6.28, r = Math.sqrt(this.rnd())*(this.radius-3);
        this.pickups.push({ id:(this.pid = (this.pid||0)+1), k:PTYPES[this.rnd()*3|0], x:Math.cos(a)*r, z:Math.sin(a)*r });
        this.nextPickup = 4.5 + this.rnd()*3;
      }
      this.pickups = this.pickups.filter(p => Math.hypot(p.x,p.z) < this.radius-0.8);
    }
    for (const c of this.cars) {
      if (c.out) continue;
      if (!c.alive) {
        c.vy -= 28*dt; c.y += c.vy*dt; c.x += c.vx*dt; c.z += c.vz*dt;
        if (c.y < -45) c.out = true;
        continue;
      }
      c.cool = Math.max(0, c.cool-dt); c.boost = Math.max(0, c.boost-dt);
      c.turbo = Math.max(0, c.turbo-dt); c.titan = Math.max(0, c.titan-dt);
      if (c.bot) { c.think -= dt; if (c.think <= 0) { c.think = 0.16 + this.rnd()*0.14; this.botThink(c); }
        c.input.x = c.tx; c.input.y = c.tz; }
      let ix = c.input.x, iz = c.input.y; const mag = Math.min(1, Math.hypot(ix,iz));
      if (mag > 0.08) {
        const want = Math.atan2(ix, iz);
        const d = Math.atan2(Math.sin(want-c.h), Math.cos(want-c.h));
        c.h += Math.max(-7*dt, Math.min(7*dt, d));
        const align = Math.max(0.15, Math.cos(d));
        const acc = (c.turbo ? 44 : 29) * mag * align * (c.bot ? 0.86 : 1);
        c.vx += Math.sin(c.h)*acc*dt; c.vz += Math.cos(c.h)*acc*dt;
      }
      if (c.input.b) {
        c.input.b = 0;
        if (c.cool <= 0) {
          c.vx += Math.sin(c.h)*15; c.vz += Math.cos(c.h)*15;
          c.boost = 0.4; c.cool = c.turbo ? 0.8 : 2.4;
          this.events.push({t:'boost', id:c.id});
        }
      }
      // grip: sideways velocity bleeds faster than forward velocity
      const fx = Math.sin(c.h), fz = Math.cos(c.h);
      let f = c.vx*fx + c.vz*fz, sx = c.vx - fx*f, sz = c.vz - fz*f;
      f *= Math.exp(-1.7*dt); const k = Math.exp(-3.4*dt);
      c.vx = fx*f + sx*k; c.vz = fz*f + sz*k;
      c.x += c.vx*dt; c.z += c.vz*dt;
    }
    const live = this.cars.filter(c => c.alive);
    for (let i = 0; i < live.length; i++) for (let j = i+1; j < live.length; j++) this.collide(live[i], live[j]);
    for (const c of live) {
      for (let i = this.pickups.length-1; i >= 0; i--) {
        const p = this.pickups[i];
        if (Math.hypot(p.x-c.x, p.z-c.z) < CAR_R+0.9) { this.pickups.splice(i,1); this.apply(c, p); }
      }
      if (Math.hypot(c.x,c.z) > this.radius + 0.25) {
        c.alive = false; c.vy = 3;
        const by = this.time - c.lastHitT < 4 ? c.lastHit : -1;
        this.events.push({t:'fall', id:c.id, by, x:c.x, z:c.z});
      }
    }
    if (this.phase === 'play') {
      const left = this.cars.filter(c => c.alive);
      if (left.length <= 1) {
        this.phase = 'end'; this.timer = 4;
        this.winner = left.length ? left[0].id : -1;
        if (left.length) left[0].score++;
        if (left.length && left[0].score >= WIN_SCORE) this.phase = 'over';
        this.events.push({t:'end', w:this.winner, over:this.phase === 'over'});
      }
    }
  }
  collide(a, b) {
    const ra = CAR_R*(a.titan?1.4:1), rb = CAR_R*(b.titan?1.4:1);
    let dx = b.x-a.x, dz = b.z-a.z, d = Math.hypot(dx,dz);
    if (d >= ra+rb) return;
    if (d < 1e-4) { dx = 1; dz = 0; d = 1; }
    const nx = dx/d, nz = dz/d, ov = ra+rb-d;
    const ma = a.titan?2.8:1, mb = b.titan?2.8:1, tm = ma+mb;
    a.x -= nx*ov*mb/tm; a.z -= nz*ov*mb/tm; b.x += nx*ov*ma/tm; b.z += nz*ov*ma/tm;
    const rel = (a.vx-b.vx)*nx + (a.vz-b.vz)*nz;
    if (rel <= 0) return;
    const imp = rel*1.4/(1/ma+1/mb);
    // whoever drives into the other harder is the attacker and takes less of the hit
    const as = a.vx*nx+a.vz*nz, bs = -(b.vx*nx+b.vz*nz);
    const ka = (1 + a.dmg/110) * (as > bs ? 0.65 : 1.15) * (a.boost?0.55:1);
    const kb = (1 + b.dmg/110) * (bs >= as ? 0.65 : 1.15) * (b.boost?0.55:1);
    a.vx -= nx*imp/ma*ka; a.vz -= nz*imp/ma*ka; b.vx += nx*imp/mb*kb; b.vz += nz*imp/mb*kb;
    if (rel > 3) {
      a.dmg = Math.min(250, a.dmg + rel*(bs > as ? 1.1 : 0.35)); b.dmg = Math.min(250, b.dmg + rel*(as >= bs ? 1.1 : 0.35));
      a.lastHit = b.id; b.lastHit = a.id; a.lastHitT = b.lastHitT = this.time;
      this.events.push({t:'hit', x:a.x+nx*ra, z:a.z+nz*ra, p:Math.min(1, rel/22), a:a.id, b:b.id});
    }
  }
  apply(c, p) {
    this.events.push({t:'pick', id:c.id, k:p.k, x:p.x, z:p.z});
    if (p.k === 'turbo') { c.turbo = 6; c.cool = 0; }
    else if (p.k === 'titan') c.titan = 7;
    else for (const o of this.cars) if (o !== c && o.alive) {
      const dx = o.x-c.x, dz = o.z-c.z, d = Math.hypot(dx,dz)||1;
      if (d < 11) {
        const s = (1-d/13)*30*(1+o.dmg/160)/(o.titan?2.2:1);
        o.vx += dx/d*s; o.vz += dz/d*s; o.lastHit = c.id; o.lastHitT = this.time;
      }
    }
  }
  snapshot() {
    const r = v => Math.round(v*100)/100;
    return { ph:this.phase, tm:r(this.timer), rd:r(this.radius), n:this.round, w:this.winner,
      c:this.cars.map(c => [r(c.x), r(c.y), r(c.z), r(c.h), r(c.vx), r(c.vz), c.alive?1:0, c.out?1:0,
        Math.round(c.dmg), r(c.cool), r(c.boost), r(c.turbo), r(c.titan), c.score]),
      p:this.pickups.map(p => [p.id, PTYPES.indexOf(p.k), r(p.x), r(p.z)]) };
  }
}
