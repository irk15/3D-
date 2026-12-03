/* Carusi — stylist deck: drag or throw the top card to meet the next stylist */
(() => {
  const root = document.querySelector('[data-deck]'); if (!root) return;
  const $ = s => root.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = $('.deck-stage');
  const cards = [...root.querySelectorAll('.dk')];
  let order = cards.map((_, i) => i);
  const tilt = cards.map(() => (Math.random() * 8 - 4));
  const name = $('.di-name'), role = $('.di-role'), bio = $('.di-bio'), req = $('.di-req'), idx = $('.di-i');
  let busy = false;

  function layout(animate = true) {
    order.forEach((ci, depth) => {
      const c = cards[ci];
      c.style.transition = animate ? 'transform .7s cubic-bezier(.16,1,.3,1), opacity .5s' : 'none';
      c.style.zIndex = cards.length - depth;
      const d = Math.min(depth, 4);
      c.style.transform = depth === 0 ? 'none' : `translate(${d * 14}px, ${d * -10}px) rotate(${tilt[ci] + d * 2.2}deg) scale(${1 - d * .04})`;
      c.style.opacity = depth > 4 ? 0 : 1;
      c.classList.toggle('top', depth === 0);
    });
    const top = cards[order[0]];
    const swap = () => {
      name.innerHTML = top.dataset.n; role.textContent = top.dataset.r; bio.textContent = top.dataset.b;
      const first = top.dataset.k === 'David or Joseph' ? 'David or Joseph' : top.dataset.k;
      req.dataset.stylist = top.dataset.k; req.textContent = `Request with ${first}`;
      idx.textContent = (cards.indexOf(top) + 1);
    };
    if (reduce || !name.animate) swap();
    else name.parentElement.querySelectorAll('.di-name,.di-role,.di-bio').forEach((el, i) => {
      el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 220, fill: 'forwards' }).onfinish = () => {
        if (i === 0) swap();
        el.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: i * 60, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
      };
    });
  }

  function throwTop(dir = 1, fromX = 0, fromY = 0) {
    if (busy) return; busy = true;
    const c = cards[order[0]];
    const W = stage.clientWidth;
    c.style.transition = 'transform .45s cubic-bezier(.3,.6,.4,1)';
    c.style.transform = `translate(${dir * W * 1.1 + fromX}px, ${fromY + 40}px) rotate(${dir * 28}deg)`;
    setTimeout(() => {
      order.push(order.shift());
      c.style.transition = 'none';
      c.style.zIndex = 0;
      c.style.transform = `translate(56px,-40px) rotate(${tilt[order.indexOf(cards.indexOf(c))] + 9}deg) scale(.84)`;
      c.getBoundingClientRect();
      layout(true);
      busy = false;
    }, 380);
  }
  function back() {
    if (busy) return; busy = true;
    order.unshift(order.pop());
    const c = cards[order[0]];
    c.style.transition = 'none';
    c.style.transform = `translate(${-stage.clientWidth}px, 30px) rotate(-26deg)`;
    c.style.zIndex = cards.length + 1;
    c.getBoundingClientRect();
    layout(true);
    setTimeout(() => busy = false, 400);
  }

  // drag physics on the top card
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    const c = e.target.closest('.dk'); if (!c || !c.classList.contains('top') || busy) return;
    drag = { c, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, t: performance.now(), vx: 0, lx: e.clientX };
    c.setPointerCapture(e.pointerId);
    c.style.transition = 'none';
    root.classList.add('dragging');
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const now = performance.now();
    drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.t); drag.lx = e.clientX; drag.t = now;
    drag.dx = e.clientX - drag.x0; drag.dy = e.clientY - drag.y0;
    drag.c.style.transform = `translate(${drag.dx}px, ${drag.dy}px) rotate(${drag.dx * .07}deg)`;
  });
  const end = () => {
    if (!drag) return;
    const { c, dx, dy, vx } = drag; drag = null;
    root.classList.remove('dragging');
    if (Math.abs(dx) > 110 || Math.abs(vx) > .6) throwTop(Math.sign(dx || vx), dx, dy);
    else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) throwTop(1); // a tap also deals the next card
    else { c.style.transition = 'transform .6s cubic-bezier(.34,1.56,.64,1)'; c.style.transform = 'none'; }
  };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);

  $('.di-next').addEventListener('click', () => throwTop(1));
  $('.di-prev').addEventListener('click', back);
  stage.tabIndex = 0;
  stage.addEventListener('keydown', e => { if (e.key === 'ArrowRight') throwTop(1); if (e.key === 'ArrowLeft') back(); });

  layout(false);
  // a small "nudge" the first time the deck is seen, so people know it moves
  if (!reduce) new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    const c = cards[order[0]];
    c.animate([{ transform: 'none' }, { transform: 'translate(46px,-6px) rotate(5deg)' }, { transform: 'none' }], { duration: 1100, delay: 500, easing: 'cubic-bezier(.34,1.3,.64,1)' });
  }, { threshold: .6 }).observe(stage);
})();
