import './settle.js?v=86';
import {createMe} from './me.js?v=81';
import {createSide} from './side.js?v=81';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const mod = (a, n) => ((a % n) + n) % n;
document.body.classList.add('js');

const work = [
  ['SpikeShields', 'work/spikeshields-cover', 'Shopify store and AI creative, 2026', 'https://spikeshields.com/'],
  ['Butterlicious', 'butterlicious-1', 'Brand and packaging, 2025', 'https://butterlicious-website.webflow.io/'],
  ['Chill Tub', 'chill-tub-1', 'Ice cream packaging, 2020', 'https://www.behance.net/gallery/106462887/Chill-Tub-Ice-cream'],
  ['Grande', 'grande-1', 'Deodorant identity, 2023', 'https://www.behance.net/gallery/109816809/Grande-Deodrant'],
  ['Cambreeze', 'cambreeze-1', 'Web design and build, 2025', 'https://www.cambreezeindia.com/'],
  ['Loblaws Kiosk', 'loblaws-1', 'UX redesign concept, 2024', 'https://www.figma.com/proto/ZVCtgKW44uzJsIrFf22Jyu/Loblaws-Screens?node-id=7-2&starting-point-node-id=7%3A2'],
  ['Q-Bite', 'q-bite-1', 'Restaurant website, 2025', 'https://qbite.ca/'],
  ['Cheetos × FIFA', 'cheetos-fifa-1', 'Fan-made spec ad, 2026', 'https://www.instagram.com/p/DXmjrKYEcjA/'],
  ['Iron Jungle', 'work/gh-iron-jungle', 'Co-op browser game, 2026', 'https://irk15.github.io/3D-/iron-jungle/'],
  ['Rustic Bakery', 'work/gh-rustic-bakery', 'Website redesign, 2026', 'https://irk15.github.io/3D-/rustic-bakery/'],
  ['Vice City', 'work/gh-vice-city', '3D strategy city, 2026', 'https://irk15.github.io/3D-/vice-city/'],
  ['36 Days of Type', '36-days-of-type-1', 'Type and illustration, 2020', 'https://www.behance.net/gallery/96332867/36-days-of-type']
];
const img = n => `img/${n}.webp`;

// shared bits
const sections = [['about', 'About'], ['skills', 'Skills'], ['work', 'Work'], ['words', 'Words'], ['contact', 'Contact']];
$$('nav').forEach(n => n.innerHTML = sections.map(([id, t], i) => `<a href="#${id}"><i>0${i + 1}</i>${t}</a>`).join(''));
const socials = [['LinkedIn', 'https://www.linkedin.com/in/irk215/'], ['Behance', 'https://www.behance.net/rk215'], ['Instagram', 'https://www.instagram.com/irk215']];
$$('.socials').forEach(n => n.innerHTML = socials.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t} &#8599;</a>`).join(''));

const ribbon = $('.ribbon');
ribbon.innerHTML = work.map(([n, f, , u]) => `<a href="${u}" target="_blank" rel="noopener" draggable="false"><img src="${img(f)}" alt="${n}" loading="lazy" decoding="async"><span>${n}</span></a>`).join('');

// the menu travels: top bar -> side panel, driven by scroll position
const wide = matchMedia('(min-width:1001px)');
const heroSide = $$('.play, .strip');
const fly = $('.fly'), flyers = $$('a', fly), from = $$('.bar nav a'), to = $$('.dock nav a');
const mascot = createMe($('.pixel'));
const side = createSide($('.pixel'), $('.pixel-slot'));
let path = [];
function measureMenu() {
  if (!wide.matches) return;
  $('.dock').style.translate = 'none';
  path = from.map((a, i) => {
    const s = a.getBoundingClientRect(), e = to[i].getBoundingClientRect();
    return {x0: s.left, y0: s.top + scrollY, x1: e.left, y1: e.top, k: e.height / s.height};
  });
}
const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => n * n * (3 - 2 * n);
function placeMenu(t, away) {
  path.forEach((p, i) => {
    // each item leaves a little after the one before it; the last one in the row goes first
    const start = (path.length - 1 - i) * .1;
    let k = smooth(clamp((t - start) / .6));
    if (calm) k = t > .5 ? 1 : 0;
    const x = p.x0 + (p.x1 - p.x0) * k;
    const y = p.y0 + (p.y1 - p.y0) * (k * k * .6 + k * .4); // sweeps sideways first, then drops
    const scale = 1 + (p.k - 1) * k;
    const tilt = Math.sin(k * Math.PI) * 9;
    flyers[i].style.transform = `translate3d(${x}px,${y}px,0) rotate(${tilt}deg) scale(${scale})`;
  });
  fly.style.opacity = 1 - away;
  fly.style.visibility = away >= 1 ? 'hidden' : '';
}

// split headings into letters
$$('[data-split]').forEach(el => {
  let i = 0;
  const words = el.textContent.split(' ');
  el.setAttribute('aria-label', el.textContent);
  el.innerHTML = words.map(w => `<span class="w" aria-hidden="true">${[...w].map(c => {
    const r = n => (Math.random() * 2 - 1) * n;
    return `<span class="c" style="--i:${i++};--x:${r(30)}px;--y:${r(50)}px;--r:${r(25)}deg">${c}</span>`;
  }).join('')}</span>`).join(' ');
});
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), {threshold: .2});
$$('[data-split],.stroke').forEach(el => seen.observe(el));

// count-up stats
const counter = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  counter.unobserve(e.target);
  const to = +e.target.dataset.count, start = performance.now();
  if (calm) return;
  (function step(now) { const k = Math.min((now - start) / 1100, 1); e.target.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); })(start);
}));
$$('[data-count]').forEach(el => counter.observe(el));

// drag helper: reports movement, blocks the click that follows a real drag
function draggable(el, onMove) {
  let last = null, travelled = 0;
  el.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; travelled = 0; });
  addEventListener('pointermove', e => {
    if (!last) return;
    const dx = e.clientX - last[0], dy = e.clientY - last[1];
    last = [e.clientX, e.clientY]; travelled += Math.abs(dx) + Math.abs(dy); onMove(dx, dy);
  });
  const end = () => last = null;
  addEventListener('pointerup', end); addEventListener('pointercancel', end);
  el.addEventListener('click', e => { if (travelled > 8) e.preventDefault(); }, true);
}

let spin = 0;
draggable(ribbon, dx => spin -= dx / 220);
const cards = $$('a', ribbon);
let focused = null;
cards.forEach((c, i) => { c.onfocus = () => { if (c.matches(':focus-visible')) { focused = i; ribbon.scrollLeft = 0; } }; c.onblur = () => focused = null; });

// scroll-driven parts
const dock = $('.dock'), hero = $('.hero'), contact = $('.contact');
let mx = 0, my = 0;
addEventListener('resize', measureMenu);
document.fonts.ready.then(measureMenu); measureMenu();
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; });

let then = performance.now();
requestAnimationFrame(function loop(now) {
  const dt = Math.min((now - then) / 1000, .05); then = now;
  const y = scrollY, vh = innerHeight;

  // t: 0 at the top, 1 once the menu has landed. away: 1 when the contact screen takes over
  const t = clamp(y / (hero.offsetHeight * .85));
  const away = clamp((vh * .75 - contact.getBoundingClientRect().top) / (vh * .35));
  // clear the hero out of the menu's way
  const clearing = wide.matches ? 1 - clamp((t - .2) / .55) : 1;
  heroSide.forEach(el => { el.style.opacity = clearing; el.style.visibility = clearing ? '' : 'hidden'; });
  const alpha = clamp((t - .55) / .45) * (1 - away);
  dock.style.opacity = alpha;
  dock.style.visibility = alpha > 0 ? 'visible' : 'hidden';
  dock.style.translate = `0 ${(1 - clamp((t - .55) / .45)) * 30}px`;
  dock.inert = alpha < .9;
  placeMenu(t, away);

  // ribbon: a shallow inward-curving strip
  if (!calm && focused === null) spin += dt * .12;
  const rr = ribbon.getBoundingClientRect();
  if (rr.bottom > 0 && rr.top < vh) {
    const gap = cards[0].offsetWidth + 16, n = cards.length;
    cards.forEach((c, i) => {
      const k = mod(i - (focused ?? spin + y / 600) + n / 2, n) - n / 2;
      c.style.transform = `translate3d(${k * gap}px,0,${k * k * 22}px) rotateY(${-k * 11}deg)`;
      c.style.visibility = Math.abs(k) > 3.4 ? 'hidden' : '';
    });
  }

  // nav state and corner readout
  let current = '';
  for (const [id] of sections) if (document.getElementById(id).getBoundingClientRect().top < vh * .5) current = id;
  $$('nav a').forEach(a => a.classList.toggle('on', a.hash === '#' + current));
  mascot.section(current || 'start');
  const pct = Math.round(y / Math.max(1, document.documentElement.scrollHeight - vh) * 100);
  const readout = `X:${String(Math.round(mx)).padStart(4, '0')}  Y:${String(Math.round(my)).padStart(4, '0')}  P:${String(pct).padStart(3, '0')}%  S:${(current || 'start').toUpperCase()}`;
  side.update(current || 'start');
  const hud = $('.hud');
  if (hud.textContent !== readout) hud.textContent = readout;
  requestAnimationFrame(loop);
});

let hide;
addEventListener('click', async e => {
  const b = e.target.closest('.copy');
  if (!b) return;
  const toast = $('#toast'), mail = 'rohit.socialenza@gmail.com';
  try { await navigator.clipboard.writeText(mail); toast.textContent = 'Email copied!'; } catch { toast.textContent = mail; }
  toast.classList.add('show'); clearTimeout(hide); hide = setTimeout(() => toast.classList.remove('show'), 2200);
});
