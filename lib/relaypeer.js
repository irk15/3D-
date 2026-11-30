// A drop-in replacement for PeerJS's Peer with a no-login backup relay.
// It tries a direct (peer-to-peer) link first. If that fails, game messages and voice go through
// a free public MQTT broker, encrypted with a key that only travels in the invite link.
import { Peer as Direct } from 'peerjs';
import { Mqtt } from './mqtt-lite.js';
import { Capture, Player, audioContext, canPlayOpus } from './relay-audio.js';

const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const DATA_WAIT = 5000, VOICE_WAIT = 7000;
const enc = new TextEncoder(), dec = new TextDecoder();
const rand = (n = 12) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
export const makeKey = () => rand(16);
// the key lives after "#" so it is never sent to a web server
export const keyFromLink = () => new URLSearchParams(location.hash.slice(1)).get('k')?.match(/^[0-9a-f]{32}$/)?.[0] || '';

class Emitter {
  #h = {};
  on(e, f) { (this.#h[e] ||= []).push(f); return this; }
  emit(e, ...a) { for (const f of this.#h[e] || []) { try { f(...a); } catch (err) { console.error(err); } } }
}

// ---------- encrypted channel over the brokers ----------
class Channel {
  constructor(key, id, onJson, onVoice) {
    Object.assign(this, { id, onJson, onVoice, seq: Date.now() * 100, last: new Map(), out: Promise.resolve(), in: Promise.resolve(), links: [], dead: false });
    this.ready = (async () => {
      const raw = Uint8Array.from(key.match(/../g), h => parseInt(h, 16));
      this.key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('topic|' + key)));
      this.base = 'irk15g/' + Array.from(hash.slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
      if (this.dead) return;
      for (const url of window.__RELAY_URLS || BROKERS) {
        const m = new Mqtt(url, (t, d, link) => this.receive(t, d, link));
        m.subscribe(this.inbox(this.id)); this.links.push(m);
      }
    })();
  }
  inbox(id) { return this.base + '/i/' + id; }
  listenVoice() { this.ready.then(() => this.links.forEach(l => l.subscribe(this.base + '/v'))); }
  seal(topic, type, bytes, links) {
    const n = ++this.seq, from = enc.encode(this.id);
    const plain = new Uint8Array(10 + from.length + bytes.length), view = new DataView(plain.buffer);
    plain[0] = type; plain[1] = from.length; view.setBigUint64(2, BigInt(n)); plain.set(from, 10); plain.set(bytes, 10 + from.length);
    // chained so that messages leave in the order they were sent
    this.out = this.out.then(async () => {
      await this.ready;
      const t = topic(), iv = crypto.getRandomValues(new Uint8Array(12));
      const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(t) }, this.key, plain));
      const msg = new Uint8Array(12 + body.length); msg.set(iv); msg.set(body, 12);
      for (const l of links || this.links) l.publish(t, msg);
    }).catch(() => {});
  }
  json(to, obj, link) { this.seal(() => this.inbox(to), 0, enc.encode(JSON.stringify(obj)), link && [link]); }
  voice(type, frame, links) { this.seal(() => this.base + '/v', type, frame, links); }
  receive(topic, msg, link) {
    this.in = this.in.then(async () => {
      const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: msg.subarray(0, 12), additionalData: enc.encode(topic) }, this.key, msg.subarray(12)));
      const type = p[0], len = p[1], n = Number(new DataView(p.buffer).getBigUint64(2)), from = dec.decode(p.subarray(10, 10 + len));
      if (from === this.id) return;
      // ignore repeats (same message through two brokers, or replayed) while allowing slight reordering
      let s = this.last.get(from); if (!s) this.last.set(from, s = { max: 0, seen: new Set() });
      if (n <= s.max - 2000 || s.seen.has(n)) return;
      s.seen.add(n); s.max = Math.max(s.max, n);
      if (s.seen.size > 4000) for (const v of s.seen) if (v <= s.max - 2000) s.seen.delete(v);
      const body = p.subarray(10 + len);
      if (type === 0) this.onJson(from, JSON.parse(dec.decode(body)), link); else this.onVoice(from, body, type);
    }).catch(() => {}); // anything not made with our key is dropped here
  }
  close() { this.dead = true; this.out.then(() => setTimeout(() => this.links.forEach(l => l.close()), 150)); }
}

// ---------- data connection ----------
class Conn extends Emitter {
  constructor(owner, peer, cid) { super(); Object.assign(this, { owner, peer, cid, open: false, relay: false, closed: false, raw: null, link: null }); }
  get dataChannel() { return this.raw?.dataChannel; }
  get peerConnection() { return this.raw?.peerConnection; }
  useDirect(raw) {
    this.raw = raw;
    raw.on('data', d => { if (this.raw === raw && !this.relay) this.emit('data', d); });
    raw.on('close', () => { if (this.raw === raw && !this.relay && this.open) this.finish(); });
    raw.on('error', e => { if (this.raw === raw && !this.relay && this.open) this.emit('error', e); });
    raw.on('iceStateChanged', s => {
      if (this.raw !== raw || this.relay) return;
      if (this.open) this.emit('iceStateChanged', s); else if (s === 'failed') this.tryRelay?.();
    });
  }
  useRelay(link) {
    this.relay = true; this.link = link; this.seen = Date.now();
    const raw = this.raw; this.raw = null; try { raw?.close(); } catch {}
    this.beat = setInterval(() => {
      if (Date.now() - this.seen > 12000) return this.close();
      this.owner.channel.json(this.peer, { k: 'ping', c: this.cid }, this.link);
    }, 2000);
  }
  send(d) {
    if (!this.open) return;
    if (this.relay) this.owner.channel.json(this.peer, { k: 'd', c: this.cid, d }, this.link); else this.raw?.send(d);
  }
  close() { if (this.relay && !this.closed) this.owner.channel.json(this.peer, { k: 'bye', c: this.cid }, this.link); this.finish(); }
  finish() {
    if (this.closed) return; this.closed = true; const was = this.open; this.open = false;
    clearInterval(this.beat); clearInterval(this.knock); clearTimeout(this.t1); clearTimeout(this.t2);
    this.owner.conns.delete(this.cid); try { this.raw?.close(); } catch {}
    if (was) this.emit('close');
  }
}

// ---------- voice call ----------
class Call extends Emitter {
  constructor(owner, peer, cid, outgoing) { super(); Object.assign(this, { owner, peer, cid, outgoing, relay: false, closed: false, live: false, raw: null, stream: null, player: null, link: null }); }
  get peerConnection() { return this.relay ? undefined : this.raw?.peerConnection; }
  useDirect(raw) {
    this.raw = raw; let remote = null;
    raw.on('stream', s => remote = s);
    const lost = () => { if (this.raw !== raw || this.relay) return; if (this.live || !this.owner.channel) this.finish(); else if (this.outgoing) this.toRelay(); };
    raw.on('close', lost); raw.on('error', lost);
    // a stream object appears before audio can really flow, so wait for the network link itself
    this.watch = setInterval(() => {
      const st = raw.peerConnection?.iceConnectionState;
      if (!this.live && remote && (st === 'connected' || st === 'completed')) { this.live = true; clearTimeout(this.t1); this.emit('stream', remote); }
      else if (this.live && (st === 'failed' || st === 'closed')) this.finish();
    }, 300);
    if (this.owner.channel) this.t1 = setTimeout(() => { if (!this.live) { if (this.outgoing) this.toRelay(); } }, VOICE_WAIT);
  }
  dropDirect() { clearInterval(this.watch); clearTimeout(this.t1); const raw = this.raw; this.raw = null; try { raw?.close(); } catch {} }
  toRelay() {
    if (this.closed || this.relay) return;
    this.relay = true; this.live = false; this.dropDirect(); this.owner.channel.listenVoice();
    let tries = 0;
    const knock = () => { if (++tries > 8) return this.finish(); this.owner.channel.json(this.peer, { k: 'call', c: this.cid, op: canPlayOpus() }); };
    knock(); this.knock = setInterval(knock, 1500);
  }
  invited(link) {
    if (!this.relay) { this.relay = true; this.live = false; this.dropDirect(); }
    this.link = link; this.owner.channel.listenVoice();
    if (this.stream) this.startRelay();
  }
  answer(stream) {
    this.stream = stream;
    if (this.relay) this.startRelay(); else this.raw?.answer(stream);
  }
  startRelay() {
    if (this.closed) return;
    if (!this.outgoing) this.owner.channel.json(this.peer, { k: 'answer', c: this.cid, op: canPlayOpus() }, this.link);
    if (this.live) return;
    clearInterval(this.knock); this.live = true; this.seen = Date.now(); this.player = new Player();
    this.owner.talk(this);
    this.beat = setInterval(() => {
      if (Date.now() - this.seen > 15000) return this.close();
      this.owner.channel.json(this.peer, { k: 'cping', c: this.cid }, this.link);
    }, 3000);
    this.emit('stream', this.player.stream);
  }
  close() { if (this.relay && !this.closed) this.owner.channel.json(this.peer, { k: 'end', c: this.cid }, this.link); this.finish(); }
  finish() {
    if (this.closed) return; this.closed = true;
    clearInterval(this.beat); clearInterval(this.knock); clearTimeout(this.t2); this.dropDirect();
    this.player?.close(); this.owner.calls.delete(this.cid); this.owner.untalk(this); this.emit('close');
  }
}

// ---------- peer ----------
export class Peer extends Emitter {
  constructor(id, opts) {
    super();
    if (typeof id === 'object') { opts = id; id = undefined; }
    const { relayKey, ...direct } = opts || {};
    this.id = id || 'g-' + rand(8);
    this.conns = new Map(); this.calls = new Map(); this.captures = new Map(); this.destroyed = false; this.isOpen = false;
    this.channel = relayKey && window.crypto?.subtle ? new Channel(relayKey, this.id, (f, m, l) => this.relayMessage(f, m, l), (f, b, t) => this.relayVoice(f, b, t)) : null;
    if (this.channel) audioContext();
    const raw = this.raw = new Direct(this.id, direct);
    raw.on('open', () => this.opened());
    // if the matchmaking server is unreachable, the relay can still carry the room
    if (this.channel) this.slow = setTimeout(() => { if (this.channel.links.some(l => l.up)) this.opened(); }, 6000);
    raw.on('connection', rc => {
      rc.on('open', () => {
        const c = new Conn(this, rc.peer, rc.connectionId); this.conns.set(c.cid, c); c.useDirect(rc); c.open = true;
        this.emit('connection', c); c.emit('open');
      });
    });
    raw.on('call', rc => {
      const cid = String(rc.metadata?.cid || rc.connectionId);
      if (this.calls.has(cid)) return rc.close();
      const call = new Call(this, rc.peer, cid, false); this.calls.set(cid, call); call.useDirect(rc);
      if (this.channel) call.t2 = setTimeout(() => { if (!call.live) call.finish(); }, 22000);
      this.emit('call', call);
    });
    raw.on('disconnected', () => { if (!this.destroyed) this.emit('disconnected'); });
    raw.on('error', e => {
      if (this.destroyed) return;
      if (e.type === 'peer-unavailable') {
        // either try the relay straight away, or report it as PeerJS would
        if (this.channel) { for (const c of this.conns.values()) if (!c.open) c.tryRelay?.(); }
        else this.emit('error', e);
      } else if (e.type === 'unavailable-id' || !this.channel) this.emit('error', e);
    });
  }
  opened() { if (this.isOpen || this.destroyed) return; this.isOpen = true; clearTimeout(this.slow); this.emit('open', this.id); }
  reconnect() { if (!this.raw.destroyed && this.raw.disconnected) this.raw.reconnect(); }
  connect(id, opts) {
    const c = new Conn(this, id, 'c-' + rand(8)); this.conns.set(c.cid, c);
    const rc = this.raw.connect(id, opts);
    if (rc) {
      c.useDirect(rc);
      rc.on('open', () => {
        if (c.closed || c.open) return rc.close();
        if (c.knock) { clearInterval(c.knock); c.knock = null; }
        clearTimeout(c.t1); c.open = true; c.emit('open');
      });
    }
    if (this.channel) {
      c.tryRelay = () => {
        if (c.knock || c.open || c.closed) return;
        const knock = () => this.channel.json(id, { k: 'syn', c: c.cid });
        knock(); c.knock = setInterval(knock, 1500);
      };
      c.t1 = setTimeout(c.tryRelay, rc ? DATA_WAIT : 0);
      c.t2 = setTimeout(() => { if (!c.open && !c.closed) { c.finish(); this.emit('error', { type: 'peer-unavailable' }); } }, 22000);
    }
    return c;
  }
  call(id, stream) {
    const cid = 'm-' + rand(8), call = new Call(this, id, cid, true); call.stream = stream; this.calls.set(cid, call);
    const rc = this.raw.call(id, stream, { metadata: { cid } });
    if (rc) call.useDirect(rc); else if (this.channel) call.toRelay(); else return undefined;
    return call;
  }
  relayMessage(from, m, link) {
    if (this.destroyed || !m || typeof m.c !== 'string') return;
    if (m.k === 'call') {
      let call = this.calls.get(m.c);
      if (call && call.peer !== from) return;
      if (call) { call.op = !!m.op; return call.invited(link); }
      call = new Call(this, from, m.c, false); call.op = !!m.op; call.relay = true; call.link = link; this.calls.set(m.c, call); this.channel.listenVoice();
      call.t2 = setTimeout(() => { if (!call.live) call.finish(); }, 15000);
      return this.emit('call', call);
    }
    if (m.k === 'answer' || m.k === 'cping' || m.k === 'end') {
      const call = this.calls.get(m.c); if (!call || call.peer !== from || !call.relay) return;
      if (m.k === 'end') return call.finish();
      call.seen = Date.now();
      if (m.k === 'answer' && call.outgoing && !call.live) { call.op = !!m.op; call.link = link; call.startRelay(); }
      return;
    }
    let c = this.conns.get(m.c);
    if (c && c.peer !== from) return;
    if (m.k === 'syn') {
      // remember the caller, but only surface the connection once it chooses the relay
      if (!c) { c = new Conn(this, from, m.c); c.pending = true; this.conns.set(m.c, c); c.t2 = setTimeout(() => { if (!c.open) c.finish(); }, 25000); }
      if (c.pending || c.relay) this.channel.json(from, { k: 'ack', c: m.c }, link);
      return;
    }
    if (!c) return;
    if (m.k === 'ack') {
      if (c.open || !c.knock) return;
      clearInterval(c.knock); c.knock = null; clearTimeout(c.t2); c.useRelay(link); c.open = true;
      this.channel.json(from, { k: 'ok', c: c.cid }, link); c.emit('open'); return;
    }
    if (m.k === 'bye') return c.finish();
    if (c.pending && (m.k === 'ok' || m.k === 'd' || m.k === 'ping')) {
      c.pending = false; clearTimeout(c.t2); c.useRelay(link); c.open = true; this.emit('connection', c); c.emit('open');
    }
    if (!c.relay) return;
    c.seen = Date.now(); if (m.k === 'd') c.emit('data', m.d);
  }
  // one microphone encoder per local stream, shared by all relayed calls that use it
  talk(call) {
    const s = call.stream; if (!s?.getAudioTracks().length) return;
    let cap = this.captures.get(s);
    if (!cap) {
      cap = { users: new Set() };
      cap.node = new Capture(s,
        (type, frame) => this.channel.voice(type, frame, [...new Set([...cap.users].map(u => u.link).filter(Boolean))]),
        () => [...cap.users].every(u => u.op));
      this.captures.set(s, cap);
    }
    cap.users.add(call);
  }
  untalk(call) {
    for (const [s, cap] of this.captures) { cap.users.delete(call); if (!cap.users.size) { cap.node.stop(); this.captures.delete(s); } }
  }
  relayVoice(from, bytes, type) { for (const call of this.calls.values()) if (call.peer === from && call.relay && call.live) { call.seen = Date.now(); call.player.push(bytes, type); return; } }
  destroy() {
    if (this.destroyed) return;
    for (const c of [...this.calls.values()]) c.close();
    for (const c of [...this.conns.values()]) c.close();
    this.destroyed = true; clearTimeout(this.slow); this.channel?.close(); this.raw.destroy();
  }
}
