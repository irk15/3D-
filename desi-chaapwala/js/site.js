/* Desi Chaapwala — shared behaviour */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* nav, progress, action bar */
  const nav = $('.nav'), bar = $('.actbar'), prog = $('.progress');
  const onScroll = () => {
    const y = scrollY, h = root.scrollHeight - innerHeight;
    nav.classList.toggle('solid', y > 20);
    bar && bar.classList.toggle('show', y > innerHeight * 0.45);
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* mobile menu */
  const btn = $('.nav-menu'), menu = $('#menu');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open; root.style.overflow = open ? 'hidden' : '';
    nav.classList.toggle('solid', open || scrollY > 20);
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 1180 && !menu.hidden) setMenu(false); });

  /* day / night — the site lights up after dark like the shop sign */
  const meta = $('meta[name=theme-color]');
  const paint = () => meta && (meta.content = root.dataset.mode === 'night' ? '#160A1B' : '#FFF4E2');
  paint();
  $$('[data-mode-toggle]').forEach(b => b.addEventListener('click', e => {
    const next = root.dataset.mode === 'night' ? 'day' : 'night';
    const apply = () => { root.dataset.mode = next; paint(); try { sessionStorage.setItem('dc-mode', next); } catch (_) {} };
    if (!document.startViewTransition || reduce) return apply();
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(apply).ready.then(() => {
      root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' });
    });
  }));

  /* open / closed — every day 10 AM to 3 AM, Toronto time */
  const OPEN = 10, CLOSE = 27; // 27 = 3 AM next day
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function now() {
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const g = t => p.find(x => x.type === t).value;
      return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')), h: +g('hour') + +g('minute') / 60 };
    } catch (e) { const d = new Date(); return { day: d.getDay(), h: d.getHours() + d.getMinutes() / 60 }; }
  }
  function status() {
    const { day, h } = now();
    const t = h < 3 ? h + 24 : h;           // hours since the start of the business day
    const open = t >= OPEN && t < CLOSE;
    const left = CLOSE - t, hh = Math.floor(left), mm = Math.round((left - hh) * 60);
    const text = open ? (left <= 1 ? `Open now, closes in ${Math.max(1, Math.round(left * 60))} min` : 'Open now, until 3 AM') : 'Closed now. Opens today at 10 AM';
    $$('[data-open-status]').forEach(el => { el.textContent = text; el.classList.toggle('is-open', open); });
    $$('[data-hours]').forEach(card => {
      const bday = h < 3 ? (day + 6) % 7 : day;
      card.querySelectorAll('.hc-week li').forEach(li => li.classList.toggle('today', +li.dataset.day === bday));
      card.querySelector('[data-today]').textContent = `Today is ${names[bday]}${h < 3 ? ' (late night)' : ''}`;
      const b = card.querySelector('.hc-bar'), dot = card.querySelector('.hc-dot');
      b.style.setProperty('--k', Math.max(0, Math.min(1, (t - OPEN) / (CLOSE - OPEN))));
      b.classList.toggle('shut', !open);
      dot.dataset.left = open ? (hh ? `${hh} h ${mm} min left` : `${mm} min left`) : '';
    });
  }
  status(); setInterval(status, 60000);

  /* gentle reveals */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
    $$('main section:not(.hero) > *:not(.rail):not(.ls-grid), .ls-card, .pillars article, .cd-card').forEach(el => {
      const r = el.getBoundingClientRect(); if (r.top < innerHeight) return;
      el.classList.add('rv'); io.observe(el);
    });
  }

  /* buttons fill from the pointer */
  if (fine) $$('.btn').forEach(b => {
    const set = e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', (e.clientX - r.left) + 'px'); b.style.setProperty('--y', (e.clientY - r.top) + 'px'); };
    b.addEventListener('pointerenter', set); b.addEventListener('pointerleave', set);
  });

  /* drag rails with momentum (used on home) */
  window.dcRail = (rail, onMove) => {
    const track = rail.querySelector('.rail-track');
    let x = 0, v = 0, down = false, sx = 0, sy = 0, start = 0, last = 0, lt = 0, raf = 0, axis = '';
    const max = () => Math.max(0, track.scrollWidth - rail.clientWidth + 0);
    const set = nx => { x = Math.max(-max(), Math.min(0, nx)); track.style.transform = `translate3d(${x}px,0,0)`; onMove && onMove(x); };
    const glide = () => { v *= 0.94; set(x + v); if (Math.abs(v) > 0.3 && x > -max() && x < 0) raf = requestAnimationFrame(glide); };
    rail.addEventListener('pointerdown', e => {
      if (e.button) return; down = true; axis = ''; sx = e.clientX; sy = e.clientY; start = x; last = e.clientX; lt = performance.now(); v = 0; cancelAnimationFrame(raf);
    });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!axis) { if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return; axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; if (axis === 'x') rail.classList.add('drag'); }
      if (axis !== 'x') return;
      const t = performance.now(); v = (e.clientX - last) / Math.max(1, t - lt) * 16; last = e.clientX; lt = t;
      set(start + dx);
    });
    const up = () => { if (!down) return; down = false; rail.classList.remove('drag'); if (axis === 'x') raf = requestAnimationFrame(glide); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    rail.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); set(x - e.deltaX); } }, { passive: false });
    rail.tabIndex = 0; rail.setAttribute('role', 'region');
    rail.addEventListener('keydown', e => { if (e.key === 'ArrowRight') set(x - 280); if (e.key === 'ArrowLeft') set(x + 280); });
    addEventListener('resize', () => set(x));
  };
})();
/* fit the footer wordmark to its width */
(() => {
  const w = document.querySelector('.foot-word'); if (!w) return;
  const fit = () => { w.style.setProperty('--fw', '100px'); const r = w.parentElement.clientWidth - parseFloat(getComputedStyle(w.parentElement).paddingLeft) * 2; w.style.setProperty('--fw', Math.min(260, 100 * r / w.scrollWidth * 0.98) + 'px'); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit); addEventListener('resize', fit);
})();
