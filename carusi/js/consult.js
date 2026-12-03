/* Carusi — Find your look */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const IMG = 'https://images.squarespace-cdn.com/content/v1/663e2b4ff955b05ff117e027/';
  const box = $('[data-consult]'), qs = $$('.cs-q', box), bars = $$('.cs-steps i', box), result = $('.cs-result', box);
  const ans = {};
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
    const len = { short: 'short', medium: 'shoulder-length', long: 'long' }[length];
    if (goal === 'cut') {
      why = care === 'easy' ? `A tailored cut for ${len} hair, shaped to fall into place on its own.` : care === 'wow' ? `A precision cut for ${len} hair, finished with styling that gets noticed.` : `A fresh shape for ${len} hair, paired with a nourishing treatment for moisture and shine.`;
      who = length === 'long' ? 'Ask for Nancy, who specializes in long hair.' : 'Ask for Gurminder, whose focus is cuts and styling.';
    } else if (goal === 'colour') {
      why = care === 'easy' ? 'Soft, hand-painted balayage that grows out gently, so you can go longer between visits.' : care === 'wow' ? 'Brighter blonding or high-contrast highlights for a real change.' : 'Rich, long-lasting colour paired with a nourishing treatment.';
      who = length === 'long' ? 'Ask for Nancy, who specializes in long hair, colour and balayage.' : care === 'wow' ? 'Ask for Ashley, who specializes in colour and highlights.' : 'Ask for Farah, who specializes in balayage and colour.';
    } else if (goal === 'smooth') {
      why = `Goldwell Kerasilk smooths frizz, strengthens and adds shine to ${len} hair. It’s vegan and cruelty-free.`;
      who = 'Any of our senior stylists can take you through it.';
    } else if (goal === 'event') {
      why = length === 'short' ? 'A polished, camera-ready finish that lasts the whole event.' : 'Curls or an updo designed to make an entrance and last all night.';
      who = 'Ask for Gurminder. Clients love her evening curls.';
    } else if (goal === 'men') {
      why = care === 'wow' ? 'A sharper, more contemporary cut with precise detailing.' : 'A classic, clean cut that’s easy to keep looking sharp.';
      who = 'Ask for David or Joseph, trained in hairstyling and barbering.';
    } else if (goal === 'volume') {
      if (care === 'health') { key = 'treat'; why = 'Start with a nourishing treatment to build strength and shine, then talk perm options at your consultation.'; }
      else why = `A perm customized for ${len} hair, for lasting volume, texture and curl.`;
      who = 'Ask for Charlene, 22 years at Carusi.';
    }
    const bookKey = { cut: 'cut', colour: 'colour', smooth: 'keratin', event: 'occasions', men: 'mens', volume: 'perms', treat: 'treatments' }[key];
    const sty = (who.match(/Ask for (Nancy|Gurminder|Ashley|Farah|Charlene|David or Joseph)/) || [])[1] || '';
    return { name: S[key][0], img: IMG + S[key][1] + '?format=750w', why, who, bookKey, sty };
  }
  function showQ(i) {
    qs.forEach((q, j) => q.classList.toggle('is-active', j === i));
    bars.forEach((b, j) => b.classList.toggle('on', j <= i));
    result.classList.remove('is-active');
  }
  qs.forEach((q, i) => {
    q.addEventListener('click', e => {
      const b = e.target.closest('.cs-opts button'); if (!b) return;
      $$('.cs-opts button', q).forEach(x => x.classList.toggle('picked', x === b));
      ans[q.dataset.q] = b.dataset.v;
      setTimeout(() => {
        if (i < qs.length - 1) { showQ(i + 1); $('.cs-opts button', qs[i + 1]).focus({ preventScroll: true }); return; }
        const r = match(ans);
        const img = $('img', result); img.src = r.img; img.alt = r.name;
        $('.cs-svc', result).textContent = r.name;
        $('.cs-why', result).textContent = r.why;
        $('.cs-with', result).textContent = r.who;
        const req = $('.cs-req', result);
        req.dataset.service = r.bookKey; req.dataset.stylist = r.sty || 'No preference';
        req.dataset.note = `Find your look match: ${r.name}. ${r.why}`;
        qs.forEach(x => x.classList.remove('is-active'));
        bars.forEach(b => b.classList.add('on'));
        result.classList.add('is-active');
        if (innerWidth < 860) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 240);
    });
    const back = $('.cs-back', q);
    back && back.addEventListener('click', () => showQ(i - 1));
  });
  $('.cs-restart', box).addEventListener('click', () => { $$('.picked', box).forEach(b => b.classList.remove('picked')); showQ(0); });
})();
