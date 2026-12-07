import {projects} from './data.js';

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view'), body = document.body;
const wide = matchMedia('(min-width:901px)');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const src = (p, i = 1) => `img/${p.slug}-${i}.webp`;
const pic = (url, alt) => `<span class="ink gl"><img class="media" src="${url}" alt="${alt}" draggable="false"></span>`;
const EMAIL = 'rohit.socialenza@gmail.com';

let reel = null, scene = null;
export const state = {velocity: 0};

function home() {
  view.innerHTML = `
  <section class="intro">
    <h1><span class="line"><span>Designer</span></span><span class="line"><span>who codes</span></span></h1>
    <p class="fade">Brand, motion and real-time web, designed and built by one person in Toronto. There is a night side too: try the moon.</p>
  </section>
  <div class="reel">${projects.map(p => `<a class="card" href="#/work/${p.slug}" aria-label="${p.name}">${pic(src(p), '')}</a>`).join('')}</div>
  <div class="index fade"><small>Index</small>
    <ul style="list-style:none">${projects.map(p => `<li><a href="#/work/${p.slug}">${p.name}</a></li>`).join('')}</ul>
    <img class="peek" alt="">
  </div>`;
  makeReel();
}

// Endless vertical reel (desktop). Small screens use ordinary page scrolling.
function makeReel() {
  const el = $('.reel'), cards = [...el.children], links = [...view.querySelectorAll('.index a')], peek = $('.peek');
  let pos = 0, target = 0, step = 1, drag = null, moved = 0, active = -1;
  const size = () => step = cards[0].offsetHeight + 22;
  const mod = (a, n) => ((a % n) + n) % n;
  const goTo = i => {
    const loop = step * cards.length;
    const want = i * step - (innerHeight - step) / 2;
    target += mod(want - target + loop / 2, loop) - loop / 2;
  };
  size(); goTo(1); pos = target;
  links.forEach((a, i) => {
    const over = () => { peek.src = src(projects[i]); peek.classList.add('show'); if (wide.matches) goTo(i); };
    a.onpointerenter = a.onfocus = over;
    a.onpointerleave = a.onblur = () => peek.classList.remove('show');
  });
  cards.forEach((c, i) => {
    c.addEventListener('focus', () => { if (c.matches(':focus-visible') && wide.matches) goTo(i); el.scrollTop = 0; });
    c.addEventListener('click', e => { if (moved > 6) e.preventDefault(); });
  });
  el.onpointerdown = e => { if (wide.matches) { drag = e.clientY; moved = 0; } };
  const move = e => { if (drag === null) return; const d = drag - e.clientY; drag = e.clientY; moved += Math.abs(d); target += d * 1.4; };
  const up = () => drag = null;
  const wheel = e => { if (wide.matches) target += e.deltaY * (e.deltaMode ? 30 : 1); };
  const key = e => { const d = {ArrowDown: 1, ArrowUp: -1}[e.key]; if (d && wide.matches) { target += d * step; e.preventDefault(); } };
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  addEventListener('wheel', wheel, {passive: true}); addEventListener('keydown', key); addEventListener('resize', size);

  reel = {
    tick(dt) {
      if (!wide.matches) { cards.forEach(c => c.style.transform = ''); state.velocity = 0; return; }
      if (!calm && drag === null) target += dt * 14; // slow drift
      const prev = pos;
      pos += (target - pos) * (calm ? 1 : 1 - Math.exp(-dt * 7));
      state.velocity = pos - prev;
      const loop = step * cards.length;
      cards.forEach((c, i) => c.style.transform = `translate3d(0,${mod(i * step - pos + step, loop) - step}px,0)`);
      const now = mod(Math.round((pos + (innerHeight - step) / 2) / step), cards.length);
      if (now !== active) { links[active]?.classList.remove('on'); links[active = now].classList.add('on'); }
    },
    destroy() {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      removeEventListener('wheel', wheel); removeEventListener('keydown', key); removeEventListener('resize', size);
    }
  };
  reel.tick(0);
}

function work(p) {
  const i = projects.indexOf(p), next = projects[(i + 1) % projects.length];
  view.innerHTML = `
  <article class="project">
    <h1><span class="line"><span>${p.name}</span></span></h1>
    <div class="rail fade" tabindex="0" aria-label="${p.name} images">
      ${Array.from({length: p.n}, (_, k) => `<figure><img class="media gl" src="${src(p, k + 1)}" alt="${p.name}, image ${k + 1} of ${p.n}" draggable="false"></figure>`).join('')}
    </div>
    <div class="meta fade">
      <p>${p.text}</p>
      <div><small>Year</small>${p.year}</div>
      <div><small>Role</small>${p.role}</div>
      <div><small>Visit</small><a href="${p.link}" target="_blank" rel="noopener">${p.label} &#8599;</a></div>
      <a class="next" href="#/work/${next.slug}"><span><small>Next project</small>${next.name}</span><img src="${src(next)}" alt=""></a>
    </div>
  </article>`;
  const rail = $('.rail');
  rail.querySelectorAll('img').forEach(img => {
    const fit = () => img.parentElement.style.setProperty('--r', img.naturalWidth / img.naturalHeight);
    img.complete ? fit() : img.onload = fit;
  });
  rail.onwheel = e => { if (wide.matches && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { rail.scrollLeft += e.deltaY; e.preventDefault(); } };
  let x = null;
  rail.onpointerdown = e => { if (e.pointerType === 'mouse') { x = e.clientX; rail.setPointerCapture(e.pointerId); } };
  rail.onpointermove = e => { if (x !== null) { rail.scrollLeft += x - e.clientX; x = e.clientX; } };
  rail.onpointerup = rail.onpointercancel = () => x = null;
  let last = 0;
  reel = {tick() { state.velocity = (rail.scrollLeft - last) * .5; last = rail.scrollLeft; }, destroy() {}};
}

function info() {
  const list = a => a.join('<br>');
  view.innerHTML = `
  <article class="info">
    <h1><span class="line"><span>About</span></span></h1>
    <figure class="portrait fade">${'<img class="media gl print" src="img/portrait.webp" alt="Portrait of Rohit Kumar">'}</figure>
    <div class="bio fade">
      <p>I'm Rohit, a multidisciplinary designer who codes, based in Toronto. I design it, animate it, then write the code that ships it.</p>
      <p>Eight years across graphic design and packaging, UX research at Tata Consultancy Services, freelance brand and web work, and now AI-assisted video, WebXR and Three.js.</p>
      <p>By day I'm a Multimedia Designer at Leon's Furniture. On my own time I run a one-person studio for AI video ads, brand identity, websites and social content.</p>
    </div>
    <div class="facts fade">
      <div><small>Disciplines</small>${list(['Brand identity and packaging', 'Web and UX', 'Advertising and motion', 'Interactive 3D and WebXR'])}</div>
      <div><small>Tools</small>${list(['Figma, Illustrator, Photoshop', 'After Effects, Premiere Pro', 'Cinema 4D, Three.js, GSAP', 'React, Webflow, Framer'])}</div>
      <div><small>Elsewhere</small>
        <a href="https://www.linkedin.com/in/irk215/" target="_blank" rel="noopener">LinkedIn &#8599;</a>
        <a href="https://www.behance.net/rk215" target="_blank" rel="noopener">Behance &#8599;</a>
        <a href="https://github.com/irk15" target="_blank" rel="noopener">GitHub &#8599;</a>
        <a href="https://www.instagram.com/irk215" target="_blank" rel="noopener">Instagram &#8599;</a></div>
      <div><small>Contact</small><button class="copy">${EMAIL}</button><a href="../Rohit_Kumar_Resume.pdf" target="_blank" rel="noopener">R&eacute;sum&eacute; (PDF) &#8599;</a></div>
    </div>
  </article>`;
}

function route() {
  const [, page, slug] = location.hash.split('/');
  if (location.hash && !location.hash.startsWith('#/')) return; // skip link
  reel?.destroy(); reel = null; state.velocity = 0;
  const p = page === 'work' && projects.find(x => x.slug === slug);
  body.dataset.page = p ? 'work' : page === 'info' ? 'info' : 'home';
  p ? work(p) : page === 'info' ? info() : home();
  document.title = (p ? p.name + ' | ' : page === 'info' ? 'About | ' : '') + 'Rohit Kumar' + (!p && page !== 'info' ? ' | Designer who codes' : '');
  scrollTo(0, 0);
  scene?.refresh();
}
addEventListener('hashchange', route);

// copy email
let hide;
addEventListener('click', async e => {
  if (!e.target.closest('.copy')) return;
  const toast = $('#toast');
  try { await navigator.clipboard.writeText(EMAIL); toast.textContent = 'Email copied!'; }
  catch { toast.textContent = EMAIL; }
  toast.classList.add('show'); clearTimeout(hide);
  hide = setTimeout(() => toast.classList.remove('show'), 2200);
});

// night scene: loaded only when first asked for
const btn = $('#night'), wipe = $('#wipe');
let busy = false;
async function setNight(on, animate) {
  if (busy) return; busy = true;
  try {
    if (on && !scene) scene = (await import('./scene.js')).createScene($('#gl'), state);
    const r = btn.getBoundingClientRect(), at = `at ${r.left + 9}px ${r.top + 9}px`;
    const run = (from, to) => wipe.animate([from, to], {duration: 520, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'forwards'}).finished;
    if (animate && !calm) await run({clipPath: `circle(0 ${at})`, opacity: 1}, {clipPath: `circle(150% ${at})`, opacity: 1});
    body.classList.toggle('night', on);
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', on ? 'Return to daylight' : 'Switch on the night scene');
    scene?.run(on);
    if (animate && !calm) await run({opacity: 1}, {opacity: 0});
    wipe.getAnimations().forEach(a => a.cancel());
    try { localStorage.setItem('night', on ? '1' : ''); } catch {}
  } catch (err) {
    console.warn('Night scene unavailable', err);
    wipe.getAnimations().forEach(a => a.cancel());
    $('#toast').textContent = 'The night scene needs WebGL'; $('#toast').classList.add('show');
    setTimeout(() => $('#toast').classList.remove('show'), 2200);
  }
  busy = false;
}
btn.onclick = () => setNight(!body.classList.contains('night'), true);

let then = performance.now();
requestAnimationFrame(function loop(now) {
  const dt = Math.min((now - then) / 1000, .05); then = now;
  reel?.tick(dt);
  scene?.render(now / 1000);
  requestAnimationFrame(loop);
});

route();

// loader: counts real image loads, never blocks for more than 5s
const all = projects.map(p => src(p));
let done = 0, finished = false;
const finish = () => {
  if (finished) return; finished = true;
  body.classList.remove('loading');
  let saved; try { saved = localStorage.getItem('night'); } catch {}
  if (saved) setNight(true, false);
};
all.forEach(u => {
  const i = new Image();
  i.onload = i.onerror = () => { $('#loader b').textContent = Math.round(++done / all.length * 100) + '%'; if (done === all.length) setTimeout(finish, 250); };
  i.src = u;
});
setTimeout(finish, 5000);
