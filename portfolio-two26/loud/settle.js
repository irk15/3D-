// each full-screen section settles dead centre in the window, but only as a gentle, last-mile nudge:
// the visitor has to have actually come to rest on it for a couple of seconds, and only a small
// stray gap gets closed - this never fights or interrupts the scroll itself
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const narrow = matchMedia('(max-width:1000px)');
const ids = ['hello', 'about', 'journey', 'skills', 'words'];
const secs = ids.map(id => document.getElementById(id)).filter(Boolean);
let quiet = 0, busy = false, raf = 0, snapped = null;
const DWELL = 2000;    // ms the visitor must sit still on a section before it's nudged into place
const MAX_NUDGE = .22; // never correct more than this fraction of the viewport - a real jump is left alone

const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // easeInOutCubic
const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
// `markEl`, when given, is what settle() just marked as `snapped`: if the glide gets cut short by the
// visitor's own continued scrolling before it reaches the end, that mark is undone so the section gets
// a fair shot at catching them again instead of silently giving up on them for the rest of this pass
function glide(dist, markEl) {
  busy = true;
  let done = false;
  const from = scrollY, ms = Math.min(1500, 800 + Math.abs(dist) * 1.4), t0 = performance.now();
  const cancel = () => {
    cancelAnimationFrame(raf); busy = false;
    if (!done && markEl && snapped === markEl) snapped = null;
    events.forEach(n => removeEventListener(n, cancel));
  };
  const step = now => {
    const t = Math.min(1, (now - t0) / ms);
    scrollTo({top: from + dist * ease(t), behavior: 'instant'});
    if (t < 1) raf = requestAnimationFrame(step); else { done = true; setTimeout(cancel, 120); }
  };
  raf = requestAnimationFrame(step);
  events.forEach(n => addEventListener(n, cancel, {passive: true}));
}
function settle() {
  if (busy || narrow.matches || document.querySelector('dialog[open]') || document.activeElement?.matches('input,textarea,select')) return;
  const vh = innerHeight;

  // sections taller than the window: caught the moment a fair chunk of it is in view, from either
  // direction, but always lined up on its own top edge - so its heading is never the part left cropped,
  // whichever way the visitor scrolled in from
  for (const el of secs) {
    const r = el.getBoundingClientRect();
    if (r.height <= vh + 8) continue;
    if (r.bottom <= 0 || r.top >= vh) { if (el === snapped) snapped = null; continue; } // fully out of view: free to re-arm
    if (el === snapped) continue;                                 // already snapped into it this pass: let it scroll freely
    const visible = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    if (visible < vh * .35) continue;                             // not enough of it showing yet either way
    const off = r.top;
    if (Math.abs(off) < 3 || Math.abs(off) > vh * MAX_NUDGE) continue; // either already there, or too big a gap to call "a little off"
    snapped = el;
    glide(off, el);
    return;
  }

  // otherwise: the section holding most of the window settles dead centre, but only to close a small gap
  let best = null, most = 0;
  for (const el of document.querySelectorAll('main section, body > section, .hero, .marquee')) {
    const r = el.getBoundingClientRect(), seen = Math.min(r.bottom, vh) - Math.max(r.top, 0);
    if (seen > most) { most = seen; best = el; }
  }
  if (!best || !secs.includes(best) || best.getBoundingClientRect().height > vh + 8) return;
  const r = best.getBoundingClientRect();
  if (most < r.height * .6) return;                               // mostly elsewhere: leave the visitor alone
  const off = r.top + r.height / 2 - vh / 2;
  if (Math.abs(off) < 3 || Math.abs(off) > vh * MAX_NUDGE) return; // only a genuine little-off gap gets closed
  glide(off);
}
// the visitor must actually stop scrolling - and stay stopped for a full DWELL - before anything moves;
// any further scroll, wheel or key input restarts the wait, so this never cuts into an in-progress scroll
if (!calm) {
  const arm = () => { clearTimeout(quiet); quiet = setTimeout(settle, DWELL); };
  addEventListener('scroll', arm, {passive: true});
  ['wheel', 'touchmove', 'keydown'].forEach(n => addEventListener(n, arm, {passive: true}));
}
