/* Carusi — interaction layer (every page) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* reading progress */
  const bar = $('.progress');
  const prog = () => { const h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`; };
  addEventListener('scroll', prog, { passive: true }); prog();

  /* nav links roll their text on hover */
  $$('.nav-links a, .foot-cols a').forEach(a => {
    const t = a.textContent.trim();
    a.innerHTML = `<span class="roll"><span data-t="${t.replace(/"/g, '&quot;')}">${t}</span></span>`;
  });

  /* buttons fill from wherever the pointer enters */
  if (fine) $$('.btn, .cr-btn, .chip span, .seg button').forEach(b => {
    const set = e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', (e.clientX - r.left) + 'px'); b.style.setProperty('--y', (e.clientY - r.top) + 'px'); };
    b.addEventListener('pointerenter', set); b.addEventListener('pointerleave', set);
  });

  if (!fine || reduce) return;

  /* cursor: a ring that reacts to what it's over */
  const cur = $('.cur'), lab = $('span', cur);
  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y, shown = false;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!shown) { cx = x; cy = y; shown = true; cur.classList.add('on'); } }, { passive: true });
  document.addEventListener('pointerleave', () => { cur.classList.remove('on'); shown = false; });
  const loop = () => { cx += (x - cx) * .2; cy += (y - cy) * .2; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); };
  loop();
  const labelFor = el => {
    if (el.closest('.dk.top')) return 'Drag';
    if (el.closest('.gi, .strip')) return el.closest('.strip') ? 'Drag' : 'View';
    if (el.closest('.st-stage')) return 'Comb';
    if (el.closest('.jw-stage')) return 'Turn';
    if (el.closest('a[href^="tel:"]')) return 'Call';
    return '';
  };
  document.addEventListener('pointerover', e => {
    const t = e.target;
    const l = labelFor(t);
    const hot = t.closest('a, button, label, input[type=range], .dk, .gi');
    cur.classList.toggle('lab', !!l); lab.textContent = l;
    cur.classList.toggle('hot', !l && !!hot);
    cur.classList.toggle('dark', !!t.closest('.nav, .hero, .intro, .strip-sec, .foot, .pagehead, .consult-page, .jw-hero, .pj-grid, .cta-band, .menu'));
  });
  addEventListener('pointerdown', () => cur.classList.add('down'));
  addEventListener('pointerup', () => cur.classList.remove('down'));

  /* 3D tilt + light on photos and cards */
  $$('.duo-card, .svc-img, .gi, .hv-img, .founder-img, .tm figure, .ph-img, .bgbb-grid figure, .pj-grid figure').forEach(el => {
    el.classList.add('tilt');
    let raf;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(.5 - py) * 7}deg) rotateY(${(px - .5) * 9}deg)`;
        el.style.setProperty('--gx', px * 100 + '%'); el.style.setProperty('--gy', py * 100 + '%');
      });
    });
    el.addEventListener('pointerleave', () => { cancelAnimationFrame(raf); el.style.transform = ''; });
  });

  /* footer wordmark: letters lift toward the cursor */
  const fw = $('.foot-word');
  if (fw) {
    fw.innerHTML = [...fw.textContent].map(c => `<span>${c}</span>`).join('');
    const ls = $$('span', fw);
    fw.parentElement.addEventListener('pointermove', e => {
      ls.forEach(l => {
        const r = l.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
        const k = Math.max(0, 1 - d / 320);
        l.style.transform = `translateY(${-k * 34}px)`;
        l.style.color = k > .55 ? 'var(--gold)' : 'transparent';
      });
    });
    fw.parentElement.addEventListener('pointerleave', () => ls.forEach(l => { l.style.transform = ''; l.style.color = ''; }));
  }
})();

/* draggable, momentum photo strip (all pointers) */
(() => {
  const strip = document.querySelector('.strip'); if (!strip) return;
  const track = strip.querySelector('.strip-track');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  track.style.animation = 'none';
  let pos = 0, vel = 0, drag = false, lastX = 0, hover = false, half = 0;
  const measure = () => { half = track.scrollWidth / 2; };
  measure(); addEventListener('resize', measure); addEventListener('load', measure);
  strip.addEventListener('pointerdown', e => { drag = true; lastX = e.clientX; vel = 0; strip.setPointerCapture(e.pointerId); strip.classList.add('grab'); });
  strip.addEventListener('pointermove', e => { if (!drag) return; const d = e.clientX - lastX; lastX = e.clientX; pos += d; vel = d; });
  const up = () => { drag = false; strip.classList.remove('grab'); };
  strip.addEventListener('pointerup', up); strip.addEventListener('pointercancel', up);
  strip.addEventListener('pointerenter', () => hover = true); strip.addEventListener('pointerleave', () => hover = false);
  let vis = false;
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(strip);
  const tick = () => {
    if (vis) {
      if (!drag) { vel *= .95; pos += vel + (reduce ? 0 : hover ? -.15 : -.6); }
      if (half) { pos = ((pos % half) + half) % half - half; }
      const skew = Math.max(-8, Math.min(8, vel * .4));
      track.style.transform = `translateX(${pos}px) skewX(${skew}deg)`;
    }
    requestAnimationFrame(tick);
  };
  tick();
})();
