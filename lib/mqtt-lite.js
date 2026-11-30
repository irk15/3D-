// Minimal MQTT 3.1.1 client over WebSocket (QoS 0 only), enough to relay game messages.
const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type, head, body = new Uint8Array(0)) {
  let n = head.length + body.length; const len = [];
  do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
  const out = new Uint8Array(1 + len.length + head.length + body.length);
  out.set([type, ...len, ...head]); out.set(body, 1 + len.length + head.length); return out;
}
export class Mqtt {
  constructor(url, onMessage, onUp) {
    Object.assign(this, { url, onMessage, onUp, topics: new Set(), up: false, dead: false, pid: 0, buf: new Uint8Array(0) });
    this.open();
  }
  open() {
    if (this.dead) return;
    let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch { return; }
    ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const giveUp = setTimeout(() => { if (!this.up) ws.close(); }, 8000);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 30, ...str('irk-' + Math.random().toString(36).slice(2, 12))]));
    ws.onmessage = e => this.read(new Uint8Array(e.data));
    ws.onclose = () => { clearTimeout(giveUp); clearInterval(this.ping); this.up = false; if (!this.dead) setTimeout(() => this.open(), 2000); };
  }
  read(chunk) {
    const all = new Uint8Array(this.buf.length + chunk.length); all.set(this.buf); all.set(chunk, this.buf.length);
    let at = 0;
    for (;;) {
      let i = at + 1, n = 0, mul = 1, b;
      do { if (i >= all.length) { this.buf = all.slice(at); return; } b = all[i++]; n += (b & 127) * mul; mul *= 128; } while (b & 128 && mul <= 2097152);
      if (n > 65536) { this.ws.close(); return; }
      if (i + n > all.length) { this.buf = all.slice(at); return; }
      const type = all[at] >> 4, body = all.subarray(i, i + n); at = i + n;
      if (type === 2 && body[1] === 0) {
        this.up = true; for (const t of this.topics) this.sub(t);
        this.ping = setInterval(() => this.raw(new Uint8Array([0xc0, 0])), 20000); this.onUp?.(this);
      } else if (type === 3) {
        const tl = (body[0] << 8) | body[1];
        this.onMessage(dec.decode(body.subarray(2, 2 + tl)), body.slice(2 + tl), this);
      }
    }
  }
  raw(p) { if (this.ws?.readyState === 1) this.ws.send(p); }
  sub(t) { this.pid = (this.pid % 65000) + 1; this.raw(packet(0x82, [this.pid >> 8, this.pid & 255, ...str(t), 0])); }
  subscribe(t) { if (this.topics.has(t)) return; this.topics.add(t); if (this.up) this.sub(t); }
  publish(topic, data) {
    // drop traffic rather than build up lag when the socket is backed up
    if (this.up && this.ws.bufferedAmount < 250000) this.raw(packet(0x30, str(topic), data));
  }
  close() { this.dead = true; clearInterval(this.ping); if (this.up) this.raw(new Uint8Array([0xe0, 0])); this.up = false; this.ws?.close(); }
}
