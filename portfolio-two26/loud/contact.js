// Contact: a dot field that bends around the pointer and ripples on click, letters on springs that
// duck away from the cursor, and a brief ticket whose choices write the email in real time.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const MAIL = 'rohit.socialenza@gmail.com';
const section = $('#contact'), canvas = $('.field', section), ctx = canvas.getContext('2d');
const ticket = $('.ticket'), draftEl = $('.draft'), send = $('.send');

let mx = -9999, my = -9999, visible = false;
const ripples = [];

/* ---------- dot field ---------- */
let W = 0, H = 0, dpr = 1, dots = [];
function sizeField() {
  dpr = Math.min(2, devicePixelRatio || 1);
  W = section.clientWidth; H = section.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const gap = W < 700 ? 22 : 28; dots = [];
  for (let y = gap / 2; y < H; y += gap) for (let x = gap / 2; x < W; x += gap) dots.push({x, y, ox: 0, oy: 0});
}
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
let bone = '#f2f2f0', hot = '#ff5b2e';
const theme = () => { bone = css('--bone') || bone; hot = css('--hot') || hot; };
new MutationObserver(theme).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

function drawField(now) {
  const r = section.getBoundingClientRect(), px = mx - r.left, py = my - r.top;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  for (let i = ripples.length - 1; i >= 0; i--) if (now - ripples[i].t > 1600) ripples.splice(i, 1);
  for (const d of dots) {
    let tx = 0, ty = 0, glow = 0;
    const dx = d.x - px, dy = d.y - py, dist = Math.hypot(dx, dy);
    if (dist < 170) { const f = (1 - dist / 170) ** 2; tx += dx / (dist || 1) * f * 26; ty += dy / (dist || 1) * f * 26; glow = f; }
    for (const rp of ripples) {
      const age = (now - rp.t) / 1000, front = age * 700, rd = Math.hypot(d.x - rp.x, d.y - rp.y), band = Math.abs(rd - front);
      if (band < 60) { const f = (1 - band / 60) * (1 - age / 1.6) * rp.k; tx += (d.x - rp.x) / (rd || 1) * f * 18; ty += (d.y - rp.y) / (rd || 1) * f * 18; glow = Math.max(glow, f); }
    }
    d.ox += (tx - d.ox) * .18; d.oy += (ty - d.oy) * .18;
    ctx.globalAlpha = .16 + glow * .8;
    ctx.fillStyle = glow > .15 ? hot : bone;
    ctx.beginPath(); ctx.arc(d.x + d.ox, d.y + d.oy, 1.2 + glow * 2.2, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function ripple(x, y, k = 1) { const r = section.getBoundingClientRect(); ripples.push({x: x - r.left, y: y - r.top, t: performance.now(), k}); }

/* ---------- springy headline ---------- */
const letters = [];
$$('.shout .ln').forEach(ln => {
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      [...n.textContent].forEach(ch => {
        if (ch === ' ') { frag.append(' '); return; }
        const s = document.createElement('span'); s.className = 'l'; s.textContent = ch; s.setAttribute('aria-hidden', 'true');
        frag.append(s); letters.push({el: s, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, cx: 0, cy: 0});
      });
      n.replaceWith(frag);
    } else walk(n);
  });
  walk(ln);
});
function measureLetters() { letters.forEach(L => { const b = L.el.getBoundingClientRect(); L.cx = b.left + b.width / 2 - L.x; L.cy = b.top + scrollY + b.height / 2 - L.y; }); }
function stepLetters(dt) {
  letters.forEach(L => {
    let tx = 0, ty = 0, tr = 0;
    const dx = L.cx - mx, dy = (L.cy - scrollY) - my, d = Math.hypot(dx, dy);
    if (d < 130) { const f = (1 - d / 130) ** 2; tx = dx / (d || 1) * f * 46; ty = dy / (d || 1) * f * 46; tr = dx > 0 ? f * 16 : -f * 16; }
    L.vx += ((tx - L.x) * 220 - L.vx * 12) * dt; L.x += L.vx * dt;
    L.vy += ((ty - L.y) * 220 - L.vy * 12) * dt; L.y += L.vy * dt;
    L.vr += ((tr - L.r) * 180 - L.vr * 10) * dt; L.r += L.vr * dt;
    L.el.style.transform = `translate(${L.x.toFixed(1)}px,${L.y.toFixed(1)}px) rotate(${L.r.toFixed(1)}deg)`;
    L.el.classList.toggle('hit', Math.abs(L.x) + Math.abs(L.y) > 8);
  });
}
$('.shout').addEventListener('click', () => letters.forEach((L, i) => { L.vy -= 500 + Math.random() * 400; L.vr += (Math.random() - .5) * 900; }));

/* ---------- the brief ---------- */
const serial = new Date(), pad = n => String(n).padStart(2, '0');
$('.serial').value = `RK-${String(serial.getFullYear()).slice(2)}${pad(serial.getMonth() + 1)}${pad(serial.getDate())}-${String(Math.floor(Math.random() * 900) + 100)}`;

const say = {brand: 'a brand and packaging', web: 'a website', shop: 'a Shopify store', motion: 'a motion ad', ai: 'an AI video', xr: 'a 3D, AR or VR piece', game: 'a game or a custom tool'};
const label = {brand: 'Brand', web: 'Website', shop: 'Shopify', motion: 'Motion ad', ai: 'AI video', xr: '3D / AR / VR', game: 'Game / tool'};
const when = {asap: 'as soon as possible', month: 'within the next month', easy: 'with no rush on timing'};
const money = ['', 'under $1k', '$1k to $3k', '$3k to $7k', '$7k or more'];
const moneyLabel = ['Just exploring', 'Under $1k', '$1k to $3k', '$3k to $7k', '$7k+'];
const state = {need: new Set(), when: '', budget: 2, budgetTouched: false, name: '', idea: ''};
const list = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

function compose() {
  const need = [...state.need].map(k => say[k]);
  let t = 'Hi Rohit,\n';
  t += state.name ? `I'm ${state.name}. ` : '';
  t += need.length ? `I'm looking for ${list(need)}` : `I've got something in mind`;
  t += state.when ? `, ${when[state.when]}.` : '.';
  if (state.budgetTouched) t += state.budget ? ` My budget is around ${money[state.budget]}.` : ` I'm just exploring for now.`;
  if (state.idea) t += `\nThe idea: ${state.idea}`;
  return t;
}
function refresh() {
  target = compose();
  const steps = [state.need.size > 0, !!state.when, state.budgetTouched, !!(state.idea || state.name)].filter(Boolean).length;
  ticket.style.setProperty('--done', `${steps * 25}%`);
  $('.meter').style.setProperty('--done', `${steps * 25}%`);
  const ready = state.need.size > 0 && !!state.idea;
  if (ready && !ticket.classList.contains('ready')) ripple(innerWidth * .7, innerHeight * .5, 1.2);
  ticket.classList.toggle('ready', ready);
}

// the letter types itself: back up to the shared start, then type forward
let shown = '', target = '', acc = 0;
function stepType(dt) {
  if (shown === target) return;
  if (calm) { shown = target; draftEl.textContent = shown; return; }
  acc += dt * 170;
  while (acc >= 1 && shown !== target) {
    acc -= 1;
    shown = target.startsWith(shown) ? target.slice(0, shown.length + 1) : shown.slice(0, -1);
  }
  draftEl.textContent = shown;
}

const pop = b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };
$('.need .chips').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', on); pop(b);
  on ? state.need.add(b.dataset.k) : state.need.delete(b.dataset.k);
  const r = b.getBoundingClientRect(); ripple(r.left + r.width / 2, r.top + r.height / 2, .7);
  refresh();
});
$('.when .chips').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const on = b.getAttribute('aria-pressed') !== 'true';
  $$('.when button').forEach(x => x.setAttribute('aria-pressed', 'false'));
  b.setAttribute('aria-pressed', on); pop(b);
  state.when = on ? b.dataset.k : '';
  refresh();
});
const range = $('.money input'), ticks = $$('.ticks span');
function budget(touch) {
  state.budget = +range.value; if (touch) state.budgetTouched = true;
  range.style.setProperty('--fill', `${state.budget * 25}%`);
  $('.amount').value = moneyLabel[state.budget];
  ticks.forEach((t, i) => t.classList.toggle('on', i === state.budget));
  refresh();
}
range.addEventListener('input', () => budget(true)); budget(false);
$('.who [name=name]').addEventListener('input', e => { state.name = e.target.value.trim(); refresh(); });
$('.who [name=idea]').addEventListener('input', e => { state.idea = e.target.value.trim(); refresh(); });

ticket.addEventListener('submit', e => {
  e.preventDefault();
  if (!state.need.size && !state.idea) {
    ticket.classList.remove('shake'); void ticket.offsetWidth; ticket.classList.add('shake');
    const toast = $('#toast'); toast.textContent = 'Pick what you need, or write the idea'; toast.classList.add('show'); setTimeout(() => toast.classList.remove('show'), 2200);
    return;
  }
  const subject = `New project${state.need.size ? ': ' + [...state.need].map(k => label[k]).join(' + ') : ''}${state.name ? ' from ' + state.name : ''}`;
  const href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(compose() + '\n\n' + $('.serial').value)}`;
  const r = send.getBoundingClientRect();
  ripple(r.left + r.width / 2, r.top + r.height / 2, 1.6);
  if (calm) { location.href = href; return; }
  const plane = document.createElement('div');
  plane.className = 'plane'; plane.innerHTML = '<svg viewBox="0 0 24 24"><path d="M2 11 22 3l-7 18-3-8z"/></svg>';
  plane.style.left = `${r.right - 40}px`; plane.style.top = `${r.top + r.height / 2 - 17}px`;
  document.body.append(plane);
  plane.animate([
    {transform: 'translate(0,0) rotate(0deg) scale(1)'},
    {transform: 'translate(-60px,40px) rotate(-30deg) scale(1.2)', offset: .2},
    {transform: `translate(${innerWidth * .2}px,-${innerHeight * .25}px) rotate(20deg) scale(1.5)`, offset: .6},
    {transform: `translate(${innerWidth}px,-${innerHeight}px) rotate(10deg) scale(.6)`}
  ], {duration: 1300, easing: 'cubic-bezier(.5,0,.3,1)'}).finished.then(() => plane.remove());
  send.querySelector('span').textContent = 'Off it goes!';
  setTimeout(() => { location.href = href; }, 900);
  setTimeout(() => { send.querySelector('span').textContent = 'Send it'; }, 3500);
});

/* ---------- Toronto, right now ---------- */
const now = $('.now');
function clock() {
  const d = new Date(), f = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit', hour12: true}).format(d);
  const h = +new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Toronto', hour: 'numeric', hourCycle: 'h23'}).format(d);
  const mood = h >= 9 && h < 18 ? 'at the desk, replies today' : h >= 18 && h < 23 ? 'evening, still around' : 'probably asleep, replies first thing';
  $('span', now).textContent = `${f} in Toronto, ${mood}`;
  now.classList.toggle('late', h >= 23 || h < 9);
}
clock(); setInterval(clock, 30000);

/* ---------- magnetic send button ---------- */
let bx = 0, by = 0, tbx = 0, tby = 0, vbx = 0, vby = 0;
if (fine && !calm) addEventListener('pointermove', e => {
  const r = send.getBoundingClientRect(), cx = r.left + r.width / 2 - bx, cy = r.top + r.height / 2 - by;
  const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy);
  tbx = d < 120 ? dx * .32 : 0; tby = d < 120 ? dy * .32 : 0;
}, {passive: true});

/* ---------- loop ---------- */
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, {passive: true});
section.addEventListener('pointerleave', () => { mx = -9999; my = -9999; });
section.addEventListener('pointerdown', e => { if (!e.target.closest('.ticket,a,button,input')) ripple(e.clientX, e.clientY); });
let last = performance.now();
function loop(t) {
  if (!visible) return;
  const dt = Math.min(.034, (t - last) / 1000); last = t;
  if (!calm) { drawField(t); stepLetters(dt); }
  vbx += ((tbx - bx) * 260 - vbx * 14) * dt; bx += vbx * dt;
  vby += ((tby - by) * 260 - vby * 14) * dt; by += vby * dt;
  send.style.translate = `${bx.toFixed(1)}px ${by.toFixed(1)}px`;
  stepType(dt);
  requestAnimationFrame(loop);
}
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  if (visible) { theme(); sizeField(); measureLetters(); if (calm) drawField(0); last = performance.now(); requestAnimationFrame(loop); }
}).observe(section);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { sizeField(); measureLetters(); }, 150); });
document.fonts.ready.then(measureLetters);
refresh(); shown = ''; if (calm) { draftEl.textContent = target; shown = target; }
