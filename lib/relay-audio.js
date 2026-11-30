// Voice over the relay: microphone -> Opus (or 16 kHz IMA ADPCM on older browsers) -> playable MediaStream.
// Capture and playback run in AudioWorklets, so busy graphics do not make the sound stutter.
export const ADPCM = 1, OPUS = 2;
const BLOCK = 960, GROUP = 3; // 20 ms blocks at 48 kHz, sent three at a time
let ctx = null;
const OPUS_CONFIG = { codec: 'opus', sampleRate: 48000, numberOfChannels: 1, bitrate: 32000 };
let decodes = false, encodes = false;
window.AudioDecoder?.isConfigSupported(OPUS_CONFIG).then(r => decodes = !!r.supported).catch(() => {});
window.AudioEncoder?.isConfigSupported(OPUS_CONFIG).then(r => encodes = !!r.supported).catch(() => {});
export const canPlayOpus = () => decodes;

const WORKLETS = `
registerProcessor('irk-mic', class extends AudioWorkletProcessor {
  constructor() { super(); this.block = new Float32Array(${BLOCK}); this.fill = 0; this.t = 0; this.prev = 0; this.step = sampleRate / 48000; }
  process(inputs) {
    const x = inputs[0][0]; if (!x) return true;
    // resample to 48 kHz: t is the read position, where -1 means the last sample of the previous quantum
    for (; this.t < x.length - 1; this.t += this.step) {
      const i = Math.floor(this.t), f = this.t - i, a = i < 0 ? this.prev : x[i];
      this.block[this.fill++] = a + (x[i + 1] - a) * f;
      if (this.fill === ${BLOCK}) { this.port.postMessage(this.block.slice()); this.fill = 0; }
    }
    this.t -= x.length; this.prev = x[x.length - 1]; return true;
  }
});
registerProcessor('irk-play', class extends AudioWorkletProcessor {
  constructor() {
    super(); this.q = []; this.at = 0; this.size = 0; this.on = false; this.target = 0.22; this.gain = 0;
    this.idle = 0; this.dry = -1; this.played = 0; this.gaps = 0; this.tick = 0;
    this.port.onmessage = e => {
      // audio that returns soon after running dry means the cushion was too small
      if (this.dry >= 0 && this.idle - this.dry < 0.35) { this.target = Math.min(0.8, this.target + 0.1); this.gaps++; }
      this.dry = -1; this.q.push(e.data); this.size += e.data.length;
      while (this.size > 48000 * 1.5) { this.size -= this.q[0].length - Math.floor(this.at); this.q.shift(); this.at = 0; }
    };
  }
  process(_, outputs) {
    const out = outputs[0][0], sec = out.length / sampleRate; this.idle += sec;
    const have = this.size / 48000;
    if (!this.on && have >= this.target) this.on = true;
    // short phrases that never fill the cushion still get played
    if (!this.on && this.size) { this.wait = (this.wait || 0) + sec; if (this.wait > this.target + 0.1) this.on = true; }
    if (this.on) {
      this.wait = 0;
      // drift gently back towards the target instead of dropping audio
      const speed = have > this.target + 0.25 ? 1.06 : 1, step = 48000 / sampleRate * speed;
      for (let n = 0; n < out.length; n++) {
        const head = this.q[0];
        if (!head) { this.on = false; this.dry = this.idle; this.gain = 0; break; }
        const i = Math.floor(this.at), f = this.at - i, a = head[i], b = i + 1 < head.length ? head[i + 1] : this.q[1]?.[0] ?? a;
        this.gain = Math.min(1, this.gain + 1 / (sampleRate * 0.005));
        out[n] = (a + (b - a) * f) * this.gain; this.played++;
        this.at += step;
        while (this.q[0] && this.at >= this.q[0].length) { this.at -= this.q[0].length; this.size -= this.q[0].length; this.q.shift(); }
      }
    }
    // shrink the cushion again while the network is behaving
    this.target = Math.max(0.16, this.target - sec * 0.004);
    if ((this.tick += sec) > 1) { this.tick = 0; this.port.postMessage({ played: this.played, gaps: this.gaps, cushion: this.target }); }
    return true;
  }
});`;
let loading = null;
const worklets = () => loading ||= audioContext().audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLETS], { type: 'text/javascript' })));

export function audioContext() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; ctx = new A(); }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// browsers only start audio after a tap, so unlock it on any tap
for (const ev of ['pointerdown', 'click', 'keydown']) window.addEventListener(ev, () => audioContext(), true);

const STEP = [7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];
const IDX = [-1,-1,-1,-1,2,4,6,8];
function advance(s, code) {
  const step = STEP[s.i];
  let d = step >> 3; if (code & 4) d += step; if (code & 2) d += step >> 1; if (code & 1) d += step >> 2;
  s.p = Math.max(-32768, Math.min(32767, s.p + (code & 8 ? -d : d)));
  s.i = Math.max(0, Math.min(88, s.i + IDX[code & 7]));
}
// frame layout: predictor (2 bytes), step index (1), then two samples per byte
export function encode(pcm, s) {
  const out = new Uint8Array(3 + (pcm.length >> 1));
  out[0] = (s.p >> 8) & 255; out[1] = s.p & 255; out[2] = s.i;
  for (let n = 0; n < pcm.length; n++) {
    let diff = Math.max(-1, Math.min(1, pcm[n])) * 32767 - s.p, code = 0, step = STEP[s.i];
    if (diff < 0) { code = 8; diff = -diff; }
    if (diff >= step) { code |= 4; diff -= step; }
    if (diff >= step >> 1) { code |= 2; diff -= step >> 1; }
    if (diff >= step >> 2) code |= 1;
    advance(s, code);
    out[3 + (n >> 1)] |= n & 1 ? code << 4 : code;
  }
  return out;
}
export function decode(b) {
  const s = { p: ((b[0] << 24) >> 16) | b[1], i: Math.min(88, b[2]) }, pcm = new Float32Array((b.length - 3) * 2);
  for (let n = 0; n < pcm.length; n++) {
    const byte = b[3 + (n >> 1)];
    advance(s, n & 1 ? byte >> 4 : byte & 15); pcm[n] = s.p / 32768;
  }
  return pcm;
}
export class Capture {
  // onPacket(type, bytes); useOpus() says whether every listener can play Opus
  constructor(stream, onPacket, useOpus) {
    Object.assign(this, { onPacket, useOpus, stopped: false, pending: [], recent: [], chunks: [], hang: 0, noise: 0.004, time: 0, state: { p: 0, i: 0 } });
    const c = audioContext();
    worklets().then(() => {
      if (this.stopped) return;
      this.src = c.createMediaStreamSource(stream);
      this.hp = c.createBiquadFilter(); this.hp.type = 'highpass'; this.hp.frequency.value = 90; // removes rumble
      this.node = new AudioWorkletNode(c, 'irk-mic', { numberOfOutputs: 1, outputChannelCount: [1] });
      this.node.port.onmessage = e => this.block(e.data);
      this.mute = c.createGain(); this.mute.gain.value = 0;
      this.src.connect(this.hp).connect(this.node).connect(this.mute).connect(c.destination);
    }).catch(err => console.error(err));
  }
  block(b) {
    this.pending.push(b); if (this.pending.length < GROUP) return;
    const group = this.pending.splice(0);
    let sum = 0; for (const g of group) for (const v of g) sum += v * v;
    const level = Math.sqrt(sum / (GROUP * BLOCK));
    // the gate follows the room noise: it falls quickly and rises slowly
    this.noise = level < this.noise ? level : this.noise + (level - this.noise) * 0.01;
    const loud = level > Math.max(0.005, Math.min(0.02, this.noise * 2.5));
    const wasOpen = this.hang > 0;
    if (loud) this.hang = 10; else if (this.hang > 0) this.hang--;
    if (this.hang > 0) {
      // include the moment just before speech started, so first syllables are not clipped
      if (!wasOpen) for (const old of this.recent.splice(0)) this.send(old);
      this.send(group);
    } else {
      if (wasOpen) this.encoder?.flush().then(() => this.ship()).catch(() => {});
      this.recent.push(group); if (this.recent.length > 2) this.recent.shift();
    }
  }
  send(group) {
    if (encodes && !this.broken && this.useOpus()) {
      if (!this.encoder || this.encoder.state === 'closed') {
        this.encoder = new AudioEncoder({
          output: chunk => { const b = new Uint8Array(chunk.byteLength); chunk.copyTo(b); this.chunks.push(b); if (this.chunks.length >= GROUP) this.ship(); },
          error: () => this.broken = true });
        this.encoder.configure(OPUS_CONFIG);
      }
      for (const data of group) {
        const frame = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: BLOCK, numberOfChannels: 1, timestamp: this.time += 20000, data });
        this.encoder.encode(frame); frame.close();
      }
      return;
    }
    // fallback: smooth, then keep every third sample (16 kHz)
    const all = new Float32Array(GROUP * BLOCK); group.forEach((g, n) => all.set(g, n * BLOCK));
    const pcm = new Float32Array(all.length / 3), at = i => all[Math.max(0, Math.min(all.length - 1, i))];
    for (let n = 0; n < pcm.length; n++) { const i = n * 3 + 1; pcm[n] = (at(i - 2) + 2 * at(i - 1) + 3 * at(i) + 2 * at(i + 1) + at(i + 2)) / 9; }
    this.onPacket(ADPCM, encode(pcm, this.state));
  }
  // packet layout for Opus: repeated [length (2 bytes), frame]
  ship() {
    const frames = this.chunks.splice(0); if (!frames.length || this.stopped) return;
    const out = new Uint8Array(frames.reduce((n, f) => n + 2 + f.length, 0)); let at = 0;
    for (const f of frames) { out[at] = f.length >> 8; out[at + 1] = f.length & 255; out.set(f, at + 2); at += 2 + f.length; }
    this.onPacket(OPUS, out);
  }
  stop() {
    this.stopped = true; if (this.node) this.node.port.onmessage = null;
    for (const n of [this.src, this.hp, this.node, this.mute]) n?.disconnect();
    if (this.encoder && this.encoder.state !== 'closed') this.encoder.close();
  }
}
export class Player {
  constructor() {
    const c = audioContext(); this.dest = c.createMediaStreamDestination(); this.time = 0; this.closed = false;
    worklets().then(() => {
      if (this.closed) return;
      this.node = new AudioWorkletNode(c, 'irk-play', { numberOfInputs: 0, outputChannelCount: [1] });
      // evens out quiet and loud talkers
      this.comp = c.createDynamicsCompressor(); this.comp.threshold.value = -20; this.comp.ratio.value = 3;
      this.node.connect(this.comp).connect(this.dest);
    }).catch(err => console.error(err));
  }
  get stream() { return this.dest.stream; }
  play(pcm) { this.node?.port.postMessage(pcm, [pcm.buffer]); }
  push(bytes, type) {
    if (this.closed || bytes.length < 4 || bytes.length > 4000) return;
    if (type === ADPCM) {
      // 16 kHz back up to 48 kHz
      const low = decode(bytes), pcm = new Float32Array(low.length * 3);
      for (let n = 0; n < pcm.length; n++) { const i = Math.floor(n / 3), a = low[i], b = low[i + 1] ?? a; pcm[n] = a + (b - a) * (n % 3) / 3; }
      return this.play(pcm);
    }
    if (type !== OPUS || !decodes) return;
    if (!this.decoder || this.decoder.state === 'closed') {
      this.decoder = new AudioDecoder({
        output: data => { const pcm = new Float32Array(data.numberOfFrames); data.copyTo(pcm, { planeIndex: 0, format: 'f32-planar' }); data.close(); if (!this.closed) this.play(pcm); },
        error: () => {} });
      this.decoder.configure(OPUS_CONFIG);
    }
    for (let at = 0; at + 2 <= bytes.length;) {
      const n = (bytes[at] << 8) | bytes[at + 1]; at += 2; if (!n || at + n > bytes.length) break;
      this.decoder.decode(new EncodedAudioChunk({ type: 'key', timestamp: this.time += 20000, data: bytes.subarray(at, at + n) })); at += n;
    }
  }
  close() {
    this.closed = true; this.node?.disconnect(); this.comp?.disconnect();
    if (this.decoder && this.decoder.state !== 'closed') this.decoder.close();
  }
}
