// Colour, living background, category explorer, case studies, quick menu.
import {projects} from './projects.js?v=81';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
const root = document.documentElement;
const colors = Object.fromEntries(['Web', 'Branding', 'UX', 'Advertising', 'Motion', '3D & Code', 'Games', 'Apps & AI'].map(c => [c, 'var(--hot)']));

/* category explorer */
const grid = $('.grid'), filters = $('.filters');
grid.innerHTML = projects.map(p => `<button type="button" class="tile" data-slug="${p.slug}" data-cat="${p.cat}" style="--c:${colors[p.cat]}">
  <span class="shot"><img src="${p.cover}" alt="" loading="lazy"></span>
  <span class="info"><span><small>${p.cat} / ${p.year}</small><b>${p.name}</b></span><span class="go" aria-hidden="true">&#8599;</span></span></button>`).join('');
const tiles = $$('.tile', grid);
// four tabs, in the same order as the four disciplines; each tile keeps its own finer label
const groups = {'Branding & Packaging': ['Branding'], 'Web & UX': ['Web', 'UX'], 'Motion & Advertising': ['Motion', 'Advertising'], '3D, Games & Apps': ['3D & Code', 'Games', 'Apps & AI']};
const cats = ['All', ...Object.keys(groups)];
const within = (kind, group) => group === 'All' || groups[group].includes(kind);
// under All, a handful first so the page stays short; a chosen category shows everything in it
const more = document.createElement('button'), phone = matchMedia('(max-width:1000px)'), wide = matchMedia('(min-width:1301px)');
more.type = 'button'; more.className = 'more';
grid.after(more);
let all = false;
const first = () => phone.matches ? 4 : wide.matches ? 5 : 6;
filters.innerHTML = cats.map(c => `<button type="button" data-cat="${c}" aria-pressed="false" style="--c:var(--hot)"><i></i>${c}<sup>${projects.filter(p => within(p.cat, c)).length}</sup></button>`).join('');
let current = 'All';
function show(cat, animate = true) {
  current = cat;
  const before = new Map(tiles.filter(t => !t.hidden).map(t => [t, t.getBoundingClientRect()]));
  $$('button', filters).forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
  tiles.forEach(t => t.hidden = !within(t.dataset.cat, cat));
  const matching = tiles.filter(t => !t.hidden);
  const short = cat === 'All' && !all;
  matching.forEach((t, i) => t.hidden = short && i >= first());
  const live = tiles.filter(t => !t.hidden);
  more.hidden = cat !== 'All' || matching.length <= first();
  more.textContent = all ? 'Show fewer' : `View all ${matching.length} projects`;
  more.setAttribute('aria-expanded', all);
  // rows of two wide cards alternate with rows of three; a lone leftover goes wide
  live.forEach((t, i) => t.classList.toggle('wide', i % 5 < 2 || (i === live.length - 1 && i % 5 === 2)));
  $('#result').textContent = `Showing ${live.length} of ${matching.length} projects in ${cat}`;
  if (!animate || calm) return;
  live.forEach((t, i) => {
    const a = before.get(t), b = t.getBoundingClientRect();
    t.animate(a ? [{transform: `translate(${a.left - b.left}px,${a.top - b.top}px)`}, {transform: 'none'}] : [{opacity: 0, transform: 'translateY(40px) scale(.94)'}, {opacity: 1, transform: 'none'}],
      {duration: 600, delay: a ? 0 : i * 45, easing: 'cubic-bezier(.2,.8,.15,1)', fill: 'backwards'});
  });
}
filters.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { all = false; show(b.dataset.cat); } });
more.addEventListener('click', () => { all = !all; show(current); if (!all) $('#projects').scrollIntoView(); });
for (const q of [phone, wide]) q.addEventListener('change', () => show(current, false));
show('All', false);

if (fine && !calm) tiles.forEach(t => {
  t.addEventListener('pointermove', e => {
    const r = t.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    t.style.setProperty('--mx', x + 'px'); t.style.setProperty('--my', y + 'px');
    t.style.transform = `perspective(1000px) rotateY(${(x / r.width - .5) * 6}deg) rotateX(${(.5 - y / r.height) * 6}deg)`;
  });
  t.addEventListener('pointerleave', () => t.style.transform = '');
});

/* case study */
const box = $('.case');
let index = 0, opener = null;
function fill(i) {
  index = (i + projects.length) % projects.length;
  const p = projects[index];
  box.style.setProperty('--c', colors[p.cat]);
  box.innerHTML = `<div class="tools"><button type="button" data-step="-1" aria-label="Previous project">&larr;</button><button type="button" data-step="1" aria-label="Next project">&rarr;</button><button type="button" data-close aria-label="Close">&#10005;</button></div>
    <img class="cover" src="${p.cover}" alt="${p.name}">
    <div class="body"><span class="chip">${p.cat}</span><h2>${p.name}</h2><p class="lead">${p.summary}</p>
    <dl><div><dt>Year</dt><dd>${p.year}</dd></div><div><dt>Role</dt><dd>${p.role}</dd></div><div><dt>Tools</dt><dd>${p.tools.join(', ')}</dd></div></dl>
    <div class="story"><div><h3>Problem</h3><p>${p.problem}</p></div><div><h3>Process</h3><p>${p.process}</p></div><div><h3>Outcome</h3><p>${p.outcome}</p></div></div>
    ${p.gallery.map(g => `<figure><img src="${g.src}" alt="${g.alt}" loading="lazy"><figcaption>${g.caption}</figcaption></figure>`).join('')}
    <div class="links">${p.links.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t} &#8599;</a>`).join('')}</div></div>`;
  box.scrollTop = 0;
  history.replaceState(null, '', '#case/' + p.slug);
}
function open(slug, from) {
  const i = projects.findIndex(p => p.slug === slug);
  if (i < 0) return;
  opener = from || null;
  const img = from?.querySelector('img');
  const go = () => { if (img) img.style.viewTransitionName = ''; fill(i); if (!box.open) box.showModal(); root.style.overflow = 'hidden'; };
  if (!img || !document.startViewTransition || calm) return go();
  img.style.viewTransitionName = 'case-cover'; // the thumbnail grows into the case header
  document.startViewTransition(go);
}
box.addEventListener('close', () => { root.style.overflow = ''; history.replaceState(null, '', location.pathname + location.search); opener?.focus({preventScroll: true}); });
box.addEventListener('click', e => {
  if (e.target === box || e.target.closest('[data-close]')) return box.close();
  const s = e.target.closest('[data-step]');
  if (s) fill(index + +s.dataset.step);
});
box.addEventListener('keydown', e => { const d = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (d) fill(index + d); });
grid.addEventListener('click', e => { const t = e.target.closest('.tile'); if (t) open(t.dataset.slug, t); });
if (location.hash.startsWith('#case/')) open(location.hash.slice(6));
document.addEventListener('click', e => { const a = e.target.closest('[data-case]'); if (a) { e.preventDefault(); open(a.dataset.case, a); } });

/* quick menu: Ctrl or Cmd + K */
const pal = $('.palette'), input = $('input', pal), list = $('ul', pal);
const jump = id => () => document.getElementById(id).scrollIntoView();
const actions = [
  ...[['About', 'about'], ['How I got here', 'journey'], ['Skills', 'skills'], ['Work', 'work'], ['Project index', 'projects'], ['Words', 'words'], ['Contact', 'contact']].map(([t, id]) => [t, 'Section', jump(id)]),
  ['Radio on / off', 'Action', () => $('.music').click()],
  ['Next radio station', 'Action', () => window.radioNext && window.radioNext()],
  ['Switch theme', 'Action', () => $('.theme').click()],
  ['Copy email', 'Action', () => $('.dock .copy').click()],
  ['Open résumé', 'Action', () => window.open('../Rohit_Kumar_Resume.pdf', '_blank', 'noopener')],
  ...projects.map(p => [p.name, p.cat, () => open(p.slug)])
];
let hits = [], pick = 0;
function draw() {
  const q = input.value.trim().toLowerCase();
  hits = actions.filter(a => (a[0] + ' ' + a[1]).toLowerCase().includes(q));
  pick = Math.max(0, Math.min(pick, hits.length - 1));
  list.innerHTML = hits.map((a, i) => `<li><button type="button" data-i="${i}" aria-selected="${i === pick}">${a[0]}<span>${a[1]}</span></button></li>`).join('');
  list.querySelector('[aria-selected=true]')?.scrollIntoView({block: 'nearest'});
}
const run = i => { const a = hits[i]; if (!a) return; pal.close(); a[2](); };
const openPal = () => { if (box.open || pal.open) return; input.value = ''; pick = 0; draw(); pal.showModal(); };
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pal.open ? pal.close() : openPal(); } });
$('.cmd').addEventListener('click', openPal);
input.addEventListener('input', () => { pick = 0; draw(); });
input.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pick = (pick + (e.key === 'ArrowDown' ? 1 : hits.length - 1)) % (hits.length || 1); draw(); }
  if (e.key === 'Enter') { e.preventDefault(); run(pick); }
});
list.addEventListener('click', e => { const b = e.target.closest('button'); if (b) run(+b.dataset.i); });
pal.addEventListener('click', e => { if (e.target === pal) pal.close(); });
