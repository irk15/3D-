/* Madras Marina — home: spinning thali, favourites, Baahubali dosa, ticket rail, photo strip */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* ---------- thali: drag to spin, the bowl at the top is "on the plate" ---------- */
  const th = $('[data-thali]');
  if (th) {
    const ring = $('.thali-ring', th), kts = $$('.kt', th), n = kts.length;
    const nameEl = $('.tc-n', th), descEl = $('.tc-d', th), priceEl = $('.tc-p', th);
    let ang = 0, vel = reduce ? 0 : -0.06, dragging = false, lastA = 0, lastT = 0, active = -1, idle = !reduce, idleT;
    const radius = () => th.clientWidth / 2 - kts[0].offsetWidth / 2 - th.clientWidth * .035;
    function place() {
      const R = radius();
      kts.forEach((k, i) => {
        const a = (i / n) * Math.PI * 2 + ang * Math.PI / 180 - Math.PI / 2;
        k.style.transform = `translate(${Math.cos(a) * R}px, ${Math.sin(a) * R}px)`;
      });
      // the bowl nearest 12 o'clock
      const idx = ((Math.round(-ang / (360 / n)) % n) + n) % n;
      if (idx !== active) {
        active = idx;
        kts.forEach((k, i) => k.classList.toggle('on', i === idx));
        const k = kts[idx];
        nameEl.textContent = k.dataset.name; descEl.textContent = k.dataset.desc;
        priceEl.textContent = k.dataset.price ? `$${(+k.dataset.price).toFixed(2)}` : '';
        if (!reduce && nameEl.animate) [nameEl, descEl, priceEl].forEach((el, j) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: j * 40, easing: 'cubic-bezier(.16,1,.3,1)' }));
      }
    }
    const angleAt = e => { const r = th.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; };
    th.addEventListener('pointerdown', e => {
      const k = e.target.closest('.kt');
      dragging = true; idle = false; clearTimeout(idleT); th.classList.add('dragging');
      lastA = angleAt(e); lastT = performance.now(); vel = 0; th.setPointerCapture(e.pointerId);
      th.dataset.moved = '0'; th.dataset.kt = k ? k.dataset.i : '';
    });
    th.addEventListener('pointermove', e => {
      if (!dragging) return;
      const a = angleAt(e); let d = a - lastA; if (d > 180) d -= 360; if (d < -180) d += 360;
      const now = performance.now(); vel = d / Math.max(1, now - lastT) * 16; lastA = a; lastT = now;
      ang += d; if (Math.abs(d) > .5) th.dataset.moved = '1'; place();
    });
    const up = () => {
      if (!dragging) return; dragging = false; th.classList.remove('dragging');
      if (th.dataset.moved === '0' && th.dataset.kt !== '') { // tap a bowl: bring it to the top
        const i = +th.dataset.kt, target = -i * (360 / n);
        let diff = ((target - ang) % 360 + 540) % 360 - 180; snapTo(ang + diff);
      }
      idleT = setTimeout(() => { idle = !reduce; }, 5000);
    };
    th.addEventListener('pointerup', up); th.addEventListener('pointercancel', up);
    let snapping = null;
    function snapTo(target) { snapping = target; vel = 0; }
    function loop() {
      if (!dragging) {
        if (snapping !== null) { ang += (snapping - ang) * .14; if (Math.abs(snapping - ang) < .05) { ang = snapping; snapping = null; } }
        else if (Math.abs(vel) > .02) { ang += vel; vel *= .95; if (Math.abs(vel) < .2 && !idle) { const step = 360 / n; snapTo(Math.round(ang / step) * step); } }
        else if (idle) ang -= .06;
        place();
      }
      requestAnimationFrame(loop);
    }
    place(); if (!reduce) loop(); else addEventListener('resize', place);
    addEventListener('resize', place);
    th.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { idle = false; snapTo(Math.round(ang / (360 / n)) * (360 / n) + (e.key === 'ArrowRight' ? -1 : 1) * (360 / n)); } });
  }

  /* ---------- home-style favourites: tap to open, photo swaps ---------- */
  const fvs = $$('.fv'), fimg = $('.fv-img img');
  fvs.forEach(li => $('.fv-b', li).addEventListener('click', () => {
    fvs.forEach(x => x.classList.toggle('on', x === li));
    if (fimg && fimg.src !== li.dataset.img) { fimg.style.opacity = 0; setTimeout(() => { fimg.src = li.dataset.img; fimg.onload = () => fimg.style.opacity = 1; }, 250); }
  }));

  /* ---------- Baahubali dosa grows to 4 feet as you scroll ---------- */
  const bahu = $('[data-bahu]');
  if (bahu) {
    const ft = $('.bahu-ft', bahu);
    const upd = () => {
      const r = bahu.getBoundingClientRect();
      const k = reduce ? 1 : clamp((innerHeight * .9 - r.top) / (r.height + innerHeight * .35));
      bahu.style.setProperty('--k', k); ft.textContent = (k * 4).toFixed(1);
    };
    addEventListener('scroll', upd, { passive: true }); upd();
  }

  /* ---------- counters ---------- */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.to, t0 = performance.now(), d = reduce ? 1 : 1600;
    const tick = now => { const k = clamp((now - t0) / d); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$('.count').forEach(c => cio.observe(c));

  /* ---------- draggable loops with momentum (ticket rail swings, photo strip skews) ---------- */
  function dragLoop(root, opts) {
    const track = root.querySelector(opts.track);
    let pos = 0, vel = 0, drag = false, lastX = 0, hover = false, vis = false, half = 0, sway = 0;
    const items = opts.swing ? [...track.children] : [];
    if (opts.loop) track.innerHTML += track.innerHTML;
    const all = opts.swing ? [...track.children] : [];
    const measure = () => { half = opts.loop ? track.scrollWidth / 2 : Math.max(0, track.scrollWidth - root.clientWidth); };
    measure(); addEventListener('resize', measure); addEventListener('load', measure);
    root.addEventListener('pointerdown', e => { drag = true; lastX = e.clientX; vel = 0; root.setPointerCapture(e.pointerId); root.classList.add('grab'); });
    root.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - lastX; lastX = e.clientX; pos += d; vel = d; });
    const up = () => { drag = false; root.classList.remove('grab'); };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('pointerenter', () => hover = true); root.addEventListener('pointerleave', () => hover = false);
    new IntersectionObserver(([e]) => vis = e.isIntersecting).observe(root);
    (function tick() {
      if (vis) {
        if (!drag) { vel *= .94; pos += vel + (reduce ? 0 : hover ? -.12 : -opts.speed); }
        if (half) pos = ((pos % half) + half) % half - half;
        if (opts.swing) {
          sway += (Math.max(-14, Math.min(14, -vel * 1.4)) - sway) * .12;
          all.forEach((t, i) => t.style.transform = `rotate(${sway * (0.8 + (i % 3) * .15) + Math.sin(performance.now() / 900 + i) * (reduce ? 0 : .8)}deg)`);
          track.style.transform = `translateX(${pos}px)`;
        } else track.style.transform = `translateX(${pos}px) skewX(${Math.max(-6, Math.min(6, vel * .35))}deg)`;
      }
      requestAnimationFrame(tick);
    })();
  }
  const rail = $('[data-rail]'); if (rail) dragLoop(rail, { track: '.rail-track', loop: true, swing: true, speed: .45 });
  const strip = $('[data-strip]'); if (strip) dragLoop(strip, { track: '.strip-track', loop: true, swing: false, speed: .6 });
})();
