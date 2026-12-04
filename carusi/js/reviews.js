/* Carusi — review cards: a table of cards you can toss around and flip (desktop),
   or a swipeable stack (phones). */
(() => {
  const root = document.querySelector('[data-reviews]'); if (!root) return;
  const board = root.querySelector('.board');
  const cards = [...board.querySelectorAll('.rc')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const narrow = matchMedia('(max-width: 760px)');
  const S = cards.map(() => ({ x: 0, y: 0, r: 0, vx: 0, vy: 0, tr: 0 }));
  let z = 200, mode = '', order = cards.map((_, i) => i);

  const rand = (a, b) => a + Math.random() * (b - a);
  const apply = (c, s) => { c.style.transform = `translate(${s.x}px,${s.y}px) rotate(${s.r}deg)`; };

  /* ---------- table mode ---------- */
  function scatter(animate = true) {
    const W = board.clientWidth, H = board.clientHeight, cw = cards[0].offsetWidth, ch = cards[0].offsetHeight;
    const cols = Math.max(2, Math.min(4, Math.floor(W / (cw * .95)))), rows = Math.ceil(cards.length / cols);
    const idx = cards.map((_, i) => i).sort(() => Math.random() - .5);
    idx.forEach((ci, k) => {
      const col = k % cols, row = Math.floor(k / cols);
      const s = S[ci];
      s.x = (W - cw) * (cols > 1 ? col / (cols - 1) : .5) + rand(-30, 30);
      s.y = (H - ch) * (rows > 1 ? row / (rows - 1) : .5) + rand(-24, 24);
      s.x = Math.max(0, Math.min(W - cw, s.x)); s.y = Math.max(0, Math.min(H - ch, s.y));
      s.r = s.tr = rand(-9, 9); s.vx = s.vy = 0;
      const c = cards[ci];
      c.style.transition = animate && !reduce ? `transform .9s cubic-bezier(.16,1,.3,1) ${k * 45}ms` : 'none';
      c.style.zIndex = ++z;
      apply(c, s);
    });
  }
  function tidy() {
    const W = board.clientWidth, cw = cards[0].offsetWidth, ch = cards[0].offsetHeight, gap = 18;
    const cols = Math.max(1, Math.floor((W + gap) / (cw + gap)));
    const off = (W - (cols * cw + (cols - 1) * gap)) / 2;
    cards.forEach((c, i) => {
      const s = S[i];
      s.x = off + (i % cols) * (cw + gap); s.y = Math.floor(i / cols) * (ch + gap); s.r = s.tr = 0; s.vx = s.vy = 0;
      c.style.transition = reduce ? 'none' : `transform .8s cubic-bezier(.16,1,.3,1) ${i * 40}ms`;
      apply(c, s);
    });
    board.style.height = (Math.ceil(cards.length / cols) * (ch + gap)) + 'px';
  }

  // drag with momentum
  let drag = null, raf = 0;
  // Always act on the card that is visually on top. 3D-transformed cards can
  // otherwise receive taps meant for the card above them (notably on iOS Safari).
  function topCardAt(x, y) {
    if (mode === 'stack') {
      const top = cards[order[0]], r = top.getBoundingClientRect();
      return (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) ? top : null;
    }
    const hit = (document.elementsFromPoint ? document.elementsFromPoint(x, y) : [document.elementFromPoint(x, y)])
      .map(el => el && el.closest && el.closest('.rc')).filter(Boolean);
    if (!hit.length) return null;
    return hit.reduce((a, b) => (+b.style.zIndex || 0) > (+a.style.zIndex || 0) ? b : a);
  }
  function onDown(e) {
    if (e.target.closest('button')) return;
    const c = topCardAt(e.clientX, e.clientY); if (!c) return;
    const i = cards.indexOf(c), s = S[i];
    c.style.transition = 'none'; if (mode === 'table') c.style.zIndex = ++z;
    drag = { c, i, sx: e.clientX, sy: e.clientY, ox: s.x, oy: s.y, lx: e.clientX, ly: e.clientY, t: performance.now(), moved: false };
    c.setPointerCapture(e.pointerId); c.classList.add('held');
  }
  function onMove(e) {
    if (!drag) return;
    const s = S[drag.i], now = performance.now(), dt = Math.max(8, now - drag.t);
    s.vx = (e.clientX - drag.lx) / dt * 16; s.vy = (e.clientY - drag.ly) / dt * 16;
    drag.lx = e.clientX; drag.ly = e.clientY; drag.t = now;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
    if (mode === 'table') {
      s.x = drag.ox + dx; s.y = drag.oy + dy;
      s.r = s.tr + Math.max(-18, Math.min(18, s.vx * 1.2));
    } else { s.x = dx; s.y = dy * .4; s.r = dx * .06; }
    apply(drag.c, s);
  }
  function onUp() {
    if (!drag) return;
    const { c, i, moved } = drag; drag = null; c.classList.remove('held');
    const s = S[i];
    if (!moved) { c.classList.toggle('flipped'); if (mode === 'stack') { s.x = s.y = s.r = 0; apply(c, s); } return; }
    if (mode === 'table') { s.tr = s.r * .5 + rand(-4, 4); if (!raf) raf = requestAnimationFrame(physics); }
    else stackRelease(i);
  }
  function physics() {
    const W = board.clientWidth, H = board.clientHeight, cw = cards[0].offsetWidth, ch = cards[0].offsetHeight;
    let moving = false;
    S.forEach((s, i) => {
      if (drag && drag.i === i) return;
      if (Math.abs(s.vx) + Math.abs(s.vy) < .05 && Math.abs(s.r - s.tr) < .05) return;
      moving = true;
      s.x += s.vx; s.y += s.vy; s.vx *= .92; s.vy *= .92; s.r += (s.tr - s.r) * .12;
      if (s.x < -cw * .2) { s.x = -cw * .2; s.vx *= -.5; } if (s.x > W - cw * .8) { s.x = W - cw * .8; s.vx *= -.5; }
      if (s.y < -20) { s.y = -20; s.vy *= -.5; } if (s.y > H - ch * .6) { s.y = H - ch * .6; s.vy *= -.5; }
      apply(cards[i], s);
    });
    raf = moving ? requestAnimationFrame(physics) : 0;
  }

  /* ---------- stack mode (phones) ---------- */
  function stackLayout() {
    order.forEach((ci, d) => {
      const c = cards[ci], s = S[ci];
      s.x = 0; s.y = Math.min(d, 3) * 10; s.r = d === 0 ? 0 : (ci % 2 ? 1 : -1) * (2 + Math.min(d, 3) * 1.5);
      c.style.transition = reduce ? 'none' : 'transform .6s cubic-bezier(.16,1,.3,1)';
      c.style.zIndex = 100 - d; c.classList.toggle('top', d === 0);
      apply(c, s);
    });
  }
  function stackRelease(i) {
    const s = S[i], c = cards[i];
    if (Math.abs(s.x) > 90 || Math.abs(s.vx) > 10) {
      const dir = Math.sign(s.x || s.vx);
      c.style.transition = 'transform .4s ease-in';
      c.style.transform = `translate(${dir * innerWidth}px,${s.y}px) rotate(${dir * 25}deg)`;
      setTimeout(() => { c.classList.remove('flipped'); order.push(order.shift()); c.style.transition = 'none'; stackLayout(); }, 380);
    } else { c.style.transition = 'transform .5s cubic-bezier(.34,1.56,.64,1)'; s.x = s.y = s.r = 0; apply(c, s); }
  }

  function setMode() {
    const m = narrow.matches ? 'stack' : 'table';
    if (m === mode) return;
    mode = m; root.dataset.mode = m;
    board.style.height = '';
    m === 'table' ? scatter(false) : stackLayout();
  }

  board.addEventListener('pointerdown', onDown);
  board.addEventListener('pointermove', onMove);
  board.addEventListener('pointerup', onUp); board.addEventListener('pointercancel', onUp);
  board.addEventListener('keydown', e => { const c = e.target.closest('.rc'); if (c && (e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) { e.preventDefault(); c.classList.toggle('flipped'); } });
  root.querySelector('[data-act="shuffle"]').addEventListener('click', () => { board.style.height = ''; cards.forEach(c => c.classList.remove('flipped')); mode === 'table' ? scatter(true) : (order.sort(() => Math.random() - .5), stackLayout()); });
  root.querySelector('[data-act="tidy"]').addEventListener('click', () => { if (mode === 'table') tidy(); else { order = cards.map((_, i) => i); stackLayout(); } });
  addEventListener('resize', () => { const was = mode; setMode(); if (was === mode && mode === 'table') scatter(false); });
  setMode();
  // deal the cards onto the table when the section arrives
  if (!reduce) {
    cards.forEach(c => c.classList.add('undealt'));
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      cards.forEach((c, i) => setTimeout(() => c.classList.remove('undealt'), 90 * i));
    }, { threshold: .25 }).observe(board);
  }
})();
