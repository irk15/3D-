// Phone interface layered on top of the shared pages. Desktop never sees these elements.
import {projects} from './data.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const phone = matchMedia('(max-width:900px)');
const body = document.body, view = $('#view'), header = $('header'), night = $('#night');
const EMAIL = 'rohit.socialenza@gmail.com';
const CATS = {'butterlicious': 'Branding', 'chill-tub': 'Branding', 'grande': 'Branding', 'cambreeze': 'Web', 'loblaws': 'UX', 'q-bite': 'Web', 'cheetos-fifa': 'Motion & type', '36-days-of-type': 'Motion & type'};
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const I = {
  work: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  about: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20c1-3.6 4-5.3 7.5-5.3s6.5 1.7 7.5 5.3',
  mail: 'M3.5 6h17v12h-17zM4 7l8 6 8-6',
  prev: 'M14 6l-6 6 6 6', next: 'M10 6l6 6-6 6',
  share: 'M12 15V4M8 7.5L12 4l4 3.5M6 11H5v9h14v-9h-1',
  rows: 'M4 6h16M4 12h16M4 18h16', big: 'M5 4h14v7H5zM5 14h14v6H5z'
};
const store = {get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }};
const buzz = () => navigator.vibrate?.(8);

/* fixed furniture */
const main = el(`<nav class="tabs main m-only" aria-label="Main">
  <a href="#/" data-tab="home">${icon(I.work)}Work</a>
  <a href="#/info" data-tab="info">${icon(I.about)}About</a>
  <button type="button" class="m-contact">${icon(I.mail)}Contact</button></nav>`);
const proj = el('<nav class="tabs proj m-only" aria-label="Project"></nav>');
const open = el('<button type="button" class="m-open m-contact m-only">Open to freelance</button>');
body.append(main, proj);
header.append(open);

/* move the day/night switch into thumb reach on phones, and back again on wide screens */
function placeNight() {
  if (phone.matches) main.insertBefore(night, main.lastElementChild);
  else header.append(night);
}

/* layers (sheet and viewer) close with the phone's back gesture */
function show(d) { history.pushState({layer: 1}, ''); d.showModal(); }
function wire(d) {
  d.addEventListener('close', () => { if (history.state?.layer) history.back(); });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
}
addEventListener('popstate', () => $$('dialog[open]').forEach(d => d.close()));

const sheet = el(`<dialog class="sheet m-only" aria-label="Contact Rohit">
  <button type="button" class="grab" data-close aria-label="Close"></button>
  <h2 tabindex="-1" autofocus>Say hello</h2><p>${EMAIL}</p>
  <div class="big"><a href="mailto:${EMAIL}?subject=Project%20enquiry">Write email</a><button type="button" class="m-copy">Copy address</button></div>
  <ul>
    <li><a href="https://www.linkedin.com/in/irk215/" target="_blank" rel="noopener">LinkedIn <span>&#8599;</span></a></li>
    <li><a href="https://www.instagram.com/irk215" target="_blank" rel="noopener">Instagram <span>&#8599;</span></a></li>
    <li><a href="https://www.behance.net/rk215" target="_blank" rel="noopener">Behance <span>&#8599;</span></a></li>
    <li><a href="../Rohit_Kumar_Resume.pdf" target="_blank" rel="noopener">R&eacute;sum&eacute; (PDF) <span>&#8599;</span></a></li>
    <li><button type="button" class="m-share">Share this portfolio <span>&#8599;</span></button></li>
  </ul></dialog>`);
body.append(sheet);
wire(sheet);

const toast = text => {
  const t = $('#toast'); t.textContent = text; t.classList.add('show');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove('show'), 2200);
};
async function share(title, url) {
  try {
    if (navigator.share) await navigator.share({title, url});
    else { await navigator.clipboard.writeText(url); toast('Link copied!'); }
  } catch {}
}
addEventListener('click', async e => {
  if (!phone.matches) return;
  if (e.target.closest('.m-contact')) { buzz(); show(sheet); }
  if (e.target.closest('.m-share')) share(document.title, location.href);
  if (e.target.closest('.m-copy')) {
    try { await navigator.clipboard.writeText(EMAIL); e.target.closest('.m-copy').textContent = 'Copied ✓'; } catch {}
    buzz();
  }
});
// swipe the sheet handle down to dismiss
let sy = null;
const grab = $('.grab', sheet);
grab.addEventListener('pointerdown', e => { sy = e.clientY; grab.setPointerCapture(e.pointerId); });
grab.addEventListener('pointermove', e => { if (sy !== null) sheet.style.translate = `0 ${Math.max(0, e.clientY - sy)}px`; });
grab.addEventListener('pointerup', e => { const far = sy !== null && e.clientY - sy > 70; sy = null; sheet.style.translate = ''; if (far) sheet.close(); });

/* image viewer */
const viewer = el('<dialog class="viewer m-only" aria-label="Image viewer"><div class="strip" tabindex="-1" autofocus></div><button type="button" class="x" data-close aria-label="Close">&#10005;</button><p class="count"></p></dialog>');
body.append(viewer);
wire(viewer);
const strip = $('.strip', viewer);
let shown = 0;
const label = () => $('.count', viewer).textContent = `${shown + 1} / ${strip.children.length}  ·  tap to zoom`;
strip.addEventListener('scroll', () => {
  const i = Math.round(strip.scrollLeft / strip.clientWidth);
  if (i !== shown) { strip.children[shown]?.classList.remove('zoom'); shown = i; label(); }
});
strip.addEventListener('click', e => {
  const slide = e.target.closest('.slide');
  if (!slide) return;
  slide.classList.toggle('zoom');
  slide.scrollTo((slide.scrollWidth - slide.clientWidth) / 2, (slide.scrollHeight - slide.clientHeight) / 2);
});
function zoom(images, i) {
  strip.innerHTML = images.map(m => `<div class="slide"><img src="${m.getAttribute('src')}" alt="${m.alt}"></div>`).join('');
  show(viewer);
  shown = i; strip.scrollLeft = i * strip.clientWidth; label();
}

/* per page */
let filter = 'All', homeY = 0, watcher = null, leave = null;
addEventListener('scroll', () => { if (body.dataset.page === 'home') homeY = scrollY; }, {passive: true});

function homePage() {
  const reel = $('.reel');
  const cards = $$('.card', reel);
  cards.forEach((c, i) => {
    const p = projects[i];
    c.append(el(`<span class="cap m-only"><span><b>${p.name}</b><small>${CATS[p.slug]} &middot; ${p.year}</small></span><i aria-hidden="true">&#8599;</i></span>`));
  });
  const names = ['All', ...new Set(Object.values(CATS))];
  const tools = el(`<div class="tools m-only"><div class="chips" role="group" aria-label="Filter by category">${names.map(n => `<button type="button" data-cat="${n}">${n}<sup>${n === 'All' ? projects.length : projects.filter(p => CATS[p.slug] === n).length}</sup></button>`).join('')}</div><button type="button" class="layout"></button></div>`);
  reel.before(tools);
  reel.after(el('<section class="outro m-only"><h2>Have something in mind?</h2><button type="button" class="m-contact">Start a conversation</button></section>'));
  const apply = () => {
    $$('.chips button', tools).forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === filter));
    cards.forEach((c, i) => c.classList.toggle('m-hide', filter !== 'All' && CATS[projects[i].slug] !== filter));
  };
  const layout = rows => {
    reel.classList.toggle('rows', rows);
    const b = $('.layout', tools);
    b.innerHTML = icon(rows ? I.big : I.rows);
    b.setAttribute('aria-label', rows ? 'Show large previews' : 'Show compact list');
  };
  tools.addEventListener('click', e => {
    const chip = e.target.closest('[data-cat]');
    if (chip) {
      filter = chip.dataset.cat; apply(); buzz();
      chip.scrollIntoView({inline: 'center', block: 'nearest', behavior: 'smooth'});
      const top = reel.getBoundingClientRect().top + scrollY - tools.offsetHeight - header.offsetHeight;
      if (scrollY > top) scrollTo(0, top);
    }
    if (e.target.closest('.layout')) { const rows = !reel.classList.contains('rows'); layout(rows); store.set('ad-rows', rows ? '1' : ''); buzz(); }
  });
  apply(); layout(!!store.get('ad-rows'));
  // no hover on touch: a card turns full colour as it reaches the middle of the screen
  watcher = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('lit', e.isIntersecting)), {rootMargin: '-22% 0px -30% 0px'});
  cards.forEach(c => watcher.observe(c));
}

function workPage(p) {
  const i = projects.indexOf(p), prev = projects[(i - 1 + projects.length) % projects.length], next = projects[(i + 1) % projects.length];
  proj.innerHTML = `<a href="#/work/${prev.slug}" aria-label="Previous: ${prev.name}">${icon(I.prev)}Prev</a>
    <a class="visit" href="${p.link}" target="_blank" rel="noopener">${p.label} &#8599;</a>
    <button type="button" class="m-share" aria-label="Share this project">${icon(I.share)}Share</button>
    <a href="#/work/${next.slug}" aria-label="Next: ${next.name}">${icon(I.next)}Next</a>`;
  const rail = $('.rail'), images = $$('img', rail);
  const pager = el(`<div class="pager m-only"><span class="dots">${images.length > 1 ? images.map(() => '<i></i>').join('') : ''}</span><span>${images.length > 1 ? 'Swipe &middot; ' : ''}tap to enlarge</span></div>`);
  rail.after(pager);
  const dots = $$('i', pager);
  const mark = () => {
    const mid = rail.getBoundingClientRect().left + rail.clientWidth / 2;
    const gaps = images.map(m => { const r = m.getBoundingClientRect(); return Math.abs(r.left + r.width / 2 - mid); });
    const at = gaps.indexOf(Math.min(...gaps));
    dots.forEach((d, k) => d.classList.toggle('on', k === at));
    // the strip takes the height of the picture in view, so wide images leave no gap
    const h = images[at].offsetHeight;
    rail.style.height = phone.matches && h ? h + 'px' : '';
  };
  images.forEach(m => m.addEventListener('load', mark));
  addEventListener('resize', mark);
  leave = () => removeEventListener('resize', mark);
  rail.addEventListener('scroll', mark, {passive: true});
  mark();
  images.forEach((m, k) => m.addEventListener('click', () => { if (phone.matches) zoom(images, k); }));
}

function infoPage() {
  $('.portrait').after(el(`<div class="quick m-only"><button type="button" class="m-contact">Get in touch</button><a href="../Rohit_Kumar_Resume.pdf" target="_blank" rel="noopener">R&eacute;sum&eacute;</a></div>`));
}

function enhance() {
  watcher?.disconnect(); watcher = null;
  leave?.(); leave = null;
  $$('dialog[open]').forEach(d => d.close());
  const page = body.dataset.page;
  $$('.tabs [data-tab]').forEach(a => a.dataset.tab === page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (page === 'home') { homePage(); if (phone.matches) scrollTo(0, homeY); } // come back where you left off
  else if (page === 'info') infoPage();
  else workPage(projects.find(x => x.slug === location.hash.split('/')[2]));
}
addEventListener('hashchange', () => { if (!location.hash || location.hash.startsWith('#/')) enhance(); });
phone.addEventListener('change', () => { placeNight(); $$('dialog[open]').forEach(d => d.close()); });
if (phone.matches) history.scrollRestoration = 'manual';
placeNight();
enhance();
