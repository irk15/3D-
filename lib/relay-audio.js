// Voice over the relay: microphone -> 16 kHz IMA ADPCM frames -> playable MediaStream.
const RATE = 16000, FRAME = 1920; // 120 ms
let ctx = null;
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
  constructor(stream, onFrame) {
    const c = audioContext();
    this.src = c.createMediaStreamSource(stream); this.node = c.createScriptProcessor(2048, 1, 1);
    this.mute = c.createGain(); this.mute.gain.value = 0;
    const ratio = c.sampleRate / RATE, frame = new Float32Array(FRAME), state = { p: 0, i: 0 };
    let fill = 0, pos = 0, sum = 0, count = 0, hang = 0;
    this.node.onaudioprocess = e => {
      for (const v of e.inputBuffer.getChannelData(0)) {
        sum += v; count++; pos++;
        if (pos < ratio) continue;
        pos -= ratio; frame[fill++] = sum / count; sum = count = 0;
        if (fill < FRAME) continue;
        fill = 0;
        // only send while someone is actually talking
        let e2 = 0; for (const x of frame) e2 += x * x;
        if (Math.sqrt(e2 / FRAME) > 0.008) hang = 5; else if (hang > 0) hang--;
        if (hang > 0) onFrame(encode(frame, state));
      }
    };
    this.src.connect(this.node); this.node.connect(this.mute); this.mute.connect(c.destination);
  }
  stop() { this.node.onaudioprocess = null; this.src.disconnect(); this.node.disconnect(); this.mute.disconnect(); }
}
export class Player {
  constructor() { this.dest = audioContext().createMediaStreamDestination(); this.next = 0; this.frames = 0; }
  get stream() { return this.dest.stream; }
  push(bytes) {
    if (bytes.length < 4 || bytes.length > 4000) return;
    const c = audioContext(), pcm = decode(bytes), buf = c.createBuffer(1, pcm.length, RATE);
    buf.copyToChannel(pcm, 0);
    const src = c.createBufferSource(); src.buffer = buf; src.connect(this.dest);
    const now = c.currentTime;
    if (this.next < now + 0.02) this.next = now + 0.2;   // small cushion against network jitter
    else if (this.next > now + 1.2) return;              // too far behind: skip to catch up
    src.start(this.next); this.next += buf.duration; this.frames++;
  }
}
