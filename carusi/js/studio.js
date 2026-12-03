/* Carusi — Colour Studio: preview a technique and shades on a lock of hair */
(() => {
  const root = document.querySelector('.studio'); if (!root) return;
  const $ = (s, r = root) => r.querySelector(s);
  const $$ = (s, r = root) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $('.st-canvas'), cx = cv.getContext('2d'), stage = $('.st-stage');
  const st = { tech: 'balayage', base: $('[data-base][aria-checked="true"]').dataset.base, baseName: $('[data-base][aria-checked="true"]').dataset.name, ends: $('[data-ends][aria-checked="true"]').dataset.ends, endsName: $('[data-ends][aria-checked="true"]').dataset.name, melt: .45 };
  // displayed colours ease toward targets so changes feel like dye settling in
  const cur = { base: hex(st.base), ends: hex(st.ends), melt: st.melt, tech: { balayage: 1, highlights: 0, allover: 0 } };

  function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const tone = (c, k) => k >= 0 ? mix(c, [255, 248, 235], k) : mix(c, [8, 6, 4], -k);
  const css = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

  let W = 0, H = 0, N = 120;
  const strands = [];
  function build() {
    strands.length = 0;
    N = W < 520 ? 90 : 140;
    for (let i = 0; i < N; i++) strands.push({ u: Math.random(), j: Math.random() * 2 - 1, v: Math.random() * .22 - .11, ph: Math.random() * 6.28, len: .86 + Math.random() * .12, hl: Math.random() < .36, w: 1.4 + Math.random() * 1.8 });
    strands.sort((a, b) => a.v - b.v); // darker strands drawn first, lighter on top
  }
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  const ptr = { x: -1e3, y: -1e3, tx: -1e3, ty: -1e3, on: false };
  stage.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); ptr.tx = e.clientX - r.left; ptr.ty = e.clientY - r.top; if (!ptr.on) { ptr.x = ptr.tx; ptr.y = ptr.ty; } ptr.on = true; kick(); });
  stage.addEventListener('pointerleave', () => { ptr.on = false; kick(); });

  function draw(t) {
    cx.clearRect(0, 0, W, H);
    const top = H * .04, cxm = W / 2;
    const segs = 46;
    const tb = cur.tech.balayage, th = cur.tech.highlights, ta = cur.tech.allover;
    for (const s of strands) {
      const xt = cxm + (s.u - .5) * W * .34;                   // gathered at the crown
      const xb = cxm + (s.u - .5) * W * .86 + s.j * 18;        // fanning out at the ends
      const L = (H - top - H * .03) * s.len;
      cx.beginPath();
      for (let k = 0; k <= segs; k++) {
        const q = k / segs, y = top + q * L;
        let x = xt + (xb - xt) * (q * q * (3 - 2 * q));
        x += Math.sin(q * 5.2 + s.ph + t * .7) * 10 * q + Math.sin(q * 13 + s.ph * 2) * 3 * q * q; // soft wave, curl at the ends
        if (ptr.x > -500) { // comb: strands part around the pointer, below it more than above
          const dx = x - ptr.x, dy = y - ptr.y, f = Math.exp(-(dx * dx) / 2600 - (dy * dy) / 26000);
          x += Math.tanh(dx / 18) * f * 40 * clamp(.3 + q);
        }
        k ? cx.lineTo(x, y) : cx.moveTo(x, y);
      }
      // colour along the strand
      const g = cx.createLinearGradient(0, top, 0, top + L);
      const B = tone(cur.base, s.v), E = tone(cur.ends, s.v * .8 + .04);
      // balayage stops
      const m = clamp(cur.melt + s.v * .9 + s.j * .06, .02, .9);
      const stops = [];
      const push = (o, c) => stops.push([clamp(o), c]);
      // blend the three techniques by their current weights
      const at = o => {
        const bal = o < m ? B : o > m + .24 ? tone(E, .05) : mix(B, E, (o - m) / .24);
        const hiOn = s.hl ? (o < .05 ? mix(B, E, o / .05) : E) : mix(B, tone(B, .12), o);
        const all = o < .08 ? tone(E, -.18) : mix(tone(E, -.18), tone(E, .04), clamp((o - .08) / .5));
        return [0, 1, 2].map(i => bal[i] * tb + hiOn[i] * th + all[i] * ta);
      };
      [0, .05, .15, .3, .45, .6, .75, .9, 1].forEach(o => push(o, at(o)));
      stops.forEach(([o, c]) => g.addColorStop(o, css(c)));
      cx.strokeStyle = g; cx.lineWidth = s.w; cx.lineCap = 'round'; cx.globalAlpha = .96; cx.stroke();
    }
    cx.globalAlpha = 1;
    // sheen: a soft moving highlight that reads as healthy shine
    const sy = H * (.3 + Math.sin(t * .35) * .05);
    const gr = cx.createLinearGradient(0, sy - 60, 0, sy + 60);
    gr.addColorStop(0, 'rgba(255,248,235,0)'); gr.addColorStop(.5, 'rgba(255,248,235,.22)'); gr.addColorStop(1, 'rgba(255,248,235,0)');
    cx.save(); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = gr; cx.fillRect(0, sy - 60, W, 120); cx.restore();
  }

  // animation loop: runs while visible and something is changing (or idle sway)
  let raf = 0, vis = false;
  function step(now) {
    const k = .12;
    const tb = hex(st.base), te = hex(st.ends);
    cur.base = mix(cur.base, tb, k); cur.ends = mix(cur.ends, te, k); cur.melt += (st.melt - cur.melt) * k;
    for (const key in cur.tech) cur.tech[key] += ((st.tech === key ? 1 : 0) - cur.tech[key]) * k;
    if (ptr.on) { ptr.x += (ptr.tx - ptr.x) * .2; ptr.y += (ptr.ty - ptr.y) * .2; }
    else if (ptr.x > -500) { ptr.y += 30; if (ptr.y > H + 300) ptr.x = ptr.y = -1e3; }
    draw(reduce ? 0 : now / 1000);
    raf = vis && !reduce ? requestAnimationFrame(step) : 0;
  }
  const kick = () => { if (!raf && vis) raf = requestAnimationFrame(step); if (reduce) { Object.assign(cur, { base: hex(st.base), ends: hex(st.ends), melt: st.melt }); for (const key in cur.tech) cur.tech[key] = st.tech === key ? 1 : 0; draw(0); } };
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; kick(); }).observe(cv);
  new ResizeObserver(() => { size(); draw(0); }).observe(cv);
  size();

  // controls
  const radio = (btn, group) => { $$(group).forEach(b => b.setAttribute('aria-checked', b === btn ? 'true' : 'false')); };
  $$('[data-tech]').forEach(b => b.addEventListener('click', () => { radio(b, '[data-tech]'); st.tech = b.dataset.tech; update(); }));
  $$('[data-base]').forEach(b => b.addEventListener('click', () => { radio(b, '[data-base]'); st.base = b.dataset.base; st.baseName = b.dataset.name; update(); }));
  $$('[data-ends]').forEach(b => b.addEventListener('click', () => { radio(b, '[data-ends]'); st.ends = b.dataset.ends; st.endsName = b.dataset.name; update(); }));
  const melt = $('#st-melt');
  melt.addEventListener('input', () => { st.melt = melt.value / 100; update(); });

  function update() {
    root.dataset.tech = st.tech;
    $('.st-ends-l').innerHTML = (st.tech === 'allover' ? 'Your colour' : st.tech === 'highlights' ? 'Highlight shade' : 'Lightened ends') + `<b>${st.endsName}</b>`;
    const bl = $('.st-base-row .st-l'); bl.innerHTML = `Your base<b>${st.baseName}</b>`;
    const where = st.melt < .3 ? 'starting near the roots' : st.melt < .56 ? 'starting about halfway down' : 'on the ends only';
    const b = st.baseName.toLowerCase(), e = st.endsName.toLowerCase();
    const name = st.tech === 'balayage' ? `${st.baseName} to ${e} balayage, ${where}` : st.tech === 'highlights' ? `${st.endsName} highlights on ${b} hair` : `All-over ${e}`;
    $('.st-name').textContent = name.charAt(0).toUpperCase() + name.slice(1);
    $('.st-req').dataset.note = `Colour Studio idea: ${name}.`;
    kick();
  }
  update();
})();
