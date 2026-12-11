/* Madras Marina — menu: instant search, category chips that follow your scroll, printed menu viewer */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cats = $$('.mcat'), chips = $$('.mchips a'), input = $('.msearch input'), none = $('.mnone');
  const chipBar = $('.mchips');

  /* names keep their original text so highlights can be undone */
  $$('.mi-n, .mi-d').forEach(el => el.dataset.o = el.textContent);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let t;
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 80); });
  function run() {
    const q = input.value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    let any = false;
    cats.forEach(c => {
      let hits = 0;
      $$('.mi', c).forEach(mi => {
        const ok = words.every(w => mi.dataset.s.includes(w));
        mi.hidden = !ok; if (ok) hits++;
        $$('.mi-n, .mi-d', mi).forEach(el => {
          el.innerHTML = words.length && ok ? el.dataset.o.replace(new RegExp(`(${words.map(esc).join('|')})`, 'gi'), '<mark>$1</mark>') : el.dataset.o;
        });
      });
      c.hidden = hits === 0; any = any || hits > 0;
      const chip = chips.find(ch => ch.dataset.c === c.id); if (chip) chip.classList.toggle('hide', hits === 0);
    });
    none.hidden = any;
  }

  /* chips highlight the category you're reading */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    chips.forEach(ch => ch.classList.toggle('on', ch.dataset.c === e.target.id));
    const on = chips.find(ch => ch.classList.contains('on'));
    if (on) chipBar.scrollTo({ left: on.offsetLeft - chipBar.clientWidth / 2 + on.offsetWidth / 2, behavior: 'smooth' });
  }), { rootMargin: '-35% 0px -60% 0px' });
  cats.forEach(c => io.observe(c));

  /* printed menu boards */
  const dlg = $('.boards'), view = $('.boards-view img'), bds = $$('.bd');
  const show = i => { const b = bds[i]; view.src = b.querySelector('img').src; view.alt = b.querySelector('img').alt; bds.forEach(x => x.classList.toggle('on', x === b)); };
  $('[data-boards]').addEventListener('click', () => { show(0); dlg.showModal(); });
  bds.forEach((b, i) => b.addEventListener('click', () => show(i)));
  $('.bx').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
})();
