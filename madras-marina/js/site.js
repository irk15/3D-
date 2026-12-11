/* Madras Marina — shared behaviour (every page) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* nav, progress, action bar */
  const nav = $('.nav'), bar = $('.actbar'), prog = $('.progress');
  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('solid', y > 30);
    bar && bar.classList.toggle('show', y > innerHeight * 0.5);
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* mobile menu */
  const btn = $('.nav-menu'), menu = $('#menu');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', open); btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open; document.documentElement.style.overflow = open ? 'hidden' : '';
    nav.classList.toggle('solid', open || scrollY > 30);
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 1180 && !menu.hidden) setMenu(false); });

  /* open / closed in Toronto time (hours from the restaurant's online ordering system) */
  const H = { 0: [11, 22.5], 2: [12.5, 22], 3: [12.5, 22], 4: [12.5, 22], 5: [12.5, 22], 6: [11, 22.5] };
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fmt = h => { const hr = Math.floor(h), m = Math.round((h - hr) * 60); return `${((hr + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${hr >= 12 ? 'pm' : 'am'}`; };
  function status() {
    let day, now;
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const g = t => p.find(x => x.type === t).value;
      day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday')); now = +g('hour') + +g('minute') / 60;
    } catch (e) { const d = new Date(); day = d.getDay(); now = d.getHours() + d.getMinutes() / 60; }
    const t = H[day];
    let text = '', open = false;
    if (t && now >= t[0] && now < t[1]) { open = true; text = `Open now, until ${fmt(t[1])}`; }
    else for (let i = 0, d = day; i < 8; i++, d = (d + 1) % 7) {
      const h = H[d];
      if (h && (i > 0 || now < h[0])) { text = `Closed now. Opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : names[d]} at ${fmt(h[0])}`; break; }
    }
    $$('[data-open-status]').forEach(el => { el.textContent = text; el.classList.toggle('is-open', open); });
    $$('[data-hours]').forEach(card => {
      card.classList.toggle('is-open', open);
      card.querySelectorAll('.hc-week li').forEach(li => li.classList.toggle('today', +li.dataset.day === day));
      card.querySelector('[data-today]').textContent = `Today is ${names[day]}`;
      const b = card.querySelector('.hc-bar'), dot = card.querySelector('.hc-dot');
      if (!t) { b.classList.add('off'); b.querySelector('.hc-o').textContent = 'Closed today'; b.querySelector('.hc-c').textContent = ''; return; }
      b.classList.remove('off');
      b.style.setProperty('--k', Math.max(0, Math.min(1, (now - t[0]) / (t[1] - t[0]))));
      b.querySelector('.hc-o').textContent = `Opens ${fmt(t[0])}`; b.querySelector('.hc-c').textContent = `Closes ${fmt(t[1])}`;
      const left = t[1] - now, hh = Math.floor(left), mm = Math.round((left - hh) * 60);
      dot.dataset.left = open ? (hh ? `${hh} h ${mm} min left` : `${mm} min left`) : '';
      b.classList.toggle('shut', !open);
    });
  }
  status(); setInterval(status, 60000);

  /* image + heading reveals */
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    $$('.reveal-img').forEach(el => io.observe(el));
    $$('main h2').filter(h => !h.closest('.boards, .mcat-h')).forEach(h => { h.innerHTML = `<span class="h-m"><span class="h-i">${h.innerHTML}</span></span>`; h.classList.add('h-rev'); io.observe(h); });
  } else $$('.reveal-img').forEach(el => el.classList.add('in'));

  /* buttons fill from the pointer */
  if (fine) $$('.btn').forEach(b => {
    const set = e => { const r = b.getBoundingClientRect(); b.style.setProperty('--x', (e.clientX - r.left) + 'px'); b.style.setProperty('--y', (e.clientY - r.top) + 'px'); };
    b.addEventListener('pointerenter', set); b.addEventListener('pointerleave', set);
  });

  /* page-to-page curtain */
  if (!reduce) document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname) || (url.pathname === location.pathname)) return;
    e.preventDefault(); document.body.classList.add('leaving');
    setTimeout(() => { location.href = url.href; }, 460);
  });
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); });

  if (!fine || reduce) return;

  /* magnetic */
  $$('.magnetic').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transition = 'transform .25s ease-out'; el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; });
    el.addEventListener('pointerleave', () => { el.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1)'; el.style.transform = ''; });
  });

  /* cursor */
  const cur = $('.cur'), lab = $('span', cur);
  let x = 0, y = 0, cx = 0, cy = 0, shown = false;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; if (!shown) { cx = x; cy = y; shown = true; cur.classList.add('on'); } }, { passive: true });
  document.addEventListener('pointerleave', () => { cur.classList.remove('on'); shown = false; });
  (function loop() { cx += (x - cx) * .2; cy += (y - cy) * .2; cur.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
  document.addEventListener('pointerover', e => {
    const t = e.target;
    const l = t.closest('.thali') ? 'Spin' : t.closest('.rail, .strip') ? 'Drag' : t.closest('a[href^="tel:"]') ? 'Call' : t.closest('a[href*="gosnappy"]') ? 'Order' : t.closest('.bd') ? 'View' : '';
    cur.classList.toggle('lab', !!l); lab.textContent = l;
    cur.classList.toggle('hot', !l && !!t.closest('a, button, label, summary, input[type=range]'));
    cur.classList.toggle('dark', !!t.closest('.nav, .hero, .chef, .gal-sec, .foot, .pagehead, .cta-band, .cater-band, .hcard, .bahu, .menu'));
  });

  /* tilt */
  $$('.tilt-me').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.transition = 'transform .15s ease-out'; el.style.transform = `perspective(900px) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 6}deg) rotateY(${((e.clientX - r.left) / r.width - .5) * 8}deg)`; });
    el.addEventListener('pointerleave', () => { el.style.transition = 'transform .8s cubic-bezier(.16,1,.3,1)'; el.style.transform = ''; });
  });

  /* footer wordmark letters lift toward the cursor */
  const fw = $('.foot-word');
  if (fw) {
    fw.innerHTML = [...fw.textContent].map(c => c === ' ' ? ' ' : `<span>${c}</span>`).join('');
    const ls = $$('span', fw);
    fw.parentElement.addEventListener('pointermove', e => ls.forEach(l => {
      const r = l.getBoundingClientRect(), k = Math.max(0, 1 - Math.abs(e.clientX - (r.left + r.width / 2)) / 260);
      l.style.transform = `translateY(${-k * 30}px)`; l.style.color = k > .55 ? 'var(--turmeric)' : 'transparent';
    }));
    fw.parentElement.addEventListener('pointerleave', () => ls.forEach(l => { l.style.transform = ''; l.style.color = ''; }));
  }
})();
