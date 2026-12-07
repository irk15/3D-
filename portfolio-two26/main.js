gsap.registerPlugin(ScrollTrigger);
const D = window.SITE, $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Smooth scroll ── */
const lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add(t => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();

/* ── Build content ── */
const grad = g => `linear-gradient(135deg,${g})`;
const m = $('#mTrack');
for (let r = 0; r < 4; r++) D.marquee.forEach(t => m.insertAdjacentHTML('beforeend', `<div class="m-item"><span>${t}</span><i></i></div>`));
$('#aboutPills').innerHTML = D.tags.map(t => `<span class="tag">${t}</span>`).join('');
$('#gallery').innerHTML = D.gallery.map(([l, g], i) => `<div class="g-item"><div class="bg" style="background:${grad(g)}"></div><div class="big">${l[0]}</div><span>${l}</span></div>`).join('');
$('#worksList').innerHTML = D.works.map(([n, c, a, b, l], i) => `
  <a class="work" href="#">
    <div class="w-frame">
      <div class="w-img a" style="background:${grad(a)}"><b>${l}</b></div>
      <div class="w-img b" style="background:${grad(b)}"><b>${l}</b></div>
      <span class="w-no">0${i + 1}</span><span class="w-arrow">↗</span>
    </div>
    <div class="w-info"><h3 class="w-name">${n}</h3><span class="w-cat">${c}</span></div>
  </a>`).join('');
$('#svcList').innerHTML = D.services.map(([a, b, d], i) => `
  <div class="svc"><span class="svc-n">0${i + 1}</span><h3 class="svc-t"><span>${a}</span><span>${b}</span></h3><p class="svc-d">${d}</p></div>`).join('');
$('#tStack').innerHTML = D.testimonials.map(([i, q, n, r]) => `
  <div class="t-card"><div class="t-av">${i}</div><div><p class="t-q">“${q}”</p><p class="t-by">${n} <span>/ ${r}</span></p></div></div>`).join('');
$('#faqList').innerHTML = D.faqs.map(([q, a]) => `
  <div class="faq-item"><button class="faq-q"><span>${q}</span><span class="faq-i">+</span></button><div class="faq-a"><p>${a}</p></div></div>`).join('');
const big = $('#bigRow');
for (let r = 0; r < 4; r++) big.insertAdjacentHTML('beforeend', `<span>Good looks</span><span class="o">included</span><span class="f">✺</span>`);

/* about: word split */
const at = $('#aboutText');
at.innerHTML = at.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');

/* ── Loader → intro ── */
const count = $('#loaderCount'), o = { v: 0 };
gsap.to(o, { v: 100, duration: reduce ? .1 : 1.8, ease: 'power2.inOut', onUpdate: () => count.textContent = Math.round(o.v),
  onComplete: () => {
    gsap.timeline()
      .to('#loader', { yPercent: -100, duration: 1, ease: 'power4.inOut' })
      .set('#loader', { display: 'none' })
      .add(() => { document.body.classList.remove('locked'); lenis.start(); }, '<.5')
      .to('#heroTitle .ln>span', { y: 0, duration: 1.2, stagger: .12, ease: 'power4.out' }, '<')
      .from('.hero-meta,.hero-foot', { opacity: 0, y: 30, duration: .9, stagger: .1, ease: 'power3.out' }, '<.3')
      .from('.nav>*', { y: -40, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out' }, '<')
      .from('.sticker', { scale: 0, rotate: -90, duration: 1, ease: 'back.out(1.7)' }, '<.2')
      .from('.hero-char', { opacity: 0, x: 80, duration: 1.1, ease: 'power3.out' }, '<');
  } });

/* ── Marquee (scroll-velocity aware) ── */
const mw = m.scrollWidth / 4;
const mt = gsap.to(m, { x: -mw, duration: 22, ease: 'none', repeat: -1 });
let boost = 1;
ScrollTrigger.create({ onUpdate: s => { boost = 1 + Math.min(Math.abs(s.getVelocity()) / 400, 6); mt.timeScale(s.direction * boost || 1); } });
gsap.ticker.add(() => { const ts = mt.timeScale(); mt.timeScale(ts + (Math.sign(ts || 1) - ts) * .05); });

/* ── About word reveal ── */
gsap.to('#aboutText .w', { opacity: 1, stagger: .04, ease: 'none', scrollTrigger: { trigger: '#aboutText', start: 'top 80%', end: 'bottom 45%', scrub: true } });
gsap.from('.tag', { y: 24, opacity: 0, stagger: .06, duration: .7, ease: 'back.out(1.6)', scrollTrigger: { trigger: '#aboutPills', start: 'top 90%' } });

/* ── Gallery parallax ── */
$$('.g-item').forEach((el, i) => {
  gsap.from(el, { y: 100, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } });
  gsap.to($('.bg', el), { yPercent: i % 2 ? -8 : 8, ease: 'none', scrollTrigger: { trigger: el, scrub: true } });
});

/* ── Section titles ── */
$$('.sec-title>span').forEach(el => gsap.from(el, { yPercent: 105, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } }));
$$('.work').forEach(el => gsap.from(el, { y: 90, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));
gsap.from('.keep-going', { y: 60, opacity: 0, duration: 1, scrollTrigger: { trigger: '.keep-going', start: 'top 85%' } });
$$('.svc').forEach(el => gsap.from(el, { opacity: 0, y: 40, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%' } }));

/* ── Stats ── */
ScrollTrigger.create({ trigger: '#stats', start: 'top 85%', once: true, onEnter: () => $$('#stats b[data-n]').forEach(b => {
  const t = +b.dataset.n, p = b.dataset.p || '', s = b.dataset.s || '', c = { v: 0 };
  gsap.to(c, { v: t, duration: 2, ease: 'power2.out', onUpdate: () => b.textContent = p + Math.round(c.v) + s });
}) });

/* ── Big text scroll-driven ── */
gsap.fromTo(big, { x: 0 }, { x: () => -(big.scrollWidth - innerWidth), ease: 'none', scrollTrigger: { trigger: '.big', start: 'top bottom', end: 'bottom top', scrub: .6, invalidateOnRefresh: true } });

/* ── Testimonial stack scale ── */
$$('.t-card').forEach((c, i, all) => {
  if (i === all.length - 1) return;
  gsap.to(c, { scale: .94, opacity: .85, ease: 'none', scrollTrigger: { trigger: all[i + 1], start: 'top 75%', end: 'top 15%', scrub: true } });
});

/* ── Hero parallax ── */
gsap.to('.hero-title', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
gsap.to('.hero-char', { yPercent: -20, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

/* ── Footer reveal ── */
gsap.from('#fCta .ln>span', { yPercent: 105, stagger: .1, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: '#fCta', start: 'top 85%' } });
gsap.from('.f-mark', { yPercent: 40, ease: 'none', scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

/* ── Nav hides on scroll down ── */
let last = 0;
lenis.on('scroll', ({ scroll }) => { $('#nav').classList.toggle('hide', scroll > last && scroll > 200); last = scroll; });

/* ── FAQ accordion ── */
$$('.faq-item').forEach(it => $('.faq-q', it).addEventListener('click', () => {
  const open = it.classList.contains('open');
  $$('.faq-item.open').forEach(x => { x.classList.remove('open'); gsap.to($('.faq-a', x), { height: 0, duration: .5, ease: 'power3.inOut' }); });
  if (!open) { it.classList.add('open'); gsap.to($('.faq-a', it), { height: 'auto', duration: .6, ease: 'power3.out', onComplete: () => ScrollTrigger.refresh() }); }
}));

/* ── Contact overlay ── */
const ct = $('#contact'); let ctOpen = false;
function toggleContact() {
  ctOpen = !ctOpen;
  if (ctOpen) {
    gsap.set(ct, { visibility: 'visible' }); lenis.stop();
    gsap.to(ct, { clipPath: 'inset(0 0 0% 0)', duration: .9, ease: 'power4.inOut' });
    gsap.from('.contact h2 span,.contact-mail,.contact-soc a', { yPercent: 60, opacity: 0, stagger: .07, duration: .9, delay: .35, ease: 'power3.out' });
  } else {
    gsap.to(ct, { clipPath: 'inset(0 0 100% 0)', duration: .8, ease: 'power4.inOut', onComplete: () => { gsap.set(ct, { visibility: 'hidden' }); lenis.start(); } });
  }
}
$$('[data-contact]').forEach(b => b.addEventListener('click', toggleContact));
addEventListener('keydown', e => { if (e.key === 'Escape' && ctOpen) toggleContact(); });

/* ── Anchors ── */
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const h = a.getAttribute('href'); if (h === '#') return e.preventDefault();
  const t = h === '#top' ? 0 : $(h); if (t === null) return;
  e.preventDefault(); lenis.scrollTo(t, { duration: 1.5 });
}));

/* ── Custom cursor ── */
const cur = $('#cursor'); let mx = 0, my = 0, cx = 0, cy = 0;
addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });
gsap.ticker.add(() => { cx += (mx - cx) * .2; cy += (my - cy) * .2; cur.style.left = cx + 'px'; cur.style.top = cy + 'px'; });
document.addEventListener('mouseover', e => {
  const t = e.target;
  if (t.closest('.work')) { cur.classList.add('big'); cur.textContent = 'View'; }
  else { cur.classList.remove('big'); cur.textContent = ''; cur.classList.toggle('link', !!t.closest('a,button,.svc,.tag')); }
});

/* ── Magnetic pills ── */
$$('.pill').forEach(p => {
  p.addEventListener('mousemove', e => { const r = p.getBoundingClientRect(); gsap.to(p, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4 }); });
  p.addEventListener('mouseleave', () => gsap.to(p, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' }));
});

/* ── Green-screen videos on canvas ── */
$$('.chroma').forEach(wrap => {
  const v = document.createElement('video');
  Object.assign(v, { src: wrap.dataset.src, loop: true, muted: true, playsInline: true });
  v.setAttribute('playsinline', '');
  const cv = document.createElement('canvas'); wrap.appendChild(cv);
  const cx2 = cv.getContext('2d', { willReadFrequently: true });
  let on = false, n = 0;
  v.addEventListener('loadeddata', () => { cv.width = v.videoWidth; cv.height = v.videoHeight; });
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !on) { on = true; v.play().catch(() => {}); draw(); } else if (!e.isIntersecting) { on = false; v.pause(); }
  }), { threshold: .1 }).observe(wrap);
  function draw() {
    if (!on) return;
    if (++n % 2 === 0 && v.readyState >= 2 && cv.width) {
      cx2.drawImage(v, 0, 0, cv.width, cv.height);
      const f = cx2.getImageData(0, 0, cv.width, cv.height), d = f.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        if (g > 80 && g > r * 1.3 && g > b * 1.3) d[i + 3] = 0;
        else if (g > 60 && g > r * 1.15 && g > b * 1.15) d[i + 3] = 128;
      }
      cx2.putImageData(f, 0, 0);
    }
    requestAnimationFrame(draw);
  }
});
