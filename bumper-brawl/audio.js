// All sound is synthesised, so there are no audio files to load.
export class Sound {
  constructor() { this.muted = false; this.ducked = false; this.step = 0; }
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.ctx = new A();
    this.out = c.createGain(); this.out.gain.value = this.level();
    const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
    this.eng = c.createOscillator(); this.eng.type = 'sawtooth'; this.eg = c.createGain(); this.eg.gain.value = 0;
    const lp = c.createBiquadFilter(); lp.frequency.value = 420; this.eng.connect(lp).connect(this.eg).connect(this.out); this.eng.start();
    this.next = c.currentTime + .1; setInterval(() => this.music(), 60);
  }
  level() { return this.muted ? 0 : this.ducked ? .3 : .7; }
  apply() { if (this.out) this.out.gain.value = this.level(); }
  toggle() { this.muted = !this.muted; this.apply(); return this.muted; }
  // quieter game audio while people are talking
  duck(on) { this.ducked = on; this.apply(); }
  tone(f, dur, type='sine', vol=.3, to=f, at=0) {
    const c = this.ctx; if (!c) return; const t = at || c.currentTime;
    const o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(f,t); o.frequency.exponentialRampToValueAtTime(Math.max(20,to), t+dur);
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001, t+dur);
    o.connect(g).connect(this.out); o.start(t); o.stop(t+dur+.02);
  }
  hiss(dur, freq, vol, type='lowpass', at=0) {
    const c = this.ctx; if (!c) return; const t = at || c.currentTime;
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+dur);
    s.connect(f).connect(g).connect(this.out); s.start(t); s.stop(t+dur+.02);
  }
  music() {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (this.next < c.currentTime) this.next = c.currentTime;
    const bass = [55,55,65.4,49];
    while (this.next < c.currentTime + .15) {
      const s = this.step++, t = this.next, root = bass[(s>>4)%4];
      if (s%4 === 0) this.tone(130, .18, 'sine', .22, 40, t);
      if (s%4 === 2) this.hiss(.05, 7000, .07, 'highpass', t);
      if (s%8 === 4) this.hiss(.12, 1800, .09, 'bandpass', t);
      if (s%2 === 0) this.tone(root*(s%8===6?2:1), .16, 'sawtooth', .05, root, t);
      if (s%3 === 0) this.tone(root*[4,6,8,9][(s/3|0)%4], .2, 'triangle', .025, undefined, t);
      this.next += .125;
    }
  }
  engine(speed, on) { if (!this.ctx) return; const t = this.ctx.currentTime;
    this.eng.frequency.setTargetAtTime(48 + speed*6, t, .08); this.eg.gain.setTargetAtTime(on ? .035 + Math.min(.06, speed*.004) : 0, t, .1); }
  event(e, me) {
    const mine = e.id === me || e.a === me || e.b === me;
    if (e.t === 'hit') { const v = (mine?1:.4)*(.2+e.p*.6); this.hiss(.18, 900+e.p*1500, v); this.tone(180, .22, 'square', v*.4, 45); }
    if (e.t === 'boost' && mine) { this.hiss(.4, 2200, .25, 'bandpass'); this.tone(160,.35,'sawtooth',.15,640); }
    if (e.t === 'pick') { [520,780,1040].forEach((f,i) => this.tone(f,.18,'triangle',.2,f, this.ctx?.currentTime + i*.06)); if (e.k === 'shock') this.tone(90,.8,'sawtooth',.4,28); }
    if (e.t === 'fall') this.tone(700, .9, 'sawtooth', mine?.3:.14, 60);
    if (e.t === 'go') this.tone(880,.5,'square',.2);
    if (e.t === 'end') [392,523,659,784].forEach((f,i) => this.tone(f,.35,'square',.13,f, this.ctx?.currentTime + i*.11));
  }
  beep() { this.tone(440,.18,'square',.18); }
}
