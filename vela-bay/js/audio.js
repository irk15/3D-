// Engine, tyres, wind and sea, all synthesised.
export class Sound {
  constructor() { this.on = false; }
  start() {
    if (this.c) { this.c.resume(); return; } const c = this.c = new (window.AudioContext || window.webkitAudioContext)(), out = this.out = c.createGain(); out.gain.value = 0; const comp = c.createDynamicsCompressor(); out.connect(comp).connect(c.destination);
    const nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b).connect(g).connect(out); s.start(); return { b, g }; };
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.Q.value = 2.5; const sh = c.createWaveShaper(), cv = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; cv[i] = Math.tanh(x * 2.6); } sh.curve = cv; this.eg = c.createGain(); this.eg.gain.value = 0; this.lp.connect(sh).connect(this.eg).connect(out);
    this.osc = [['sawtooth', 1, .34], ['sawtooth', .5, .3], ['square', .25, .16], ['triangle', 2.01, .14]].map(([t, m, g]) => { const o = c.createOscillator(); o.type = t; const a = c.createGain(); a.gain.value = g; o.connect(a).connect(this.lp); o.start(); return { o, m, a }; });
    this.int = noise('bandpass', 900, .9); this.sq = noise('bandpass', 1250, 5); this.wind = noise('lowpass', 500, .4); this.sea = noise('lowpass', 420, .3);
  }
  toggle(v) { this.on = v; if (v) this.start(); if (this.c) this.out.gain.setTargetAtTime(v ? .5 : 0, this.c.currentTime, .1); }
  horn() { if (!this.on) return; const t = this.c.currentTime; for (const f of [392, 494]) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.setValueAtTime(.16, t + .35); g.gain.linearRampToValueAtTime(.0001, t + .42); o.connect(g).connect(this.out); o.start(t); o.stop(t + .45); } }
  thud(v) { if (!this.on) return; const t = this.c.currentTime, o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(38, t + .2); g.gain.setValueAtTime(Math.min(.9, v * .08), t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(this.out); o.start(t); o.stop(t + .32); }
  update(v, gas, seaD) {
    if (!this.on) return; const t = this.c.currentTime, bike = v.kind === 'bike', f = v.rpm / 60 * (bike ? 1 : 2), sp = v.speed; for (const o of this.osc) o.o.frequency.setTargetAtTime(f * o.m * (o.m === .5 && bike ? 1.02 : 1), t, .025);
    this.lp.frequency.setTargetAtTime(260 + v.rpm * .22 + gas * 1500, t, .05); this.eg.gain.setTargetAtTime(.15 + gas * .2 + v.rpm / 42000, t, .05); this.int.b.frequency.setTargetAtTime(500 + v.rpm * .16, t, .05); this.int.g.gain.setTargetAtTime(gas * .05 + v.rpm / 260000, t, .05);
    this.sq.g.gain.setTargetAtTime(v.air ? 0 : Math.max(0, v.slip - .16) * .55, t, .04); this.wind.g.gain.setTargetAtTime(Math.min(.3, sp * sp / 9000), t, .1); this.wind.b.frequency.setTargetAtTime(300 + sp * 16, t, .1); this.sea.g.gain.setTargetAtTime(Math.max(0, .09 - seaD / 1800) * (.7 + .3 * Math.sin(t * .8)), t, .2);
  }
}
