/* Carusi v2 — interactions */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const IMG = 'https://images.squarespace-cdn.com/content/v1/663e2b4ff955b05ff117e027/';
  const hasGsap = typeof gsap !== 'undefined';
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && typeof Lenis !== 'undefined' && hasGsap) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const goTo = target => {
    const el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    lenis ? lenis.scrollTo(el, { offset: 0, duration: 1.4 }) : el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    e.preventDefault();
    closeMenu();
    goTo(a.getAttribute('href'));
  });

  /* ---------- split helpers ---------- */
  $$('.split').forEach(el => {
    el.innerHTML = [...el.textContent].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join('');
  });
  const splitWords = el => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    return $$('.w', el);
  };

  /* ---------- loader + intro ---------- */
  const intro = () => {
    document.body.classList.remove('is-loading');
    if (!hasGsap || reduce) { $('.loader')?.remove(); return; }
    const tl = gsap.timeline();
    tl.to('.loader', { yPercent: -100, duration: 1.1, ease: 'expo.inOut', onComplete: () => $('.loader').remove() })
      .to('.hero-title .ch', { y: 0, duration: 1.3, ease: 'expo.out', stagger: 0.035 }, '-=.45')
      .from('.hero-meta > *, .hero-since', { opacity: 0, y: 24, duration: 1, ease: 'expo.out', stagger: 0.1 }, '-=.9');
    window.dispatchEvent(new Event('carusi:intro'));
    tl.call(() => window.__heroIn?.(), null, 0.35);
  };
  let introDone = false;
  const runIntro = () => { if (!introDone) { introDone = true; intro(); } };
  if (document.readyState === 'complete') setTimeout(runIntro, 1300);
  else addEventListener('load', () => setTimeout(runIntro, 900));
  setTimeout(runIntro, 3200);

  /* ---------- cursor ---------- */
  if (fine && hasGsap) {
    const cur = $('.cursor'), label = $('.cursor-label');
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
    addEventListener('pointermove', e => { cur.classList.add('on'); xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor], .gcol button');
      if (t) { label.textContent = t.dataset.cursor || 'View'; cur.classList.add('big'); }
    });
    document.addEventListener('pointerout', e => {
      const t = e.target.closest('[data-cursor], .gcol button');
      if (t && !t.contains(e.relatedTarget)) cur.classList.remove('big');
    });
  }

  /* ---------- magnetic ---------- */
  if (fine && hasGsap && !reduce) {
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1,.4)' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1,.4)' });
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.3);
        yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- menu ---------- */
  const menu = $('#menu'), mBtn = $('.nav-menu'), preview = $('.menu-preview'), pImg = $('img', preview);
  function openMenu() {
    menu.classList.add('open'); menu.setAttribute('aria-hidden', 'false');
    mBtn.setAttribute('aria-expanded', 'true'); $('.nm-txt').textContent = 'Close';
    lenis?.stop();
    $$('.menu-links a span').forEach((sp, i) => sp.style.transitionDelay = (0.25 + i * 0.05) + 's');
  }
  function closeMenu() {
    if (!menu.classList.contains('open')) return;
    menu.classList.remove('open'); menu.setAttribute('aria-hidden', 'true');
    mBtn.setAttribute('aria-expanded', 'false'); $('.nm-txt').textContent = 'Menu';
    preview.classList.remove('show');
    lenis?.start();
  }
  mBtn.addEventListener('click', () => menu.classList.contains('open') ? closeMenu() : openMenu());
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  $$('.menu-links a').forEach(a => a.addEventListener('pointerenter', () => { pImg.src = a.dataset.img; preview.classList.add('show'); }));

  /* ---------- open status (Toronto time) ---------- */
  const hours = { 2: [9.5, 18], 3: [9.5, 18], 4: [9.5, 19], 5: [9.5, 18], 6: [9, 17] };
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fmt = h => { const hr = Math.floor(h), m = Math.round((h - hr) * 60); return `${((hr + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${hr >= 12 ? 'pm' : 'am'}`; };
  function status() {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const g = t => parts.find(p => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(g('weekday'));
    const now = +g('hour') + +g('minute') / 60;
    const t = hours[day];
    let text = '', open = false;
    if (t && now >= t[0] && now < t[1]) { open = true; text = `Open now, until ${fmt(t[1])}`; }
    else {
      for (let i = 0, d = day; i < 8; i++, d = (d + 1) % 7) {
        const h = hours[d];
        if (h && (i > 0 || now < h[0])) { text = `Closed now. Opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : names[d]} at ${fmt(h[0])}`; break; }
      }
    }
    $$('[data-open-status]').forEach(el => { el.textContent = text; el.classList.toggle('is-open', open); });
    $$('.hours tr').forEach(tr => tr.classList.toggle('today', +tr.dataset.day === day || (tr.dataset.day === '0' && day === 1)));
  }
  status(); setInterval(status, 60000);

  /* ---------- call bar ---------- */
  const bar = $('.callbar');
  const navEl = $('.nav');
  const onScroll = () => { bar.classList.toggle('show', scrollY > innerHeight * 0.8); navEl.classList.toggle('solid', scrollY > innerHeight * 0.6); };
  addEventListener('scroll', onScroll, { passive: true });

  if (!hasGsap) return;


  /* ---------- hero: the window ---------- */
  const pin = $('.hero-pin'), arch = $('.arch'), slidesH = $$('.hs'), archBar = $('.arch-bar i');
  const mobileQ = matchMedia('(max-width: 800px)');
  const st = { k: reduce ? 1 : 0, s: 0 };
  const lerp = (a, b, t) => a + (b - a) * t;
  function geo() {
    const W = pin.clientWidth, H = pin.clientHeight;
    if (mobileQ.matches) return { t: 0.46 * H - 0.23 * innerHeight, b: H - (0.46 * H + 0.23 * innerHeight), l: 0.19 * W, r: 0.19 * W, rad: 0.31 * W, br: 12, H };
    const hw = Math.max(120, Math.min(0.125 * W, 205)), hh = Math.min(0.34 * innerHeight, 310);
    return { t: H / 2 - hh, b: H / 2 - hh, l: W / 2 - hw, r: W / 2 - hw, rad: hw, br: 14, H };
  }
  function drawArch() {
    const g = geo(), k = st.k, s = st.s;
    const t0 = lerp(g.H - g.b, g.t, k);
    const t = lerp(t0, 0, s), b = lerp(g.b, 0, s), l = lerp(g.l, 0, s), r = lerp(g.r, 0, s);
    const rad = lerp(g.rad, 0, s), br = lerp(g.br, 0, s);
    arch.style.clipPath = `inset(${t}px ${r}px ${b}px ${l}px round ${rad}px ${rad}px ${br}px ${br}px)`;
    arch.style.setProperty('--shade', s);
  }
  drawArch();
  addEventListener('resize', drawArch);
  window.__heroIn = () => {
    gsap.to(st, { k: 1, duration: 1.6, ease: 'expo.inOut', onUpdate: drawArch });
    gsap.fromTo('.arch-inner', { scale: 1.35 }, { scale: 1, duration: 2.2, ease: 'expo.out' });
    startSlides();
  };
  if (reduce) { drawArch(); }

  let si = 0, slideTimer;
  function startSlides() {
    if (reduce || slideTimer) return;
    const next = () => {
      const prev = slidesH[si]; si = (si + 1) % slidesH.length; const nx = slidesH[si];
      gsap.set(nx, { opacity: 1, zIndex: 2, clipPath: 'inset(100% 0% 0% 0%)', scale: 1.18 });
      gsap.to(nx, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' });
      gsap.to(nx, { scale: 1, duration: 2.4, ease: 'expo.out', onComplete: () => { gsap.set(prev, { opacity: 0, zIndex: 0 }); gsap.set(nx, { zIndex: 1 }); } });
      gsap.fromTo(archBar, { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none' });
    };
    gsap.fromTo(archBar, { scaleX: 0 }, { scaleX: 1, duration: 5, ease: 'none' });
    slideTimer = setInterval(() => { if (scrollY < innerHeight * 1.5 && !document.hidden) next(); }, 5000);
  }
  if (!reduce) {
    const htl = gsap.timeline({ scrollTrigger: { trigger: pin, start: 'top top', end: '+=110%', scrub: 0.7, pin: true } });
    htl.to(st, { s: 1, ease: 'power2.inOut', onUpdate: drawArch }, 0)
       .to('.ht-l', { xPercent: -60, opacity: 0, ease: 'power2.in' }, 0)
       .to('.ht-r', { xPercent: 60, opacity: 0, ease: 'power2.in' }, 0)
       .to('.hero-meta, .hero-since, .arch-bar', { opacity: 0, y: 30, ease: 'power1.in', duration: .4 }, 0)
       .fromTo('.hero-full', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .35 }, .65);
  }
  if (fine && !reduce) {
    const ax = gsap.quickTo('.arch-inner', 'x', { duration: 1.2, ease: 'power3' }), ay = gsap.quickTo('.arch-inner', 'y', { duration: 1.2, ease: 'power3' });
    const tx = gsap.quickTo('.hero-title', 'x', { duration: 1.4, ease: 'power3' }), ty = gsap.quickTo('.hero-title', 'y', { duration: 1.4, ease: 'power3' });
    pin.addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      ax(-nx * 36); ay(-ny * 28); tx(nx * 18); ty(ny * 12);
    });
  }

  /* ---------- story: image trail ---------- */
  const trailZone = $('[data-trail]');
  if (fine && !reduce && trailZone) {
    const srcs = ['d194bef5-4362-4162-8173-2202caf2ffcd/IMG_0520.jpg', 'f7bb7a42-aca3-47c9-ba26-c4ed52eabd7e/Snapinsta.app_462879021_18426187411079802_730439468505863349_n_1080.jpg', 'fca3acf2-9361-4670-a23c-c26c1b080b88/IMG_0522.jpg', 'b5e94ea2-4d10-440b-a742-881110ab870d/Snapinsta.app_469047548_18434765416079802_8891563939150727606_n_1080.jpg', 'cf7b785a-153a-48db-8c6b-58889af5bc09/IMG_0524.jpg', '999dcc56-2ed7-4bd5-99b2-30b22d12216e/Snapinsta.app_463993559_18427050202079802_2918859680779361035_n_1080.jpg', 'aa185ffb-d529-460f-b5e3-3ed65ac0be1d/IMG_0517.jpg', '58638cc0-5369-43df-8738-42a40f18da01/Snapinsta.app_369884595_343650638245021_5240197523473131001_n_1080.jpg', '54b02f8a-bf5f-46d4-a424-5874cf2d2c69/Snapinsta.app_461713019_18423312694079802_5388779610610995974_n_1080.jpg', '1fa3cdc6-9c74-46ee-bcb0-a6225eda2af0/Snapinsta.app_344853370_766047851572182_7778056226285560148_n_1080.jpg'];
    const pool = srcs.map(p => { const im = new Image(); im.className = 'trail-img'; im.alt = ''; im.decoding = 'async'; im.src = IMG + p + '?format=500w'; trailZone.append(im); return im; });
    let pi = 0, lx = -999, ly = -999, z = 1;
    trailZone.addEventListener('pointermove', e => {
      const r = trailZone.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if (Math.hypot(x - lx, y - ly) < 110) return;
      lx = x; ly = y;
      const im = pool[pi = (pi + 1) % pool.length];
      gsap.killTweensOf(im);
      const w = im.offsetWidth || 180, h = w * 4 / 3;
      gsap.set(im, { x: x - w / 2, y: y - h / 2, zIndex: z++, opacity: 1, scale: .55, rotation: gsap.utils.random(-9, 9) });
      gsap.timeline().to(im, { scale: 1, duration: .6, ease: 'expo.out' }).to(im, { opacity: 0, y: `+=60`, scale: .85, duration: .9, ease: 'power2.in' }, .55);
    });
  }

  /* ---------- marquee ---------- */
  const mq = $('.mq-track');
  mq.innerHTML += mq.innerHTML;
  const mqTween = gsap.to(mq, { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
  if (lenis) lenis.on('scroll', ({ velocity }) => {
    const v = Math.min(Math.abs(velocity) / 8, 4);
    gsap.to(mqTween, { timeScale: (velocity < 0 ? -1 : 1) * (1 + v), duration: 0.3, overwrite: true });
  });

  const mm = gsap.matchMedia();

  /* ---------- story ---------- */
  const words = splitWords($('[data-words]'));
  mm.add('(min-width: 801px)', () => {
    if (reduce) { gsap.set(words, { opacity: 1 }); return; }
    const tl = gsap.timeline({ scrollTrigger: { trigger: '.story-pin', start: 'top top', end: '+=140%', scrub: 0.6, pin: true } });
    tl.to(words, { opacity: 1, stagger: 0.1, ease: 'none' }, 0)
      .fromTo('.ph1', { y: 200 }, { y: -160, ease: 'none' }, 0)
      .fromTo('.ph2', { y: 260 }, { y: -260, ease: 'none' }, 0)
      .fromTo('.ph3', { y: 160 }, { y: -120, ease: 'none' }, 0);
  });
  mm.add('(max-width: 800px)', () => {
    if (reduce) { gsap.set(words, { opacity: 1 }); return; }
    gsap.to(words, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '.story-text', start: 'top 80%', end: 'bottom 45%', scrub: 0.5 } });
  });
  $$('.count').forEach(el => {
    const to = +el.dataset.to, from = el.hasAttribute('data-plain') ? to - 40 : 0;
    const o = { v: from };
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => gsap.to(o, { v: to, duration: reduce ? 0 : 1.8, ease: 'expo.out', onUpdate: () => el.textContent = Math.round(o.v) }) });
  });

  /* ---------- services horizontal ---------- */
  mm.add('(min-width: 801px)', () => {
    const track = $('.svc-track');
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, { x: () => -dist(), ease: 'none', scrollTrigger: { trigger: '.svc-pin', start: 'top top', end: () => '+=' + dist(), scrub: 0.8, pin: true, invalidateOnRefresh: true, onUpdate: s => gsap.set('.svc-progress span', { scaleX: s.progress }) } });
    $$('.svc-card img').forEach(img => {
      gsap.fromTo(img, { xPercent: -8 }, { xPercent: 0, ease: 'none', scrollTrigger: { trigger: img.closest('.svc-card'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
    });
    $$('.svc-card figure').forEach(f => {
      gsap.fromTo(f, { clipPath: 'inset(100% 0 0 0 round 999px 999px 14px 14px)' }, { clipPath: 'inset(0% 0 0 0 round 999px 999px 14px 14px)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: f, containerAnimation: tween, start: 'left 92%' } });
    });
  });
  mm.add('(max-width: 800px)', () => {
    $$('.svc-card figure').forEach(f => {
      gsap.fromTo(f, { clipPath: 'inset(30% 10% 0 10% round 999px 999px 14px 14px)' }, { clipPath: 'inset(0% 0% 0 0% round 999px 999px 14px 14px)', ease: 'none', scrollTrigger: { trigger: f, start: 'top 95%', end: 'top 45%', scrub: true } });
    });
  });

  /* ---------- consult ---------- */
  const box = $('[data-consult]');
  const ans = {};
  const qs = $$('.cs-q', box), steps = $$('.cs-steps i', box), result = $('.cs-result', box);
  const S = {
    cut: ['Cut & Style', 'dfe9218a-ea06-421d-ad71-69cb8bef0676/IMG_0462.jpg'],
    colour: ['Colour & Blonding', 'bfe70991-31cf-4dfb-a163-13bd53a2bb02/IMG_0461.JPG'],
    smooth: ['Kerasilk keratin treatment', '14b051dd-ae90-4f67-b947-d4bf018f4cbf/IMG_0460.JPG'],
    event: ['Special-occasion styling', 'f6c3d66f-657d-48d1-aa9f-ba767e32f906/hairstyle-15.jpg'],
    men: ['Men’s Cut', '8dea7a75-2c7c-42ac-98d9-1d29b6d6d85f/IMG_0466.jpg'],
    volume: ['Perm', '2e5d0d88-5b25-468d-b90a-a312bad0b460/D739761A-2DCF-4939-9733-71DDDD628059.JPG'],
    treat: ['Hair Treatment', 'abf6516c-3d41-4414-b13a-04585f11102f/IMG_0297.JPG']
  };
  function match({ goal, length, care }) {
    let key = goal, why = '', who = '';
    const lenTxt = { short: 'short', medium: 'shoulder-length', long: 'long' }[length];
    if (goal === 'cut') {
      if (care === 'health') { key = 'cut'; why = `A fresh shape for ${lenTxt} hair, with a nourishing treatment to bring back moisture and shine.`; }
      else why = care === 'easy' ? `A tailored cut for ${lenTxt} hair, shaped to fall into place on its own.` : `A precision cut for ${lenTxt} hair, finished with styling that gets noticed.`;
      who = length === 'long' ? 'Ask for Nancy, who specializes in long hair.' : 'Ask for Gurminder, whose focus is cuts and styling.';
    } else if (goal === 'colour') {
      why = care === 'easy' ? 'Soft, hand-painted balayage that grows out gently, so you can go longer between visits.' : care === 'wow' ? 'Brighter blonding or high-contrast highlights for a real change.' : 'Rich, long-lasting colour paired with a nourishing treatment.';
      who = length === 'long' ? 'Ask for Nancy, who specializes in long hair, colour and balayage.' : care === 'wow' ? 'Ask for Ashley, who specializes in colour and highlights.' : 'Ask for Farah, who specializes in balayage and colour.';
    } else if (goal === 'smooth') {
      why = `Goldwell Kerasilk smooths frizz, strengthens and adds shine to ${lenTxt} hair, and it’s vegan and cruelty-free.`;
      who = 'Any of our senior stylists can take you through it. Charlene has 20+ years of experience.';
    } else if (goal === 'event') {
      why = length === 'short' ? 'A polished, camera-ready finish that lasts the whole event.' : 'Curls or an updo designed to make an entrance and last all night.';
      who = 'Ask for Gurminder, whose evening curls clients rave about.';
    } else if (goal === 'men') {
      why = care === 'wow' ? 'A sharper, more contemporary cut with precise detailing.' : 'A classic, clean cut that’s easy to keep looking sharp.';
      who = 'Ask for David or Joseph, trained in hairstyling and barbering.';
    } else if (goal === 'volume') {
      if (care === 'health') { key = 'treat'; why = 'Start with a nourishing treatment to build strength and shine, then talk perm options at your consultation.'; }
      else why = `A perm customized for ${lenTxt} hair, for lasting volume, texture and curl.`;
      who = 'Ask for Charlene, 22 years at Carusi.';
    }
    return { name: S[key][0], img: IMG + S[key][1] + '?format=750w', why, who };
  }
  function showQ(i) {
    qs.forEach((q, j) => q.classList.toggle('is-active', j === i));
    steps.forEach((s, j) => s.classList.toggle('on', j <= i));
    result.classList.remove('is-active');
  }
  qs.forEach((q, i) => q.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('button', q).forEach(x => x.classList.toggle('picked', x === b));
    ans[q.dataset.q] = b.dataset.v;
    setTimeout(() => {
      if (i < qs.length - 1) { showQ(i + 1); $('button', qs[i + 1]).focus({ preventScroll: true }); }
      else {
        const r = match(ans);
        $('img', result).src = r.img; $('img', result).alt = r.name;
        $('.cs-svc', result).textContent = r.name;
        $('.cs-why', result).textContent = r.why;
        $('.cs-with', result).textContent = r.who;
        qs.forEach(x => x.classList.remove('is-active'));
        steps.forEach(s => s.classList.add('on'));
        result.classList.add('is-active');
      }
    }, 260);
  }));
  $('.cs-restart', box).addEventListener('click', () => { $$('.picked', box).forEach(b => b.classList.remove('picked')); showQ(0); });

  /* ---------- keratin frizz canvas ---------- */
  const fc = $('.frizz'), fx = fc.getContext('2d');
  const kSteps = $$('.ker-steps li');
  let kp = 0, fW = 0, fH = 0, dpr = 1, fVisible = false;
  const N = 54, seeds = Array.from({ length: N }, (_, i) => ({ r1: Math.random() * 100, r2: Math.random() * 100, a: .6 + Math.random() * .8, hue: Math.random() }));
  function fSize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const r = fc.getBoundingClientRect(); fW = r.width; fH = r.height;
    fc.width = fW * dpr; fc.height = fH * dpr; fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  function fDraw(t) {
    fx.clearRect(0, 0, fW, fH);
    const p = kp;
    const base = p < .66 ? 1 - (p / .66) * .55 : .45;              // cleanse + apply calm it down
    const ironY = p < .66 ? -1 : ((p - .66) / .34) * (fH * 1.1);    // flat iron sweep
    const gloss = clamp((p - .66) / .34);
    const left = fW * 0.14, span = fW * 0.72, top = fH * 0.06, len = fH * 0.88;
    const coat = clamp((p - .33) / .33);                             // keratin coat in step 2
    for (let i = 0; i < N; i++) {
      const s = seeds[i];
      const x0 = left + (i / (N - 1)) * span;
      fx.beginPath();
      for (let k = 0; k <= 60; k++) {
        const y = top + (k / 60) * len;
        const tt = k / 60;
        const smooth = y < ironY ? 1 : 0;
        const f = smooth ? 0 : base;
        const fr = f * s.a * (Math.sin(tt * 38 + s.r1 + t * 1.3) * 9 + Math.sin(tt * 91 + s.r2 - t * .9) * 5 + Math.sin(tt * 17 + s.r1 * 2) * 14) * (0.3 + tt);
        const sway = Math.sin(t * .6 + i * .15 + tt * 2) * 3 * tt;
        const x = x0 + fr + sway + (1 - (smooth ? 1 : 0)) * f * Math.sin(i * 1.7 + s.r2) * 6 * tt;
        k ? fx.lineTo(x, y) : fx.moveTo(x, y);
      }
      const g = fx.createLinearGradient(0, top, 0, top + len);
      const c1 = `hsl(${24 + s.hue * 8},${38 + coat * 10}%,${16 + s.hue * 8}%)`;
      const c2 = `hsl(${30 + s.hue * 10},${42 + coat * 12}%,${30 + s.hue * 14 + gloss * 6}%)`;
      g.addColorStop(0, c1); g.addColorStop(1, c2);
      fx.strokeStyle = g; fx.lineWidth = 2.2 + gloss * .6; fx.lineCap = 'round'; fx.stroke();
    }
    // sheen band once smooth
    if (gloss > 0) {
      const sy = top + ((t * .12) % 1) * len;
      const gr = fx.createLinearGradient(0, sy - 60, 0, sy + 60);
      gr.addColorStop(0, 'rgba(255,240,205,0)'); gr.addColorStop(.5, `rgba(255,236,190,${.38 * gloss})`); gr.addColorStop(1, 'rgba(255,240,205,0)');
      fx.globalCompositeOperation = 'source-atop'; fx.fillStyle = gr; fx.fillRect(0, Math.min(sy - 60, ironY) , fW, 120); fx.globalCompositeOperation = 'source-over';
    }
    // keratin droplets in step 2
    if (p > .33 && p < .7) {
      const a = Math.sin(clamp((p - .33) / .37) * Math.PI);
      for (let i = 0; i < 26; i++) {
        const x = left + ((i * 37) % 100) / 100 * span;
        const y = top + (((i * 53 + t * 60) % 100) / 100) * len;
        fx.fillStyle = `rgba(212,173,102,${.55 * a})`; fx.beginPath(); fx.arc(x, y, 3, 0, 7); fx.fill();
      }
    }
    // the flat iron
    if (ironY > 0 && ironY < fH * 1.05) {
      fx.fillStyle = '#121b16';
      fx.beginPath(); fx.roundRect(left - 26, ironY - 16, span + 52, 32, 16); fx.fill();
      fx.fillStyle = '#d4ad66'; fx.fillRect(left - 6, ironY - 1, span + 12, 2);
    }
  }
  let fRaf = 0;
  const fLoop = t => { fDraw(reduce ? 0 : t / 1000); fRaf = fVisible ? requestAnimationFrame(fLoop) : 0; };
  new IntersectionObserver(([e]) => { fVisible = e.isIntersecting; if (fVisible && !fRaf) fRaf = requestAnimationFrame(fLoop); }).observe(fc);
  new ResizeObserver(fSize).observe(fc);
  fSize();
  ScrollTrigger.create({
    trigger: '.ker-pin', start: 'top top', end: '+=180%', pin: true, scrub: true,
    onUpdate: s => { kp = s.progress; const st = kp < .33 ? 0 : kp < .66 ? 1 : 2; kSteps.forEach((li, i) => li.classList.toggle('on', i === st)); }
  });

  /* ---------- team drag ---------- */
  const track = $('[data-drag]');
  let down = false, sx = 0, sl = 0, moved = false;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; track.classList.add('dragging'); });
  addEventListener('pointermove', e => { if (!down) return; const d = e.clientX - sx; if (Math.abs(d) > 4) moved = true; track.scrollLeft = sl - d; });
  addEventListener('pointerup', () => { down = false; track.classList.remove('dragging'); });
  track.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
  gsap.from('.tm', { x: 120, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: '.team-track', start: 'top 85%' } });

  /* ---------- reviews ---------- */
  const slides = $$('.lv'), barS = $('.lv-bar span'), lcI = $('.lc-i');
  slides.forEach(s => splitWords($('p', s)));
  let ri = 0, barTween;
  function showReview(n) {
    const prev = slides[ri];
    ri = (n + slides.length) % slides.length;
    const next = slides[ri];
    if (prev !== next) {
      gsap.to($$('.w', prev), { yPercent: -40, opacity: 0, duration: .5, stagger: .01, ease: 'power2.in', onComplete: () => prev.classList.remove('is-on') });
      next.classList.add('is-on');
      gsap.fromTo($$('.w', next), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1, stagger: .025, ease: 'expo.out', delay: .35 });
      gsap.fromTo($('footer', next), { opacity: 0 }, { opacity: 1, duration: .8, delay: .7 });
    }
    lcI.textContent = ri + 1;
    barTween?.kill();
    barTween = gsap.fromTo(barS, { scaleX: 0 }, { scaleX: 1, duration: 7, ease: 'none', onComplete: () => showReview(ri + 1) });
    if (!revVisible) barTween.pause();
  }
  let revVisible = false;
  ScrollTrigger.create({ trigger: '.love', start: 'top 75%', end: 'bottom 20%', onToggle: s => { revVisible = s.isActive; revVisible ? barTween?.resume() : barTween?.pause(); } });
  $('.lv-next').addEventListener('click', () => showReview(ri + 1));
  $('.lv-prev').addEventListener('click', () => showReview(ri - 1));
  showReview(0);

  /* ---------- gallery: drifting columns ---------- */
  const G = [
    'b927145e-6368-46d2-bd2a-f30ea4928acb/Snapinsta.app_354096427_1203938441007391_1356875795259522640_n_1080.jpg',
    'd194bef5-4362-4162-8173-2202caf2ffcd/IMG_0520.jpg',
    'f7bb7a42-aca3-47c9-ba26-c4ed52eabd7e/Snapinsta.app_462879021_18426187411079802_730439468505863349_n_1080.jpg',
    'fca3acf2-9361-4670-a23c-c26c1b080b88/IMG_0522.jpg',
    'b5e94ea2-4d10-440b-a742-881110ab870d/Snapinsta.app_469047548_18434765416079802_8891563939150727606_n_1080.jpg',
    'cf7b785a-153a-48db-8c6b-58889af5bc09/IMG_0524.jpg',
    '999dcc56-2ed7-4bd5-99b2-30b22d12216e/Snapinsta.app_463993559_18427050202079802_2918859680779361035_n_1080.jpg',
    'aa185ffb-d529-460f-b5e3-3ed65ac0be1d/IMG_0517.jpg',
    '58638cc0-5369-43df-8738-42a40f18da01/Snapinsta.app_369884595_343650638245021_5240197523473131001_n_1080.jpg',
    'fec2e0dc-3c09-4583-957b-0386bcd6db1c/Screenshot+2025-01-24+at+11.13.14%E2%80%AFAM.jpg',
    '54b02f8a-bf5f-46d4-a424-5874cf2d2c69/Snapinsta.app_461713019_18423312694079802_5388779610610995974_n_1080.jpg',
    '96968ae3-05c2-4ca1-a32f-7535ebb8717f/Screenshot+2025-01-24+at+11.11.24%E2%80%AFAM.jpg',
    '1fa3cdc6-9c74-46ee-bcb0-a6225eda2af0/Snapinsta.app_344853370_766047851572182_7778056226285560148_n_1080.jpg',
    '0c378358-b767-4dee-9b70-9f5041140d06/IMG_0540.jpg',
    '6d898ab4-078c-4c08-9f00-a4f672c2787a/Screenshot+2025-01-24+at+11.11.51%E2%80%AFAM.jpg',
    '3eae9da7-5e83-4097-a474-449f3e5e04c3/IMG_0457+2.jpg',
    '93b9ea9d-f8e6-4f65-816c-d93b7daae6da/IMG_0521.jpg',
    '2df4fdad-75d8-40d6-afc7-0dae68c64fe5/IMG_0458.jpg',
    'f9a59b06-db85-4f95-bb78-eef65fa26608/Snapinsta.app_464272062_18427058629079802_1438720076747083235_n_1080.jpg',
    'bad6fc52-8aed-4fd8-89ff-adeb0e16211f/Snapinsta.app_469032349_18434600437079802_6422075502298167501_n_1080.jpg',
    'f300e663-8009-4ae7-996c-c1f472cc09f6/Snapinsta.app_466859558_18431296318079802_5297756285845532747_n_1080.jpg',
    '14b051dd-ae90-4f67-b947-d4bf018f4cbf/IMG_0460.JPG'
  ];
  const wall = $('[data-gallery]');
  const ratios = ['4/5', '1/1', '3/4', '4/5', '2/3'];
  const nCols = innerWidth <= 800 ? 2 : 4;
  const colTweens = [];
  for (let c = 0; c < nCols; c++) {
    const col = document.createElement('div'); col.className = 'gcol';
    const items = G.filter((_, i) => i % nCols === c);
    const make = () => items.forEach((p, j) => {
      const idx = G.indexOf(p);
      const b = document.createElement('button'); b.type = 'button';
      b.style.setProperty('--ar', ratios[(idx + c) % ratios.length]);
      b.setAttribute('aria-label', `Open photo ${idx + 1} of ${G.length}`);
      const im = new Image(); im.loading = 'lazy'; im.decoding = 'async'; im.alt = ''; im.src = IMG + p + '?format=500w';
      b.append(im); b.addEventListener('click', () => openLb(idx)); col.append(b);
    });
    make(); make(); // duplicate for seamless loop
    wall.append(col);
    const dir = c % 2 ? 1 : -1;
    if (!reduce) {
      const tw = gsap.fromTo(col, { yPercent: dir < 0 ? 0 : -50 }, { yPercent: dir < 0 ? -50 : 0, ease: 'none', duration: 70 + c * 12, repeat: -1 });
      colTweens.push(tw);
    }
    $$('button', col).slice(items.length).forEach(b => b.setAttribute('tabindex', '-1'));
  }
  if (lenis) lenis.on('scroll', ({ velocity }) => {
    const v = 1 + Math.min(Math.abs(velocity) / 5, 6);
    colTweens.forEach(t => gsap.to(t, { timeScale: v, duration: .3, overwrite: true }));
  });
  wall.addEventListener('pointerenter', () => colTweens.forEach(t => gsap.to(t, { timeScale: .25, duration: .6, overwrite: true })));
  wall.addEventListener('pointerleave', () => colTweens.forEach(t => gsap.to(t, { timeScale: 1, duration: .6, overwrite: true })));

  const lb = $('.lightbox'), lbImg = $('img', lb);
  let cur = 0;
  const show = i => { cur = (i + G.length) % G.length; lbImg.src = IMG + G[cur] + '?format=1500w'; lbImg.alt = `Salon work, photo ${cur + 1} of ${G.length}`; };
  function openLb(i) { show(i); lb.showModal(); lenis?.stop(); }
  lb.addEventListener('close', () => lenis?.start());
  $('.lb-close', lb).onclick = () => lb.close();
  $('.lb-prev', lb).onclick = () => show(cur - 1);
  $('.lb-next', lb).onclick = () => show(cur + 1);
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let tx = 0;
  lb.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });

  /* ---------- section reveals that answer scroll ---------- */
  gsap.from('.bgbb-strip figure', { yPercent: 20, opacity: 0, duration: 1.4, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.bgbb-strip', start: 'top 85%' } });
  gsap.from('.visit-title', { yPercent: 30, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.visit', start: 'top 75%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
