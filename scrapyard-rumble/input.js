// Scrapyard Rumble - keyboard, touch and gamepad input
export class Input {
  constructor() {
    this.k = new Set(); this.s = { steer: 0, throttle: 0, fire: false, boost: false, flip: false }; this.touch = { x: 0, y: 0, fire: false, boost: false, flip: false, active: false }; this.mouseFire = false; this.onMute = null; this.onF8 = null; this.enabled = false;
    addEventListener('keydown', (e) => { if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'Tab'].includes(e.code)) e.preventDefault(); if (e.code === 'F8') { e.preventDefault(); this.onF8 && this.onF8(); } if (e.code === 'KeyM' && !e.repeat) this.onMute && this.onMute(); this.k.add(e.code); });
    addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); this.mouseFire = false; });
    addEventListener('mousedown', (e) => { if (e.button === 0 && this.enabled && e.target.id === 'c') this.mouseFire = true; }); addEventListener('mouseup', () => (this.mouseFire = false));
    addEventListener('contextmenu', (e) => { if (e.target.id === 'c') e.preventDefault(); });
    this.initTouch(); this.lockZoom();
  }
  lockZoom() { // iOS Safari ignores user-scalable=no, so block double-tap and pinch zoom ourselves
    const stop = (e) => e.preventDefault();
    for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(t, stop, { passive: false });
    let lastEnd = 0;
    document.addEventListener('touchend', (e) => { const n = Date.now(); if (n - lastEnd < 350) e.preventDefault(); lastEnd = n; }, { passive: false });
    document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || document.body.classList.contains('playing')) e.preventDefault(); }, { passive: false });
    document.addEventListener('touchstart', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  }
  initTouch() {
    const zone = document.getElementById('stickzone'), knob = document.getElementById('knob'), base = document.getElementById('stick'); if (!zone) return; let pid = null, ox = 0, oy = 0; const R = 56;
    zone.addEventListener('pointerdown', (e) => { e.preventDefault(); if (pid !== null) return; pid = e.pointerId; zone.setPointerCapture(pid); const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; base.style.left = ox - r.left + 'px'; base.style.top = oy - r.top + 'px'; base.classList.add('on'); this.touch.active = true; this.touch.x = this.touch.y = 0; knob.style.transform = 'translate(0,0)'; });
    zone.addEventListener('pointermove', (e) => { if (e.pointerId !== pid) return; let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy); if (l > R) { dx = dx / l * R; dy = dy / l * R; } this.touch.x = dx / R; this.touch.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`; });
    const end = (e) => { if (e.pointerId !== pid) return; pid = null; this.touch.x = this.touch.y = 0; this.touch.active = false; base.classList.remove('on'); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
    for (const [id, key] of [['bFire', 'fire'], ['bBoost', 'boost'], ['bFlip', 'flip']]) { const b = document.getElementById(id); if (!b) continue; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.touch[key] = true; b.classList.add('down'); }); const up = () => { this.touch[key] = false; b.classList.remove('down'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); }
  }
  read() {
    const k = this.k, s = this.s; let steer = 0, thr = 0;
    if (k.has('KeyA') || k.has('ArrowLeft')) steer += 1; if (k.has('KeyD') || k.has('ArrowRight')) steer -= 1; if (k.has('KeyW') || k.has('ArrowUp')) thr += 1; if (k.has('KeyS') || k.has('ArrowDown')) thr -= 1;
    let fire = k.has('Space') || this.mouseFire, boost = k.has('ShiftLeft') || k.has('ShiftRight'), flip = k.has('KeyR');
    const t = this.touch; if (t.active || t.fire || t.boost || t.flip) { if (t.active) { steer = -t.x * 1.15; const up = -t.y; thr = up < -0.4 ? up : Math.max(0.6, up); } fire = fire || t.fire; boost = boost || t.boost; flip = flip || t.flip; }
    const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null;
    if (gp) { const ax = gp.axes[0] || 0; if (Math.abs(ax) > 0.12) steer = -ax; const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0; if (rt > 0.05 || lt > 0.05) thr = rt - lt; fire = fire || !!(gp.buttons[5] && gp.buttons[5].pressed) || !!(gp.buttons[2] && gp.buttons[2].pressed); boost = boost || !!(gp.buttons[0] && gp.buttons[0].pressed); flip = flip || !!(gp.buttons[3] && gp.buttons[3].pressed); }
    s.steer = Math.max(-1, Math.min(1, steer)); s.throttle = Math.max(-1, Math.min(1, thr)); s.fire = fire; s.boost = boost; s.flip = flip; return s;
  }
}
