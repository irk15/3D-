// NB Flow Bridge — content script for Google Flow (labs.google)
(() => {
  if (window.__nbFlow) return; window.__nbFlow = 1;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const send = m => new Promise(r => { try { chrome.runtime.sendMessage(m, x => r(chrome.runtime.lastError ? { ok: false, error: chrome.runtime.lastError.message } : x)); } catch (e) { r({ ok: false, error: String(e) }); } });
  const LS = k => 'nbflow_' + k;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(LS(k)); localStorage.setItem(LS(k), v); } catch (e) {} };
  const norm = s => (s || '').replace(/\s+/g, ' ').trim();
  const vis = el => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.right > 0; };
  const inPanel = el => !!el.closest('#nbflow');
  const css = el => { const p = []; while (el && el.nodeType === 1 && el !== document.body) { let s = el.tagName.toLowerCase(); if (el.id && !/\d{3,}/.test(el.id)) { p.unshift(s + '#' + CSS.escape(el.id)); break; } const sib = [...el.parentNode.children].filter(c => c.tagName === el.tagName); if (sib.length > 1) s += ':nth-of-type(' + (sib.indexOf(el) + 1) + ')'; p.unshift(s); el = el.parentNode; } return p.join('>'); };
  const saved = k => { const p = ls(k); if (!p) return null; try { const el = document.querySelector(p); return vis(el) ? el : null; } catch (e) { return null; } };

  // ---------- finders ----------
  const textOf = el => el.value !== undefined && el.tagName === 'TEXTAREA' ? el.value : (el.innerText || el.textContent || '');
  function findBox() {
    const s = saved('box'); if (s) return s;
    const c = [...document.querySelectorAll('textarea, [contenteditable]:not([contenteditable="false"]), [role="textbox"], input[type="text"]')].filter(e => vis(e) && !inPanel(e));
    let best = null, bs = -1;
    for (const e of c) {
      const r = e.getBoundingClientRect();
      const hint = norm([e.placeholder, e.getAttribute('aria-label'), e.getAttribute('data-placeholder'), e.getAttribute('aria-placeholder')].join(' ')).toLowerCase();
      let sc = Math.min(r.width, 900) / 10 + Math.min(r.height, 200) / 10;
      if (/prompt|describe|create|generate|imagine|what do you want|type/.test(hint)) sc += 60;
      if (e.tagName === 'TEXTAREA') sc += 15;
      if (e.getAttribute('contenteditable') || e.getAttribute('role') === 'textbox') sc += 10;
      if (/search|filter|title|name|rename/.test(hint)) sc -= 80;
      if (r.top > innerHeight * 0.4) sc += 8;   // Flow's prompt bar sits low
      if (sc > bs) { bs = sc; best = e; }
    }
    return best;
  }
  const label = b => norm([b.innerText, b.getAttribute('aria-label'), b.title].join(' ')).toLowerCase();
  function findGo(box) {
    const s = saved('go'); if (s) return s;
    const all = [...document.querySelectorAll('button, [role="button"]')].filter(b => vis(b) && !inPanel(b));
    const br = box ? box.getBoundingClientRect() : null;
    let best = null, bs = -1;
    for (const b of all) {
      const t = label(b); let sc = 0;
      if (/(^|\s)(create|generate|run|send|submit)(\s|$)/.test(t)) sc += 50;
      if (/arrow_forward|arrow_upward|send|\bgo\b/.test(t)) sc += 40;
      if (/stop|cancel|clear|delete|remove|download|upload|add|settings|menu|back|close|history|share|more|undo|redo/.test(t) && sc < 50) sc -= 60;
      if (br) {   // close to the prompt box, preferably right of / below it
        const r = b.getBoundingClientRect();
        const dx = Math.max(0, r.left - br.right, br.left - r.right), dy = Math.max(0, r.top - br.bottom, br.top - r.bottom);
        const d = Math.hypot(dx, dy);
        sc += Math.max(0, 40 - d / 10);
        if (r.left >= br.left + br.width * 0.6) sc += 8;
      }
      if (sc > bs) { bs = sc; best = b; }
    }
    return bs >= 40 ? best : null;
  }
  const enabled = b => b && !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !b.hasAttribute('disabled') && getComputedStyle(b).pointerEvents !== 'none';

  // ---------- input helpers ----------
  const center = el => { const r = el.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; };
  const cdp = (op, extra) => send(Object.assign({ type: 'cdp', op }, extra));
  async function realClick(el) {
    el.scrollIntoView({ block: 'center' });
    await sleep(80);
    const r = await cdp('click', center(el));
    if (!r || !r.ok) { el.click(); }
  }
  function softSet(el, text) {
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set;
      set.call(el, text); el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    } else {
      document.execCommand('selectAll'); document.execCommand('insertText', false, text);
    }
  }
  const wipeSoft = el => { el.focus(); if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') softSet(el, ''); else { document.execCommand('selectAll'); document.execCommand('delete'); } };
  const same = (a, b) => norm(a) === norm(b);

  async function typeInto(box, text) {
    await realClick(box); await sleep(150);
    for (let i = 0; i < 3; i++) {
      await cdp('wipe'); await sleep(150);
      if (norm(textOf(box))) { wipeSoft(box); await sleep(100); }
      const r = await cdp('type', { text });
      if (!r || !r.ok) softSet(box, text);
      await sleep(350);
      if (same(textOf(box), text)) return true;
      if (!norm(textOf(box))) { softSet(box, text); await sleep(300); if (same(textOf(box), text)) return true; }
    }
    return false;
  }

  // ---------- state / run ----------
  const st = { run: false, loop: ls('loop') === '1', gap: +ls('gap') || 25, sent: 0, busy: false, msg: 'Idle', queued: 0 };
  let timer = 0;
  const say = m => { st.msg = m; paint(); };
  const OUT = /(out of credits|not enough credits|insufficient credits|credit limit|daily limit|limit reached|quota)/i;

  async function submitOnce(prompt) {
    const box = findBox(); if (!box) return { ok: false, why: 'prompt box not found — use "Pick box"' };
    if (!(await typeInto(box, prompt))) return { ok: false, why: 'text did not stick in the box' };
    let go = findGo(box);
    for (let i = 0; i < 20 && go && !enabled(go); i++) { await sleep(300); go = findGo(box); }
    let how = 'button';
    if (go && enabled(go)) await realClick(go);
    else { how = 'Enter'; await cdp('enter'); }
    // verify it was accepted: box clears (or button disables) within ~6s
    for (let i = 0; i < 20; i++) {
      await sleep(300);
      const b2 = findBox();
      if (!b2 || !norm(textOf(b2)) || !same(textOf(b2), prompt)) return { ok: true, how };
    }
    if (how === 'button') { box.focus(); await cdp('enter'); await sleep(1500); const b3 = findBox(); if (!b3 || !same(textOf(b3), prompt)) return { ok: true, how: 'button+Enter' }; }
    return { ok: false, why: 'clicked but the prompt was not accepted (box did not clear)' };
  }

  async function tick() {
    if (!st.run || st.busy) return;
    st.busy = true;
    try {
      document.body.innerText.length < 2e6 && OUT.test(document.body.innerText.slice(0, 20000)) && (() => { throw new Error('OUT'); })();
      let r = await send({ type: 'pop' });
      if (!r || !r.ok) { say('Extension error: ' + ((r && r.error) || 'no reply')); return stop(); }
      if (!r.prompt) {
        if (st.loop) { const rc = await send({ type: 'recycle' }); if (rc && rc.queued) { r = await send({ type: 'pop' }); } }
        if (!r.prompt) { say('Queue finished'); return stop(); }
      }
      await send({ type: 'cdp', op: 'attach' });
      say('Sending: ' + r.prompt.slice(0, 40) + '…');
      const res = await submitOnce(r.prompt);
      if (res.ok) { st.sent++; say('Sent #' + st.sent + ' (' + res.how + '). Waiting ' + st.gap + 's'); }
      else { await send({ type: 'requeue', prompt: r.prompt }); say('Stopped: ' + res.why); return stop(); }
    } catch (e) {
      if (String(e.message) === 'OUT') { say('Stopped: Flow says you are out of credits'); stop(); }
      else { say('Error: ' + e.message); stop(); }
    } finally { st.busy = false; refreshCount(); }
    if (st.run) timer = setTimeout(tick, (st.gap + Math.random() * Math.min(6, st.gap * 0.25)) * 1000);
  }
  function start() { if (st.run) return; st.run = true; paint(); tick(); }
  function stop() { st.run = false; clearTimeout(timer); send({ type: 'cdp', op: 'detach' }); paint(); }
  async function refreshCount() { const s = await send({ type: 'status' }); if (s && s.ok) { st.queued = s.queued; paint(); } }

  // ---------- test / pick ----------
  function outline(el, color) { if (!el) return; const o = el.style.outline, f = el.style.outlineOffset; el.style.outline = '3px solid ' + color; el.style.outlineOffset = '2px'; setTimeout(() => { el.style.outline = o; el.style.outlineOffset = f; }, 3500); }
  function test() {
    const b = findBox(), g = findGo(b);
    outline(b, '#22c55e'); outline(g, '#f97316');
    say((b ? 'Box ✔ (green)' : 'Box ✘') + ' · ' + (g ? 'Button ✔ (orange)' : 'Button ✘ — use "Pick button"'));
  }
  function pick(key) {
    say('Click the ' + (key === 'box' ? 'prompt box' : 'Create/arrow button') + '… (Esc cancels)');
    const over = e => { const t = e.target; if (inPanel(t)) return; document.querySelectorAll('[data-nbhov]').forEach(x => { x.style.outline = ''; x.removeAttribute('data-nbhov'); }); t.style.outline = '2px dashed #f0f'; t.setAttribute('data-nbhov', 1); };
    const done = () => { document.removeEventListener('mouseover', over, true); document.removeEventListener('click', click, true); document.removeEventListener('keydown', esc, true); document.querySelectorAll('[data-nbhov]').forEach(x => { x.style.outline = ''; x.removeAttribute('data-nbhov'); }); };
    const click = e => { if (inPanel(e.target)) return; e.preventDefault(); e.stopPropagation(); let t = e.target; if (key === 'go') t = t.closest('button,[role="button"]') || t; ls(key, css(t)); done(); say('Saved ' + key + '. Press Test.'); };
    const esc = e => { if (e.key === 'Escape') { done(); say('Pick cancelled'); } };
    document.addEventListener('mouseover', over, true); document.addEventListener('click', click, true); document.addEventListener('keydown', esc, true);
  }

  // ---------- panel ----------
  const host = document.createElement('div'); host.id = 'nbflow';
  host.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483647;font:12px system-ui,sans-serif;';
  const root = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;
  root.innerHTML = `<style>
  .p{width:290px;background:#14151a;color:#eee;border:1px solid #fbd90c;border-radius:12px;padding:10px;box-shadow:0 8px 30px #000a}
  .h{display:flex;justify-content:space-between;align-items:center;cursor:move;font-weight:700;color:#fbd90c;margin-bottom:6px}
  textarea{width:100%;height:70px;box-sizing:border-box;background:#0b0c10;color:#eee;border:1px solid #333;border-radius:8px;padding:6px;font:12px system-ui;resize:vertical}
  button{background:#26272e;color:#eee;border:1px solid #3a3b44;border-radius:7px;padding:5px 8px;cursor:pointer;font:12px system-ui}
  button.on{background:#fbd90c;color:#111;border-color:#fbd90c;font-weight:700}
  .r{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;align-items:center}
  input[type=number]{width:46px;background:#0b0c10;color:#eee;border:1px solid #333;border-radius:6px;padding:3px}
  .s{margin-top:6px;color:#9aa;min-height:30px;line-height:1.35}
  </style>
  <div class="p"><div class="h" id="h"><span>NB Flow Bridge</span><button id="min">–</button></div>
  <div id="b"><textarea id="ta" placeholder="Paste prompts here — one per line (or blank-line separated)"></textarea>
  <div class="r"><button id="add">Add to queue</button><button id="go" class="on">▶ Start</button><button id="clr">Clear</button></div>
  <div class="r">Gap <input id="gap" type="number" min="3" value="25">s <label><input id="loop" type="checkbox"> loop</label> <span id="q" style="margin-left:auto"></span></div>
  <div class="r"><button id="tst">Test</button><button id="pb">Pick box</button><button id="pg">Pick button</button><button id="rs">Reset picks</button></div>
  <div class="s" id="s"></div></div></div>`;
  document.documentElement.appendChild(host);
  const $ = id => root.getElementById ? root.getElementById(id) : root.querySelector('#' + id);
  function paint() {
    $('go').textContent = st.run ? '⏸ Pause' : '▶ Start'; $('go').className = st.run ? '' : 'on';
    $('s').textContent = st.msg; $('q').textContent = st.queued + ' queued · ' + st.sent + ' sent';
  }
  const parse = t => { const blocks = /\n\s*\n/.test(t) ? t.split(/\n\s*\n/) : t.split('\n'); return blocks.map(norm).filter(Boolean); };
  $('add').onclick = async () => { const p = parse($('ta').value); if (!p.length) return; const r = await send({ type: 'push', prompts: p }); $('ta').value = ''; say('Added ' + p.length + ' prompt(s)'); st.queued = r.queued || st.queued; paint(); };
  $('go').onclick = () => st.run ? (stop(), say('Paused')) : start();
  $('clr').onclick = async () => { await send({ type: 'clear' }); st.queued = 0; say('Queue cleared'); };
  $('tst').onclick = test; $('pb').onclick = () => pick('box'); $('pg').onclick = () => pick('go');
  $('rs').onclick = () => { try { localStorage.removeItem(LS('box')); localStorage.removeItem(LS('go')); } catch (e) {} say('Picks reset'); };
  $('gap').value = st.gap; $('gap').onchange = e => { st.gap = Math.max(3, +e.target.value || 25); ls('gap', st.gap); };
  $('loop').checked = st.loop; $('loop').onchange = e => { st.loop = e.target.checked; ls('loop', st.loop ? '1' : '0'); };
  $('min').onclick = () => { const b = $('b'); b.hidden = !b.hidden; };
  (() => { const h = $('h'); let d = null; h.onmousedown = e => { if (e.target.id === 'min') return; const r = host.getBoundingClientRect(); d = [e.clientX - r.left, e.clientY - r.top]; };
    addEventListener('mousemove', e => { if (!d) return; host.style.left = (e.clientX - d[0]) + 'px'; host.style.top = (e.clientY - d[1]) + 'px'; host.style.right = host.style.bottom = 'auto'; }); addEventListener('mouseup', () => d = null); })();
  say('Ready. Paste prompts or send from the studio, then Test.'); refreshCount(); setInterval(() => { if (!st.run) refreshCount(); }, 3000);
})();
