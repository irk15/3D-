/* Carusi — shared site behaviour (every page) */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* nav state + mobile call bar */
  const nav = $('.nav'), bar = $('.callbar');
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('solid', y > 40);
    bar && bar.classList.toggle('show', y > innerHeight * 0.6);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* mobile menu */
  const btn = $('.nav-menu'), menu = $('#menu');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', open);
    btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    document.documentElement.style.overflow = open ? 'hidden' : '';
    nav.classList.toggle('solid', open || scrollY > 40);
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 1100 && !menu.hidden) setMenu(false); });

  /* open / closed, in salon time (Toronto) */
  const hours = { 2: [9.5, 18], 3: [9.5, 18], 4: [9.5, 19], 5: [9.5, 18], 6: [9, 17] };
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fmt = h => { const hr = Math.floor(h), m = Math.round((h - hr) * 60); return `${((hr + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${hr >= 12 ? 'pm' : 'am'}`; };
  function status() {
    let day, now;
    try {
      const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
      const g = t => parts.find(p => p.type === t).value;
      day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
      now = +g('hour') + +g('minute') / 60;
    } catch (e) { const d = new Date(); day = d.getDay(); now = d.getHours() + d.getMinutes() / 60; }
    const t = hours[day];
    let text = '', open = false;
    if (t && now >= t[0] && now < t[1]) { open = true; text = `Open now, until ${fmt(t[1])}`; }
    else for (let i = 0, d = day; i < 8; i++, d = (d + 1) % 7) {
      const h = hours[d];
      if (h && (i > 0 || now < h[0])) { text = `Closed now. Opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : names[d]} at ${fmt(h[0])}`; break; }
    }
    $$('[data-open-status]').forEach(el => { el.textContent = text; el.classList.toggle('is-open', open); });
    $$('.hours tr').forEach(tr => tr.classList.toggle('today', +tr.dataset.day === day));
    // hours cards: highlight today, show how far through today's hours we are
    $$('[data-hours]').forEach(card => {
      card.classList.toggle('is-open', open);
      card.querySelectorAll('.hc-week li').forEach(li => li.classList.toggle('today', +li.dataset.day === day));
      const td = card.querySelector('[data-today]');
      if (td) td.textContent = `Today is ${names[day]}`;
      const bar = card.querySelector('.hc-bar');
      if (!t) { bar.classList.add('off'); bar.querySelector('.hc-o').textContent = 'Closed today'; bar.querySelector('.hc-c').textContent = ''; return; }
      bar.classList.remove('off');
      const k = Math.max(0, Math.min(1, (now - t[0]) / (t[1] - t[0])));
      bar.style.setProperty('--k', k);
      bar.querySelector('.hc-o').textContent = `Opens ${fmt(t[0])}`;
      bar.querySelector('.hc-c').textContent = `Closes ${fmt(t[1])}`;
      if (open) { const left = t[1] - now, h = Math.floor(left), m = Math.round((left - h) * 60); card.querySelector('.hc-dot').dataset.left = h ? `${h} h ${m} min left` : `${m} min left`; }
      else card.querySelector('.hc-dot').dataset.left = '';
      bar.classList.toggle('shut', !open);
    });
  }
  status(); setInterval(status, 60000);

  /* image reveals */
  const imgs = $$('.reveal-img');
  if (reduce || !('IntersectionObserver' in window)) imgs.forEach(f => f.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    imgs.forEach(f => io.observe(f));
  }

  /* section headings rise out of a mask as they arrive */
  if (!reduce && 'IntersectionObserver' in window) {
    const hs = $$('main h2').filter(h => !h.closest('.hero, .book, .cs-box, .lv'));
    const hio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); hio.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    hs.forEach(h => { h.innerHTML = `<span class="h-mask"><span class="h-in">${h.innerHTML}</span></span>`; h.classList.add('h-rev'); hio.observe(h); });
  }

  /* magnetic buttons */
  if (fine && !reduce) $$('.magnetic').forEach(el => {
    let raf;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width / 2) * 0.25, y = (e.clientY - r.top - r.height / 2) * 0.35;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => { el.style.transition = 'transform .25s ease-out'; el.style.transform = `translate(${x}px,${y}px)`; });
    });
    el.addEventListener('pointerleave', () => { el.style.transition = 'transform .7s cubic-bezier(.16,1,.3,1)'; el.style.transform = ''; });
  });

  /* page-to-page curtain */
  if (!reduce) document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname) || (url.pathname === location.pathname && url.hash)) return;
    if (url.pathname === location.pathname && !url.hash) { e.preventDefault(); scrollTo({ top: 0, behavior: 'smooth' }); return; }
    e.preventDefault();
    document.body.classList.add('leaving');
    setTimeout(() => { location.href = url.href; }, 480);
  });
  addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); });
})();
