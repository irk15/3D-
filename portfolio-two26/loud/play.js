// The first screen: four words that each behave like the thing they name, and can be grabbed.
import {GLYPHS, CAP} from './glyphs.js?v=81';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const hero = $('.hero'), play = $('.play');
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };

// one type size for all four, as large as their quarter of the screen allows
function fit() {
  const cell = $('.cell', play), rows = matchMedia('(min-width:1001px)').matches;
  const room = cell.clientHeight - (rows ? 78 : 40);
  play.style.setProperty('--size', `${Math.floor(Math.max(40, Math.min(cell.clientWidth / 3.42, room / (rows ? .98 : 1.15))))}px`);
}
new ResizeObserver(fit).observe(play);
document.fonts.ready.then(fit);

/* ---------- DESIGN: the real outlines of the headline font. Pull any anchor point. ---------- */
const design = (() => {
  const toy = $('.design .toy');
  const root = svg('svg', {'aria-hidden': 'true', overflow: 'visible'}, toy);
  let x = 0;
  const letters = [...'DESIGN'].map(c => {
    const [adv, src] = GLYPHS[c];
    // every coordinate pair becomes a point with a resting place, so it can spring home
    const point = (px, py) => ({x: px + x, y: CAP - py, hx: px + x, hy: CAP - py, vx: 0, vy: 0});
    const cmds = src.map(([op, ...n]) => ({op, pts: Array.from({length: n.length / 2}, (_, i) => point(n[i * 2], n[i * 2 + 1]))}));
    x += adv;
    return {cmds, el: svg('path', {class: 'glyph'}, root)};
  });
  const W = x;
  root.setAttribute('viewBox', `0 0 ${W} ${CAP}`);
  const box = svg('g', {class: 'box'}, root);
  svg('rect', {x: 0, y: -20, width: W, height: CAP + 40}, box);
  const marks = [0, W / 2, W].flatMap(mx => [-20, CAP / 2, CAP + 20].map(my => [mx, my])).filter(([mx, my]) => !(mx === W / 2 && my === CAP / 2))
    .map(([mx, my]) => ({mx, my, el: svg('rect', {class: 'knob'}, box)}));
  const bars = svg('path', {class: 'bars'}, root);
  const layer = svg('g', {}, root);
  const tip = svg('path', {class: 'arrow', d: 'M0 0L0 19L5 14L13 14Z'}, root);

  // anchors: where a segment ends, plus the curve handles that travel with it
  const anchors = [];
  letters.forEach((l, li) => {
    const found = new Map();
    l.cmds.forEach((c, i) => {
      if (c.op === 'Z') return;
      const end = c.pts.at(-1), key = `${end.hx},${end.hy}`;
      let a = found.get(key);
      if (!a) { a = {li, p: end, ends: [], handles: []}; found.set(key, a); anchors.push(a); }
      a.ends.push(end);
      if (c.pts.length > 1) a.handles.push(c.pts.at(-2));
      const next = l.cmds[i + 1];
      if (next && next.pts.length > 1) a.handles.push(next.pts[0]);
    });
  });
  anchors.forEach(a => a.el = svg('rect', {class: 'anchor'}, layer));
  const all = letters.flatMap(l => l.cmds.flatMap(c => c.pts));

  let unit = 4, near = null, held = null, hover = -1, quiet = 0, demo = null, dirty = true;
  const local = e => { const m = root.getScreenCTM(); unit = 1 / m.a; return {x: (e.clientX - m.e) / m.a, y: (e.clientY - m.f) / m.d}; };
  const nearest = (p, reach) => {
    let best = null, d = reach * unit;
    for (const a of anchors) { const k = Math.hypot(a.p.x - p.x, a.p.y - p.y); if (k < d) { d = k; best = a; } }
    return best;
  };
  const moving = a => [...new Set([...a.ends, ...a.handles])];
  const grab = (a, p) => ({a, from: p, pts: moving(a).map(q => ({q, x: q.x, y: q.y}))});
  const drag = (g, p) => g.pts.forEach(o => { o.q.x = o.x + p.x - g.from.x; o.q.y = o.y + p.y - g.from.y; o.q.vx = o.q.vy = 0; });
  const cell = toy.parentElement;
  cell.addEventListener('pointermove', e => {
    const p = local(e);
    quiet = performance.now() + 5000; demo = null;
    if (held) drag(held, p);
    else { near = nearest(p, 46); hover = near ? near.li : Math.max(-1, letters.findIndex(l => p.x >= l.cmds[0].pts[0].hx - 120 && p.x <= l.cmds[0].pts[0].hx + 700 && p.y > -80 && p.y < CAP + 80)); }
    dirty = true;
  });
  cell.addEventListener('pointerleave', () => { if (!held) { near = null; hover = -1; dirty = true; } });
  cell.addEventListener('pointerdown', e => {
    if (e.target.closest('a')) return;
    const p = local(e), a = nearest(p, 60);
    if (!a) return;
    held = grab(a, p); near = a; hover = a.li; demo = null;
    if (e.pointerType !== 'touch') { cell.setPointerCapture(e.pointerId); e.preventDefault(); }
    else moving(a).forEach(q => { q.vx += 6000; q.vy -= 9000; });   // a tap flicks the point
    dirty = true;
  });
  const drop = () => { held = null; dirty = true; };
  cell.addEventListener('pointerup', drop); cell.addEventListener('pointercancel', drop);

  function draw() {
    letters.forEach(l => l.el.setAttribute('d', l.cmds.map(c => c.op + c.pts.map(p => `${p.x.toFixed(0)} ${p.y.toFixed(0)}`).join(' ')).join('')));
    const s = 7 * unit, show = held ? held.a.li : demo ? demo.g.a.li : hover;
    marks.forEach(m => { m.el.setAttribute('x', m.mx - s / 2); m.el.setAttribute('y', m.my - s / 2); m.el.setAttribute('width', s); m.el.setAttribute('height', s); });
    const active = held?.a || demo?.g.a || near;
    anchors.forEach(a => {
      const on = a.li === show, k = (a === active ? 12 : 7) * unit;
      a.el.style.display = on ? '' : 'none';
      if (!on) return;
      a.el.setAttribute('x', a.p.x - k / 2); a.el.setAttribute('y', a.p.y - k / 2); a.el.setAttribute('width', k); a.el.setAttribute('height', k);
      a.el.classList.toggle('on', a === active);
    });
    bars.setAttribute('d', active ? active.handles.map(h => `M${active.p.x} ${active.p.y}L${h.x} ${h.y}`).join('') : '');
    tip.style.display = demo ? '' : 'none';
    if (demo) tip.setAttribute('transform', `translate(${demo.at.x} ${demo.at.y}) scale(${unit * 1.2})`);
  }

  let turn = 0;
  return function step(dt, now) {
    const m = root.getScreenCTM();
    if (m?.a) unit = 1 / m.a;
    // left alone, a cursor shows what to do
    if (!calm && !held && !demo && now > quiet) {
      const want = [[2, .62, .12, 260, -230], [5, .9, .1, 220, -250], [0, .8, .85, 260, 190], [4, .85, .5, 300, 60]][turn++ % 4];
      const mine = anchors.filter(a => a.li === want[0]);
      const left = Math.min(...mine.map(a => a.p.hx)), right = Math.max(...mine.map(a => a.p.hx));
      const gx = left + (right - left) * want[1], gy = CAP * want[2];
      const a = mine.reduce((b, c) => Math.hypot(c.p.hx - gx, c.p.hy - gy) < Math.hypot(b.p.hx - gx, b.p.hy - gy) ? c : b);
      demo = {t: 0, g: grab(a, {x: a.p.x, y: a.p.y}), dx: want[3], dy: want[4], at: {x: a.p.x, y: a.p.y}};
      quiet = now + 6500;
    }
    if (demo) {
      demo.t += dt;
      const k = demo.t < .5 ? 0 : demo.t < 1.5 ? (1 - Math.cos((demo.t - .5) * Math.PI)) / 2 : 1;
      const lead = Math.min(demo.t / .5, 1);
      demo.at = {x: demo.g.from.x + demo.dx * k + (1 - lead) * 300, y: demo.g.from.y + demo.dy * k + (1 - lead) * 300};
      if (demo.t >= .5 && demo.t < 2) drag(demo.g, demo.at);
      if (demo.t > 2.3) demo = null;
      dirty = true;
    }
    const gripped = held ? held.pts : demo && demo.t < 2 && demo.t >= .5 ? demo.g.pts : [];
    const busy = new Set(gripped.map(o => o.q));
    for (const p of all) {
      if (busy.has(p)) continue;
      const ox = p.x - p.hx, oy = p.y - p.hy;
      if (!ox && !oy && !p.vx && !p.vy) continue;
      p.vx += (-170 * ox - 9 * p.vx) * dt; p.vy += (-170 * oy - 9 * p.vy) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy) < .6 && Math.abs(p.vx) + Math.abs(p.vy) < 8) { p.x = p.hx; p.y = p.hy; p.vx = p.vy = 0; }
      dirty = true;
    }
    if (dirty) { draw(); dirty = false; }
  };
})();

/* ---------- CODE: it types itself, you can retype it, and the CSS under it is live. ---------- */
const code = (() => {
  const toy = $('.code .toy'), out = $('b', toy), input = $('input', toy), css = $('.code .css');
  const props = [
    {name: 'letter-spacing', v: 0, min: -.08, max: .12, step: .002, unit: 'em', digits: 2},
    {name: 'skew', v: 0, min: -24, max: 24, step: .25, unit: 'deg', digits: 0},
    {name: 'outline', v: 0, min: 0, max: 5, step: .04, unit: 'px', digits: 1}
  ];
  css.innerHTML = props.map((p, i) => `<span>${p.name}: <button type="button" data-i="${i}" aria-label="${p.name}, drag or use arrow keys"></button>;</span>`).join('');
  const dials = $$('button', css);
  const apply = () => {
    props.forEach((p, i) => dials[i].textContent = `${p.v.toFixed(p.digits)}${p.unit}`);
    const [space, skew, line] = props.map(p => p.v);
    out.style.letterSpacing = `${space}em`;
    toy.style.setProperty('--skew', `${-skew}deg`);
    out.style.webkitTextStroke = line > .15 ? `${line}px var(--bone)` : '';
    out.style.color = line > .15 ? 'transparent' : '';
    shrink();
  };
  const shrink = () => {
    const el = out.parentElement;
    el.style.scale = '';
    const k = (toy.clientWidth - 6) / el.offsetWidth;
    if (k < 1) el.style.scale = k;
  };
  const set = (i, v) => { const p = props[i]; p.v = clamp(v, p.min, p.max); apply(); };
  let scrub = null, used = 0;
  dials.forEach((d, i) => {
    d.addEventListener('pointerdown', e => { scrub = {i, x: e.clientX, v: props[i].v}; d.setPointerCapture(e.pointerId); used = performance.now(); });
    d.addEventListener('pointermove', e => { if (scrub?.i === i) { set(i, scrub.v + (e.clientX - scrub.x) * props[i].step); used = performance.now(); } });
    d.addEventListener('pointerup', () => scrub = null); d.addEventListener('pointercancel', () => scrub = null);
    d.addEventListener('keydown', e => {
      const dir = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[e.key];
      if (dir) { e.preventDefault(); set(i, props[i].v + dir * props[i].step * 8); used = performance.now(); }
    });
  });
  let text = calm ? 'Code' : '', goal = 'Code', wait = .5, mine = false, rest = 7;
  const show = () => { out.textContent = text; shrink(); };
  input.addEventListener('input', () => { text = input.value; mine = true; used = performance.now(); show(); });
  input.addEventListener('focus', () => { mine = true; input.value = ''; text = ''; show(); toy.classList.add('writing'); });
  input.addEventListener('blur', () => { toy.classList.remove('writing'); if (!input.value) { mine = false; goal = 'Code'; } used = performance.now(); });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') input.blur(); });
  apply(); show();
  return function step(dt, now) {
    if (mine && document.activeElement !== input && now - used > 9000) { mine = false; input.value = ''; goal = 'Code'; }
    if (mine || calm) return;
    wait -= dt;
    if (wait > 0) return;
    if (!goal.startsWith(text)) { text = text.slice(0, -1); wait = .07; show(); }
    else if (text.length < goal.length) { text = goal.slice(0, text.length + 1); wait = .14 + Math.random() * .1; show(); }
    else { wait = rest; goal = goal === 'Code' ? '<Code/>' : 'Code'; rest = goal === 'Code' ? 7 : 2.4; }
  };
})();

/* ---------- ANIMATE: every letter is on a spring. Squash, stretch, onion skin. ---------- */
const animate = (() => {
  const toy = $('.animate .toy');
  const letters = [...'Animate'].map(c => {
    const el = document.createElement('span');
    el.className = 'l'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<b class="ghost">${c}</b><b class="ghost">${c}</b><b class="ghost">${c}</b><b class="real">${c}</b>`;
    toy.append(el);
    return {el, parts: [...el.children], x: 0, y: 0, vx: 0, vy: 0, trail: [], held: false, still: false};
  });
  let held = null, next = 1.4, quiet = 0;
  const queue = [];
  // hops are sized to the type, so small screens get small jumps
  const hop = (l, power) => { l.vy -= power * Math.min(1, toy.clientHeight / 175); l.still = false; };
  letters.forEach(l => {
    l.el.addEventListener('pointerdown', e => {
      held = {l, x: e.clientX - l.x, y: e.clientY - l.y, last: [e.clientX, e.clientY], at: performance.now()};
      l.held = true; l.still = false; l.vx = l.vy = 0; quiet = performance.now() + 5000;
      if (e.pointerType !== 'touch') e.preventDefault(); else hop(l, 900);
    });
    l.el.addEventListener('pointerenter', e => { if (!held && e.pointerType !== 'touch') { hop(l, 520); quiet = performance.now() + 3000; } });
  });
  addEventListener('pointermove', e => {
    if (!held) return;
    const {l} = held, now = performance.now(), gap = Math.max(8, now - held.at) / 1000;
    l.x = e.clientX - held.x; l.y = e.clientY - held.y;
    l.vx = clamp((e.clientX - held.last[0]) / gap, -2600, 2600); l.vy = clamp((e.clientY - held.last[1]) / gap, -2600, 2600);
    held.last = [e.clientX, e.clientY]; held.at = now; quiet = now + 5000;
    // neighbours lean after it
    const i = letters.indexOf(l);
    [-2, -1, 1, 2].forEach(d => { const o = letters[i + d]; if (o) { o.vy += (l.y * (Math.abs(d) === 1 ? .3 : .12) - o.y) * .9; o.still = false; } });
  });
  const release = () => { if (held) { held.l.held = false; held = null; } };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);

  return function step(dt, now) {
    if (!calm && now > quiet) {
      next -= dt;
      if (next <= 0) { next = 3.4; letters.forEach((l, i) => queue.push({l, at: now + i * 75})); }
    }
    for (let i = queue.length - 1; i >= 0; i--) if (now >= queue[i].at) { hop(queue[i].l, 760); queue.splice(i, 1); }
    for (const l of letters) {
      if (l.still) continue;
      if (!l.held) {
        l.vx += (-190 * l.x - 11 * l.vx) * dt; l.vy += (-190 * l.y - 11 * l.vy) * dt;
        l.x += l.vx * dt; l.y += l.vy * dt;
      }
      const stretch = clamp(Math.abs(l.vy) / 4200, 0, .32), squash = l.y > 0 ? clamp(l.y / 120, 0, .22) : 0;
      const sy = 1 + stretch - squash, lean = clamp(l.vx / 60 + l.x / 14, -28, 28);
      const place = (x, y) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${lean.toFixed(1)}deg) scale(${(1 / sy).toFixed(3)},${sy.toFixed(3)})`;
      l.trail.unshift([l.x, l.y]); l.trail.length = Math.min(l.trail.length, 13);
      const far = Math.hypot(l.x, l.y) + Math.hypot(l.vx, l.vy) / 20;
      l.parts[3].style.transform = place(l.x, l.y);
      for (let g = 0; g < 3; g++) {
        const [gx, gy] = l.trail[Math.min(l.trail.length - 1, (3 - g) * 4)];
        l.parts[g].style.transform = place(gx, gy);
        l.parts[g].style.opacity = clamp((Math.hypot(gx - l.x, gy - l.y) - 4) / 30, 0, 1) * (.3 + g * .22);
      }
      if (!l.held && far < .4) {
        l.x = l.y = l.vx = l.vy = 0; l.trail.length = 0; l.still = true;
        l.parts.forEach((p, i) => { p.style.transform = ''; if (i < 3) p.style.opacity = 0; });
      }
    }
  };
})();

/* ---------- BUILD 3D: a solid you can spin. ---------- */
const solid = (() => {
  const toy = $('.solid .toy'), cell = toy.parentElement;
  const DEPTH = 22;
  const body = document.createElement('div');
  body.className = 'body'; body.setAttribute('aria-hidden', 'true');
  body.innerHTML = Array.from({length: DEPTH}, (_, i) => `<span style="--z:${DEPTH - 1 - i}" class="${i === 0 ? 'back' : i === DEPTH - 1 ? 'front' : ''}">Build 3D</span>`).join('');
  toy.append(body);
  let rx = 6, ry = calm ? -20 : -45, vx = 0, vy = 0, held = null, quiet = 0, t = 0;
  cell.addEventListener('pointerdown', e => {
    if (e.target.closest('a')) return;
    held = [e.clientX, e.clientY]; vx = vy = 0; quiet = performance.now() + 4000;
    if (e.pointerType !== 'touch') { cell.setPointerCapture(e.pointerId); e.preventDefault(); }
  });
  cell.addEventListener('pointermove', e => {
    if (!held) return;
    const dx = e.clientX - held[0], dy = e.clientY - held[1];
    held = [e.clientX, e.clientY];
    ry += dx * .5; rx = clamp(rx - dy * .35, -55, 55); vy = dx * 22; vx = -dy * 12;
    quiet = performance.now() + 4000;
  });
  const release = () => held = null;
  cell.addEventListener('pointerup', release); cell.addEventListener('pointercancel', release);
  return function step(dt, now) {
    t += dt;
    if (!held) {
      ry += vy * dt; rx += vx * dt; vy *= Math.exp(-2.2 * dt); vx *= Math.exp(-2.2 * dt);
      if (now > quiet && !calm) {
        // settle back to a slow turn, by the shortest way round
        const want = Math.sin(t * .75) * 22;
        const off = ((want - ry) % 360 + 540) % 360 - 180;
        ry += off * Math.min(1, dt * 2); rx += (6 + Math.sin(t * .5) * 4 - rx) * Math.min(1, dt * 2);
      }
    }
    body.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
  };
})();

let then = performance.now();
requestAnimationFrame(function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - then) / 1000, .033); then = now;
  if (!play.offsetParent || scrollY > hero.offsetHeight || document.querySelector('dialog[open]')) return;
  design(dt, now); code(dt, now); animate(dt, now); solid(dt, now);
});
