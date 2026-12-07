// Capabilities hand. Each card lives on springs: it is dealt in from a stack, leans toward the
// pointer like a magnet, tilts under it, wobbles with scroll speed, and can be grabbed and thrown.
// On phones the hand becomes a plain, still swipe row.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wide = matchMedia('(min-width:1001px)');
const deck = $('.deck');
const cards = $$('.sk', deck);
cards.forEach((el, i) => { el.style.setProperty('--n', i); $$('.tags li', el).forEach((li, k) => li.style.setProperty('--k', k)); });

const S = cards.map((el, i) => ({
  el, i, x: 0, y: 0, r: 0, s: 1, rx: 0, ry: 0,
  vx: 0, vy: 0, vr: 0, vs: 0, vrx: 0, vry: 0,
  rest: {x: 0, y: 0, r: 0}, ox: 0, oy: 0, w: 1, h: 1, live: false
}));

// --- where each card rests: rows read from the grid, each row fanned like a hand -----------------
function measure() {
  const rows = new Map();
  S.forEach(c => {
    c.ox = c.el.offsetLeft + c.el.offsetWidth / 2;
    c.oy = c.el.offsetTop + c.el.offsetHeight / 2;
    c.w = c.el.offsetWidth; c.h = c.el.offsetHeight;
    const k = Math.round(c.el.offsetTop / 10);
    if (!rows.has(k)) rows.set(k, []);
    rows.get(k).push(c);
  });
  [...rows.values()].forEach(row => row.forEach((c, j) => {
    const half = (row.length - 1) / 2, p = half ? (j - half) / half : 0;
    c.rest.r = p * 4;     // outer cards tip outward
    c.rest.y = p * p * 22;  // and drop, so the row reads as a held hand
    c.rest.x = 0;
  }));
}

// --- desktop: springs ---------------------------------------------------------------------------
let mx = -9999, my = -9999, inside = false, hovered = null, held = null, grab = null;
let running = false, visible = false, dealt = false, lastY = scrollY, t0 = performance.now();

function deal() {
  if (dealt) return;
  dealt = true;
  deck.classList.add('dealt');
  const mid = deck.offsetWidth / 2;
  S.forEach(c => {
    // start stacked in the middle, tipped and small, then fly out one after another
    c.x = (mid - c.ox) * .92; c.y = 180; c.r = (c.i % 2 ? 1 : -1) * (8 + c.i * 2); c.s = .72;
    setTimeout(() => {
      c.live = true;
      c.vy -= 900; c.vr += (c.i % 2 ? -1 : 1) * 160; // a flick as it leaves the stack
    }, 120 + c.i * 70);
  });
}

function spring(c, key, vkey, target, k, d, dt) {
  const a = (target - c[key]) * k - c[vkey] * d;
  c[vkey] += a * dt;
  c[key] += c[vkey] * dt;
}

function frame(now) {
  if (!running) return;
  const dt = Math.min(.034, (now - t0) / 1000); t0 = now;
  const box = deck.getBoundingClientRect();
  const speed = Math.max(-70, Math.min(70, scrollY - lastY)); lastY = scrollY;
  const hoverC = hovered && !held ? hovered : null;

  S.forEach(c => {
    const cx = box.left + c.ox + c.x, cy = box.top + c.oy + c.y;
    let tx = c.rest.x, ty = c.rest.y, tr = c.rest.r, ts = 1, trx = 0, try_ = 0;

    if (!c.live) { tx = c.x; ty = c.y; tr = c.r; ts = c.s; }
    else if (c === held) {
      tx = mx - box.left - c.ox - grab.x;
      ty = my - box.top - c.oy - grab.y;
      tr = Math.max(-28, Math.min(28, c.vx * .03)); // swings with the throw
      ts = 1.08;
    } else {
      // idle breathing, so the hand never looks frozen
      ty += Math.sin(now / 900 + c.i * 1.3) * 3;
      tr += Math.sin(now / 1300 + c.i) * .4;
      if (inside) {
        const dx = mx - (box.left + c.ox + c.rest.x), dy = my - (box.top + c.oy + c.rest.y);
        const d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 460) ** 2;
        // the magnet: every nearby card leans toward the pointer
        tx += dx * .16 * f; ty += dy * .12 * f;
        if (c === hoverC) {
          ty -= 26; ts = 1.06; tr = c.rest.r * .1;
          trx = Math.max(-1, Math.min(1, -dy / (c.h / 2))) * 9;
          try_ = Math.max(-1, Math.min(1, dx / (c.w / 2))) * 11;
          c.el.style.setProperty('--gx', `${50 + dx / c.w * 100}%`);
          c.el.style.setProperty('--gy', `${50 + dy / c.h * 100}%`);
        } else if (hoverC) {
          // neighbours make room for the lifted card
          const away = c.ox - hoverC.ox, row = Math.abs(c.oy - hoverC.oy) < 20;
          if (row) { tx += Math.sign(away) * 22 * Math.max(0, 1 - Math.abs(away) / (c.w * 2.4)); tr += Math.sign(away) * 2.2; }
          ts = .985;
        }
      }
    }

    if (c.live && c !== held) c.vy += speed * (1 + .5 * Math.sin(c.i * 1.7)); // jelly when the page scrolls fast

    const k = c === held ? 900 : 190, d = c === held ? 48 : 11.5; // low damping = the bounce
    spring(c, 'x', 'vx', tx, k, d, dt);
    spring(c, 'y', 'vy', ty, k, d, dt);
    spring(c, 'r', 'vr', tr, 160, 10, dt);
    spring(c, 's', 'vs', ts, 260, 13, dt);
    spring(c, 'rx', 'vrx', trx, 170, 14, dt);
    spring(c, 'ry', 'vry', try_, 170, 14, dt);

    c.el.style.transform = `perspective(1000px) translate3d(${c.x.toFixed(2)}px,${c.y.toFixed(2)}px,0) rotate(${c.r.toFixed(2)}deg) rotateX(${c.rx.toFixed(2)}deg) rotateY(${c.ry.toFixed(2)}deg) scale(${c.s.toFixed(4)})`;
  });
  requestAnimationFrame(frame);
}

function start() { if (running) return; running = true; t0 = performance.now(); lastY = scrollY; requestAnimationFrame(frame); }
function stop() { running = false; }

function desktopOn() {
  deck.classList.add('springs');
  measure();
  S.forEach(c => { c.x = c.rest.x; c.y = c.rest.y; c.r = c.rest.r; });
  if (visible) start();
}
function desktopOff() {
  stop(); deck.classList.remove('springs');
  S.forEach(c => { c.el.style.transform = ''; c.el.classList.remove('lift', 'held'); });
}

addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' && !held) return;
  mx = e.clientX; my = e.clientY;
  const r = deck.getBoundingClientRect();
  inside = mx > r.left - 140 && mx < r.right + 140 && my > r.top - 140 && my < r.bottom + 140;
}, {passive: true});
document.addEventListener('pointerleave', () => { inside = false; });

cards.forEach((el, i) => {
  const c = S[i];
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'touch' || !wide.matches) return; hovered = c; el.classList.add('lift'); });
  el.addEventListener('pointerleave', () => { if (hovered === c) hovered = null; if (held !== c) el.classList.remove('lift'); });
  el.addEventListener('pointerdown', e => {
    if (!wide.matches || calm || !c.live || e.button !== 0) return;
    const box = deck.getBoundingClientRect();
    held = c; grab = {x: e.clientX - box.left - c.ox - c.x, y: e.clientY - box.top - c.oy - c.y};
    mx = e.clientX; my = e.clientY; inside = true;
    el.classList.add('held', 'lift');
    el.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  const drop = () => {
    if (held !== c) return;
    held = null; el.classList.remove('held');
    if (hovered !== c) el.classList.remove('lift');
    c.vr += c.vx * .05; // let go with a spin, then it springs home
  };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  el.addEventListener('lostpointercapture', drop);
});

const watch = new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (!wide.matches || calm) return;
  if (visible) { start(); if (e.intersectionRatio > .12) deal(); } else stop();
}, {threshold: [0, .12, .3]});
watch.observe(deck);

// --- phones: a swipe row with a light magnet. The card nearest the middle is drawn in and lit, its
// neighbours sit back a touch. Sideways only, so the page still scrolls cleanly over the cards.
let ticking = false;
function magnet() {
  ticking = false;
  if (wide.matches) return;
  const mid = deck.scrollLeft + deck.clientWidth / 2;
  cards.forEach(el => {
    const p = Math.max(-1, Math.min(1, (el.offsetLeft + el.offsetWidth / 2 - mid) / el.offsetWidth));
    el.style.setProperty('--pull', calm ? '0px' : `${(-p * 9).toFixed(1)}px`);
    el.style.setProperty('--size', calm ? 1 : (1 - Math.abs(p) * .05).toFixed(3));
    el.classList.toggle('near', Math.abs(p) < .25);
  });
}
deck.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(magnet); } }, {passive: true});

// --- mode switching ------------------------------------------------------------------------------
function mode() {
  if (wide.matches && !calm) desktopOn();
  else { desktopOff(); magnet(); }
}
wide.addEventListener('change', mode);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (wide.matches && !calm) { const was = S.map(c => [c.x - c.rest.x, c.y - c.rest.y]); measure(); S.forEach((c, i) => { c.x = c.rest.x + was[i][0]; c.y = c.rest.y + was[i][1]; }); } }, 120); });
document.fonts.ready.then(() => { if (wide.matches && !calm) measure(); magnet(); });
mode();
