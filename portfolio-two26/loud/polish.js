// Finish layer: theme switch, loader, cursor, marquee, hover previews, tilt.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const root = document.documentElement;
const add = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; e.setAttribute('aria-hidden', 'true'); document.body.append(e); return e; };

// theme: dark <-> white, wiping out from the button that was pressed
function label() {
  const light = root.dataset.theme === 'light', next = light ? 'Dark' : 'White';
  $$('.theme').forEach(b => { b.setAttribute('aria-label', `Switch to ${next.toLowerCase()} theme`); b.title = `${next} theme`; const s = $('span', b); if (s) s.textContent = next; });
  $('meta[name=theme-color]').content = light ? '#f5f5f3' : '#0b0b0c';
}
function flip() {
  const light = root.dataset.theme !== 'light';
  light ? root.dataset.theme = 'light' : delete root.dataset.theme;
  try { localStorage.setItem('loud-theme', light ? 'light' : 'dark'); } catch {}
  label();
}
$$('.theme').forEach(b => b.addEventListener('click', () => {
  if (!document.startViewTransition || calm) return flip();
  const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(flip).ready.then(() => root.animate(
    {clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`]},
    {duration: 750, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)'})).catch(() => {});
}));
label();

// loader curtain, once per visit
let seen; try { seen = sessionStorage.getItem('loud-in'); sessionStorage.setItem('loud-in', '1'); } catch {}
if (!calm && !seen && !location.hash) {
  const el = add('div', 'loader', '<span>sharpening pixels...</span><b>0</b>'), n = $('b', el), t0 = performance.now();
  const done = () => { el.classList.add('done'); setTimeout(() => el.remove(), 1000); };
  (function count(now) { const k = Math.max(0, Math.min(1, (now - t0) / 450)); n.textContent = Math.round(100 * k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(count); else done(); })(t0);
  setTimeout(done, 1200);
}

const clocks = $$('.clock,.clock2');
const time = () => { const t = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date()); clocks.forEach(c => c.textContent = t); };
time(); setInterval(time, 15000);

add('div', 'grain');
const progress = add('div', 'progress');

const band = $('.marquee div');
band.innerHTML = ('<span>Brand</span><em>&#10038;</em><span>Web &amp; UX</span><em>&#10038;</em><span>Shopify</span><em>&#10038;</em><span>Motion</span><em>&#10038;</em><span>AI video</span><em>&#10038;</em><span>Three.js</span><em>&#10038;</em><span>WebXR</span><em>&#10038;</em><span>Automation</span><em>&#10038;</em>').repeat(4);

// pointer extras
let mx = -100, my = -100, cx = -100, cy = -100, px = 0, py = 0;
const cursor = fine && !calm ? add('div', 'cursor') : null;
const peek = add('img', 'peek'); peek.alt = '';
addEventListener('pointermove', e => {
  mx = e.clientX; my = e.clientY;
  if (!cursor) return;
  cursor.classList.add('on');
  const t = e.target.closest?.('.track a,.ribbon a,.ribbon,.sk');
  const text = !t || e.target.closest('button,.ask a,.up') ? '' : t.matches('.sk') ? (t.classList.contains('held') ? 'Wheee' : 'Grab') : t.matches('.ribbon') ? 'Drag' : 'View';
  cursor.textContent = text; cursor.classList.toggle('label', !!text);
});
document.addEventListener('pointerleave', () => cursor?.classList.remove('on'));
if (fine) {
  $$('[data-peek]').forEach(a => {
    new Image().src = a.dataset.peek;
    a.addEventListener('pointerenter', () => { peek.src = a.dataset.peek; px = mx; py = my; peek.classList.add('show'); });
    a.addEventListener('pointerleave', () => peek.classList.remove('show'));
  });
  addEventListener('scroll', () => peek.classList.remove('show'), {passive: true});
}
if (fine && !calm) {
  $$('.circled,.theme').forEach(el => {
    el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); el.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .3}px`; });
    el.addEventListener('pointerleave', () => el.style.translate = '');
  });
  $$('.track a').forEach(a => {
    const f = $('figure', a);
    a.addEventListener('pointermove', e => { const r = a.getBoundingClientRect(); f.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - .5) * 7}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 7}deg)`; });
    a.addEventListener('pointerleave', () => f.style.transform = '');
  });
}

let shift = 0, last = scrollY;
requestAnimationFrame(function loop() {
  const y = scrollY, speed = y - last; last = y;
  progress.style.transform = `scaleX(${y / Math.max(1, root.scrollHeight - innerHeight)})`;
  if (!calm) {
    shift -= .6 + Math.min(Math.abs(speed), 80) * .25;
    const unit = band.offsetWidth / 4;
    band.style.transform = `translate3d(${shift % unit}px,0,0)`;
  }
  cx += (mx - cx) * .22; cy += (my - cy) * .22;
  if (cursor) cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
  px += (mx - px) * .12; py += (my - py) * .12;
  peek.style.transform = `translate3d(${px + 30}px,${py - 105}px,0) rotate(${(mx - px) * .04}deg)`;
  requestAnimationFrame(loop);
});
