// Scrapyard Rumble - procedural audio (WebAudio, no files)
export class AudioFx {
  constructor() { this.ctx = null; this.muted = false; this.voices = 0; this.win = 0; this.ready = false; }
  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const c = this.ctx = new AC(); this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.55; this.master.connect(c.destination);
    const len = c.sampleRate * 1.5, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = buf;
    // engine
    this.eg = c.createGain(); this.eg.gain.value = 0; this.ef = c.createBiquadFilter(); this.ef.type = 'lowpass'; this.ef.frequency.value = 600; this.ef.Q.value = 3;
    this.o1 = c.createOscillator(); this.o1.type = 'sawtooth'; this.o2 = c.createOscillator(); this.o2.type = 'square'; this.o3 = c.createOscillator(); this.o3.type = 'sawtooth'; this.whine = c.createOscillator(); this.whine.type = 'sine'; this.wg = c.createGain(); this.wg.gain.value = 0;
    const g1 = c.createGain(), g2 = c.createGain(), g3 = c.createGain(); g1.gain.value = 0.5; g2.gain.value = 0.35; g3.gain.value = 0.18;
    this.o1.connect(g1).connect(this.ef); this.o2.connect(g2).connect(this.ef); this.o3.connect(g3).connect(this.ef); this.ef.connect(this.eg).connect(this.master); this.whine.connect(this.wg).connect(this.master);
    for (const o of [this.o1, this.o2, this.o3, this.whine]) o.start(); this.ready = true;
  }
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.55; return this.muted; }
  engine(car, alive) {
    if (!this.ready) return; const c = this.ctx, t = c.currentTime; if (!alive) { this.eg.gain.setTargetAtTime(0, t, 0.1); this.wg.gain.setTargetAtTime(0, t, 0.1); return; }
    const sp = Math.abs(car.fwdSpeed), seg = 11, gear = Math.min(5, Math.floor(sp / seg)), within = (sp - gear * seg) / seg, thr = Math.abs(car.input.throttle);
    const rpm = 0.12 + Math.min(1, within) * 0.62 + thr * 0.2 + (car.boosting ? 0.1 : 0), base = 38 + rpm * 85;
    this.o1.frequency.setTargetAtTime(base, t, 0.04); this.o2.frequency.setTargetAtTime(base * 0.5, t, 0.04); this.o3.frequency.setTargetAtTime(base * 1.51, t, 0.04);
    this.ef.frequency.setTargetAtTime(280 + rpm * 1100 + thr * 400, t, 0.05); this.eg.gain.setTargetAtTime(0.16 + thr * 0.14, t, 0.06);
    this.whine.frequency.setTargetAtTime(300 + sp * 14, t, 0.05); this.wg.gain.setTargetAtTime(car.boosting ? 0.06 : 0, t, 0.05);
  }
  burst(vol, dur, type, f0, f1, q = 1, delay = 0) {
    const c = this.ctx; if (!c || this.muted) return; const now = performance.now(); if (now - this.win > 100) { this.win = now; this.voices = 0; } if (this.voices++ > 16) return;
    const s = c.createBufferSource(); s.buffer = this.noise; s.playbackRate.value = 0.8 + Math.random() * 0.4; const f = c.createBiquadFilter(); f.type = type; f.Q.value = q; const t = c.currentTime + delay; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(this.master); s.start(t, Math.random() * 0.5, dur + 0.05);
  }
  tone(freq, dur, vol, type = 'sine', slide = 0) { const c = this.ctx; if (!c || this.muted) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02); }
  event(e, cam, mine) {
    if (!this.ready) return; const att = (p) => { const d = Math.hypot(p[0] - cam.x, p[2] - cam.z); return Math.max(0, 1 - d / 85); };
    switch (e.t) {
      case 'shot': { const a = att(e.from) * (e.car === mine ? 1 : 0.7); if (a > 0.04) { this.burst(0.5 * a, 0.09, 'bandpass', 2400, 500, 0.8); this.tone(130, 0.07, 0.12 * a, 'square', -70); } break; }
      case 'crash': { const a = att(e.pos); if (a > 0.04) { const p = Math.min(1, e.power / 30); this.burst(0.9 * a * (0.4 + p), 0.35, 'lowpass', 900, 80, 1); this.tone(70, 0.25, 0.5 * a * p, 'sine', -35); this.burst(0.35 * a, 0.2, 'highpass', 3000, 1200, 1); } break; }
      case 'boom': { const a = att(e.pos); if (a > 0.03) { this.burst(1.2 * a, 1.1, 'lowpass', 1400, 50, 1); this.tone(55, 0.8, 0.8 * a, 'sine', -30); this.burst(0.5 * a, 0.5, 'highpass', 2500, 600, 0.7, 0.03); } break; }
      case 'pickup': if (e.car === mine) { this.tone(660, 0.12, 0.2); this.tone(990, 0.18, 0.18, 'sine', 0); } break;
      case 'overheat': if (e.car === mine) this.burst(0.5, 0.4, 'bandpass', 3500, 800, 3); break;
      case 'kill': if (e.killer === mine) { this.tone(520, 0.1, 0.25, 'square'); setTimeout(() => this.tone(780, 0.16, 0.25, 'square'), 90); } break;
    }
  }
}
