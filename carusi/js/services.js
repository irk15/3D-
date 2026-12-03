/* Carusi — services page: jump nav + keratin "frizz to glass" scene */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  /* jump nav highlights the section you're reading */
  const links = $$('.jump a');
  const jio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    const on = links.find(a => a.classList.contains('on'));
    const bar = on && on.parentElement;
    if (on) bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: 'smooth' });
  }), { rootMargin: '-45% 0px -50% 0px' });
  $$('.svc, .studio, .ker').forEach(s => jio.observe(s));

  /* keratin canvas */
  const fc = $('.frizz'), fx = fc.getContext('2d'), stepsEl = $('.ker-steps'), steps = $$('.ker-steps li');
  let kp = 0, W = 0, H = 0, vis = false, raf = 0;
  const N = 56;
  const seeds = Array.from({ length: N }, () => ({ a: Math.random() * 100, b: Math.random() * 100, amp: .6 + Math.random() * .8, tone: Math.random() }));
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = fc.getBoundingClientRect();
    W = r.width; H = r.height; fc.width = W * dpr; fc.height = H * dpr; fx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function progress() {
    const r = stepsEl.getBoundingClientRect();
    kp = clamp((innerHeight * .55 - r.top) / r.height);
    const st = kp < .34 ? 0 : kp < .67 ? 1 : 2;
    steps.forEach((li, i) => li.classList.toggle('on', i === st && kp > 0.001 || (kp <= 0.001 && i === 0)));
  }
  function draw(t) {
    fx.clearRect(0, 0, W, H);
    const p = kp;
    const calm = p < .67 ? 1 - (p / .67) * .55 : .45;          // cleanse + apply calm the frizz
    const iron = p < .67 ? -1 : ((p - .67) / .33) * H * 1.08;   // flat iron sweep
    const gloss = clamp((p - .67) / .33), coat = clamp((p - .34) / .33);
    const left = W * .12, span = W * .76, top = H * .07, len = H * .86;
    fx.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const s = seeds[i], x0 = left + (i / (N - 1)) * span;
      fx.beginPath();
      for (let k = 0; k <= 64; k++) {
        const tt = k / 64, y = top + tt * len, smooth = y < iron;
        const f = smooth ? 0 : calm * s.amp;
        const fr = f * (Math.sin(tt * 36 + s.a + t * 1.2) * 8 + Math.sin(tt * 88 + s.b - t * .8) * 4.5 + Math.sin(tt * 15 + s.a * 2) * 13) * (.3 + tt);
        const sway = Math.sin(t * .5 + i * .14 + tt * 2) * 2.5 * tt;
        const x = x0 + fr + sway;
        k ? fx.lineTo(x, y) : fx.moveTo(x, y);
      }
      const g = fx.createLinearGradient(0, top, 0, top + len);
      g.addColorStop(0, `hsl(${24 + s.tone * 8},${36 + coat * 10}%,${15 + s.tone * 8}%)`);
      g.addColorStop(1, `hsl(${30 + s.tone * 10},${40 + coat * 14}%,${29 + s.tone * 14 + gloss * 6}%)`);
      fx.strokeStyle = g; fx.lineWidth = 2.3 + gloss * .5; fx.stroke();
    }
    if (gloss > 0) { // moving sheen once smooth
      const sy = top + ((t * .12) % 1) * len, band = 70;
      const gr = fx.createLinearGradient(0, sy - band, 0, sy + band);
      gr.addColorStop(0, 'rgba(255,238,200,0)'); gr.addColorStop(.5, `rgba(255,236,190,${.42 * gloss})`); gr.addColorStop(1, 'rgba(255,238,200,0)');
      fx.save(); fx.globalCompositeOperation = 'source-atop'; fx.fillStyle = gr; fx.fillRect(0, sy - band, W, band * 2); fx.restore();
    }
    if (p > .3 && p < .72) { // keratin drops
      const a = Math.sin(clamp((p - .3) / .42) * Math.PI);
      fx.fillStyle = `rgba(207,167,101,${.6 * a})`;
      for (let i = 0; i < 28; i++) {
        const x = left + ((i * 37) % 100) / 100 * span, y = top + (((i * 53 + t * 55) % 100) / 100) * len;
        fx.beginPath(); fx.arc(x, y, 3.2, 0, 7); fx.fill();
      }
    }
    if (iron > 0 && iron < H * 1.05) { // the flat iron
      fx.fillStyle = '#131c17';
      fx.beginPath(); fx.roundRect ? fx.roundRect(left - 24, iron - 15, span + 48, 30, 15) : fx.rect(left - 24, iron - 15, span + 48, 30); fx.fill();
      fx.fillStyle = '#cfa765'; fx.fillRect(left - 4, iron - 1, span + 8, 2);
    }
  }
  const loop = now => { draw(reduce ? 0 : now / 1000); raf = vis && !reduce ? requestAnimationFrame(loop) : 0; };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(loop); }).observe(fc);
  new ResizeObserver(() => { size(); draw(0); }).observe(fc);
  addEventListener('scroll', () => { progress(); if (reduce) draw(0); }, { passive: true });
  size(); progress();
})();
