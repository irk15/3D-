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

  /* ---------- hero: drifting photo columns + rotating phrase ---------- */
  const wall = $('.h2-wall');
  const anims = [];
  $$('.hw-track').forEach((t, i) => {
    const up = i % 2 === 0;
    if (reduce || !t.animate) return;
    anims.push(t.animate([{ transform: `translateY(${up ? 0 : -50}%)` }, { transform: `translateY(${up ? -50 : 0}%)` }], { duration: 60000 + i * 14000, iterations: Infinity }));
  });
  let hover = false, boost = 0, lastY = scrollY, hb;
  const rate = () => anims.forEach(a => a.playbackRate = (hover ? .25 : 1) + boost);
  if (wall) {
    wall.addEventListener('pointerenter', () => { hover = true; rate(); });
    wall.addEventListener('pointerleave', () => { hover = false; rate(); });
  }
  addEventListener('scroll', () => { boost = Math.min(6, Math.abs(scrollY - lastY) / 6); lastY = scrollY; rate(); clearTimeout(hb); hb = setTimeout(() => { boost = 0; rate(); }, 140); }, { passive: true });
  if (fine && !reduce && wall) {
    const cols = $$('.hw-col');
    $('.hero2').addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
      cols.forEach((c, i) => c.style.transform = `translate(${nx * (10 + i * 8)}px, ${ny * (14 + i * 10)}px)`);
    });
  }
  const rot = $('[data-rotate]'), phrases = rot ? rot.dataset.rotate.split('|') : [];
  let pi = 0;
  if (rot && rot.animate && !reduce) setInterval(() => {
    if (document.hidden) return;
    pi = (pi + 1) % phrases.length;
    rot.animate([{ transform: 'none' }, { transform: 'translateY(-110%)' }], { duration: 500, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' }).onfinish = () => {
      rot.textContent = phrases[pi];
      rot.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
    };
  }, 3600);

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

})();
