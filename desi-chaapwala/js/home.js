/* Desi Chaapwala — home interactions */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* hero plate — tap a dish, swipe the plate, or let it cycle */
  const plate = $('[data-plate]');
  if (plate) {
    const imgs = $$('.pl-img', plate), btns = $$('.pl-b'), tag = $('.pl-tag', plate);
    const nm = $('[data-pl-name]'), pr = $('[data-pl-price]');
    let cur = 0, auto = !reduce, timer;
    const show = i => {
      i = (i + imgs.length) % imgs.length; if (i === cur) return;
      imgs[cur].classList.remove('on'); imgs[cur].classList.add('out');
      const old = imgs[cur]; setTimeout(() => old.classList.remove('out'), 900);
      imgs[i].classList.add('on'); cur = i;
      btns.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
      nm.textContent = btns[i].dataset.name; pr.textContent = btns[i].dataset.price;
      tag.classList.remove('pop'); void tag.offsetWidth; tag.classList.add('pop');
    };
    const stop = () => { auto = false; clearInterval(timer); };
    btns.forEach((b, i) => b.addEventListener('click', () => { stop(); show(i); }));
    if (auto) timer = setInterval(() => document.visibilityState === 'visible' && show(cur + 1), 3800);
    let sx = null;
    plate.addEventListener('pointerdown', e => { sx = e.clientX; });
    plate.addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 40) { stop(); show(cur + (d < 0 ? 1 : -1)); } });
    /* ring spins faster while scrolling */
    const ring = $('.ring', plate); let rot = 0, lastY = scrollY, sp = 0;
    if (!reduce && ring) {
      ring.style.animation = 'none';
      const loop = () => { const dy = scrollY - lastY; lastY = scrollY; sp += (dy * 0.25 - sp) * 0.1; rot += 0.22 + sp; ring.style.transform = `rotate(${rot}deg)`; requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  /* rails */
  $$('[data-rail]').forEach(r => {
    const rollers = r.hasAttribute('data-roll') ? $$('.rl-img', r) : null;
    window.dcRail(r, rollers ? x => rollers.forEach(el => el.style.setProperty('--rot', `${x * -0.9}deg`)) : null);
  });

  /* momo picker */
  const list = $('.mo-list');
  if (list) {
    const imgs = $$('.mo-img'), bs = $$('.mo-b', list), steam = $('.steam');
    const pick = i => {
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      bs.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
      steam.classList.remove('go'); void steam.offsetWidth; steam.classList.add('go');
    };
    bs.forEach((b, i) => { b.addEventListener('click', () => pick(i)); if (matchMedia('(hover: hover)').matches) b.addEventListener('pointerenter', () => !b.classList.contains('on') && pick(i)); });
  }
})();
