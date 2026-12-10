// A player who stands on the court without a headset: the practice bot, and you when you play on a
// phone or computer. It runs to where the ball will be and swings a racket.
import * as THREE from 'three';
import { Ball, COURT, BAD, inCourt, solveShot } from './physics.js';

const UP = new THREE.Vector3(0, 1, 0);
const sim = new Ball();

// Where can `player` best meet the ball? Returns {x, y, z, t, inside} or null.
export function planContact(ball, player, afterBounce = true) {
  sim.set(ball.p, ball.v, ball.w);
  const face = player === 0 ? 1 : -1, dt = 1 / 120;
  let bounces = ball.bounces, first = null, t = 0;
  while (t < 3.5) {
    sim.step(dt, (k, x, z) => { if (k === 'bounce') { bounces++; if (!first) first = { x, z }; } });
    t += dt;
    const [x, y, z] = sim.p, onSide = z * face > 0.5;
    if (!onSide) continue;
    if (BAD) {
      // take it on the way down at head height or above, before it reaches the floor or goes past you
      if ((y < 2.35 && sim.v[1] < 0) || z * face > COURT.halfLen + 0.8 || bounces) return { x, y: Math.max(y, 0.45), z, t, inside: !bounces || inCourt(x, z, player) };
      continue;
    }
    if (!afterBounce || bounces >= 1) {
      if ((y < 1.25 && sim.v[1] < 0) || z * face > COURT.halfLen + 1.6 || bounces >= 2) {
        return { x, y, z, t, inside: !first || inCourt(first.x, first.z, player) };
      }
    }
  }
  if (BAD) { const [x, y, z] = sim.p; return { x, y: Math.max(y, 0.45), z, t, inside: inCourt(x, z, player) }; }
  return null;
}

export class Runner {
  constructor(player, opts = {}) {
    this.player = player; this.face = player === 0 ? 1 : -1; // +1 means standing on +z, looking toward -z
    this.pos = new THREE.Vector3(0, 0, this.face * COURT.base);
    this.hitY = 1.0; // the height to meet the ball (badminton: often overhead)
    this.target = this.pos.clone(); this.vel = new THREE.Vector3();
    this.speed = opts.speed ?? (BAD ? 4.8 : 5.5); this.swingT = 9; this.backhand = false; this.reach = opts.reach ?? 1.0;
    this.hp = new THREE.Vector3(); this.hq = new THREE.Quaternion(); this.rp = new THREE.Vector3(); this.rq = new THREE.Quaternion(); this.op = new THREE.Vector3();
  }
  get right() { return this.face; } // player 0's right is +x, player 1's right is -x
  place(x, z) { this.pos.set(x, 0, z); this.target.copy(this.pos); this.vel.set(0, 0, 0); }
  // stand so the racket (on the forehand side) meets the point
  goTo(x, z, y) {
    if (BAD && y !== undefined) this.hitY = Math.min(2.4, Math.max(0.5, y));
    const back = x * this.right < this.pos.x * this.right - 0.6 && Math.abs(x - this.pos.x) > 0.6;
    this.backhand = back;
    const side = back ? -this.right : this.right;
    const reach = BAD ? 0.55 : 0.62;
    this.target.set(x - side * reach, 0, z + this.face * (BAD ? 0.1 : 0.25));
  }
  swing() { if (this.swingT > 0.35) this.swingT = 0; }
  // the point the racket sweeps through at contact
  sweet(out) { const side = this.backhand ? -this.right : this.right; return out.set(this.pos.x + side * (BAD ? 0.55 : 0.62), BAD ? this.hitY : 1.0, this.pos.z - this.face * (BAD ? 0.1 : 0.25)); }
  update(dt) {
    const d = this.target.clone().sub(this.pos); d.y = 0;
    const want = d.length() > 0.05 ? d.normalize().multiplyScalar(Math.min(this.speed, d.length() * 6)) : d.set(0, 0, 0);
    this.vel.lerp(want, 1 - Math.exp(-dt * 9));
    this.pos.addScaledVector(this.vel, dt);
    this.pos.z = this.face > 0 ? Math.max(0.8, this.pos.z) : Math.min(-0.8, this.pos.z);
    this.swingT += dt;
    // pose
    this.hp.set(this.pos.x, 1.68, this.pos.z);
    this.hq.setFromAxisAngle(UP, this.face > 0 ? 0 : Math.PI);
    const s = Math.min(1, this.swingT / 0.32), active = this.swingT < 0.6;
    const side = this.backhand ? -1 : 1;
    // racket sweeps from behind the body to in front
    const ang = active ? (-1.5 + s * 2.6) : -0.4;
    const f = new THREE.Vector3(0, 0, -this.face); // forward
    const r = new THREE.Vector3(this.right * side, 0, 0);
    const out = r.clone().multiplyScalar(Math.cos(ang)).addScaledVector(f, Math.sin(ang)); // direction the handle points
    // badminton: the racket hand rises toward overhead shots
    const handY = BAD ? Math.min(1.75, 0.9 + Math.max(0, this.hitY - 1.0) * (active ? 0.75 : 0.35)) : 1.0;
    this.rp.set(this.pos.x, handY, this.pos.z).addScaledVector(r, 0.22).addScaledVector(out, 0.08);
    // racket basis: local -Z = handle direction, local +X = face normal
    const Z = out.clone().negate(), X = UP.clone().cross(Z).normalize();
    if (X.dot(f) < 0) X.negate();
    const Y = Z.clone().cross(X);
    this.rq.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
    this.op.set(this.pos.x - this.right * side * 0.3, 1.05, this.pos.z - this.face * 0.1);
    return this.vel.length();
  }
}

const LEVELS = {
  easy: { speed: 3.8, pace: [15, 19], err: 1.5, depth: [6.5, 9.5], serve: [20, 15], miss: 0.13 },
  medium: { speed: 5.0, pace: [18, 24], err: 1.0, depth: [7.5, 10.5], serve: [27, 19], miss: 0.08 },
  hard: { speed: 6.3, pace: [22, 30], err: 0.6, depth: [8.5, 11], serve: [34, 24], miss: 0.04 },
};

// badminton levels: clear/drive pace (horizontal m/s), smash pace and how often they smash or drop
const BLEVELS = {
  easy: { speed: 3.6, pace: [12, 15], err: 0.9, depth: [4.3, 6.0], smash: [24, 0.15], drop: 0.12, serve: [12, 12], miss: 0.12 },
  medium: { speed: 4.6, pace: [13, 17], err: 0.6, depth: [4.8, 6.3], smash: [30, 0.35], drop: 0.2, serve: [12, 12], miss: 0.07 },
  hard: { speed: 5.6, pace: [14, 19], err: 0.35, depth: [5.2, 6.45], smash: [38, 0.55], drop: 0.25, serve: [12, 12], miss: 0.035 },
};

export class Bot extends Runner {
  constructor(player, level = 'medium') {
    const T = BAD ? BLEVELS : LEVELS, L = T[level] || T.medium;
    super(player, { speed: L.speed }); this.L = L; this.plan = null; this.flight = -1; this.serveWait = 0; this.tossed = false;
  }
  // g: { ball, flight, phase, server, holding, serveX, toss(player,p), hit(player,p,v,w), opp: {x,z} }
  think(dt, g) {
    const b = g.ball, me = this.player, L = this.L, tmp = new THREE.Vector3();
    if (g.phase !== 'play') { this.plan = null; this.tossed = false; return; }
    if (g.server === me && g.holding) {
      this.serveWait += dt; this.tossed = false;
      if (this.serveWait > 1.3) { this.serveWait = 0; this.tossed = true; this.swingT = 9; g.toss(me, [this.pos.x - this.right * 0.15, BAD ? 1.0 : 1.5, this.pos.z - this.face * 0.35]); }
      return;
    }
    if (b.toss && g.server === me) {
      if (BAD && b.p[1] < 0.8) {
        // underarm serve: mostly short to the front of the box, sometimes high and deep
        const long = Math.random() < 0.35;
        const tx = -Math.sign(g.serveX) * (0.4 + Math.random() * 1.6);
        const tz = -this.face * (long ? 5.6 + Math.random() * 0.8 : 2.3 + Math.random() * 0.6);
        const v = long ? solveShot(b.p, tx, tz, 12, [0, 0, 0], 0.5, 14) : solveShot(b.p, tx, tz, 6, [0, 0, 0], 0.15, 3);
        this.hitY = 0.8; this.swing(); g.hit(me, b.p.slice(), v, [0, 0, 0], true);
        return;
      }
      if (!BAD && b.v[1] < 0 && b.p[1] < 2.75) {
        const box = g.serveNo === 1 ? L.serve[0] : L.serve[1];
        const tx = -Math.sign(g.serveX) * (0.6 + Math.random() * 2.9);
        const tz = -this.face * (COURT.service - 0.5 - Math.random() * 1.5);
        let v = solveShot(b.p, tx, tz, box * (0.9 + Math.random() * 0.15), [0, 0, 0], 0.12);
        if (g.serveNo === 1 && Math.random() < 0.22) v = v.map((c, i) => i === 1 ? c + 0.6 : c); // a long first serve now and then
        this.swing(); g.hit(me, b.p.slice(), v, [0, 0, 0], true);
      }
      return;
    }
    const coming = b.live && !b.toss && b.lastHitter !== me;
    if (coming) {
      if (this.flight !== g.flight) { this.flight = g.flight; this.plan = planContact(b, me); this.leave = this.plan && !this.plan.inside && Math.random() > 0.2; }
      if (this.plan && !this.leave) this.goTo(this.plan.x, this.plan.z, this.plan.y);
      const legal = BAD ? b.bounces === 0 : b.serve ? b.bounces === 1 : b.bounces <= 1;
      if (legal && !this.leave) {
        const sp = this.sweet(tmp);
        // start the swing just before the ball arrives so the racket meets it on the way through
        if (Math.hypot(b.p[0] - sp.x, b.p[2] - sp.z) < Math.hypot(b.v[0], b.v[2]) * 0.16 + 0.4) this.swing();
        const dx = b.p[0] - sp.x, dz = b.p[2] - sp.z, dy = b.p[1] - sp.y;
        if (Math.hypot(dx, dz) < 0.85 && Math.abs(dy) < 0.75 && b.v[2] * this.face > 0) {
          if (Math.random() < L.miss) { this.leave = true; return; }
          if (BAD) { this.shuttleShot(b, g); return; }
          // aim away from the opponent
          const ox = g.opp?.x ?? 0;
          let tx = (ox > 0 ? -1 : 1) * (1 + Math.random() * 2.6);
          if (Math.random() < 0.3) tx = (Math.random() - 0.5) * 3;
          tx += (Math.random() - 0.5) * L.err * 2; tx = Math.max(-COURT.halfW - 0.6, Math.min(COURT.halfW + 0.6, tx));
          const tz = -this.face * (L.depth[0] + Math.random() * (L.depth[1] - L.depth[0]) + (Math.random() - 0.5) * L.err);
          const w = [this.face * -110, 0, 0];
          const v = solveShot(b.p, tx, tz, L.pace[0] + Math.random() * (L.pace[1] - L.pace[0]), w, 0.2);
          g.hit(me, b.p.slice(), v, w, false);
        }
      }
    } else {
      // recover to the middle of the baseline
      this.target.set(0, 0, this.face * (BAD ? COURT.base : COURT.halfLen + 0.7));
    }
  }
  // pick a badminton shot: smash when it is high, otherwise a clear, drive or drop away from the opponent
  shuttleShot(b, g) {
    const L = this.L, me = this.player, ox = g.opp?.x ?? 0, oz = Math.abs(g.opp?.z ?? 4);
    const tx0 = (ox > 0 ? -1 : 1) * (0.6 + Math.random() * 1.6) + (Math.random() - 0.5) * L.err * 2;
    const tx = Math.max(-COURT.halfW - 0.3, Math.min(COURT.halfW + 0.3, tx0));
    const err = (Math.random() - 0.5) * L.err, r = Math.random();
    let v;
    if (b.p[1] > 1.9 && r < L.smash[1]) v = solveShot(b.p, tx, -this.face * (3.6 + Math.random() * 1.6 + err), L.smash[0], [0, 0, 0], 0.15, 0);
    else if (r > 1 - L.drop || (oz > 5 && r > 0.6)) v = solveShot(b.p, tx * 0.7, -this.face * (2.2 + Math.random() * 0.5 + err * 0.5), 6, [0, 0, 0], 0.15, 3);
    else if (b.p[1] < 1.3 && Math.random() < 0.5) v = solveShot(b.p, tx, -this.face * (L.depth[0] + Math.random() * (L.depth[1] - L.depth[0]) + err), L.pace[0], [0, 0, 0], 0.4, 14); // lift
    else v = solveShot(b.p, tx, -this.face * (L.depth[0] + Math.random() * (L.depth[1] - L.depth[0]) + err), L.pace[0] + Math.random() * (L.pace[1] - L.pace[0]), [0, 0, 0], 0.4, b.p[1] > 1.9 ? 14 : 6);
    g.hit(me, b.p.slice(), v, [0, 0, 0], false);
  }
}
