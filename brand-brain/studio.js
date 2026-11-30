// Brand Brain Studio: locked templates. Colours, fonts, margins, and logo all come from brand.json.
import { fontStack, contrast, bestText, validateCopy, draftCopy, hasKey, roles, logoParts, getLogoImg } from './brand.js';

const rr = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
};

function drawCover(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  ctx.restore();
}

function wrap(ctx, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(/\s+/).filter(Boolean)) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width <= maxW || !line) line = t; else { out.push(line); line = w; }
  }
  if (line) out.push(line);
  return out;
}

function fit(ctx, text, font, maxW, maxH, maxSize, minSize, lh, maxLines) {
  for (let s = Math.round(maxSize); s >= minSize; s -= 2) {
    ctx.font = font(s);
    const lines = wrap(ctx, text, maxW);
    if (lines.length <= maxLines && lines.length * s * lh <= maxH && lines.every(l => ctx.measureText(l).width <= maxW)) return { size: s, lines, ok: true };
  }
  ctx.font = font(Math.round(minSize));
  return { size: Math.round(minSize), lines: wrap(ctx, text, maxW).slice(0, maxLines), ok: false };
}

export function drawLogo(ctx, brand, x, baseline, targetW, fg, accent, bg, centerY) {
  const img = bg ? getLogoImg(brand, bg) : null;
  if (img) {
    const h = targetW * img.naturalHeight / img.naturalWidth;
    ctx.drawImage(img, x, centerY != null ? centerY - h / 2 : baseline - h, targetW, h);
    return { w: targetW, size: h, cap: h };
  }
  const f = brand.fonts.heading, stack = fontStack(f), parts = logoParts(brand);
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  ctx.font = `${f.weight} 100px ${stack}`;
  const total = parts.reduce((s, p) => s + ctx.measureText(p.text).width, 0);
  const size = 100 * targetW / total, cap = size * 0.7;
  if (centerY != null) baseline = centerY + cap / 2;
  ctx.font = `${f.weight} ${size}px ${stack}`;
  let cx = x;
  parts.forEach(p => { ctx.fillStyle = p.accent ? accent : fg; ctx.fillText(p.text, cx, baseline); cx += ctx.measureText(p.text).width; });
  ctx.restore();
  return { w: targetW, size, cap };
}

// Abstract furniture illustration drawn only with brand colours, so templates have an image without external assets.
export function makeSampleArt(brand, seed, w, h, avoidHex) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h));
  const x = c.getContext('2d');
  const col = brand.colors, R = roles(brand);
  let names = Object.keys(col).filter(k => col[k].toLowerCase() !== (avoidHex || '').toLowerCase());
  const noInk = names.filter(k => col[k] !== R.ink);
  if (noInk.length >= 2) names = noInk;
  const bg = col[names[Math.abs(seed) % names.length]];
  const all = Object.values(col);
  const ink = bestText(bg, all);
  const others = all.filter(h => h.toLowerCase() !== bg.toLowerCase() && h.toLowerCase() !== ink.toLowerCase());
  const soft = others.length ? others.sort((a, b) => Math.abs(contrast(bg, a) - 2) - Math.abs(contrast(bg, b) - 2))[0] : ink;
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  const W = c.width, H = c.height;
  // floor band
  x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, H * 0.74, W, H * 0.26);
  // arch window
  const aw = W * 0.26, ax = W * (0.12 + (seed % 3) * 0.28), ay = H * 0.12, ah = H * 0.5;
  x.fillStyle = soft; x.globalAlpha = 0.9;
  x.beginPath(); x.moveTo(ax, ay + ah); x.lineTo(ax, ay + aw / 2); x.arc(ax + aw / 2, ay + aw / 2, aw / 2, Math.PI, 0); x.lineTo(ax + aw, ay + ah); x.closePath(); x.fill();
  x.globalAlpha = 1;
  // sofa
  const sw = W * 0.5, sh = H * 0.2, sx = W * (0.5 - 0.25) + (seed % 2 ? W * 0.12 : -W * 0.06), sy = H * 0.6;
  x.fillStyle = ink;
  rr(x, sx, sy, sw, sh, sh * 0.35); x.fill();                    // seat
  rr(x, sx - sw * 0.06, sy - sh * 0.45, sw * 0.14, sh * 1.45, sh * 0.3); x.fill(); // left arm
  rr(x, sx + sw * 0.92, sy - sh * 0.45, sw * 0.14, sh * 1.45, sh * 0.3); x.fill(); // right arm
  rr(x, sx + sw * 0.05, sy - sh * 0.7, sw * 0.9, sh * 0.8, sh * 0.35); x.fill();   // back
  x.fillRect(sx + sw * 0.04, sy + sh, sw * 0.03, sh * 0.35); x.fillRect(sx + sw * 0.93, sy + sh, sw * 0.03, sh * 0.35);
  // lamp
  const lx = W * (seed % 2 ? 0.1 : 0.88);
  x.strokeStyle = ink; x.lineWidth = Math.max(2, W * 0.005);
  x.beginPath(); x.moveTo(lx, H * 0.82); x.lineTo(lx, H * 0.34); x.stroke();
  x.fillStyle = soft; x.beginPath(); x.arc(lx, H * 0.3, W * 0.045, Math.PI, 0); x.lineTo(lx + W * 0.055, H * 0.36); x.lineTo(lx - W * 0.055, H * 0.36); x.closePath(); x.fill();
  return c;
}

export function renderTemplate(brand, opts) {
  const { format = 'post', pair = 0, headline = '', subline = '', cta = '', image = null, art = null } = opts;
  const fmt = brand.layout.formats[format];
  const W = fmt.w, H = fmt.h;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const P = brand.approvedPairs[pair % brand.approvedPairs.length];
  const bg = brand.colors[P.bg], fg = brand.colors[P.fg];
  const ac = contrast(brand.colors[P.accent], bg) >= 3 ? brand.colors[P.accent] : fg;
  const hStack = fontStack(brand.fonts.heading), bStack = fontStack(brand.fonts.body);
  const warnings = [];
  const R = roles(brand);

  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const m = Math.round(W * brand.layout.marginRatio);
  const safeBottom = format === 'story' ? Math.round(H * 0.12) : 0; // keep clear of story UI
  const bottomY = H - m - safeBottom;                                // logo baseline
  const rowH = Math.round(W * 0.06);
  const hasImg = !!(image || art !== null);
  const ctaSize = Math.round(W * 0.026), ctaH = ctaSize * 2.3;
  // In a banner with a photo panel the button would collide with the photo, so it stacks above the logo.
  const stackCta = !!cta && format === 'banner' && hasImg;
  const pillBottom = bottomY - rowH * 0.75;
  const textBottom = stackCta ? pillBottom - ctaH - m * 0.3 : bottomY - rowH - m * 0.5;
  let imgR = null, textR;
  if (format === 'banner') {
    const split = Math.round(W * 0.56);
    if (hasImg) imgR = { x: split, y: m, w: W - split - m, h: H - 2 * m };
    textR = { x: m, y: m, w: (hasImg ? split - m * 1.5 : W - 2 * m) - m * 0, h: textBottom - m };
    if (hasImg) textR.w = split - m * 1.5 - m;
  } else {
    const imgH = Math.round(H * (format === 'story' ? 0.38 : 0.46));
    if (hasImg) imgR = { x: m, y: m, w: W - 2 * m, h: imgH };
    const top = hasImg ? m + imgH + m * 0.9 : m * 1.6;
    textR = { x: m, y: top, w: W - 2 * m, h: textBottom - top };
  }

  if (imgR) {
    const src = image || makeSampleArt(brand, art, imgR.w, imgR.h, bg);
    drawCover(ctx, src, imgR.x, imgR.y, imgR.w, imgR.h);
  }

  // accent rule + text
  const rule = Math.round(W * 0.035);
  ctx.fillStyle = ac; ctx.fillRect(textR.x, textR.y, Math.round(W * 0.06), Math.max(3, Math.round(W * 0.004)));
  const inner = { x: textR.x, y: textR.y + rule, w: textR.w, h: textR.h - rule };
  ctx.fillStyle = fg; ctx.textBaseline = 'alphabetic';
  const hf = brand.fonts.heading, bf = brand.fonts.body;
  const lh = 1.08;
  let yEnd = inner.y;
  if (headline) {
    const hMax = subline ? inner.h * 0.66 : inner.h;
    const head = fit(ctx, headline, s => `${hf.weight} ${s}px ${hStack}`, inner.w, hMax, W * (format === 'banner' ? 0.07 : 0.1), W * 0.035, lh, 4);
    if (!head.ok) warnings.push('Headline is too long to fit this format.');
    ctx.font = `${hf.weight} ${head.size}px ${hStack}`;
    head.lines.forEach((l, i) => ctx.fillText(l, inner.x, inner.y + head.size * 0.9 + i * head.size * lh));
    yEnd = inner.y + head.lines.length * head.size * lh;
  }
  if (subline) {
    const gap = W * 0.02;
    const avail = textBottom - (yEnd + gap);
    const sub = fit(ctx, subline, s => `${bf.weight} ${s}px ${bStack}`, inner.w, Math.max(avail, 10), W * 0.032, W * 0.02, 1.45, 4);
    if (!sub.ok || avail < W * 0.02) warnings.push('Subline does not fit this format.');
    ctx.font = `${bf.weight} ${sub.size}px ${bStack}`;
    ctx.globalAlpha = 0.85;
    sub.lines.forEach((l, i) => ctx.fillText(l, inner.x, yEnd + gap + sub.size * 0.9 + i * sub.size * 1.45));
    ctx.globalAlpha = 1;
  }

  // bottom row: logo left, button right
  const logoW = Math.round(W * Math.max(brand.logo.minWidthRatio, 0.2));
  const logo = drawLogo(ctx, brand, m, bottomY, logoW, fg, ac, bg);
  if (cta) {
    const size = ctaSize;
    ctx.font = `600 ${size}px ${bStack}`;
    const tw = ctx.measureText(cta).width, padX = size * 1.1, h = ctaH, w = tw + padX * 2;
    const x = stackCta ? m : W - m - w;
    const cy = stackCta ? pillBottom - h / 2 : bottomY - logo.cap / 2, y = cy - h / 2;
    const fill = contrast(brand.colors[P.accent], bg) >= 3 ? brand.colors[P.accent] : fg;
    ctx.fillStyle = fill; rr(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.fillStyle = bestText(fill, [bg, fg, R.light, R.ink]);
    ctx.textBaseline = 'middle'; ctx.fillText(cta, x + padX, cy + size * 0.05); ctx.textBaseline = 'alphabetic';
    if (!stackCta && x < m + logoW + m * 0.5) warnings.push('Button is too close to the logo; shorten the button text.');
  }
  return { canvas, warnings };
}

export function initStudio(brand, root) {
  const formats = Object.keys(brand.layout.formats);
  const sm = (brand.samples && brand.samples.studio) || { headline: brand.tagline, subline: brand.name, cta: 'Learn more' };
  const state = {
    format: 'post', pair: 0,
    headline: sm.headline, subline: sm.subline, cta: sm.cta,
    image: null, art: 1
  };
  const c = brand.colors;
  root.innerHTML = `
    <h2>Studio: make on-brand pieces that can't go off-brand</h2>
    <p class="lede">Colours, fonts, margins and the logo are locked to the rulebook. You only fill the blanks, and the copy is checked against the voice rules before you can export.</p>
    <div class="studio">
      <div class="card">
        <label class="f" style="margin-top:0">Brief (optional)</label>
        <div class="row" style="flex-wrap:nowrap"><input class="in" id="brief" placeholder="e.g. Cosy sofas for the cold months"><button class="btn small" id="draft">Draft copy</button></div>
        <div id="draftmsg" style="font-size:.8rem;color:var(--muted);margin-top:6px"></div>
        <label class="f">Format</label>
        <select class="in" id="fmt">${formats.map(f => `<option value="${f}">${f} (${brand.layout.formats[f].w}&times;${brand.layout.formats[f].h})</option>`).join('')}</select>
        <label class="f">Colour pair</label>
        <div class="pair-pick" id="pairs">${brand.approvedPairs.map((p, i) => `<button data-i="${i}" style="background:${c[p.bg]};color:${c[p.fg]}">${p.name}</button>`).join('')}</div>
        <label class="f">Headline</label><input class="in" id="hl">
        <label class="f">Subline</label><textarea class="in" id="sub"></textarea>
        <label class="f">Button</label><input class="in" id="cta">
        <label class="f">Image</label>
        <div class="row"><button class="btn small" id="art">Sample art</button><button class="btn small" id="upl">Upload photo</button><button class="btn small" id="noimg">No image</button><input type="file" id="file" accept="image/*" hidden></div>
        <div class="issues" id="issues"></div>
        <div class="row" style="margin-top:18px">
          <button class="btn primary" id="dl">Download PNG</button>
          <button class="btn" id="dlall">All formats</button>
          <button class="btn" id="chk">Check this design</button>
        </div>
      </div>
      <div class="preview" id="pv"></div>
    </div>`;
  const $ = s => root.querySelector(s);
  $('#hl').value = state.headline; $('#sub').value = state.subline; $('#cta').value = state.cta;
  let last = null, raf = 0;

  const pairBtns = [...root.querySelectorAll('#pairs button')];
  const refreshPairs = () => pairBtns.forEach((b, i) => b.classList.toggle('active', i === state.pair));

  function paint() {
    const res = renderTemplate(brand, { ...state, art: state.image ? null : (state.art === false ? null : state.art) });
    last = res;
    const pv = $('#pv'); pv.innerHTML = ''; pv.append(res.canvas);
    const issues = validateCopy(brand, state);
    const box = $('#issues'); box.innerHTML = '';
    issues.forEach(i => box.insertAdjacentHTML('beforeend', `<div class="issue ${i.sev === 'high' ? 'high' : ''}">${i.msg}</div>`));
    res.warnings.forEach(w => box.insertAdjacentHTML('beforeend', `<div class="issue">${w}</div>`));
    if (!issues.length && !res.warnings.length) box.innerHTML = '<div class="issue ok">Copy follows the voice rules. Ready to export.</div>';
    const blocked = issues.some(i => i.sev === 'high');
    $('#dl').disabled = blocked; $('#dlall').disabled = blocked;
    $('#dl').style.opacity = $('#dlall').style.opacity = blocked ? .4 : 1;
    $('#dl').title = blocked ? 'Fix the highlighted copy rules to export' : '';
  }
  const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(paint); };

  $('#hl').oninput = e => { state.headline = e.target.value; schedule(); };
  $('#sub').oninput = e => { state.subline = e.target.value; schedule(); };
  $('#cta').oninput = e => { state.cta = e.target.value; schedule(); };
  $('#fmt').onchange = e => { state.format = e.target.value; schedule(); };
  pairBtns.forEach(b => b.onclick = () => { state.pair = +b.dataset.i; refreshPairs(); schedule(); });
  $('#art').onclick = () => { state.image = null; state.art = (state.art === false ? 0 : state.art + 1); schedule(); };
  $('#noimg').onclick = () => { state.image = null; state.art = false; schedule(); };
  $('#upl').onclick = () => $('#file').click();
  $('#file').onchange = () => {
    const f = $('#file').files[0]; if (!f) return;
    const img = new Image();
    img.onload = () => { state.image = img; schedule(); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(f);
  };

  const slug = brand.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const download = (canvas, name) => canvas.toBlob(b => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
  $('#dl').onclick = () => last && download(last.canvas, `${slug}-${state.format}.png`);
  $('#dlall').onclick = () => formats.forEach((f, i) => setTimeout(() => {
    const r = renderTemplate(brand, { ...state, format: f, art: state.image ? null : (state.art === false ? null : state.art) });
    download(r.canvas, `${slug}-${f}.png`);
  }, i * 400));
  $('#chk').onclick = () => last && document.dispatchEvent(new CustomEvent('bb-check-canvas', { detail: { canvas: last.canvas, copy: [state.headline, state.subline, state.cta].filter(Boolean).join('\n') } }));

  $('#draft').onclick = async () => {
    const brief = $('#brief').value.trim();
    if (!brief) { $('#draftmsg').textContent = 'Type a short brief first.'; return; }
    $('#draftmsg').textContent = hasKey() ? 'Asking Claude…' : 'Cleaning the brief with the voice rules…';
    const r = await draftCopy(brand, brief);
    Object.assign(state, r.copy);
    $('#hl').value = state.headline; $('#sub').value = state.subline; $('#cta').value = state.cta;
    $('#draftmsg').textContent = r.source === 'claude' ? 'Written by Claude inside your voice rules.' : (r.error ? 'AI failed (' + r.error + '). Used rules only.' : 'Rules only. Add an API key for AI-written copy.');
    schedule();
  };

  refreshPairs(); paint();
  return { render: schedule };
}
