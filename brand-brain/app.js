import { loadBrand, applyTheme, loadFonts, loadLogo, logoParts, luminance, validateBrand, saveBrandOverride, clearBrandOverride, mountKeyControl } from './brand.js';
import { initStudio } from './studio.js';
import { initChecker } from './checker.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

async function boot() {
  let brand;
  try { brand = await loadBrand(); } catch (e) {
    $('#tab-brand').innerHTML = `<div class="notice">Could not load brand.json: ${e.message}</div>`;
    return;
  }
  const missing = validateBrand(brand);
  if (missing.length) {
    clearBrandOverride();
    $('#tab-brand').innerHTML = `<div class="notice">This brand file is missing: ${missing.join(', ')}. Reload to go back to the default brand.</div>`;
    return;
  }
  applyTheme(brand);
  await loadFonts(brand);
  await loadLogo(brand);
  const wl = document.querySelector('a[href="world.html"]'); if (wl) wl.href = 'world.html' + location.search;
  mountKeyControl($('#keyctl'));

  renderBrandTab(brand);
  const studio = initStudio(brand, $('#tab-studio'));
  const checker = initChecker(brand, $('#tab-checker'));

  // Tabs
  const show = (name) => {
    document.querySelectorAll('nav.tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
    document.querySelectorAll('section.tab').forEach(s => s.classList.toggle('active', s.id === 'tab-' + name));
    history.replaceState(null, '', '#' + name);
  };
  document.querySelectorAll('nav.tabs button').forEach(b => b.onclick = () => show(b.dataset.tab));
  const start = location.hash.replace('#', '');
  if (['brand', 'studio', 'checker'].includes(start)) show(start);

  // Studio -> Checker hand-off
  document.addEventListener('bb-check-canvas', (e) => { show('checker'); checker.checkCanvas(e.detail.canvas, e.detail.copy); });
}

function renderBrandTab(brand) {
  const root = $('#tab-brand');
  const c = brand.colors;
  const v = brand.voice;
  const L = brand.logo;
  root.innerHTML = '';
  root.append(el(`<div>
    <h2>${brand.name}: the rulebook that runs</h2>
    <p class="lede">${brand.tagline} Instead of a PDF nobody opens, every rule below is read by the Studio (which cannot break them) and the Checker (which scores anything against them).</p>
  </div>`));
  if (brand.note) root.append(el(`<div class="notice">${brand.note}</div>`));
  const onDemo = new URLSearchParams(location.search).get('brand') === 'hearth';
  root.append(el(`<p style="margin-bottom:16px"><a href="${onDemo ? location.pathname : '?brand=hearth'}">${onDemo ? 'Back to the default brand' : 'Try the fictional Hearth &amp; Co. demo brand'}</a></p>`));

  const grid = el('<div class="grid cols-2"></div>');
  grid.append(el(`<div class="card"><h3>Colours</h3><div class="swatches">${Object.entries(c).map(([k, hex]) =>
    `<div class="swatch"><div class="chip" style="background:${hex}"></div><div class="meta"><b>${k}</b>${hex}</div></div>`).join('')}</div>
    <h3 style="margin-top:20px">Approved pairs</h3>
    <div class="pairs">${brand.approvedPairs.map(p =>
      `<div class="pair" style="background:${c[p.bg]};color:${c[p.fg]}">${p.name}<small style="color:${c[p.accent]}">accent ${c[p.accent]}</small></div>`).join('')}</div></div>`));

  grid.append(el(`<div class="card type-sample"><h3>Typography</h3>
    <div class="h">${brand.fonts.heading.family}: calm headlines</div>
    <div class="b">${brand.fonts.body.family} for everything else. Headings use weight ${brand.fonts.heading.weight}, body copy weight ${brand.fonts.body.weight}.</div>
    <h3 style="margin-top:20px">Logo</h3>
    <div class="logo-demo">${brand.approvedPairs.map(p => {
      const bgHex = c[p.bg], img = (luminance(bgHex) < 0.35 && L.imageOnDark) ? L.imageOnDark : L.image;
      const inner = img ? `<img src="${img}" alt="${brand.name} logo" style="max-height:44px;max-width:100%">` : logoParts(brand).map(x => x.accent ? `<span style="color:${c[p.accent]}">${x.text}</span>` : x.text).join('');
      return `<div class="logo-tile" style="background:${bgHex};color:${c[p.fg]}">${inner}</div>`;
    }).join('')}</div>
    <ul class="rules" style="margin-top:14px">${L.forbidden.map(f => `<li>${f}</li>`).join('')}</ul></div>`));

  grid.append(el(`<div class="card"><h3>Voice</h3>
    <p>${v.tone}. Headlines up to ${v.maxHeadlineWords} words, ${v.maxExclamations === 0 ? 'no exclamation marks' : v.maxExclamations + ' exclamation marks at most'}, ${v.allCaps ? 'caps allowed' : 'no ALL CAPS'}, buttons up to ${v.maxCtaWords} words.</p>
    <div>${v.preferred.map(w => `<span class="tag">${w}</span>`).join('')}</div>
    <div style="margin-top:10px">${v.bannedWords.map(w => `<span class="tag ban">${w}</span>`).join('')}</div></div>`));

  grid.append(el(`<div class="card"><h3>Layout rules</h3>
    <ul class="rules">
      <li>Margins are ${Math.round(brand.layout.marginRatio * 100)}% of the width on every format.</li>
      <li>Text never sits on a photo; photos get their own panel.</li>
      <li>Formats: ${Object.entries(brand.layout.formats).map(([k, f]) => `${k} ${f.w}&times;${f.h}`).join(', ')}.</li>
      <li>Logo sits ${L.position.replace('-', ' ')}, at least ${Math.round(L.minWidthRatio * 100)}% of the width, with clear space around it.</li>
    </ul></div>`));
  root.append(grid);

  const raw = el(`<div class="card" style="margin-top:18px"><h3>brand.json</h3>
    <p>This one file is the brand. Load another brand's file to onboard a new client; nothing else changes.</p>
    <div class="row" style="margin-bottom:12px">
      <button class="btn small" id="loadb">Load a brand.json</button>
      <button class="btn small" id="resetb">Reset to demo brand</button>
      <input type="file" id="bfile" accept="application/json,.json" hidden>
      <span id="bmsg" style="color:var(--muted);font-size:.85rem"></span>
    </div>
    <pre class="json"></pre></div>`);
  raw.querySelector('pre').textContent = JSON.stringify(brand, null, 2);
  root.append(raw);

  const file = raw.querySelector('#bfile');
  raw.querySelector('#loadb').onclick = () => file.click();
  raw.querySelector('#resetb').onclick = () => { clearBrandOverride(); location.reload(); };
  file.onchange = async () => {
    const f = file.files[0];
    if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      const miss = validateBrand(obj);
      if (miss.length) { raw.querySelector('#bmsg').textContent = 'Missing: ' + miss.join(', '); return; }
      saveBrandOverride(obj);
      location.reload();
    } catch (e) { raw.querySelector('#bmsg').textContent = 'That file is not valid JSON.'; }
  };
}

boot();
