// Brand Brain: shared helpers. Everything else reads brand rules through this file.

const OVERRIDE_KEY = 'brandbrain.brand';
const API_KEY_KEY = 'brandbrain.apikey';

// ---------- Loading ----------
export async function loadBrand() {
  const q = new URLSearchParams(location.search).get('brand');
  if (q && /^[a-z0-9-]+$/i.test(q)) {
    const r = await fetch(`brand-${q}.json`, { cache: 'no-cache' });
    if (r.ok) return r.json();
  }
  try {
    const o = localStorage.getItem(OVERRIDE_KEY);
    if (o) return JSON.parse(o);
  } catch (e) { /* storage blocked: fall through */ }
  const r = await fetch('brand.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('brand.json not found');
  return r.json();
}
export function saveBrandOverride(obj) {
  try { localStorage.setItem(OVERRIDE_KEY, JSON.stringify(obj)); } catch (e) { /* ignore */ }
}
export function clearBrandOverride() {
  try { localStorage.removeItem(OVERRIDE_KEY); } catch (e) { /* ignore */ }
}
export function validateBrand(b) {
  const missing = [];
  ['name', 'colors', 'approvedPairs', 'fonts', 'logo', 'layout', 'voice', 'checker'].forEach(k => { if (!b || !b[k]) missing.push(k); });
  if (b && b.fonts) ['heading', 'body'].forEach(k => { if (!b.fonts[k]) missing.push('fonts.' + k); });
  return missing;
}

// ---------- Theme + fonts ----------
export function applyTheme(brand) {
  const root = document.documentElement.style;
  Object.entries(brand.colors).forEach(([k, v]) => root.setProperty('--c-' + k, v));
  root.setProperty('--f-head', fontStack(brand.fonts.heading));
  root.setProperty('--f-body', fontStack(brand.fonts.body));
}
export function fontStack(f) {
  return `"${f.family}", ${f.fallback || 'serif'}`;
}
export async function loadFonts(brand) {
  const fams = Object.values(brand.fonts);
  if (!document.getElementById('bb-fonts')) {
    const q = fams.filter(f => f.google).map(f => 'family=' + f.google).join('&');
    if (q) {
      const l = document.createElement('link');
      l.id = 'bb-fonts';
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?' + q + '&display=swap';
      document.head.appendChild(l);
    }
  }
  try {
    await Promise.race([
      Promise.all(fams.map(f => document.fonts.load(`${f.weight || 400} 48px "${f.family}"`))),
      new Promise(r => setTimeout(r, 3000))
    ]);
  } catch (e) { /* fonts are best-effort; fallbacks exist */ }
}

// ---------- Colour maths ----------
export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
export function rgbToLab([r, g, b]) {
  const f = v => { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; };
  const R = f(r), G = f(g), B = f(b);
  let x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
  let z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const g2 = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  x = g2(x); y = g2(y); z = g2(z);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export function deltaE(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
export function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
export function bestText(bg, candidates) {
  return candidates.slice().sort((a, b) => contrast(bg, b) - contrast(bg, a))[0];
}

// ---------- Copy rules ----------
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const words = s => (s || '').trim().split(/\s+/).filter(Boolean);

export function validateCopy(brand, c) {
  const v = brand.voice;
  const issues = [];
  const all = [c.headline, c.subline, c.cta].filter(Boolean).join(' ');
  const hw = words(c.headline).length;
  if (hw > v.maxHeadlineWords) issues.push({ sev: 'high', msg: `Headline is ${hw} words; the limit is ${v.maxHeadlineWords}.` });
  (v.bannedWords || []).forEach(w => {
    if (new RegExp('(^|[^a-z])' + esc(w) + '([^a-z]|$)', 'i').test(all)) issues.push({ sev: 'high', msg: `Banned word: "${w}".` });
  });
  const ex = (all.match(/!/g) || []).length;
  if (ex > v.maxExclamations) issues.push({ sev: 'med', msg: `${ex} exclamation mark${ex > 1 ? 's' : ''}; the brand allows ${v.maxExclamations}.` });
  if (!v.allCaps && words(c.headline).some(w => w.length > 3 && w === w.toUpperCase() && /[A-Z]/.test(w))) {
    issues.push({ sev: 'med', msg: 'Headline uses ALL CAPS; the brand voice does not.' });
  }
  if (v.maxCtaWords && words(c.cta).length > v.maxCtaWords) issues.push({ sev: 'low', msg: `Button text is longer than ${v.maxCtaWords} words.` });
  return issues;
}

// Cleans a brief into rule-following copy without any AI.
export function heuristicCopy(brand, brief) {
  const v = brand.voice;
  let t = (brief || '').replace(/!/g, '').replace(/\s+/g, ' ').trim();
  (v.bannedWords || []).forEach(w => { t = t.replace(new RegExp('(^|[^a-z])' + esc(w) + '(?=[^a-z]|$)', 'gi'), '$1').replace(/\s+/g, ' ').trim(); });
  let w = words(t);
  if (w.length > v.maxHeadlineWords) w = w.slice(0, v.maxHeadlineWords);
  let headline = w.join(' ');
  if (!v.allCaps) headline = headline.split(' ').map(x => (x.length > 3 && x === x.toUpperCase()) ? x[0] + x.slice(1).toLowerCase() : x).join(' ');
  headline = headline ? headline[0].toUpperCase() + headline.slice(1) : brand.tagline;
  return { headline, subline: brand.tagline, cta: 'Shop now' };
}

// ---------- Optional Claude calls (bring your own key) ----------
export const hasKey = () => { try { return !!sessionStorage.getItem(API_KEY_KEY); } catch (e) { return false; } };
export const getKey = () => { try { return sessionStorage.getItem(API_KEY_KEY) || ''; } catch (e) { return ''; } };
export function setKey(k) { try { k ? sessionStorage.setItem(API_KEY_KEY, k) : sessionStorage.removeItem(API_KEY_KEY); } catch (e) { /* ignore */ } }

export async function askClaude({ system, content, maxTokens = 900 }) {
  const key = getKey();
  if (!key) throw new Error('No API key set');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: maxTokens, system, messages: [{ role: 'user', content }] })
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  return data.content.map(b => b.text || '').join('');
}
export function parseJSON(text) {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('The reply had no JSON');
  return JSON.parse(m[0]);
}

// Writes headline/subline/cta for a brief. Uses Claude when a key is set, otherwise rules only.
export async function draftCopy(brand, brief) {
  if (hasKey()) {
    try {
      const v = brand.voice;
      const text = await askClaude({
        system: `You write short marketing copy for ${brand.name}. Tone: ${v.tone}. Hard rules: headline at most ${v.maxHeadlineWords} words; no exclamation marks; no ALL CAPS; never use these words: ${v.bannedWords.join(', ')}; button text at most ${v.maxCtaWords} words. Prefer words like: ${v.preferred.join(', ')}. Reply with ONLY JSON: {"headline":"","subline":"","cta":""}`,
        content: `Brief: ${brief}`,
        maxTokens: 300
      });
      const c = parseJSON(text);
      if (c.headline) return { copy: { headline: c.headline, subline: c.subline || brand.tagline, cta: c.cta || 'Shop now' }, source: 'claude' };
    } catch (e) {
      const copy = heuristicCopy(brand, brief);
      return { copy, source: 'rules', error: e.message };
    }
  }
  return { copy: heuristicCopy(brand, brief), source: 'rules' };
}

// Small header control: button + dialog for the optional API key.
export function mountKeyControl(container) {
  const btn = document.createElement('button');
  btn.className = 'bb-key-btn';
  const dlg = document.createElement('dialog');
  dlg.className = 'bb-key-dlg';
  dlg.innerHTML = `<form method="dialog"><h3>Optional: Claude API key</h3>
    <p>Adds AI copywriting and AI design review. The key stays in this tab only (session storage) and is sent only to api.anthropic.com. Everything else works without it.</p>
    <input type="password" placeholder="sk-ant-..." autocomplete="off" />
    <div class="row"><button value="save">Save</button><button value="clear">Remove key</button><button value="cancel">Close</button></div></form>`;
  const input = dlg.querySelector('input');
  const refresh = () => { btn.textContent = hasKey() ? 'AI: on' : 'AI: off'; btn.classList.toggle('on', hasKey()); };
  btn.onclick = () => { input.value = ''; dlg.showModal(); };
  dlg.addEventListener('close', () => {
    if (dlg.returnValue === 'save' && input.value.trim()) setKey(input.value.trim());
    if (dlg.returnValue === 'clear') setKey('');
    refresh();
    container.dispatchEvent(new CustomEvent('bb-key-change', { bubbles: true }));
  });
  refresh();
  container.append(btn, dlg);
}

// ---------- Roles, logo ----------
// Which palette colour plays which part (dark panels, light panels, accent). brand.roles wins; otherwise guessed.
export function roles(brand) {
  const c = brand.colors, r = brand.roles || {};
  const pick = k => c[r[k]] || null;
  const list = Object.values(c);
  const sat = h => { const [x, y, z] = hexToRgb(h); return Math.max(x, y, z) - Math.min(x, y, z); };
  const byLum = [...list].sort((a, b) => luminance(a) - luminance(b));
  const bySat = [...list].sort((a, b) => sat(b) - sat(a));
  const ink = pick('ink') || byLum[0];
  return { ink, dark: pick('dark') || ink, light: pick('light') || byLum[byLum.length - 1], accent: pick('accent') || bySat[0], warm: pick('warm') || pick('accent') || bySat[0] };
}

// Text wordmark pieces. The ampersand and suffix are optional.
export function logoParts(brand) {
  const L = brand.logo, out = [{ text: L.wordmark }];
  if (L.ampersand) out.push({ text: ' ' + L.ampersand + ' ', accent: true });
  if (L.suffix) out.push({ text: L.ampersand ? L.suffix : ' ' + L.suffix });
  return out;
}

// Optional real logo files: logo.image (for light backgrounds) and logo.imageOnDark.
const logoCache = new WeakMap();
export async function loadLogo(brand) {
  const imgs = {};
  for (const k of ['image', 'imageOnDark']) {
    if (!brand.logo[k]) continue;
    try { imgs[k] = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = brand.logo[k]; }); } catch (e) { /* missing file: fall back to the text wordmark */ }
  }
  logoCache.set(brand, imgs);
}
export function getLogoImg(brand, bgHex) {
  const imgs = logoCache.get(brand) || {};
  if (bgHex && luminance(bgHex) < 0.35 && imgs.imageOnDark) return imgs.imageOnDark;
  return imgs.image || null;
}
