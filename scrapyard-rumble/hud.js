// Scrapyard Rumble - HUD (DOM overlay + minimap)
import { ARENA, MAX_HP, KILL_LIMIT, NAMES, COLORS } from './sim.js';
const $ = (id) => document.getElementById(id);
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export class Hud {
  constructor(sim, gfx) {
    this.sim = sim; this.gfx = gfx; this.feedEl = $('feed'); this.board = $('board'); this.msgEl = $('msg'); this.plates = []; this.mapT = 0; this.msgT = 0; this.tmp = { x: 0, y: 0, z: 0 }; this.lastMsg = '';
    const pl = $('plates'); for (const c of sim.cars) { const d = document.createElement('div'); d.className = 'plate'; d.innerHTML = `<span class="pn"></span><i><b></b></i>`; d.style.color = hex(c.color); pl.appendChild(d); this.plates.push({ d, n: d.firstChild, b: d.querySelector('b'), shown: false }); }
    this.reticle = $('reticle'); this.map = $('map'); this.mctx = this.map.getContext('2d'); this.buildMap();
    this.el = { hp: $('hpbar'), hpn: $('hpnum'), boost: $('boostbar'), heat: $('heatbar'), spd: $('spd'), timer: $('timer'), kills: $('mykills'), flash: $('flash'), over: $('over'), overT: $('overTitle'), overL: $('overList'), overN: $('overNext'), speedlines: $('speedlines') };
  }
  buildMap() {
    const S = 2.3, N = Math.ceil((ARENA * 2 + 16) * S), c = this.off = document.createElement('canvas'); c.width = c.height = N; this.S = S; const g = c.getContext('2d'); g.fillStyle = 'rgba(26,28,30,0.86)'; g.fillRect(0, 0, N, N);
    const X = (x) => (x + ARENA + 8) * S, Z = (z) => (z + ARENA + 8) * S; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.strokeRect(X(-ARENA), Z(-ARENA), ARENA * 2 * S, ARENA * 2 * S);
    for (const o of this.sim.layout) { if (o.kind === 'wall') continue; g.save(); g.translate(X(o.x), Z(o.z)); g.rotate(-o.ry); g.fillStyle = o.kind === 'platform' ? 'rgba(130,130,135,0.55)' : o.kind === 'ramp' || o.kind === 'kicker' ? 'rgba(224,170,40,0.7)' : o.kind === 'container' ? 'rgba(180,90,60,0.8)' : 'rgba(150,150,155,0.75)'; const hz = o.kind === 'ramp' || o.kind === 'kicker' ? o.hz * Math.cos(o.rx) : o.hz; g.fillRect(-o.hx * S, -hz * S, o.hx * 2 * S, hz * 2 * S); g.restore(); }
  }
  feed(txt, color) { const d = document.createElement('div'); d.innerHTML = txt; if (color) d.style.borderColor = color; this.feedEl.prepend(d); while (this.feedEl.children.length > 5) this.feedEl.lastChild.remove(); setTimeout(() => d.classList.add('gone'), 5200); setTimeout(() => d.remove(), 5800); }
  msg(text, cls = '', ms = 1800) { this.msgEl.className = cls; this.msgEl.textContent = text; this.msgEl.style.opacity = 1; this.msgT = ms / 1000; this.lastMsg = text; }
  event(e, me) {
    const nm = (i) => (i < 0 ? 'the arena' : `<b style="color:${hex(COLORS[i])}">${i === me ? 'YOU' : NAMES[i]}</b>`);
    if (e.t === 'kill') { this.feed(e.killer < 0 ? `${nm(e.victim)} crashed out` : `${nm(e.killer)} <span>wrecked</span> ${nm(e.victim)}`); if (e.killer === me) this.msg('WRECKED ' + NAMES[e.victim].toUpperCase(), 'good', 1600); if (e.victim === me) this.msg(e.killer >= 0 ? 'WRECKED BY ' + NAMES[e.killer].toUpperCase() : 'YOU CRASHED OUT', 'bad', 2600); }
    else if (e.t === 'hit' && e.car === me) { this.el.flash.style.opacity = Math.min(0.8, 0.25 + e.dmg * 0.02); }
    else if (e.t === 'pickup' && e.car === me) this.msg('+ REPAIR', 'good', 900);
    else if (e.t === 'overheat' && e.car === me) this.msg('GUNS OVERHEATED', 'warn', 1000);
    else if (e.t === 'restart') { this.el.over.classList.remove('show'); this.msg('NEW MATCH — FIRST TO ' + KILL_LIMIT, '', 2200); }
  }
  update(dt, me) {
    const sim = this.sim, car = sim.cars[me], el = this.el;
    this.msgT -= dt; if (this.msgT <= 0 && !car.alive) { this.msgEl.className = 'bad'; this.msgEl.textContent = 'RESPAWN IN ' + Math.max(1, Math.ceil(car.respawnT)); this.msgEl.style.opacity = 1; } else if (this.msgT <= 0) this.msgEl.style.opacity = 0;
    el.flash.style.opacity = Math.max(0, parseFloat(el.flash.style.opacity || 0) - dt * 1.6);
    const hpf = Math.max(0, car.hp) / MAX_HP; el.hp.style.width = hpf * 100 + '%'; el.hp.style.background = hpf > 0.5 ? '#46d37b' : hpf > 0.25 ? '#f2b53a' : '#f0453a'; el.hpn.textContent = Math.ceil(Math.max(0, car.hp));
    el.boost.style.width = car.boost * 100 + '%'; el.heat.style.width = car.heat * 100 + '%'; el.heat.style.background = car.locked ? '#f0453a' : '#ffb347'; el.spd.textContent = Math.round(car.alive ? car.speed * 3.6 : 0);
    el.speedlines.style.opacity = car.alive && car.boosting ? 0.9 : Math.max(0, (car.speed - 22) / 40);
    const t = sim.match.t | 0; el.timer.textContent = `${(t / 60) | 0}:${String(t % 60).padStart(2, '0')}`; el.kills.textContent = car.kills;
    const rank = [...sim.cars].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    this.boardT = (this.boardT || 0) - dt; if (this.boardT <= 0) { this.boardT = 0.25; this.board.innerHTML = rank.map((c, i) => `<div class="${c.id === me ? 'me' : ''}${c.alive ? '' : ' dead'}"><u style="background:${hex(c.color)}"></u><span>${c.id === me ? 'YOU' : c.name}</span><em>${c.kills}</em></div>`).join(''); }
    // nameplates
    const cam = this.gfx.camera.position;
    for (const c of sim.cars) { const pl = this.plates[c.id]; if (c.id === me || !c.alive) { if (pl.shown) { pl.d.style.display = 'none'; pl.shown = false; } continue; } const v = this.gfx.carViews[c.id], d = Math.hypot(v.pos.x - cam.x, v.pos.z - cam.z); const p = this.gfx.project(v.pos.x, v.pos.y + 1.9, v.pos.z, this.tmp);
      if (d > 85 || p.z > 1 || p.x < -40 || p.x > this.gfx.w + 40 || p.y < -20 || p.y > this.gfx.h + 20) { if (pl.shown) { pl.d.style.display = 'none'; pl.shown = false; } continue; }
      if (!pl.shown) { pl.d.style.display = 'block'; pl.shown = true; pl.n.textContent = c.name; } pl.d.style.transform = `translate(${p.x | 0}px,${p.y | 0}px) translate(-50%,-100%) scale(${Math.max(0.6, Math.min(1, 40 / d + 0.35))})`; pl.b.style.width = Math.max(0, c.hp) + '%'; }
    // reticle
    if (car.alive) { const v = this.gfx.carViews[me], q = v.quat, f = { x: 2 * (q.x * q.z + q.w * q.y), y: 2 * (q.y * q.z - q.w * q.x), z: 1 - 2 * (q.x * q.x + q.y * q.y) }; const p = this.gfx.project(v.pos.x + f.x * 45, v.pos.y + 0.4 + f.y * 45, v.pos.z + f.z * 45, this.tmp); this.reticle.style.display = p.z < 1 ? 'block' : 'none'; this.reticle.style.transform = `translate(${p.x | 0}px,${p.y | 0}px)`; this.reticle.classList.toggle('hot', car.locked); } else this.reticle.style.display = 'none';
    this.mapT -= dt; if (this.mapT <= 0) { this.mapT = 1 / 20; this.drawMap(car, me); }
    // match over
    const m = sim.match; if (m.state === 'over') { if (!el.over.classList.contains('show')) { el.over.classList.add('show'); const w = sim.cars[m.winner]; el.overT.textContent = m.winner === me ? 'VICTORY' : (w ? w.name.toUpperCase() + ' WINS' : 'MATCH OVER'); el.overT.className = m.winner === me ? 'win' : ''; el.overL.innerHTML = rank.map((c, i) => `<div class="${c.id === me ? 'me' : ''}"><b>${i + 1}</b><u style="background:${hex(c.color)}"></u><span>${c.id === me ? 'YOU' : c.name}</span><em>${c.kills}</em><small>${c.deaths} deaths</small></div>`).join(''); } el.overN.textContent = 'Next match in ' + Math.max(0, Math.ceil(9 - m.overT)); }
  }
  drawMap(car, me) {
    const g = this.mctx, W = this.map.width, S = this.S, sim = this.sim; g.clearRect(0, 0, W, W); g.save(); g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 6.2832); g.clip(); g.fillStyle = 'rgba(14,15,17,0.7)'; g.fillRect(0, 0, W, W);
    const p = car.body.translation(), q = car.body.rotation(), fx = 2 * (q.x * q.z + q.w * q.y), fz = 1 - 2 * (q.x * q.x + q.y * q.y), th = Math.atan2(fx, fz), sc = 0.5; const px = (p.x + ARENA + 8) * S, pz = (p.z + ARENA + 8) * S;
    g.translate(W / 2, W / 2); g.rotate(th + Math.PI); g.scale(sc, sc); g.translate(-px, -pz); g.drawImage(this.off, 0, 0);
    for (const c of sim.cars) { if (!c.alive) continue; const b = c.body.translation(); g.fillStyle = hex(c.color); g.beginPath(); g.arc((b.x + ARENA + 8) * S, (b.z + ARENA + 8) * S, (c.id === me ? 6 : 5) / sc * 0.8, 0, 6.2832); g.fill(); if (c.id === me) { g.strokeStyle = '#fff'; g.lineWidth = 2 / sc; g.stroke(); } }
    for (const pk of sim.pickups) { if (pk.cd > 0) continue; g.fillStyle = '#3dffa0'; g.fillRect((pk.x + ARENA + 8) * S - 3 / sc * 1.2, (pk.z + ARENA + 8) * S - 3 / sc * 1.2, 6 / sc * 1.2, 6 / sc * 1.2); }
    g.restore();
  }
}
