// Scrapyard Rumble - boot, game loop, multiplayer glue, quality ladder
import { createSim, DT, KILL_LIMIT, NAMES } from './sim.js';
import { Gfx } from './gfx.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { AudioFx } from './audio.js';
import { hostRoom, joinRoom, cleanName } from './net.js';
import { keyFromLink } from '../lib/relaypeer.js';
import { HostNet, ClientNet } from './netplay.js';

const qs = new URLSearchParams(location.search);
if (qs.get('peerhost')) window.__PEER_OPTS = { host: qs.get('peerhost'), port: +qs.get('peerport') || 9000, path: qs.get('peerpath') || '/', secure: qs.get('secure') === '1' };
const coarse = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
if (coarse) document.body.classList.add('coarse');
const PRESETS = {
  high: { aa: true, pr: Math.min(devicePixelRatio || 1, 2), shadows: true, shadowSize: 2048, particles: 1100 },
  med: { aa: !coarse, pr: Math.min(devicePixelRatio || 1, 1.5), shadows: true, shadowSize: 1024, particles: 700 },
  low: { aa: false, pr: Math.min(devicePixelRatio || 1, 1), shadows: false, shadowSize: 512, particles: 400 },
};
let qname = qs.get('q') || localStorage.getItem('sr-q') || 'auto'; try { localStorage.getItem('x'); } catch (e) { /* storage blocked */ }
const base = qname === 'auto' ? (coarse ? 'med' : 'high') : qname; const q = { ...PRESETS[base], keepBuffer: qs.has('keep') };
const $ = (id) => document.getElementById(id);
$('qsel').value = qname;

const sim = await createSim({ player: false });
const canvas = $('c'), gfx = new Gfx(canvas, sim, q), hud = new Hud(sim, gfx), input = new Input(), audio = new AudioFx();
let ME = 0, mode = 'solo', playing = false, last = performance.now(), acc = 0, hostNet = null, clientNet = null, room = null, inviteUrl = '';
try { const gl = gfx.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gfx.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'; } catch (e) { gfx.gpu = 'unknown'; }
$('gpuName').textContent = (gfx.gpu || '').slice(0, 38);
addEventListener('resize', () => gfx.resize());

// ---------- name + invite link ----------
const roomParam = (qs.get('room') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
let savedName = ''; try { savedName = localStorage.getItem('sr-name') || ''; } catch (e) { /* ignore */ }
$('name').value = qs.get('name') || savedName; if (roomParam) { $('joinCode').value = roomParam; $('menuHint').textContent = 'You were invited to room ' + roomParam + '. Press Join.'; }
const myName = () => { const n = cleanName($('name').value || 'Player').toUpperCase(); try { localStorage.setItem('sr-name', n); } catch (e) { /* ignore */ } return n; };
const setErr = (t) => { $('netErr').textContent = t || ''; };
const busy = (b) => { for (const id of ['playBtn', 'hostBtn', 'joinBtn']) $(id).disabled = b; };

function enterGame() {
  playing = true; input.enabled = true; $('menu').style.display = 'none'; document.body.classList.add('playing'); audio.start(); gfx.camInit = false;
  if (coarse && document.documentElement.requestFullscreen && !qs.has('nofs')) document.documentElement.requestFullscreen().catch(() => {});
}
function startSolo() {
  if (playing) return; mode = 'solo'; ME = 0; const car = sim.cars[0]; car.isPlayer = true; car.brain = null; car.input.throttle = 0; car.input.fire = false; sim.restart(); enterGame(); hud.msg('FIRST TO ' + KILL_LIMIT + ' WRECKS', '', 2200);
}
$('playBtn').addEventListener('click', startSolo);
addEventListener('keydown', (e) => { if (!playing && e.target.tagName !== 'INPUT' && (e.code === 'Enter' || e.code === 'Space') && $('menu').style.display !== 'none') { e.preventDefault(); startSolo(); } });
$('qsel').addEventListener('change', (e) => { try { localStorage.setItem('sr-q', e.target.value); } catch (er) { /* ignore */ } const u = new URL(location.href); u.searchParams.set('q', e.target.value); location.href = u.toString(); });
input.onMute = () => audio.toggleMute();

// ---------- host ----------
function roomLine() { if (mode === 'host') { const n = 1 + (hostNet ? hostNet.guests.length : 0); $('roomInfo').textContent = `ROOM ${room.code} · ${n} player${n > 1 ? 's' : ''} + bots`; } else if (mode === 'client') $('roomInfo').textContent = `ROOM ${$('joinCode').value.toUpperCase()} · ${Math.round(clientNet.rtt * 1000)} ms${room.relay ? ' · relay' : ''}`; }
async function startHost() {
  if (playing) return; busy(true); setErr('Creating your room…'); const nm = myName();
  try {
    hostNet = new HostNet(sim, { changed: roomLine, joined: (n) => { hud.feed(`<b>${n}</b> <span>joined</span>`); roomLine(); }, left: (n) => { hud.feed(`<b>${n}</b> <span>left, a bot took over</span>`); roomLine(); } });
    room = await hostRoom({ onData: (conn, d) => hostNet.onData(conn, d), onLeave: (conn) => hostNet.onLeave(conn), onError: () => {} });
  } catch (e) { busy(false); hostNet = null; setErr(e.message); return; }
  mode = 'host'; ME = 0; const car = sim.cars[0]; sim.becomeHuman(0, nm); sim.restart(); inviteUrl = location.origin + location.pathname + '?room=' + room.code + '#k=' + room.key;
  $('roomBox').classList.add('show'); roomLine(); setErr(''); busy(false); enterGame(); hud.msg('ROOM ' + room.code + ' — INVITE YOUR FRIENDS', '', 3200); void car;
}
$('hostBtn').addEventListener('click', startHost);
$('invite').addEventListener('click', async () => {
  try { if (navigator.share && coarse) await navigator.share({ title: 'Scrapyard Rumble', text: 'Join my Scrapyard Rumble room', url: inviteUrl }); else { await navigator.clipboard.writeText(inviteUrl); $('invite').textContent = 'COPIED'; setTimeout(() => ($('invite').textContent = 'INVITE'), 1600); } } catch (e) { prompt('Copy this invite link', inviteUrl); }
});
$('leave').addEventListener('click', () => { try { hostNet?.closeAll(); room?.send?.({ t: 'bye' }); room?.close(); } catch (e) { /* ignore */ } location.href = location.pathname; });

// ---------- guest ----------
async function startJoin() {
  if (playing) return; const code = $('joinCode').value.toUpperCase().replace(/[^A-Z]/g, ''); if (code.length !== 4) { setErr('Enter the 4-letter room code.'); return; }
  busy(true); setErr('Joining…'); let wres, wrej; const welcome = new Promise((res, rej) => { wres = res; wrej = rej; });
  let r; try {
    r = await joinRoom(code, code === roomParam ? keyFromLink() : '', {
      onData(d) { if (d.t === 'welcome') wres(d); else if (d.t === 'full') wrej(new Error('That room is full (8 players).')); else clientNet?.onData(d); },
      onClose() { if (playing) hostLeft(); else wrej(new Error('The host left or the connection dropped.')); },
    });
    r.send({ t: 'hello', name: myName() });
    const to = setTimeout(() => wrej(new Error('The host did not answer. Try again.')), 9000); const w = await welcome; clearTimeout(to);
    room = r; mode = 'client'; ME = w.you; w.names.forEach((n, i) => sim.setName(i, cleanName(n).toUpperCase()));
    clientNet = new ClientNet(sim, r, ME, { changed: roomLine, closed: hostLeft });
    $('roomBox').classList.add('show'); $('invite').style.display = 'none'; roomLine(); setErr(''); busy(false); enterGame(); hud.msg('JOINED ROOM ' + code, '', 2200);
  } catch (e) { busy(false); try { r?.close(); } catch (er) { /* ignore */ } setErr(e.message); }
}
$('joinBtn').addEventListener('click', startJoin);
function hostLeft() { if (!playing) return; playing = false; document.body.classList.remove('playing'); $('menu').style.display = 'grid'; setErr('The host left or the connection dropped.'); setTimeout(() => (location.href = location.pathname), 2500); }
addEventListener('pagehide', () => { try { room?.send?.({ t: 'bye' }); hostNet?.closeAll(); } catch (e) { /* ignore */ } });

// ---------- perf overlay + report (F8) ----------
const perfEl = $('perf'); let perfOn = false; const ft = []; let worst = 0;
input.onF8 = () => { perfOn = !perfOn; perfEl.classList.toggle('show', perfOn); if (perfOn) { try { navigator.clipboard.writeText(JSON.stringify(report(), null, 1)); } catch (e) { /* ignore */ } } };
function report() { const s = [...ft].sort((a, b) => a - b); return { gpu: gfx.gpu, ua: navigator.userAgent, quality: base, mode, ping: clientNet ? Math.round(clientNet.rtt * 1000) : null, relay: !!room?.relay, pr: gfx.renderer.getPixelRatio(), w: gfx.w, h: gfx.h, medianMs: +(s[s.length >> 1] || 0).toFixed(1), p95Ms: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(1), worstMs: +worst.toFixed(1), shadows: gfx.renderer.shadowMap.enabled, calls: gfx.renderer.info.render.calls, tris: gfx.renderer.info.render.triangles }; }
function perfText() { const r = report(); return `FPS ${(1000 / (r.medianMs || 16)).toFixed(0)}  median ${r.medianMs}ms  p95 ${r.p95Ms}ms${r.ping !== null ? '  ping ' + r.ping + 'ms' : ''}\nres ${gfx.w}x${gfx.h} @${r.pr.toFixed(2)}  shadows ${r.shadows ? 'on' : 'off'}\ncalls ${r.calls}  tris ${(r.tris / 1000).toFixed(0)}k\n${(gfx.gpu || '').slice(0, 46)}\n(report copied to clipboard)`; }

// ---------- quality ladder: dynamic resolution, then shadows ----------
let adaptT = 3, adaptOn = qname === 'auto' && !qs.has('noadapt'), frames = 0;
function adapt(dt) {
  if (!adaptOn || !playing) return; adaptT -= dt; if (adaptT > 0 || ft.length < 40) return; const s = ft.slice(-40).sort((a, b) => a - b), med = s[20], pr = gfx.renderer.getPixelRatio();
  if (med > 24) { adaptT = 1.5; if (pr > 0.6) gfx.setPixelRatio(Math.max(0.6, pr - 0.15)); else if (gfx.renderer.shadowMap.enabled) gfx.setShadows(false); }
  else if (med < 11.5 && pr < q.pr - 0.01) { adaptT = 2.5; gfx.setPixelRatio(Math.min(q.pr, pr + 0.1)); }
}

// ---------- stepping ----------
function hostStep(dt, now) {
  acc += dt; let n = 0; while (acc >= DT && n < 5) { sim.step(); acc -= DT; n++; } if (n === 5) acc = 0;
  const ev = sim.drain(); if (hostNet) hostNet.flush(ev, now); return ev;
}
function clientStep(dt, now) {
  acc += dt; let n = 0; while (acc >= DT && n < 5) { clientNet.preTick(DT); sim.stepClient(); acc -= DT; n++; } if (n === 5) acc = 0;
  clientNet.send(sim.cars[ME].input, now, dt); return clientNet.events.splice(0);
}
// a hidden host tab keeps the match alive for friends: a worker timer is not throttled like page timers
let lastHidden = performance.now();
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(1),30)'], { type: 'text/javascript' }))); w.onmessage = () => { if (document.hidden && mode === 'host' && playing) { const now = performance.now(), dt = Math.min(0.25, (now - lastHidden) / 1000); lastHidden = now; hostStep(dt, now); } else lastHidden = performance.now(); }; } catch (e) { /* no worker */ }

function frame(now) {
  requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; if (dt > 0.25) dt = 0.25; if (dt <= 0) return; frames++;
  if (frames > 30) { const ms = dt * 1000; ft.push(ms); if (ft.length > 240) ft.shift(); worst = Math.max(worst * 0.995, ms); }
  const car = sim.cars[ME];
  if (playing) { const s = input.read(), ci = car.input; ci.steer = s.steer; ci.throttle = s.throttle; ci.fire = s.fire && car.alive; ci.boost = s.boost; ci.flip = s.flip; }
  const ev = mode === 'client' && clientNet ? clientStep(dt, now) : hostStep(dt, now), cp = gfx.camera.position;
  for (const e of ev) { gfx.handle(e, ME); if (playing) { audio.event(e, cp, ME); hud.event(e, ME); } }
  gfx.update(dt, acc / DT, ME, null);
  if (playing) { hud.update(dt, ME); audio.engine(car, car.alive); if (mode === 'client' && frames % 30 === 0) roomLine(); if (perfOn && frames % 20 === 0) perfEl.textContent = perfText(); }
  gfx.render(); adapt(dt);
}
$('loading').style.display = 'none'; $('menu').style.display = 'grid';
if (qs.has('autostart')) startSolo();
if (qs.has('autohost')) startHost();
if (qs.has('autojoin')) { $('joinCode').value = qs.get('autojoin'); startJoin(); }
window.__game = { sim, gfx, hud, get mode() { return mode; }, get room() { return room; }, get hostNet() { return hostNet; }, get clientNet() { return clientNet; }, get me() { return ME; }, get inviteUrl() { return inviteUrl; }, start: startSolo, input, NAMES, report,
  step: (n = 1, dt = DT) => { for (let i = 0; i < n; i++) { sim.step(); } for (const e of sim.drain()) gfx.handle(e, ME); gfx.update(dt, 1, ME, null); if (playing) hud.update(dt, ME); gfx.render(); } };
if (qs.has('manual')) { /* test harness drives frames */ } else requestAnimationFrame(frame);
