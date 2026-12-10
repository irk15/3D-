// Peer-to-peer voice chat between the people in one room.
// The host sends the list of peer ids that have joined voice; of each pair, the lower id places the call.
export class Voice {
  constructor(peer, onChange) {
    this.peer = peer; this.onChange = onChange; this.stream = null; this.muted = false; this.dead = false;
    this.allowed = new Set(); this.calls = new Map(); this.pending = new Map();
    peer.on('call', call => {
      if (this.dead || !this.stream) return call.close();
      if (this.allowed.has(call.peer)) this.answer(call); else this.pending.set(call.peer, call);
    });
    this.retry = setInterval(() => this.connect(), 3000);
  }
  async start() {
    const s = await navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:true, noiseSuppression:true, autoGainControl:true } });
    if (this.dead) { s.getTracks().forEach(t => t.stop()); return false; }
    this.stream = s; return true;
  }
  toggleMute() { this.muted = !this.muted; this.stream?.getAudioTracks().forEach(t => t.enabled = !this.muted); this.onChange(); }
  sync(ids) {
    this.allowed = new Set(ids.filter(id => id !== this.peer.id));
    for (const [id, c] of this.calls) if (!this.allowed.has(id)) this.drop(id, c.call);
    for (const [id, call] of this.pending) if (this.allowed.has(id)) { this.pending.delete(id); this.answer(call); }
    this.connect();
  }
  connect() {
    if (this.dead || !this.stream || this.peer.destroyed) return;
    for (const id of this.allowed) if (!this.calls.has(id) && this.peer.id < id) { const call = this.peer.call(id, this.stream); if (call) this.track(call); }
  }
  answer(call) { const old = this.calls.get(call.peer); if (old) this.drop(call.peer, old.call); this.track(call); call.answer(this.stream); }
  track(call) {
    const audio = new Audio(); audio.autoplay = true; audio.setAttribute('playsinline', '');
    const entry = { call, audio, live:false, born:Date.now() }; this.calls.set(call.peer, entry);
    const gone = () => this.drop(call.peer, call);
    call.on('stream', s => {
      audio.srcObject = s; entry.live = true; this.onChange();
      // some phones only allow playback after a tap
      audio.play().catch(() => addEventListener('pointerdown', () => audio.play().catch(() => {}), { once:true, capture:true }));
    });
    call.on('close', gone); call.on('error', gone);
    call.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') gone(); });
    // give up on a call that never connects, so it can be retried
    setTimeout(() => { if (!entry.live) gone(); }, 12000);
  }
  drop(id, call) {
    const e = this.calls.get(id); if (!e || e.call !== call) return;
    this.calls.delete(id); e.audio.srcObject = null; e.call.close(); this.onChange();
  }
  get count() { let n = 0; for (const e of this.calls.values()) if (e.live) n++; return n; }
  stop() {
    this.dead = true; clearInterval(this.retry);
    for (const [id, e] of this.calls) this.drop(id, e.call);
    this.stream?.getTracks().forEach(t => t.stop()); this.stream = null;
  }
}
