import { Sim, DT, COLORS, BOT_NAMES, WIN_SCORE } from './sim.js';
import { Gfx } from './gfx.js';
import { Sound } from './audio.js';
import { hostRoom, joinRoom, cleanName } from './net.js';
import { Voice } from './voice.js';
import { keyFromLink } from '../lib/relaypeer.js';

const $ = id => document.getElementById(id);
const store = { get:k => { try { return localStorage.getItem(k); } catch { return null; } }, set:(k,v) => { try { localStorage.setItem(k,v); } catch {} } };
const touch = matchMedia('(pointer:coarse)').matches;
const quality = store.get('bb-q') || (touch ? 'low' : 'high');
let gfx;
try { gfx = new Gfx($('c'), quality); }
catch (e) { $('err').textContent = 'This device could not start 3D graphics (WebGL).'; throw e; }
const snd = new Sound();
addEventListener('resize', () => gfx.resize());

let mode = null;          // 'solo' | 'host' | 'client'
let sim = null, room = null, roster = [], me = 0, inGame = false;
let guests = [];          // host: {conn, name, id}
let buffer = [];          // client: snapshots
let handlers = null;
let voice = null, voiceBusy = false;
let state = null, lastBeep = 0, session = 0;

function show(id) { for (const s of ['menu','lobby','hud','over']) $(s).classList.toggle('hidden', s !== id && !(id === 'over' && s === 'hud')); document.body.dataset.screen = id; micLabel(); }
const myName = () => { const n = cleanName($('name').value); store.set('bb-name', n); return n; };
$('name').value = store.get('bb-name') || '';
$('quality').textContent = 'Graphics: ' + (quality === 'high' ? 'Ultra' : 'Smooth');
$('quality').onclick = () => { store.set('bb-q', quality === 'high' ? 'low' : 'high'); location.reload(); };
$('mute').onclick = () => { $('mute').textContent = snd.toggle() ? '🔇' : '🔊'; };

// ---------- voice ----------
function micLabel() {
  const b = $('mic'); b.classList.toggle('hidden', mode !== 'host' && mode !== 'client');
  b.classList.toggle('live', !!voice?.stream && !voice.muted);
  b.textContent = !voice?.stream ? '🎙 Talk' : (voice.muted ? '🔇 Muted' : '🎙 Live') + (voice.count ? ' · ' + voice.count : '');
}
function shareVoice() {
  if (mode !== 'host' || !room) return;
  const ids = guests.filter(g => g.voice).map(g => g.conn.peer); if (voice?.stream) ids.push(room.peer.id);
  voice?.sync(ids); for (const g of guests) if (g.conn.open) g.conn.send({ t:'peers', ids });
}
$('mic').onclick = async () => {
  if (!room || voiceBusy) return;
  if (voice?.stream) { voice.toggleMute(); micLabel(); return; }
  voiceBusy = true; const v = voice;
  try {
    if (await v.start() && v === voice) {
      snd.duck(true);
      if (mode === 'host') shareVoice(); else { room.send({ t:'voice' }); v.sync(peerIds); }
    }
  } catch { alertLine('Microphone blocked. Allow it in your browser settings.'); }
  voiceBusy = false; micLabel();
};
function alertLine(text) { if (inGame) feed(text); else $('lobbyMsg').textContent = text; }
let peerIds = [];

function fillBots(humans, bots) {
  const list = humans.slice();
  for (let i = 0; list.length < Math.min(8, humans.length + bots); i++) list.push({ name:BOT_NAMES[i], bot:true });
  return list;
}
function beginMatch(list, myId) {
  roster = list; me = myId; inGame = true; state = null; buffer = []; lastBeep = 0;
  for (const g of guests) g.events = []; pending = [];
  gfx.setRoster(roster, me); $('feed').textContent = ''; banner(''); show('hud'); buildBoard();
}
function startSolo() { mode = 'solo'; const list = fillBots([{ name:myName() }], 5); sim = new Sim(list); beginMatch(list, 0); }
function startHost() {
  const humans = [{ name:myName() }, ...guests.map(g => ({ name:g.name }))];
  guests.forEach((g,i) => g.id = i+1);
  const list = fillBots(humans, $('bots').checked ? Math.max(0, 6 - humans.length) : 0);
  if (list.length < 2) { $('lobbyMsg').textContent = 'Invite a friend or turn bots on.'; return; }
  sim = new Sim(list); beginMatch(list, 0);
  for (const g of guests) g.seen = performance.now();
  for (const g of guests) g.conn.send({ t:'start', roster:list, you:g.id });
}

function lobbyList(names) {
  const ul = $('players'); ul.textContent = '';
  names.forEach((n,i) => { const li = document.createElement('li'); li.style.setProperty('--c', '#'+COLORS[i%8].toString(16).padStart(6,'0')); li.textContent = n + (i === 0 ? ' · host' : ''); ul.append(li); });
}
function syncLobby() {
  const names = [myName(), ...guests.map(g => g.name)]; lobbyList(names);
  for (const g of guests) if (g.conn.open) g.conn.send({ t:'lobby', names, playing:inGame });
}
function leave(msg = '') {
  session++; voice?.stop(); voice = null; voiceBusy = false; peerIds = []; snd.duck(false); room?.close(); room = null; sim = null; mode = null; inGame = false; guests = []; state = null; buffer = [];
  gfx.setRoster([], -1); show('menu'); $('err').textContent = msg; busy(false);
}
const busy = b => { for (const id of ['solo','create','join']) $(id).disabled = b; };

$('solo').onclick = () => { snd.unlock(); startSolo(); };
$('create').onclick = async () => {
  snd.unlock(); busy(true); $('err').textContent = 'Creating your room…'; const my = ++session;
  try {
    const r = await hostRoom(handlers = {
      onData(conn, d) {
        if (my !== session) return;
        let g = guests.find(g => g.conn === conn);
        if (d.t === 'hello' && !g) {
          if (guests.length >= 7) { conn.send({ t:'full' }); return; }
          guests.push({ conn, name:cleanName(d.name), id:-1, seen:performance.now() }); syncLobby(); shareVoice();
        } else if (g && d.t === 'bye') handlers.onLeave(conn);
        else if (g && d.t === 'voice') { g.voice = true; shareVoice(); }
        else if (g && d.t === 'in') { g.seen = performance.now(); if (sim && g.id > 0) sim.setInput(g.id, d.x, d.y, d.b); }
        else if (g && d.t === 'ping') g.seen = performance.now();
      },
      onLeave(conn) {
        const g = guests.find(g => g.conn === conn); if (!g || my !== session) return;
        guests = guests.filter(x => x !== g); shareVoice();
        if (inGame && sim?.cars[g.id]) { sim.cars[g.id].bot = true; feed(g.name + ' left. A bot took over.'); }
        syncLobby();
      }
    });
    if (my !== session) { r.close(); return; }
    room = r; mode = 'host'; voice = new Voice(r.peer, micLabel); busy(false); $('err').textContent = '';
    $('code').textContent = r.code; $('start').classList.remove('hidden'); $('botsRow').classList.remove('hidden'); $('share').classList.remove('hidden');
    $('lobbyMsg').textContent = 'Share the code, then press Start.'; show('lobby'); syncLobby();
  } catch (e) { if (my === session) { busy(false); $('err').textContent = e.message; } }
};
$('join').onclick = async () => {
  const code = $('joinCode').value.toUpperCase().replace(/[^A-Z]/g,'');
  if (code.length !== 4) { $('err').textContent = 'Enter the 4-letter room code.'; return; }
  snd.unlock(); busy(true); $('err').textContent = 'Joining…'; const my = ++session;
  try {
    // the relay key from the invite link only applies to the room it was made for
    const r = await joinRoom(code, code === q?.toUpperCase() ? keyFromLink() : '', {
      onData(d) {
        if (my !== session) return;
        if (d.t === 'lobby') { lobbyList(d.names.map(cleanName)); if (!inGame) $('lobbyMsg').textContent = (d.playing ? 'Match in progress. You join the next one.' : 'Waiting for the host to start…') + (room?.relay ? ' (Backup relay in use.)' : ''); }
        else if (d.t === 'start') beginMatch(d.roster.map(p => ({ name:cleanName(p.name), bot:!!p.bot })), d.you);
        else if (d.t === 'snap' && inGame) { buffer.push({ at:performance.now(), s:d.s }); if (buffer.length > 30) buffer.shift(); d.e.forEach(onEvent); }
        else if (d.t === 'tolobby') { inGame = false; gfx.setRoster([], -1); state = null; buffer = []; show('lobby'); }
        else if (d.t === 'peers') { peerIds = Array.isArray(d.ids) ? d.ids.map(String) : []; voice?.sync(peerIds); }
        else if (d.t === 'full') leave('That room is full (8 players).');
      },
      onClose() { if (my === session) leave('The host left or the connection dropped.'); }
    });
    if (my !== session) { r.close(); return; }
    room = r; mode = 'client'; voice = new Voice(r.peer, micLabel); voice.sync(peerIds); busy(false); $('err').textContent = '';
    r.send({ t:'hello', name:myName() });
    $('code').textContent = code; for (const id of ['start','botsRow','share']) $(id).classList.add('hidden');
    $('lobbyMsg').textContent = 'Waiting for the host to start…'; show('lobby');
  } catch (e) { if (my === session) { busy(false); $('err').textContent = e.message; } }
};
$('start').onclick = startHost;
$('back').onclick = () => leave();
$('quit').onclick = () => leave();
$('home').onclick = () => leave();
$('again').onclick = () => {
  if (mode === 'solo') startSolo();
  else if (mode === 'host') startHost();
};
$('toLobby').onclick = () => { inGame = false; sim = null; gfx.setRoster([], -1); state = null; show('lobby'); for (const g of guests) { g.id = -1; g.conn.send({ t:'tolobby' }); } syncLobby(); };
$('share').onclick = async () => {
  const url = location.origin + location.pathname + '?room=' + $('code').textContent + '#k=' + room.key;
  try { if (navigator.share && touch) await navigator.share({ title:'Bumper Brawl', text:'Join my Bumper Brawl room', url }); else { await navigator.clipboard.writeText(url); $('lobbyMsg').textContent = 'Invite link copied.'; } }
  catch { $('lobbyMsg').textContent = url; }
};
const q = new URLSearchParams(location.search).get('room'); if (q) $('joinCode').value = q.toUpperCase().slice(0,4);

// ---------- HUD ----------
function banner(text, sub = '', color = '#fff') { const b = $('banner'); if (b.dataset.k === text+sub) return; b.dataset.k = text+sub;
  $('bt').textContent = text; $('bs').textContent = sub; $('bt').style.color = color; b.classList.remove('pop'); void b.offsetWidth; if (text) b.classList.add('pop'); }
function feed(text) { const d = document.createElement('div'); d.textContent = text; $('feed').prepend(d); while ($('feed').children.length > 3) $('feed').lastChild.remove(); setTimeout(() => d.remove(), 3800); }
function buildBoard() {
  const b = $('board'); b.textContent = '';
  roster.forEach((p,i) => { const d = document.createElement('div'); d.style.setProperty('--c','#'+COLORS[i%8].toString(16).padStart(6,'0'));
    const n = document.createElement('span'); n.textContent = i === me ? 'You' : p.name; const s = document.createElement('b'); d.append(n,s); b.append(d); });
}
const nameOf = i => i === me ? 'You' : roster[i]?.name || '?';
function onEvent(e) {
  gfx.event(e); snd.event(e, me);
  if (e.t === 'fall') { feed(e.by >= 0 ? `${nameOf(e.by)} knocked out ${nameOf(e.id)}` : `${nameOf(e.id)} fell off`); if (e.id === me && navigator.vibrate) navigator.vibrate(180); }
  if (e.t === 'pick' && e.id === me) feed({ turbo:'TURBO: rapid boost', titan:'TITAN: you are huge', shock:'SHOCKWAVE!' }[e.k]);
  if (e.t === 'hit' && (e.a === me || e.b === me) && e.p > .5 && navigator.vibrate) navigator.vibrate(35);
}
function hud(s) {
  const mine = s.c[me];
  if (s.ph === 'countdown') { const n = Math.ceil(s.tm - .2); banner(n > 0 ? String(n) : 'GO!', `Round ${s.n} · first to ${WIN_SCORE}`); if (n > 0 && n !== lastBeep) { lastBeep = n; snd.beep(); } }
  else if (s.ph === 'end') { banner(s.w < 0 ? 'DRAW' : s.w === me ? 'YOU WIN THE ROUND' : `${nameOf(s.w)} WINS`, 'Next round soon'); lastBeep = 0; }
  else if (s.ph === 'over') banner('');
  else if (mine && !mine[6]) banner('KNOCKED OUT', 'Watch the others', '#ff5a6a');
  else if ($('bt').textContent) {
    // round has started: flash GO! briefly, then clear
    if (lastBeep !== -1) { lastBeep = -1; banner('GO!'); setTimeout(() => { if ($('bt').textContent === 'GO!') banner(''); }, 700); }
    else if ($('bt').textContent !== 'GO!') banner('');
  }
  [...$('board').children].forEach((d,i) => { const c = s.c[i]; if (!c) return; d.classList.toggle('dead', !c[6]); const t = '★'.repeat(c[13]) + '☆'.repeat(Math.max(0,WIN_SCORE-c[13])); const b = d.lastChild; if (b.textContent !== t) b.textContent = t; });
  if (mine) { const max = mine[11] > 0 ? .8 : 2.4, ready = 1 - Math.min(1, mine[9]/max); $('boost').style.setProperty('--p', ready); $('boost').classList.toggle('ready', ready >= 1); snd.engine(Math.hypot(mine[4],mine[5]), !!mine[6] && s.ph !== 'over'); }
  if (s.ph === 'over' && document.body.dataset.screen !== 'over') {
    show('over'); $('winner').textContent = s.w === me ? 'YOU ARE THE CHAMPION' : `${nameOf(s.w)} WINS THE MATCH`;
    $('again').classList.toggle('hidden', mode === 'client'); $('toLobby').classList.toggle('hidden', mode !== 'host');
    $('overMsg').textContent = mode === 'client' ? 'Waiting for the host…' : '';
  }
}

// ---------- input ----------
const keys = new Set(); let boostQueued = false, stick = null;
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return;
  if (['Space','ShiftLeft','ShiftRight'].includes(e.code) && !e.repeat) boostQueued = true;
  if (inGame && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault(); keys.add(e.code); });
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
const pad = $('pad'), base = $('stick'), knob = $('knob');
pad.addEventListener('pointerdown', e => { if (stick) return; stick = { id:e.pointerId, x:e.clientX, y:e.clientY, dx:0, dy:0 }; pad.setPointerCapture(e.pointerId);
  base.style.left = e.clientX+'px'; base.style.top = e.clientY+'px'; base.classList.add('on'); knob.style.transform = ''; });
pad.addEventListener('pointermove', e => { if (stick?.id !== e.pointerId) return; let dx = e.clientX-stick.x, dy = e.clientY-stick.y; const m = Math.hypot(dx,dy), R = 55;
  if (m > R) { dx *= R/m; dy *= R/m; } stick.dx = dx/R; stick.dy = dy/R; knob.style.transform = `translate(${dx}px,${dy}px)`; });
const end = e => { if (stick?.id === e.pointerId) { stick = null; base.classList.remove('on'); } };
pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
$('boost').addEventListener('pointerdown', e => { e.preventDefault(); boostQueued = true; });
function readInput() {
  const k = (...c) => c.some(x => keys.has(x)) ? 1 : 0;
  let x = k('KeyD','ArrowRight') - k('KeyA','ArrowLeft'), y = k('KeyS','ArrowDown') - k('KeyW','ArrowUp');
  if (stick) { x = stick.dx; y = stick.dy; }
  const pads = navigator.getGamepads?.() || []; for (const g of pads) if (g) { if (Math.hypot(g.axes[0],g.axes[1]) > .2) { x = g.axes[0]; y = g.axes[1]; } const p = g.buttons[0]?.pressed; readInput.pad ||= {}; if (p && !readInput.pad[g.index]) boostQueued = true; readInput.pad[g.index] = p; }
  const b = boostQueued ? 1 : 0; boostQueued = false; return { x, y, b };
}

// ---------- loop ----------
let acc = 0, beat = 0, last = performance.now(), netT = 0, inT = 0, pending = [], held = 0;
function tick() {
  const now = performance.now(), dt = Math.min(.25, (now-last)/1000); last = now;
  if (!inGame) return;
  if (sim) {
    // a silent guest stops driving after 1.5s and is replaced by a bot after 12s
    for (const g of guests.slice()) { const quiet = now - g.seen; if (g.id > 0 && sim.cars[g.id]) { if (quiet > 1500) sim.setInput(g.id,0,0,0); if (quiet > 12000) { handlers.onLeave(g.conn); g.conn.close(); } } }
    const i = readInput(); sim.setInput(me, i.x, i.y, i.b);
    acc += dt; while (acc >= DT) { sim.step(DT); acc -= DT; if (sim.events.length) { const ev = sim.events.splice(0); ev.forEach(onEvent); if (guests.length) pending.push(...ev); } }
    state = sim.snapshot();
    netT += dt; if (mode === 'host' && netT >= 1/30) { netT = 0; const events = pending.splice(0); beat++;
      for (const g of guests) {
        if (!(g.id > 0 && g.conn.open)) continue;
        (g.events ||= []).push(...events);
        // relayed guests get half as many updates, to go easy on the free relay
        if (g.conn.relay && beat % 2) continue;
        // skip guests whose connection is backed up so they do not fall further behind
        if ((g.conn.dataChannel?.bufferedAmount || 0) < 120000 || g.events.length) g.conn.send({ t:'snap', s:state, e:g.events.splice(0) });
      } }
  } else if (mode === 'client') {
    const i = readInput(); held ||= i.b; inT += dt;
    if (inT >= (room.relay ? 1/15 : 1/30) || i.b) { inT = 0; room.send({ t:'in', x:+i.x.toFixed(2), y:+i.y.toFixed(2), b:held }); held = 0; }
  }
}
function interpolated() {
  if (!buffer.length) return null;
  const t = performance.now() - (room?.relay ? 220 : 90);
  while (buffer.length > 2 && buffer[1].at <= t) buffer.shift();
  const a = buffer[0], b = buffer[1]; if (!b || a.s.n !== b.s.n) return (b || a).s;
  const k = Math.max(0, Math.min(1, (t-a.at)/Math.max(1, b.at-a.at)));
  const lerp = (x,y) => x + (y-x)*k;
  return { ...b.s, rd:lerp(a.s.rd,b.s.rd), c:b.s.c.map((c,i) => { const p = a.s.c[i], o = c.slice();
    for (const j of [0,1,2]) o[j] = lerp(p[j], c[j]); o[3] = p[3] + Math.atan2(Math.sin(c[3]-p[3]), Math.cos(c[3]-p[3]))*k; return o; }) };
}
let prev = performance.now();
function frame() {
  requestAnimationFrame(frame);
  const now = performance.now(), dt = Math.min(.05, (now-prev)/1000); prev = now;
  tick();
  if (mode === 'client' && inGame) state = interpolated();
  const s = inGame ? state : null;
  if (s) hud(s); else snd.engine(0, false);
  gfx.render(s, dt);
}
// A worker timer keeps a hosted match running when the host switches tabs.
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'], { type:'text/javascript' })));
  w.onmessage = () => { if (document.hidden && mode === 'host') tick(); }; } catch {}
// keep-alive while waiting, and a goodbye when the tab closes
setInterval(() => { if (mode === 'client') room?.send({ t:'ping' }); }, 1000);
addEventListener('pagehide', e => { if (mode === 'client') room?.send({ t:'bye' }); if (!e.persisted) room?.close(); });
show('menu'); frame();
window.__bb = { get state() { return state; }, get sim() { return sim; }, gfx };
