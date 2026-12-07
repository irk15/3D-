// "How I got here": one cloud of pixels that rearranges itself into each place on Rohit's journey.
// Facts come from his résumé and project pages. three.js and the map load only when the section is near.
import {projects} from './projects.js?v=81';

const V = '?v=81';
// `shape` picks the pixel scene built for that milestone
const stops = [
  {shape: 0, tab: 'Design school', year: '2015', when: '2015 – 2019', where: 'Ahmedabad, India', title: 'Learning to see', big: '2015',
    role: 'Bachelor of Design, Visual Communication',
    text: 'At Unitedworld Institute of Design I learned the foundations I still work from: type, layout, colour and how a picture carries a message.',
    points: ['Typography, layout, colour theory and composition', 'Branding, illustration, iconography and packaging', '2018, Therefore Design in Pune: packs, ads and print for brands including Haldiram’s and Godrej'],
    facts: [['4', 'years studying visual communication'], ['15%', 'sales lift during a Haldiram’s campaign I assisted on']],
    gave: 'An eye for type, colour and composition.',
    spots: {study: ['The drawing board', 'Four years of design school, from 2015 to 2019.'],
      craft: ['The toolkit', 'Typography, colour theory, layout, illustration and iconography.'],
      city: ['Ahmedabad', 'Where I studied. The lit point on the globe is Ahmedabad.']}},
  {shape: 2, tab: 'TCS', year: '2019', when: '2019 – 2022', where: 'Kerala, India', title: 'Design at enterprise scale', big: '2019',
    role: 'Visual and UX Designer, Tata Consultancy Services',
    text: 'Three years on large teams, where design had to be accessible, consistent and measurable, alongside developers, testers and business analysts.',
    points: ['Led campaign design for U.S. Bank communications', 'Redesigned the Walgreens IC+ renewal interface with the team', 'Guided junior designers'],
    facts: [['3', 'years of enterprise design'], ['25%', 'better email open and click rates'], ['30%', 'gain in task efficiency']],
    gave: 'The habit of designing for scale, accessibility and results.',
    spots: {email: ['Accessible email', 'Responsive, accessible templates contributed to 25% better open and click-through rates.'],
      renewal: ['Walgreens IC+', 'A core contributor to the renewal interface redesign, built to scale across North America. Task efficiency rose 30%.'],
      bank: ['U.S. Bank', 'Promotional emails, virtual event invitations and executive presentations.'],
      kerala: ['Working in a system', 'With front-end, QA and business teams on performance, accessibility and stability.']}},
  {shape: 4, tab: 'St. Lawrence', year: '2022', when: '2022 – 2024', where: 'Kingston, Ontario', title: 'Canada, and the other half', big: 'UX',
    role: 'Postgraduate, User Experience and Digital Marketing',
    text: 'I moved from India to Kingston and added the half I was missing at St. Lawrence College: researching what people need, and how a business reaches them.',
    points: ['User interviews, personas, usability testing and prototyping', 'Content, social and Google Ads creative certifications', 'Real briefs: Oat & Mill, Teach@SLC and the City of Kingston'],
    facts: [['3', 'real teams I worked with while studying']],
    gave: 'A way to find out what people need before drawing it.',
    spots: {program: ['St. Lawrence College', 'Postgraduate studies in User Experience and Digital Marketing, 2022 to 2024.'],
      ux: ['The UX half', 'Discover, define, develop, deliver: research before pixels.'],
      marketing: ['The marketing half', 'Plus LinkedIn content certifications and a Google Ads creative certification.']},
    work: ['teach-slc', 'city-of-kingston']},
  {shape: 6, tab: 'My studio', year: '2024', when: '2024 onward', where: 'Ontario', title: 'One person, whole pipeline', big: '2024',
    role: 'Freelance UX, web and brand designer',
    text: 'I’ve worked with more than 50 clients in this time, taking projects from the first conversation to the launched site. The one I’d show you first is SpikeShields.',
    points: ['SpikeShields: Shopify storefront, designed and hand-coded, with its AI product imagery', 'Websites including Q-Bite and Cambreeze India', 'Brand and web work across skincare, cleaning, concrete and more'],
    facts: [['50+', 'clients worked with']],
    gave: 'Owning a project from first idea to launch.',
    spots: {spike: ['SpikeShields', 'The whole storefront for a Canadian drink-spiking detection sticker, designed and coded in Shopify, plus the AI imagery that sells it.', 'spikeshields'],
      qbite: ['Q-Bite', 'A website for a Kingston restaurant: menu, hours and ordering links.', 'qbite'],
      cooler: ['Cambreeze India', 'UI/UX redesign and front-end for an air cooler manufacturer.', 'cambreeze-india'],
      butter: ['Butterlicious', 'A skincare brand: identity, packaging, 3D renders and storefront.', 'butterlicious'],
      small: ['Local businesses', 'Brand and web work for Klaver Concrete, G&J Cleaning and Solarez Cleaning Services.']},
    star: 'spikeshields', work: ['spikeshields', 'qbite', 'cambreeze-india']},
  {shape: 7, tab: 'Leon’s', year: '2026', when: '2026 – now', where: 'Toronto', title: 'Leon’s: design, built in code', big: 'LEON’S',
    role: 'Multimedia Designer: design, code and automation',
    text: 'Leon’s is one of Canada’s best-known furniture retailers. My work at its head office is rooted in design, but much of it is code: I develop tools and build automations around the creative work.',
    points: ['Coding and developing creative tools', 'Building automation tools for repetitive production work', 'Design, motion and video for a national furniture retailer'],
    facts: [['8', 'years of design behind every tool I build']],
    gave: 'Next stop: your project.', end: true,
    spots: {brand: ['Leon’s', 'A big Canadian brand, and where I work today.'],
      code: ['Coding and development', 'Developing tools in code, shaped by knowing how designers work.'],
      automation: ['Automation tools', 'Letting software take on the repetitive steps, so people can spend their time designing.'],
      sofa: ['Design', 'Graphic design, motion and video for a Canadian furniture retailer.', 'leons-comfortable'],
      city: ['Toronto', 'Home base now.']},
    work: ['leons-comfortable']}
];

const root = document.getElementById('journey');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const $ = s => root.querySelector(s);
const HOLD = 12;   // seconds on each stop while it plays by itself

root.innerHTML = `
  <p class="jr-big" aria-hidden="true"></p>
  <i class="jr-burst" aria-hidden="true"></i>
  <canvas aria-hidden="true"></canvas>
  <header class="jr-head"><h2>How I got here</h2><p>Drag to turn it. Run your cursor through the pixels.</p></header>
  <div class="jr-card" aria-live="polite"></div>
  <div class="jr-proof"></div>
  <div class="jr-note" hidden></div>
  <span class="jr-drag" aria-hidden="true"><svg viewBox="0 0 16 24" width="14" height="21"><rect x="1.5" y="1.5" width="13" height="21" rx="6.5" fill="none" stroke="currentColor" stroke-width="2"/><rect class="wh" x="6.8" y="5" width="2.4" height="5" rx="1.2" fill="currentColor"/></svg><b>Scroll me!</b></span>
  <div class="jr-nav">
    <button type="button" class="jr-arrow" data-step="-1" aria-label="Previous milestone">&larr;</button>
    <ol>${stops.map((s, i) => `<li><button type="button" data-go="${i}"><i></i><strong>${s.year}</strong><b>${s.tab}</b><small>${s.when}</small></button></li>`).join('')}</ol>
    <button type="button" class="jr-arrow" data-step="1" aria-label="Next milestone">&rarr;</button>
  </div>`;

const card = $('.jr-card'), note = $('.jr-note'), big = $('.jr-big'), tabs = [...root.querySelectorAll('[data-go]')];
const proof = $('.jr-proof'), burst = $('.jr-burst'), narrow = matchMedia('(max-width:1000px)');
const replay = el => { el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); };
let at = 0, auto = !calm, clock = 0, scene = null;
const bySlug = slug => projects.find(p => p.slug === slug);

function write() {
  const s = stops[at];
  const work = (s.work || []).map(bySlug).filter(Boolean);
  card.innerHTML = `<p class="jr-when"><em>Chapter ${at + 1} of ${stops.length}</em>${s.when}<span>${s.where}</span></p><h3>${s.title}</h3><p class="jr-role">${s.role}</p><p class="jr-text">${s.text}</p>
    <ul class="jr-points">${s.points.map(t => `<li>${t}</li>`).join('')}</ul>`;
  // the proof: what came of it, what it left him with, and the work itself
  proof.innerHTML = `<dl class="jr-facts">${s.facts.map(([n, t]) => `<div><dt>${n}</dt><dd>${t}</dd></div>`).join('')}</dl>
    <p class="jr-gave">${s.gave}</p>
    ${work.length ? `<div class="jr-work">${work.map(p => `<a href="#case/${p.slug}" data-case="${p.slug}"${p.slug === s.star ? ' class="star"' : ''}><img src="${p.cover}" alt="" loading="lazy"><span>${p.slug === s.star ? '<em>Featured</em> ' : ''}${p.name}</span></a>`).join('')}</div>` : ''}
    ${s.end ? `<div class="jr-end"><a class="go" href="#contact">Start a conversation</a><a href="../Rohit_Kumar_Resume.pdf" target="_blank" rel="noopener">R&eacute;sum&eacute;</a><a href="https://www.linkedin.com/in/irk215/" target="_blank" rel="noopener">LinkedIn</a></div>` : ''}`;
  place();
  card.scrollTop = 0;
  big.textContent = s.big;
  [card, proof, big, burst].forEach(replay);
}
// on a phone the proof reads on from the story; on a wide screen it stands across the stage
function place() {
  if (narrow.matches) card.append(proof);
  else card.after(proof);
}
narrow.addEventListener('change', place);
function explain(key) {
  if (!key) { note.hidden = true; return; }
  auto = false;
  const [title, body, slug] = stops[at].spots[key];
  note.innerHTML = `<button type="button" class="jr-x" aria-label="Close">&times;</button><b>${title}</b><p>${body}</p>${slug ? `<a href="#case/${slug}" data-case="${slug}">Open the case study</a>` : ''}`;
  note.hidden = false;
  note.querySelector('.jr-x').onclick = () => scene.pick(null);
}

function go(i, byHand) {
  const next = (i + stops.length) % stops.length;
  if (byHand) auto = false;
  clock = 0;
  if (next === at && card.childElementCount) return;
  at = next;
  tabs.forEach((t, j) => { t.setAttribute('aria-current', j === at ? 'step' : 'false'); t.classList.toggle('done', j < at); t.style.removeProperty('--p'); });
  const list = $('ol'), tab = tabs[at];
  list.scrollTo({left: tab.parentNode.offsetLeft - list.clientWidth / 2 + tab.offsetWidth / 2, behavior: 'smooth'});
  note.hidden = true;
  write();
  scene?.show(at);
}
tabs.forEach((t, i) => t.addEventListener('click', () => go(i, true)));
root.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => go(at + +b.dataset.step, true)));
root.addEventListener('keydown', e => {
  const d = {ArrowLeft: -1, ArrowRight: 1}[e.key];
  if (d) { e.preventDefault(); go(at + d, true); }
  if (e.key === 'Escape' && !note.hidden) scene.pick(null);
});
for (const el of [card, note, proof]) { el.addEventListener('pointerenter', () => el.dataset.held = 1); el.addEventListener('pointerleave', () => delete el.dataset.held); }
root.addEventListener('pointerdown', e => { if (e.target.closest('canvas,.jr-card,.jr-proof,.jr-spot')) auto = false; });
// near the timeline the cursor turns into a "Drag" chip: press and slide along the bar to move between chapters
{
  const chip = $('.jr-drag'), strip = $('.jr-nav ol');
  let dragging = false, moved = false, x0 = 0;
  const inZone = e => {
    if (e.pointerType === 'touch' || narrow.matches) return false;
    const r = strip.getBoundingClientRect();
    return e.clientX >= r.left - 8 && e.clientX <= r.right + 8 && e.clientY >= r.top - 30 && e.clientY <= r.bottom + 6;
  };
  const nearest = x => {
    let best = 0, gap = 1e9;
    tabs.forEach((t, i) => { const r = t.getBoundingClientRect(), d = Math.abs(x - (r.left + r.width / 2)); if (d < gap) { gap = d; best = i; } });
    return best;
  };
  const park = e => {
    const r = root.getBoundingClientRect();
    chip.style.transform = `translate(${e.clientX - r.left}px,${e.clientY - r.top}px) translate(-50%,-50%)`;
  };
  root.addEventListener('pointermove', e => {
    const on = dragging || inZone(e);
    root.classList.toggle('scrub', on);
    if (on) park(e);
    if (dragging) {
      if (Math.abs(e.clientX - x0) > 4) moved = true;
      const i = nearest(e.clientX);
      if (i !== at) go(i, true);
    }
  });
  // scrolling over the timeline glides through the chapters; anywhere else the page scrolls as normal
  const navEl = $('.jr-nav'), last = stops.length - 1;
  let pos = 0, cur = 0, raf = 0, idle = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const paint = () => {
    navEl.classList.add('sm');
    tabs.forEach((t, k) => { const bar = t.firstElementChild; bar.style.setProperty('--f', clamp(cur - k + 1, 0, 1)); bar.style.setProperty('--o', k < Math.round(cur) ? .45 : 1); });
  };
  const tick = () => {
    cur += (pos - cur) * .14;
    if (Math.abs(pos - cur) < .002) cur = pos;
    paint();
    const r = Math.round(cur);
    if (r !== at) go(r, true);
    if (cur !== pos || idle) raf = requestAnimationFrame(tick);
    else { raf = 0; navEl.classList.remove('sm'); }
  };
  root.addEventListener('wheel', e => {
    if (e.ctrlKey || !inZone(e)) return;
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (!d) return;
    if (!raf && !idle) pos = cur = at;
    if ((pos <= 0 && d < 0) || (pos >= last && d > 0)) return;   // at either end: let the page carry on
    e.preventDefault();
    auto = false;
    pos = clamp(pos + d * .006, 0, last);
    clearTimeout(idle);
    idle = setTimeout(() => { idle = 0; pos = Math.round(pos); if (!raf) raf = requestAnimationFrame(tick); }, 170);
    if (!raf) raf = requestAnimationFrame(tick);
  }, {passive: false});
  root.addEventListener('pointerleave', () => { if (!dragging) root.classList.remove('scrub'); });
  root.addEventListener('pointerdown', e => {
    if (e.button || !inZone(e) || e.target.closest('.jr-arrow')) return;
    e.stopPropagation(); e.preventDefault();
    dragging = true; moved = false; x0 = e.clientX; root.classList.add('grab');
    root.setPointerCapture?.(e.pointerId);
    go(nearest(e.clientX), true);
  }, true);
  const end = () => { dragging = false; root.classList.remove('grab'); };
  root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
}
write();
tabs[0].setAttribute('aria-current', 'step');

// plays by itself while it is on screen, until the visitor takes over
let visible = false, then = 0;
new IntersectionObserver(es => { visible = es.at(-1).intersectionRatio > .5; }, {threshold: [0, .5, .8]}).observe(root);
setInterval(() => {
  const now = performance.now(), dt = Math.min(.5, (now - then) / 1000); then = now;
  if (!auto || !visible || !scene || document.hidden || card.dataset.held || proof.dataset.held || document.querySelector('dialog[open]')) return;
  clock += dt;
  tabs[at].style.setProperty('--p', Math.min(1, clock / HOLD));
  if (clock >= HOLD) {
    go(at + 1);
    if (at === stops.length - 1) auto = false;
  }
}, 100);

// the 3D stage
const near = new IntersectionObserver(es => {
  if (!es.some(e => e.isIntersecting)) return;
  near.disconnect();
  Promise.all([import(`./vendor/three.js${V}`), import(`./journey-shapes.js${V}`), import(`./journey-stage.js${V}`)])
    .then(([T, shapes, stage]) => stage.createStage(T, shapes, root, $('canvas'), stops, {calm, onSpot: explain}))
    .then(s => { scene = s; s.show(at); root.classList.add('live'); })
    .catch(err => { console.warn('journey stage unavailable', err); root.classList.add('flat'); });
}, {rootMargin: '50% 0px'});
near.observe(root);
