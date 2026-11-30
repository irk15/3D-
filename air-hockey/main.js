import { Peer, makeKey, keyFromLink } from '../lib/relaypeer.js';
import { makeScene, COLORS } from './scene.js';
import { newState, step, botThink, bound, home, side, team, WIN, MR, PR } from './physics.js';

const $ = id => document.getElementById(id);
const view = makeScene();
const params = new URLSearchParams(location.search);
const PREFIX = 'neonalley-hockey-';
// ?server=host:port points at your own PeerServer; otherwise the free PeerJS cloud is used.
const own = params.get('server')?.split(':');
let relayKey = '';
const peerOpts = own ? { host: own[0], port: +own[1], path: '/', secure: false } : {};

let mode = null, S = newState(), slot = 0, code = '', peer, hostConn, loop, last = 0;
let conns = {}, roster = {}, calls = {}, stream, micOn = true, hasMic = false, ac, snap = null;
const target = { x: 0, z: 6.8 };

const say = t => $('msg').textContent = t;
const myName = () => $('name').value.trim().slice(0, 12) || 'Player';
try { $('name').value = localStorage.getItem('ah-name') || ''; } catch {}
if (params.get('room')) { $('code').value = params.get('room').slice(0, 4).toUpperCase(); say('Add your name, then tap Join.'); }

// ---------- sound ----------
function audio() { ac ||= new AudioContext(); ac.resume(); }
function tone(f, dur, vol, type = 'square') {
  if (!ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f / 2, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
function effect(kind, v) {
  if (kind === 'hit') tone(520, 0.07, 0.05 + v * 0.15);
  if (kind === 'wall') tone(230, 0.06, 0.03 + v * 0.1, 'triangle');
  if (kind === 'goal') {
    const mine = v === team(slot);
    [0, 110, 220].forEach((d, i) => setTimeout(() => tone(mine ? 440 + i * 220 : 400 - i * 110, 0.25, 0.12), d));
    flash = { text: mine ? 'GOAL!' : 'THEY SCORED', until: performance.now() + 1300 };
    navigator.vibrate?.(120);
  }
}
let flash = null;
function emit(kind, v) {
  effect(kind, v);
  for (const c of Object.values(conns)) if (c.open) c.send({ t: 'fx', kind, v });
}

// ---------- voice ----------
async function getMic() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    hasMic = true; micOn = true;
  } catch {
    // A silent track lets this player still hear everyone else.
    stream = ac.createMediaStreamDestination().stream; hasMic = false;
  }
  $('mic').textContent = hasMic ? 'Mic on' : 'No mic';
}
const meters = {};
function watchLevel(id, s) {
  const a = ac.createAnalyser(); a.fftSize = 256;
  ac.createMediaStreamSource(s).connect(a);
  meters[id] = { a, d: new Uint8Array(256) };
}
function talking(id) {
  const m = meters[id]; if (!m) return false;
  m.a.getByteTimeDomainData(m.d);
  return m.d.some(v => Math.abs(v - 128) > 10);
}
function wireCall(call) {
  calls[call.peer] = call;
  call.on('stream', s => {
    let el = document.getElementById('a-' + call.peer);
    if (!el) { el = document.createElement('audio'); el.id = 'a-' + call.peer; el.autoplay = true; el.playsInline = true; document.body.append(el); watchLevel(call.peer, s); }
    el.srcObject = s; el.play().catch(() => {});
  });
  call.on('close', () => dropAudio(call.peer));
}
function dropAudio(id) { document.getElementById('a-' + id)?.remove(); delete meters[id]; delete calls[id]; }
addEventListener('pointerdown', () => { ac?.resume(); document.querySelectorAll('audio').forEach(a => a.play().catch(() => {})); });

// ---------- rooms ----------
function openPeer(id) {
  return new Promise((res, rej) => {
    const opts = { ...peerOpts, ...(window.__PEER_OPTS || {}), relayKey };
    const p = id ? new Peer(id, opts) : new Peer(opts);
    const timer = setTimeout(() => { p.destroy(); rej({ type: 'timeout' }); }, 12000);
    p.on('open', () => { clearTimeout(timer); res(p); });
    p.on('error', e => {
      clearTimeout(timer); rej(e);
      if (e.type === 'peer-unavailable') leave(relayKey ? 'Could not connect. Ask for a fresh invite link.' : 'Could not connect. Check the code, or join with the full invite link.');
    });
    p.on('call', c => { c.answer(stream); wireCall(c); });
    p.on('disconnected', () => { if (!p.destroyed) p.reconnect(); });
  });
}
function busy(b) { for (const id of ['create', 'join', 'bot']) $(id).disabled = b; }

async function create() {
  busy(true); audio(); say('Opening your room…');
  await getMic();
  relayKey = makeKey();
  for (let tries = 0; tries < 3; tries++) {
    code = Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
    try { peer = await openPeer(PREFIX + code); break; }
    catch (e) { if (e.type !== 'unavailable-id') return leave('Could not reach the connection server. Try again.'); }
  }
  if (!peer) return leave('Could not create a room. Try again.');
  mode = 'host'; slot = 0; S = newState(); S.mallets[0].on = true;
  roster = { 0: { name: myName(), id: peer.id } };
  watchLevel(peer.id, stream);
  peer.on('connection', accept);
  start();
}

function accept(c) {
  c.on('open', () => {});
  c.on('data', d => {
    if (d.t === 'hello' && c.slot === undefined) {
      // fill 1 first (opponent), then 2 and 3 (teammates)
      const s = [1, 2, 3].find(i => !roster[i]);
      if (s === undefined) { c.send({ t: 'full' }); return; }
      c.slot = s; conns[s] = c; roster[s] = { name: String(d.name).slice(0, 12), id: c.peer };
      const h = home(s); Object.assign(S.mallets[s], { ...h, tx: h.x, tz: h.z, on: true });
      if (s === 1) Object.assign(S, { score: [0, 0], winner: -1, pause: 2, puck: { x: 0, z: 2.5, vx: 0, vz: 0 } });
      c.send({ t: 'welcome', slot: s, roster });
      sendRoster();
    }
    if (d.t === 'move' && c.slot !== undefined && Number.isFinite(d.x) && Number.isFinite(d.z)) {
      S.mallets[c.slot].tx = d.x; S.mallets[c.slot].tz = d.z;
    }
    if (d.t === 'again' && S.winner >= 0) rematch();
  });
  const gone = () => {
    const s = c.slot; if (s === undefined || conns[s] !== c) return;
    calls[c.peer]?.close(); dropAudio(c.peer);
    delete conns[s]; delete roster[s]; S.mallets[s].on = false; sendRoster();
  };
  c.on('close', gone);
  c.on('iceStateChanged', st => { if (st === 'failed' || st === 'disconnected') setTimeout(() => { if (['failed', 'disconnected', 'closed'].includes(c.peerConnection?.iceConnectionState ?? 'closed')) { gone(); c.close(); } }, 6000); });
}
function sendRoster() { for (const c of Object.values(conns)) if (c.open) c.send({ t: 'roster', roster }); chips(); }

async function join() {
  code = $('code').value.trim().toUpperCase();
  if (code.length !== 4) return say('Enter the 4-character room code.');
  busy(true); audio(); say('Joining…');
  await getMic();
  // the relay key from the invite link only applies to the room it was made for
  relayKey = code === params.get('room')?.toUpperCase() ? keyFromLink() : '';
  try { peer = await openPeer(); } catch { return leave('Could not reach the connection server. Try again.'); }
  watchLevel(peer.id, stream);
  hostConn = peer.connect(PREFIX + code, { reliable: false });
  const timer = setTimeout(() => { if (mode !== 'guest') leave(relayKey ? 'Could not connect. Ask for a fresh invite link.' : 'Could not connect. Join with the full invite link instead of the code.'); }, 25000);
  hostConn.on('open', () => hostConn.send({ t: 'hello', name: myName() }));
  hostConn.on('data', d => {
    if (d.t === 'full') leave('That room is full (4 players).');
    if (d.t === 'welcome') {
      clearTimeout(timer); mode = 'guest'; slot = d.slot; roster = d.roster; S = newState(); snap = null;
      // newcomer calls everyone already in the room, so each pair gets one voice link
      for (const [s, p] of Object.entries(roster)) if (+s !== slot) wireCall(peer.call(p.id, stream));
      start();
    }
    if (d.t === 'roster') {
      const ids = Object.values(d.roster).map(p => p.id);
      for (const id of Object.keys(calls)) if (!ids.includes(id)) { calls[id].close(); dropAudio(id); }
      roster = d.roster; chips();
    }
    if (d.t === 'state' && !(snap && d.n < snap.n)) { snap = { ...d, at: performance.now() }; }
    if (d.t === 'fx') effect(d.kind, d.v);
  });
  hostConn.on('close', () => leave('The host left the room.'));
}

function practice() {
  audio(); mode = 'bot'; slot = 0; S = newState(); S.mallets[0].on = S.mallets[1].on = true;
  roster = { 0: { name: myName() }, 1: { name: 'Computer' } };
  start();
}
function rematch() { Object.assign(S, { score: [0, 0], winner: -1, pause: 1.5, puck: { x: 0, z: 2.5, vx: 0, vz: 0 } }); }

// ---------- game ----------
function start() {
  try { localStorage.setItem('ah-name', $('name').value); } catch {}
  say(''); $('menu').classList.add('hide'); $('hud').classList.remove('hide'); $('bar').classList.remove('hide');
  $('invite').classList.toggle('hide', mode === 'bot'); $('mic').classList.toggle('hide', mode === 'bot');
  view.setView(side(slot));
  Object.assign(target, home(slot)); chips();
  navigator.wakeLock?.request('screen').catch(() => {});
  clearInterval(loop); last = performance.now(); let n = 0;
  loop = setInterval(() => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; n++;
    if (mode === 'guest') { if (hostConn.open && n % (hostConn.relay ? 4 : 2) === 0) hostConn.send({ t: 'move', x: target.x, z: target.z }); return; }
    S.mallets[0].tx = target.x; S.mallets[0].tz = target.z;
    if (mode === 'bot') botThink(S, 1, dt);
    step(S, dt, emit);
    if (mode === 'host' && n % 2 === 0) {
      const msg = { t: 'state', n, puck: S.puck, m: S.mallets.map(m => [m.x, m.z, m.on]), score: S.score, winner: S.winner, pause: S.pause };
      // relayed players get half as many updates, to go easy on the free relay
      for (const c of Object.values(conns)) if (c.open && !(c.relay && n % 4)) c.send(msg);
    }
  }, 1000 / 60);
}

function chips() {
  $('players').replaceChildren(...Object.entries(roster).map(([s, p]) => {
    const e = document.createElement('div'); e.className = 'chip'; e.style.borderColor = '#' + COLORS[s].toString(16).padStart(6, '0');
    e.textContent = p.name + (+s === slot ? ' (you)' + (hostConn?.relay ? ' · relay' : '') : team(+s) === team(slot) ? ' · mate' : ' · rival'); e.dataset.id = p.id || ''; return e;
  }));
}

function leave(reason) {
  clearInterval(loop); const p = peer; peer = null; mode = null;
  Object.keys(calls).forEach(dropAudio); stream?.getTracks().forEach(t => t.stop());
  for (const k in meters) delete meters[k];
  conns = {}; roster = {}; hostConn = null; S = newState(); snap = null; flash = null; p?.destroy();
  $('menu').classList.remove('hide'); for (const id of ['hud', 'bar', 'again']) $(id).classList.add('hide');
  $('banner').textContent = ''; busy(false); say(reason || '');
}

let drag = false;
function aim(e) {
  const h = view.pick(e.clientX, e.clientY - (e.pointerType === 'touch' ? 50 : 0)); // mallet sits above the finger
  if (h) Object.assign(target, bound(slot, h.x, h.z));
}
const cv = view.renderer.domElement;
cv.addEventListener('pointerdown', e => { drag = true; cv.setPointerCapture(e.pointerId); aim(e); });
cv.addEventListener('pointermove', e => { if (drag || e.pointerType === 'mouse') aim(e); });
cv.addEventListener('pointerup', () => drag = false);
cv.addEventListener('pointercancel', () => drag = false);

$('create').onclick = create; $('join').onclick = join; $('bot').onclick = practice;
$('leave').onclick = () => leave('');
$('again').onclick = () => mode === 'guest' ? hostConn.send({ t: 'again' }) : rematch();
$('mic').onclick = () => {
  if (!hasMic) return;
  micOn = !micOn; stream.getAudioTracks().forEach(t => t.enabled = micOn); $('mic').textContent = micOn ? 'Mic on' : 'Mic off';
};
$('invite').onclick = async () => {
  const u = new URL(location.href); u.searchParams.set('room', code); u.hash = relayKey ? 'k=' + relayKey : '';
  try {
    if (navigator.share) await navigator.share({ title: 'Air hockey', text: 'Room ' + code, url: u.href });
    else { await navigator.clipboard.writeText(u.href); $('invite').textContent = 'Link copied'; setTimeout(() => $('invite').textContent = 'Invite', 1500); }
  } catch {}
};

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  if (mode === 'guest' && snap) {
    S.score = snap.score; S.winner = snap.winner; S.pause = snap.pause;
    const age = snap.pause > 0 ? 0 : Math.min(hostConn.relay ? 0.18 : 0.08, (now - snap.at) / 1000), k = 1 - Math.exp(-dt * 30), p = snap.puck;
    const px = Math.max(-5 + PR, Math.min(5 - PR, p.x + p.vx * age)), pz = p.z + p.vz * age;
    const jump = Math.hypot(px - S.puck.x, pz - S.puck.z) > 4;
    S.puck.x += (px - S.puck.x) * (jump ? 1 : k); S.puck.z += (pz - S.puck.z) * (jump ? 1 : k);
    snap.m.forEach(([x, z, on], s) => {
      const m = S.mallets[s]; m.on = on;
      if (s === slot) Object.assign(m, bound(slot, target.x, target.z)); // own mallet: no lag
      else { m.x += (x - m.x) * k; m.z += (z - m.z) * k; }
    });
  }
  S.mallets.forEach((m, s) => { const o = view.mallets[s]; o.visible = m.on; o.position.set(m.x, 0, m.z); o.userData.ring.visible = s === slot && !!mode; });
  view.puck.position.set(S.puck.x, 0, S.puck.z);
  if (mode) {
    $('me').textContent = S.score[team(slot)]; $('them').textContent = S.score[1 - team(slot)];
    let text = '';
    const alone = mode === 'host' && !roster[1] && !roster[3];
    if (S.winner >= 0) text = S.winner === team(slot) ? 'YOU WIN!' : 'YOU LOSE';
    else if (flash && now < flash.until) text = flash.text;
    $('banner').textContent = text || (alone ? 'ROOM ' + code : '');
    $('again').classList.toggle('hide', S.winner < 0);
    for (const c of $('players').children) c.classList.toggle('talk', (c.dataset.id !== peer?.id || micOn) && talking(c.dataset.id));
  }
  view.render(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = { get state() { return S; }, get roster() { return roster; }, get calls() { return Object.keys(calls).length; } };
