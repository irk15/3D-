/* Carusi — home page */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mob = matchMedia('(max-width: 860px)');
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- hero: arch window that opens on scroll ---------- */
  const hero = $('[data-hero]'), stick = $('.hero-stick'), arch = $('.arch'), inner = $('.arch-inner');
  const title = $('.hero-title'), htL = $('.ht-l'), htR = $('.ht-r'), foot = $('.hero-foot'), full = $('.hero-full'), scrollCue = $('.hero-scroll');
  let grow = reduce ? 1 : 0;   // load-in: arch grows up from its base
  function geo() {
    const W = stick.clientWidth, H = stick.clientHeight, vh = innerHeight;
    if (mob.matches) return { t: .47 * H - .24 * vh, b: .53 * H - .24 * vh, l: .17 * W, r: .17 * W, rad: .33 * W, br: 12, H, W };
    const hw = clamp(.12 * W, 118, 200), hh = Math.min(.33 * vh, 300);
    return { t: H / 2 - hh, b: H / 2 - hh - 24, l: W / 2 - hw, r: W / 2 - hw, rad: hw, br: 14, H, W, hw };
  }
  function fitTitle() {
    title.style.removeProperty('--hts');
    const g = geo();
    const base = parseFloat(getComputedStyle(title).fontSize);
    const avail = mob.matches ? g.W - 40 : (g.W / 2 - g.hw - .022 * g.W - Math.max(20, .05 * g.W));
    const rin = $('.ht-in', htR), keep = rin.textContent;
    let wr = 0;
    (rin.dataset.rotate || keep).split('|').forEach(ph => { rin.textContent = ph; wr = Math.max(wr, rin.offsetWidth); });
    rin.textContent = keep;
    const widest = Math.max($('.ht-in', htL).offsetWidth, wr) * 1.04;
    if (widest > avail) title.style.setProperty('--hts', Math.floor(base * avail / widest) + 'px');
  }
  let p = 0;
  function render() {
    const g = geo();
    const e = ease(clamp(p / .72));
    const t0 = lerp(g.H - g.b, g.t, grow);
    const t = lerp(t0, 0, e), b = lerp(g.b, 0, e), l = lerp(g.l, 0, e), r = lerp(g.r, 0, e);
    const rad = lerp(g.rad, 0, e), br = lerp(g.br, 0, e);
    arch.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round ${rad}px ${rad}px ${br}px ${br}px)`;
    arch.style.setProperty('--shade', e);
    const shift = mob.matches ? 0 : e * g.W * .32;
    htL.style.transform = `translateX(${-shift}px)`; htR.style.transform = `translateX(${shift}px)`;
    const to = clamp(1 - e * 1.6);
    htL.style.opacity = htR.style.opacity = to;
    foot.style.opacity = clamp(1 - e * 2.2); foot.style.pointerEvents = e > .3 ? 'none' : '';
    if (scrollCue) scrollCue.style.opacity = clamp(.55 - e * 2);
    const f = clamp((p - .55) / .25);
    full.style.opacity = f; full.style.transform = `translateY(${(1 - f) * 30}px)`;
  }
  function onScroll() {
    const r = hero.getBoundingClientRect();
    p = clamp(-r.top / (r.height - innerHeight));
    render();
  }
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
  addEventListener('resize', () => { fitTitle(); onScroll(); });
  fitTitle(); onScroll();
  document.fonts && document.fonts.ready.then(() => { fitTitle(); render(); });
  if (!reduce) {
    const t0 = performance.now() + 250;
    const step = now => { grow = ease(clamp((now - t0) / 1500)); render(); if (grow < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
    inner.animate([{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 2200, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
  }

  /* slides: next photo wipes up every 5s */
  const slides = $$('.hs');
  let si = 0;
  const rot = $('[data-rotate]'), phrases = rot ? rot.dataset.rotate.split('|') : [];
  let pi = 0;
  function rotate() {
    if (!rot || !rot.animate) return;
    pi = (pi + 1) % phrases.length;
    rot.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 550, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' }).onfinish = () => {
      rot.textContent = phrases[pi];
      rot.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    };
  }
  if (!reduce && slides.length > 1) setInterval(() => {
    if (document.hidden || p > .9) return;
    rotate();
    const prev = slides[si]; si = (si + 1) % slides.length; const nx = slides[si];
    nx.style.transition = 'none'; nx.style.zIndex = 2; nx.style.opacity = 1;
    nx.style.clipPath = 'inset(100% 0 0 0)'; nx.style.transform = 'scale(1.15)';
    nx.getBoundingClientRect();
    nx.style.transition = 'clip-path 1.5s cubic-bezier(.7,0,.2,1), transform 2.4s cubic-bezier(.16,1,.3,1)';
    nx.style.clipPath = 'inset(0 0 0 0)'; nx.style.transform = 'scale(1)';
    setTimeout(() => { prev.style.opacity = 0; prev.style.zIndex = 0; nx.style.zIndex = 1; prev.classList.remove('is-on'); nx.classList.add('is-on'); }, 1600);
  }, 5000);

  /* pointer parallax */
  if (fine && !reduce) {
    let tx = 0, ty = 0, cx = 0, cy = 0, run = false;
    const loop = () => {
      cx += (tx - cx) * .07; cy += (ty - cy) * .07;
      inner.style.transform = `translate(${-cx * 30}px,${-cy * 22}px)`;
      title.style.transform = `translate(${cx * 14}px,${cy * 10}px)`;
      if (Math.abs(tx - cx) + Math.abs(ty - cy) > .001) requestAnimationFrame(loop); else run = false;
    };
    stick.addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; if (!run) { run = true; requestAnimationFrame(loop); } });
  }

  /* ---------- intro: words light up as you read ---------- */
  const it = $('[data-words]');
  it.innerHTML = it.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  const words = $$('.w', it);
  const lightWords = () => {
    const r = it.getBoundingClientRect();
    const prog = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35));
    const n = Math.round(prog * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  if (reduce) words.forEach(w => w.classList.add('on'));
  else { addEventListener('scroll', lightWords, { passive: true }); lightWords(); }

  /* counters */
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    cio.unobserve(e.target);
    const el = e.target, to = +el.dataset.to, from = +(el.dataset.from || 0), t0 = performance.now(), d = reduce ? 1 : 1800;
    const tick = now => { const k = clamp((now - t0) / d); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 4))); if (k < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }), { threshold: .6 });
  $$('.count').forEach(c => cio.observe(c));

  /* ---------- services list: photo follows the cursor ---------- */
  const fl = $('.si-float'), fimg = $('img', fl);
  if (fine && fl) {
    let x = 0, y = 0, cx = 0, cy = 0, on = false, raf = 0;
    const loop = () => { cx += (x - cx) * .15; cy += (y - cy) * .15; fl.style.transform = `translate(${cx + 40}px,${cy - 170}px) rotate(${(x - cx) * .03}deg)`; raf = on || Math.abs(x - cx) > .5 ? requestAnimationFrame(loop) : 0; };
    $$('.si').forEach(a => {
      a.addEventListener('pointerenter', e => { fimg.src = a.dataset.img; if (!on && !raf) { cx = x = e.clientX; cy = y = e.clientY; } on = true; fl.classList.add('show'); if (!raf) raf = requestAnimationFrame(loop); });
      a.addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; });
      a.addEventListener('pointerleave', () => { on = false; fl.classList.remove('show'); });
    });
  }

  /* ---------- reviews ---------- */
  const slidesR = $$('.lv'), barS = $('.lv-bar span'), lcI = $('.lc-i');
  let ri = 0, timer;
  function show(n) {
    slidesR[ri].classList.remove('is-on');
    ri = (n + slidesR.length) % slidesR.length;
    slidesR[ri].classList.add('is-on');
    lcI.textContent = ri + 1;
    barS.style.transition = 'none'; barS.style.transform = 'scaleX(0)'; barS.getBoundingClientRect();
    if (!reduce) { barS.style.transition = 'transform 7s linear'; barS.style.transform = 'scaleX(1)'; }
    clearTimeout(timer); if (!reduce) timer = setTimeout(() => show(ri + 1), 7000);
  }
  $('.lv-next').addEventListener('click', () => show(ri + 1));
  $('.lv-prev').addEventListener('click', () => show(ri - 1));
  const rio = new IntersectionObserver(([e]) => { if (e.isIntersecting) show(ri); else clearTimeout(timer); }, { threshold: .3 });
  rio.observe($('.love'));
})();
