// Brand Brain Checker: scores any design against brand.json.
// Runs entirely in the browser. The optional AI review adds logo, type and layout judgement.
import { rgbToLab, deltaE, hexToRgb, rgbToHex, validateCopy, hasKey, askClaude, parseJSON, fontStack } from './brand.js';

const sizeOf = s => ({ w: s.naturalWidth || s.width, h: s.naturalHeight || s.height });

export function analyse(brand, src, copyText) {
  const { w: W, h: H } = sizeOf(src);
  const K = brand.checker;
  const checks = [];
  const add = (id, label, status, detail, deduct = 0, extra = {}) => checks.push({ id, label, status, detail, deduct, ...extra });

  // --- Palette: per-pixel nearest brand colour in Lab space ---
  const maxD = 220, sc = Math.min(1, maxD / Math.max(W, H));
  const w = Math.max(1, Math.round(W * sc)), h = Math.max(1, Math.round(H * sc));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(src, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h).data;
  const pal = Object.entries(brand.colors).map(([name, hex]) => ({ name, hex, lab: rgbToLab(hexToRgb(hex)) }));
  const cache = new Map();
  const mask = new Uint8Array(w * h);
  const buckets = new Map();
  let on = 0, total = 0;
  for (let i = 0, p = 0; i < d.length; i += 4, p++) {
    if (d[i + 3] < 20) continue;
    total++;
    const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    let best = cache.get(key);
    if (best === undefined) {
      const lab = rgbToLab([d[i], d[i + 1], d[i + 2]]);
      best = 1e9;
      for (const c of pal) { const e = deltaE(lab, c.lab); if (e < best) best = e; }
      cache.set(key, best);
    }
    if (best <= K.deltaE) on++;
    else {
      mask[p] = 1;
      const bk = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      const b = buckets.get(bk) || { n: 0, r: 0, g: 0, b: 0 };
      b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2];
      buckets.set(bk, b);
    }
  }
  const onShare = total ? on / total : 0;
  const off = [...buckets.values()].sort((a, b) => b.n - a.n).slice(0, 4)
    .map(b => ({ share: b.n / total, rgb: [b.r / b.n, b.g / b.n, b.b / b.n] }))
    .filter(b => b.share >= K.minDominantShare)
    .map(b => {
      const lab = rgbToLab(b.rgb);
      const near = pal.slice().sort((a, c) => deltaE(lab, a.lab) - deltaE(lab, c.lab))[0];
      return { hex: rgbToHex(...b.rgb), share: b.share, nearest: near.name, nearestHex: near.hex };
    });
  const pct = Math.round(onShare * 100);
  if (onShare >= 0.45) add('palette', 'Brand colours', 'pass', `${pct}% of the pixels are brand colours. Photos in an image panel are fine.`, 0, { off });
  else if (onShare >= 0.25) add('palette', 'Brand colours', 'warn', `Only ${pct}% of the pixels are brand colours. Check the highlighted areas.`, 10, { off });
  else add('palette', 'Brand colours', 'fail', `Only ${pct}% of the pixels are brand colours, so this reads as off-brand.`, 25, { off });

  // --- Aspect ratio ---
  const ratio = W / H;
  const nearRatio = K.approvedAspectRatios.slice().sort((a, b) => Math.abs(a - ratio) - Math.abs(b - ratio))[0];
  const labelRatio = r => r === 1 ? '1:1' : r < 1 ? (Math.abs(r - 0.5625) < 0.01 ? '9:16' : '4:5') : '1.91:1';
  if (Math.abs(nearRatio - ratio) / nearRatio <= 0.03) add('ratio', 'Format', 'pass', `${W}×${H} matches the ${labelRatio(nearRatio)} format.`);
  else add('ratio', 'Format', 'warn', `${W}×${H} (${ratio.toFixed(2)}:1) is not an approved format. Approved: ${K.approvedAspectRatios.map(labelRatio).join(', ')}.`, 8);

  // --- Resolution ---
  if (W >= K.minWidth) add('res', 'Resolution', 'pass', `${W}px wide, at or above the ${K.minWidth}px minimum.`);
  else if (W >= K.minWidth * 0.55) add('res', 'Resolution', 'warn', `${W}px wide. The brand minimum is ${K.minWidth}px; it will look soft on retina screens.`, 8);
  else add('res', 'Resolution', 'fail', `${W}px wide is far below the ${K.minWidth}px minimum.`, 15);

  // --- Copy ---
  const txt = (copyText || '').trim();
  if (txt) {
    const lines = txt.split(/\n+/);
    const issues = validateCopy(brand, { headline: lines[0], subline: lines.slice(1).join(' '), cta: '' });
    if (!issues.length) add('copy', 'Copy and tone', 'pass', 'No banned words, shouting, or length problems.');
    else {
      const ded = Math.min(24, issues.reduce((s, i) => s + (i.sev === 'high' ? 8 : i.sev === 'med' ? 5 : 2), 0));
      add('copy', 'Copy and tone', issues.some(i => i.sev === 'high') ? 'fail' : 'warn', issues.map(i => i.msg).join(' '), ded);
    }
  } else add('copy', 'Copy and tone', 'skip', 'Paste the text from the design to check it against the voice rules.');

  add('logo', 'Logo, type and layout', 'skip', 'Needs a visual read. Run the AI review below for these.');

  const score = Math.max(0, 100 - checks.reduce((s, c) => s + c.deduct, 0));
  const verdict = score >= 85 ? 'On brand' : score >= 60 ? 'Needs fixes' : 'Off brand';
  return { score, verdict, checks, off, mask: { w, h, data: mask }, size: { W, H }, onShare };
}

async function aiReview(brand, canvas, copyText) {
  const { w, h } = sizeOf(canvas);
  const s = Math.min(1, 1568 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0, c.width, c.height);
  const b64 = c.toDataURL('image/jpeg', 0.85).split(',')[1];
  const rules = { name: brand.name, tagline: brand.tagline, colors: brand.colors, approvedPairs: brand.approvedPairs, fonts: brand.fonts, logo: brand.logo, layout: { marginRatio: brand.layout.marginRatio, textOnPhotos: brand.layout.textOnPhotos }, voice: brand.voice };
  const text = await askClaude({
    system: 'You are a strict but fair brand compliance reviewer. Judge a design against the supplied brand rules. Only report problems you can actually see; never invent violations. Reply with ONLY JSON: {"score":0-100,"summary":"one sentence","violations":[{"area":"logo|colour|typography|layout|tone|other","severity":"high|medium|low","issue":"what is wrong","fix":"how to fix it"}]}',
    content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } },
      { type: 'text', text: `Brand rules:\n${JSON.stringify(rules)}\n\nText on the design (if provided): ${copyText || '(none)'}\n\nReview this design against the rules.` }
    ],
    maxTokens: 1200
  });
  return parseJSON(text);
}

// A deliberately bad design so the checker has something to catch.
export function makeOffBrandDemo(brand) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1080, 1080); g.addColorStop(0, '#ff2d95'); g.addColorStop(1, '#6a11cb');
  x.fillStyle = g; x.fillRect(0, 0, 1080, 1080);
  x.fillStyle = '#fff200'; x.font = '900 120px "Comic Sans MS", cursive'; x.textAlign = 'center';
  x.fillText('AMAZING DEAL!!!', 540, 400);
  x.fillStyle = '#fff'; x.font = '700 64px "Comic Sans MS", cursive';
  x.fillText('Cheap sofas, hurry!', 540, 560);
  x.fillStyle = '#00ff88'; x.fillRect(320, 640, 440, 120);
  x.fillStyle = '#000'; x.font = '700 48px Arial'; x.fillText('BUY NOW', 540, 718);
  x.save(); x.translate(540, 960); x.scale(1.7, 0.8); x.fillStyle = '#00e5ff'; x.font = `600 56px ${fontStack(brand.fonts.heading)}`;
  x.shadowColor = '#000'; x.shadowBlur = 14; x.fillText(`${brand.logo.wordmark} ${brand.logo.ampersand} ${brand.logo.suffix}`, 0, 0); x.restore();
  return { canvas: c, copy: 'AMAZING DEAL!!!\nCheap sofas, hurry while stocks last!' };
}

export function initChecker(brand, root) {
  root.innerHTML = `
    <h2>Checker: score anything against the brand</h2>
    <p class="lede">Drop in a flyer, post or slide from any designer, intern or freelancer. You get a score, the exact problems, and a map of where the colours went wrong. Nothing is uploaded; it all runs in your browser.</p>
    <div class="grid cols-2">
      <div class="drop" id="drop"><b>Drop an image here</b><br><span style="color:var(--muted)">or click to choose a file</span><input type="file" id="file" accept="image/*" hidden></div>
      <div class="card">
        <label class="f" style="margin-top:0">Text on the design (optional)</label>
        <textarea class="in" id="copy" placeholder="First line = headline. Paste the rest below it."></textarea>
        <div class="row" style="margin-top:12px"><button class="btn small" id="demo">Try an off-brand example</button></div>
      </div>
    </div>
    <div id="out"></div>`;
  const $ = s => root.querySelector(s);
  const out = $('#out');
  let current = null;

  async function show(src, copyText) {
    current = { src, copyText };
    const res = analyse(brand, src, copyText);
    const { W, H } = res.size;
    const ds = Math.min(1, 900 / Math.max(W, H));
    const disp = document.createElement('canvas'); disp.className = 'src'; disp.width = Math.round(W * ds); disp.height = Math.round(H * ds);
    disp.getContext('2d').drawImage(src, 0, 0, disp.width, disp.height);
    const map = document.createElement('canvas'); map.className = 'map'; map.width = res.mask.w; map.height = res.mask.h;
    const mctx = map.getContext('2d'); const id = mctx.createImageData(res.mask.w, res.mask.h);
    for (let p = 0; p < res.mask.data.length; p++) if (res.mask.data[p]) { id.data[p * 4] = 0; id.data[p * 4 + 1] = 214; id.data[p * 4 + 2] = 255; id.data[p * 4 + 3] = 170; }
    mctx.putImageData(id, 0, 0);

    const col = res.score >= 85 ? 'var(--pass)' : res.score >= 60 ? 'var(--warn)' : 'var(--fail)';
    out.innerHTML = `<div class="results">
      <div><div class="stage" id="stage"></div>
        <label style="display:block;margin-top:10px;font-size:.9rem;color:var(--muted)"><input type="checkbox" id="maptoggle"> Show off-brand colour map (cyan = not a brand colour)</label></div>
      <div class="card">
        <div class="score"><div class="ring" style="--p:${res.score};--col:${col}"><span>${res.score}</span></div>
          <div><div class="verdict">${res.verdict}</div><div style="color:var(--muted);font-size:.9rem">Automatic checks only. Logo, type and layout need the AI review.</div></div></div>
        <div id="checks"></div>
        <div class="row" style="margin-top:14px"><button class="btn primary small" id="ai">Run AI design review</button><button class="btn small" id="rep">Download report</button><span id="aimsg" style="font-size:.85rem;color:var(--muted)"></span></div>
        <div id="aiout" style="margin-top:14px"></div>
      </div></div>`;
    const stage = out.querySelector('#stage'); stage.append(disp, map);
    out.querySelector('#maptoggle').onchange = e => stage.classList.toggle('showmap', e.target.checked);

    const list = out.querySelector('#checks');
    res.checks.forEach(c => {
      let extra = '';
      if (c.off && c.off.length && c.status !== 'pass') {
        extra = c.off.map(o => `<div class="fixrow"><i style="background:${o.hex}"></i>${o.hex} (${Math.round(o.share * 100)}%) &rarr; use <i style="background:${o.nearestHex}"></i>${o.nearest} ${o.nearestHex}</div>`).join('');
      }
      list.insertAdjacentHTML('beforeend', `<div class="check"><div class="dot ${c.status}"></div><div><b>${c.label}</b><span>${c.detail}</span>${extra}</div></div>`);
    });

    const aiBtn = out.querySelector('#ai'), msg = out.querySelector('#aimsg');
    const syncAI = () => { aiBtn.disabled = !hasKey(); aiBtn.style.opacity = hasKey() ? 1 : .45; msg.textContent = hasKey() ? '' : 'Add an API key (top right) to enable.'; };
    syncAI();
    aiBtn.onclick = async () => {
      msg.textContent = 'Reviewing…'; aiBtn.disabled = true;
      try {
        const r = await aiReview(brand, src, copyText);
        const sevDot = s => s === 'high' ? 'fail' : s === 'medium' ? 'warn' : 'pass';
        const rows = (r.violations || []).map(v => `<div class="check"><div class="dot ${sevDot(v.severity)}"></div><div><b>${v.area}</b><span>${v.issue}<br><em>Fix: ${v.fix}</em></span></div></div>`).join('');
        out.querySelector('#aiout').innerHTML = `<h3>AI review: ${Math.round(r.score)}/100</h3><p>${r.summary || ''}</p>` + (rows || '<p>No violations found.</p>');
        msg.textContent = '';
      } catch (e) { msg.textContent = 'AI review failed: ' + e.message; }
      syncAI();
    };
    document.addEventListener('bb-key-change', syncAI, { once: true });
    out.querySelector('#rep').onclick = () => {
      const blob = new Blob([JSON.stringify({ brand: brand.name, score: res.score, verdict: res.verdict, size: res.size, checks: res.checks.map(({ id, label, status, detail }) => ({ id, label, status, detail })), offPaletteColours: res.off }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'brand-check-report.json'; a.click();
    };
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const loadFile = f => {
    if (!f || !f.type.startsWith('image/')) return;
    const img = new Image();
    img.onload = () => { show(img, $('#copy').value); URL.revokeObjectURL(img.src); };
    img.src = URL.createObjectURL(f);
  };
  const drop = $('#drop'), file = $('#file');
  drop.onclick = () => file.click();
  file.onchange = () => loadFile(file.files[0]);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => loadFile(e.dataTransfer.files[0]));
  $('#copy').addEventListener('change', () => { if (current) show(current.src, $('#copy').value); });
  $('#demo').onclick = () => { const d = makeOffBrandDemo(brand); $('#copy').value = d.copy; show(d.canvas, d.copy); };

  return {
    checkCanvas(canvas, copy) { $('#copy').value = copy || ''; show(canvas, copy || ''); }
  };
}
