/* Desi Chaapwala — menu search, veg filter, section chips */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const q = $('[data-search]'), veg = $('[data-veg]'), empty = $('[data-empty]');
  const cats = $$('.mcat'), chips = $$('.mchips a');
  const names = new Map($$('.mi').map(li => [li, li.querySelector('.mi-n span').textContent]));
  const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function filter() {
    const term = q.value.trim().toLowerCase(), vOnly = veg.checked;
    let any = false;
    cats.forEach(c => {
      let n = 0;
      c.querySelectorAll('.mi').forEach(li => {
        const ok = (!term || li.dataset.q.includes(term)) && (!vOnly || li.dataset.k !== 'nv');
        li.hidden = !ok; if (ok) n++;
        const sp = li.querySelector('.mi-n span'), raw = names.get(li);
        sp.innerHTML = term && ok ? raw.replace(new RegExp(`(${escRe(term)})`, 'ig'), '<mark>$1</mark>') : raw;
      });
      c.hidden = !n; if (n) any = true;
      const chip = chips.find(a => a.getAttribute('href') === '#' + c.id); if (chip) chip.hidden = !n;
    });
    empty.hidden = any;
  }
  q.addEventListener('input', filter); veg.addEventListener('change', filter);
  /* chip scrollspy */
  const bar = $('.mchips');
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    chips.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    const on = chips.find(a => a.classList.contains('on')); on && bar.scrollTo({ left: on.offsetLeft - 20, behavior: 'smooth' });
  }), { rootMargin: '-35% 0px -60% 0px' });
  cats.forEach(c => io.observe(c));
})();
