// Synthesised sounds (no audio files) and the umpire's voice.
let ctx = null, master = null, noiseBuf = null, on = true, crowd = null;
function init() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // low stadium murmur
  crowd = ctx.createGain(); crowd.gain.value = 0.035; crowd.connect(master);
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.6;
  src.connect(f).connect(crowd); src.start();
  return ctx;
}
export const unlock = () => { init(); ctx?.state === 'suspended' && ctx.resume(); };
export const toggle = () => { on = !on; if (master) master.gain.value = on ? 0.9 : 0; return !on; };

// stereo pan from the listener's point of view: pan in -1..1, dist in metres
function voice(gain, pan) {
  const g = ctx.createGain(); g.gain.value = gain;
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(master); }
  else g.connect(master);
  return g;
}
function burst(t, len, freq, q, gain, out) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = 1 + Math.random() * 0.2;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
}
function tone(t, len, f0, f1, gain, out, type = 'sine') {
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
const att = d => 1 / (1 + d * 0.09);

export function hit(power, pan = 0, dist = 1) {
  if (!init() || !on) return; const t = ctx.currentTime, out = voice(att(dist), pan);
  const p = Math.min(1, power / 35);
  burst(t, 0.07, 1500 + p * 900, 1.2, 0.9 * (0.4 + p), out);
  tone(t, 0.09, 620 + p * 220, 300, 0.45 * (0.5 + p), out, 'triangle');
}
export function bounce(speed, pan = 0, dist = 1) {
  if (!init() || !on) return; const t = ctx.currentTime, out = voice(att(dist) * Math.min(1, speed / 14), pan);
  burst(t, 0.05, 900, 1.5, 0.7, out); tone(t, 0.06, 260, 140, 0.4, out);
}
export function net(pan = 0, dist = 1) {
  if (!init() || !on) return; const t = ctx.currentTime, out = voice(att(dist), pan);
  burst(t, 0.18, 350, 0.8, 0.6, out);
}
export function cheer(big = 1) {
  if (!init() || !on) return; const t = ctx.currentTime, out = voice(0.5 * big, 0);
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.5;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 2.7);
  // claps
  for (let i = 0; i < 26 * big; i++) burst(t + 0.1 + Math.random() * 1.8, 0.03, 1800 + Math.random() * 1500, 2, 0.12, out);
}
export function groan() {
  if (!init() || !on) return; const t = ctx.currentTime, out = voice(0.3, 0);
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(300, t + 1.2);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.4, t + 0.2); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
  s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + 1.4);
}
export function beep() {
  if (!init() || !on) return; const t = ctx.currentTime, out = voice(0.25, 0);
  tone(t, 0.12, 880, 870, 0.3, out, 'square');
}
let lastSay = '';
export function say(text) {
  if (!on || !text || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel(); lastSay = text;
    const u = new SpeechSynthesisUtterance(text); u.rate = 0.95; u.pitch = 0.9; u.volume = 0.9;
    const v = speechSynthesis.getVoices().find(v => /en-GB/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/i.test(v.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}
export const duck = d => { if (crowd) crowd.gain.value = d ? 0.012 : 0.035; };
// badminton: the high, dry "tock" of a shuttle off tight strings
export function shuttle(power, pan = 0, dist = 1) {
  if (!init() || !on) return; const t = ctx.currentTime, out = voice(att(dist), pan);
  const p = Math.min(1, power / 60);
  burst(t, 0.035, 3200 + p * 1800, 2.2, 0.8 * (0.45 + p), out);
  tone(t, 0.05, 1500 + p * 600, 700, 0.25 * (0.5 + p), out, 'triangle');
}
