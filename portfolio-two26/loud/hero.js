// Desktop: Rohit stays out of the first screen and rises into the side panel as the page scrolls.
const $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const wide = matchMedia('(min-width:1001px)');
const hero = $('.hero'), me = $('.pixel'), slot = $('.pixel-slot'), dock = $('.dock'), contact = $('.contact');
const RATIO = 554 / 740;
const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => n * n * (3 - 2 * n);

// the space the side panel keeps for him
let home = null;
function measure() {
  if (!wide.matches) { home = null; return; }
  const was = dock.style.translate;
  dock.style.translate = 'none';
  const r = slot.getBoundingClientRect();
  dock.style.translate = was;
  const fw = r.width + 50;
  // the count now rides low, over his feet, so he no longer needs room kept clear
  // above his head for a caption -- only the halo's own overshoot still needs it
  const HALO_ROOM = 18;
  const h0 = Math.min(r.height, fw * 1.19) * .97;                   // the usual, generous size
  const ringExtra = .53 * h0 * RATIO - .27 * h0;                    // space the halo pokes above him
  const h = Math.max(h0 * .75, Math.min(h0, r.height - HALO_ROOM - ringExtra));
  home = {x: r.left - 20 + (fw - h * RATIO) / 2, y: r.bottom - h};
  me.style.width = `${h * RATIO}px`; me.style.height = `${h}px`;
}
addEventListener('resize', measure);
wide.addEventListener('change', () => requestAnimationFrame(measure));
document.fonts.ready.then(measure);

let landed = false;
requestAnimationFrame(function loop() {
  requestAnimationFrame(loop);
  if (!wide.matches || !me.classList.contains('travel')) return;
  if (!home) { measure(); return; }
  const t = clamp(scrollY / (hero.offsetHeight * .85));
  const away = clamp((innerHeight * .75 - contact.getBoundingClientRect().top) / (innerHeight * .35));
  const k = calm ? +(t > .5) : smooth(clamp((t - .5) / .45));
  if (k === 1 && !landed) measure();      // the panel may have settled since we last looked
  landed = k === 1;
  const seen = k * (1 - away);
  me.style.transform = `translate3d(${home.x}px,${home.y + (1 - k) * 90}px,0)`;
  me.style.setProperty('--say', clamp((k - .85) / .15));
  me.style.opacity = seen;
  me.style.visibility = seen > 0 ? 'visible' : 'hidden';
});
measure();
