import * as THREE from 'three';
import { makeRenderer, buildStadium, makeBall, makeRacket, makePanel, RACKET } from './scene.js';
import { SPORT } from './sport.js';
import { makePerson, courtside } from './people.js';
import { HDRLoader } from './vendor/jsm/loaders/HDRLoader.js';
import { Ball, COURT, R, BAD, inCourt, inServiceBox, landing, solveShot } from './physics.js';
import { Match, FORMATS, pointLabel, serveSide, standSpot } from './rules.js';
import * as sfx from './audio.js';
import { hostRoom, joinRoom, cleanName } from './net.js';
import { Voice } from './voice.js';
import { keyFromLink } from '../lib/relaypeer.js';
import { Bot, Runner, planContact } from './bot.js';

const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const touch = matchMedia('(pointer:coarse)').matches;
const quality = store.get('tn-q', 'high');
const cfg = {
  hand: store.get('tn-hand', 'right'), assist: store.get('tn-assist', 'normal'), angle: +store.get('tn-angle', 0),
  format: store.get('tn-format', 'short'), level: store.get('tn-level', 'medium'),
};
const COLORS = ['#ff2d6f', '#19b8ff'];

// ---------- 3D ----------
const renderer = makeRenderer($('c'), quality === 'high');
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.03, 500);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const { crowd, arena } = buildStadium(scene, quality === 'high');
courtside(scene);
// real sunset light for reflections (CC0 HDRI from Poly Haven)
new HDRLoader().load('./assets/env.hdr', t => { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; scene.environmentIntensity = 0.75; t.dispose(); pm.dispose(); });
const ballView = makeBall(scene);
const avatars = [makePerson(COLORS[0], 'Player 1'), makePerson(COLORS[1], 'Player 2')];
avatars.forEach(a => { a.group.visible = false; scene.add(a.group); });
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// scoreboards at both ends (one canvas, two screens) and a message panel over the net
const board = makePanel(12.8, 6.8, 1024, 512);
board.mesh.material.side = THREE.FrontSide;
for (const sc of arena.screens) sc.material = board.mesh.material;
const status = makePanel(3.6, 0.9, 1024, 256); status.mesh.position.set(0, 3.1, 0); scene.add(status.mesh);

// ---------- VR controllers ----------
const hands = {}; // handedness -> { grip, src }
const myRacket = makeRacket('#ffd23a');
const racketHolder = new THREE.Group(); racketHolder.add(myRacket);
const glove = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 0.6 }));
for (let i = 0; i < 2; i++) {
  const grip = renderer.xr.getControllerGrip(i); rig.add(grip);
  grip.addEventListener('connected', e => { if (e.data?.handedness && e.data.gamepad) { hands[e.data.handedness] = { grip, src: e.data, prev: [] }; attachHands(); } });
  grip.addEventListener('disconnected', () => { for (const k in hands) if (hands[k].grip === grip) delete hands[k]; attachHands(); });
}
const racketHand = () => hands[cfg.hand] || hands.right || hands.left;
const offHand = () => { const r = racketHand(); return Object.values(hands).find(h => h !== r); };
function attachHands() {
  racketHolder.removeFromParent(); glove.removeFromParent();
  racketHand()?.grip.add(racketHolder); offHand()?.grip.add(glove);
  racketHolder.rotation.x = cfg.angle * Math.PI / 180;
  racketJump = true;
}

// ---------- state ----------
let mode = 'menu', me = 0, room = null, voice = null, voiceBusy = false, guest = null, peerIds = [];
let lastWinner = -1, match = null, S = null, phaseEnd = 0, names = ['Player 1', 'Player 2'], bot = null, rtt = 0.12, inGame = false;
const ball = Object.assign(new Ball(), { live: false, held: true, toss: false, serve: false, lastHitter: -1, bounces: 0, netTouch: false, serveX: 1, flight: 0 });
const runner = new Runner(0); // you, when not in VR
const cool = [0, 0];
const opp = { hp: new THREE.Vector3(0, 1.7, -12), hq: new THREE.Quaternion(), rp: new THREE.Vector3(), rq: new THREE.Quaternion(), op: new THREE.Vector3(),
  t: { hp: new THREE.Vector3(0, 1.7, -12), hq: new THREE.Quaternion(), rp: new THREE.Vector3(), rq: new THREE.Quaternion(), op: new THREE.Vector3() }, speed: 0, seen: false };
const send = d => { if (mode === 'host') guest?.conn.open && guest.conn.send(d); else if (mode === 'client') room?.send(d); };
const multi = () => mode === 'host' || mode === 'client';
const face = p => p === 0 ? 1 : -1;

// ---------- screens ----------
function show(id) { for (const s of ['menu', 'lobby', 'hud']) $(s).classList.toggle('hidden', s !== id); }
$('name').value = store.get('tn-name', '');
const myName = () => cleanName($('name').value || 'Player');
function bindSeg(id, key) {
  const el = $(id); const set = v => { cfg[key] = v; store.set('tn-' + key, v); for (const b of el.children) b.classList.toggle('on', b.dataset.v === v); };
  for (const b of el.children) b.onclick = () => set(b.dataset.v); set(cfg[key]);
}
bindSeg('hand', 'hand'); bindSeg('assist', 'assist'); bindSeg('level', 'level'); bindSeg('format', 'format');
$('angle').value = cfg.angle; $('angleV').textContent = cfg.angle + '°';
$('angle').oninput = () => { cfg.angle = +$('angle').value; $('angleV').textContent = cfg.angle + '°'; store.set('tn-angle', cfg.angle); racketHolder.rotation.x = cfg.angle * Math.PI / 180; };
$('quality').textContent = 'Graphics: ' + (quality === 'high' ? 'High' : 'Fast');
$('quality').onclick = () => { store.set('tn-q', quality === 'high' ? 'low' : 'high'); location.reload(); };
$('sound').onclick = () => { $('sound').textContent = sfx.toggle() ? '🔇' : '🔊'; };
const err = t => { $('err').textContent = t; };

// ---------- VR session ----------
let xrOK = false, firstXR = false, racketJump = true;
navigator.xr?.isSessionSupported('immersive-vr').then(ok => { xrOK = ok; document.body.classList.toggle('xr', ok); }).catch(() => {});
async function enterVR() {
  sfx.unlock();
  if (!navigator.xr) return;
  try {
    const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] });
    renderer.xr.setReferenceSpaceType('local-floor');
    await renderer.xr.setSession(session);
    rig.rotation.set(0, me === 0 ? 0 : Math.PI, 0); camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0);
    firstXR = true;
    session.addEventListener('end', () => { rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.fov = 68; camera.updateProjectionMatrix(); });
  } catch (e) { banner('Could not start VR', String(e.message || e)); }
}
for (const id of ['vr', 'vr2']) $(id).onclick = enterVR;

// ---------- placing players ----------
const tv = new THREE.Vector3(), tq = new THREE.Quaternion();
function headWorld(out) { camera.getWorldPosition(out); return out; }
function placeMe(x, z) {
  if (renderer.xr.isPresenting) {
    headWorld(tv); rig.position.x += x - tv.x; rig.position.z += z - tv.z; racketJump = true;
  } else runner.place(x, z);
}
function recenter() {
  camera.getWorldQuaternion(tq);
  const e = new THREE.Euler().setFromQuaternion(tq, 'YXZ');
  const want = me === 0 ? 0 : Math.PI;
  headWorld(tv); const hx = tv.x, hz = tv.z;
  rig.rotation.y += want - e.y; rig.updateMatrixWorld(true);
  placeMe(hx, hz);
}
function placeForPoint() {
  if (!S) return;
  for (const p of [0, 1]) {
    const s = standSpot(p, S.srv === p, S.side);
    if (p === me) placeMe(s.x, s.z); else if (bot && bot.player === p) bot.place(s.x, s.z);
  }
}

// ---------- the ball: serve toss, hits and rules ----------
function owner() { return ball.toss ? S.srv : 1 - ball.lastHitter; }
const authority = () => mode === 'solo' || owner() === me;
function canHit(p) {
  if (!S || S.phase !== 'play' || cool[p] > 0 || ball.held) return false;
  if (ball.toss) return S.srv === p;
  if (!ball.live || ball.lastHitter === p) return false;
  if (BAD) return ball.bounces === 0; // badminton: always in the air
  if (ball.serve && ball.bounces === 0) return false;
  return ball.bounces <= 1;
}
function doToss(p, pos, vel) {
  if (!S || S.phase !== 'play' || !ball.held || S.srv !== p) return;
  ball.set(pos, vel || (BAD ? [0, 0.4, 0] : [0, 5.3, -face(p) * 0.25])); // badminton: drop the shuttle from your hand
  Object.assign(ball, { held: false, toss: true, live: true, serve: false, lastHitter: -1, bounces: 0, netTouch: false }); ball.flight++;
  ballView.resetTrail(pos);
  if (p === me && multi()) send({ t: 'toss', p: pos, v: ball.v, n: S.n });
}
function doHit(p, pos, v, w, local = true) {
  if (local && !canHit(p)) return false;
  const serve = ball.toss;
  ball.set(pos, v, w);
  Object.assign(ball, { held: false, toss: false, live: true, serve, lastHitter: p, bounces: 0, netTouch: false }); ball.flight++;
  if (serve) { ball.serveX = (S.srv === 0 ? 1 : -1) * S.side; status2(`Serve ${Math.round(Math.hypot(...v) * 3.6)} km/h`, 1800); }
  cool[p] = 0.25;
  const sp = Math.hypot(...v); hitSound(pos, sp);
  if (p === me && local && multi()) send({ t: 'hit', p: pos, v, w, s: serve ? 1 : 0, sx: ball.serveX, n: S.n, by: p });
  return true;
}
function hitSound(pos, sp) { const [pan, d] = panOf(pos); (BAD ? sfx.shuttle : sfx.hit)(sp, pan, d); }
const lp = new THREE.Vector3();
function panOf(p) { lp.set(p[0], p[1], p[2]).applyMatrix4(camera.matrixWorldInverse); const d = lp.length(); return [lp.x / Math.max(1, Math.hypot(lp.x, lp.z)), d]; }

function onBallEvent(kind, x, z) {
  if (kind === 'bounce') { const [pan, d] = panOf(ball.p); sfx.bounce(Math.abs(ball.v[1]) / 0.76, pan, d); }
  if (kind === 'net') { const [pan, d] = panOf(ball.p); sfx.net(pan, d); }
  if (!ball.live || !S || S.phase !== 'play' || !authority()) return;
  if (ball.toss) { if (kind === 'bounce' || kind === 'wall') retoss(); return; }
  if (kind === 'net') { ball.netTouch = true; return; }
  const H = ball.lastHitter, Rv = 1 - H;
  if (BAD && kind === 'bounce') {
    // the shuttle touched the floor: the rally is over (a serve may clip the net and still count)
    if (ball.serve) outcome(inServiceBox(x, z, Rv, ball.serveX) ? { k: 'pt', w: H, why: 'winner' } : { k: 'fault', why: Math.sign(z) === Math.sign(face(Rv)) ? 'out' : 'net' });
    else outcome(inCourt(x, z, Rv) ? { k: 'pt', w: H, why: 'winner' } : { k: 'pt', w: Rv, why: Math.sign(z) === Math.sign(face(Rv)) ? 'out' : 'net' });
    return;
  }
  if (kind === 'bounce') {
    if (ball.bounces === 0) {
      if (ball.serve) {
        if (inServiceBox(x, z, Rv, ball.serveX)) { if (ball.netTouch) outcome({ k: 'let' }); else ball.bounces = 1; }
        else outcome({ k: 'fault', why: 'out' });
      } else if (inCourt(x, z, Rv)) ball.bounces = 1;
      else outcome({ k: 'pt', w: Rv, why: Math.sign(z) === Math.sign(face(Rv)) ? 'out' : 'net' });
    } else outcome({ k: 'pt', w: H, why: 'winner' });
  } else if (kind === 'wall') {
    if (ball.bounces === 0) outcome(ball.serve ? { k: 'fault', why: 'out' } : { k: 'pt', w: Rv, why: 'out' });
    else outcome({ k: 'pt', w: H, why: 'winner' });
  }
}
function retoss() { ball.held = true; ball.live = false; ball.toss = false; if (multi()) send({ t: 'retoss', n: S.n }); }
function outcome(o) {
  if (!ball.live) return; ball.live = false;
  if (o.why === 'out') { status2('OUT', 900); sfx.beep(); }
  if (mode === 'client') send({ t: 'ev', o, n: S.n }); else resolve(o, S.n);
}

// ---------- scoring (host or solo only) ----------
function snap(phase, call) {
  const s = match.state;
  return { lw: lastWinner, pts: [...s.pts], games: [...s.games], srv: match.serverNow(), serveNo: s.serveNo, tb: s.tb, winner: s.winner, n: s.n, phase, call: call ?? '', side: serveSide(s), names: [...names], format: match.format };
}
function publish(phase, call, wait = 2.4) {
  phaseEnd = performance.now() + wait * 1000;
  const st = snap(phase, call); send({ t: 'state', s: st }); applyState(st);
}
function resolve(o, n) {
  if (!match || n !== match.state.n || S?.phase !== 'play') return;
  const s = match.state, rcv = 1 - match.serverNow();
  let call, wait = 2.4;
  if (o.k === 'let') { s.n++; call = 'Let'; wait = 1.4; }
  else if (o.k === 'fault') {
    if (match.fault()) { match.point(rcv); call = (BAD ? 'Service fault. ' : 'Double fault. ') + s.call; } else { call = 'Fault'; wait = 1.3; }
  } else { match.point(o.w); call = s.call; }
  lastWinner = o.k === 'pt' ? o.w : o.k === 'fault' && s.serveNo === 1 && /^(Double|Service) fault/.test(call) ? rcv : -1;
  publish(s.winner >= 0 ? 'over' : 'between', call, wait);
}
function newMatch(intro = 'Play!') {
  match = new Match(cfg.format, Math.random() < 0.5 ? 0 : 1);
  publish('between', intro, 2);
}
function hostTick() {
  if ((mode === 'host' || mode === 'solo') && S?.phase === 'between' && performance.now() > phaseEnd) publish('play', '');
}

// everyone: show a new snapshot
function applyState(st) {
  const prev = S; S = st; names = st.names;
  avatars.forEach((a, i) => a.setName(names[i]));
  status.mesh.rotation.y = me === 0 ? 0 : Math.PI;
  if (st.phase === 'play' && (prev?.phase !== 'play' || prev.n !== st.n)) {
    Object.assign(ball, { held: true, live: false, toss: false, serve: false, lastHitter: -1, bounces: 0 });
    placeForPoint();
  }
  if (st.phase === 'between' || st.phase === 'over') ball.live = false;
  if (prev && st.n !== prev.n && st.call) {
    const small = /^(Fault|Let)$/.test(st.call);
    if (small) sfx.beep(); else { sfx.cheer(st.phase === 'over' ? 1.6 : 1); crowd.cheer(st.phase === 'over' ? 2 : 1); if (st.lw >= 0) avatars[st.lw].celebrate(); }
    sfx.say(st.phase === 'over' ? `${BAD ? 'Game and match' : 'Game, set and match'}, ${names[st.winner]}` : st.call);
  } else if (st.call && st.phase === 'between') sfx.say(st.call);
  if (st.call) banner(st.phase === 'over' ? `${names[st.winner]} wins!` : st.call, st.phase === 'over' ? (mode === 'client' ? 'Waiting for the host to start a rematch' : '') : '');
  drawBoard();
  $('again').classList.toggle('hidden', !(st.phase === 'over' && mode !== 'client'));
}

function drawBoard() {
  if (!S) return;
  const key = JSON.stringify([S.pts, S.games, S.srv, S.tb, S.names, S.serveNo]);
  board.draw(key, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, '#0b1a3a'); grd.addColorStop(1, '#050b1c');
    g.fillStyle = grd; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#ffd23a'; g.font = '900 44px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('NEON ALLEY OPEN', w / 2, 70);
    g.font = '700 26px system-ui,sans-serif'; g.fillStyle = '#9fb3d9'; g.fillText(S.tb ? 'TIEBREAK' : FORMATS[S.format].label.toUpperCase(), w / 2, 108);
    g.textAlign = 'left'; g.font = '700 26px system-ui'; g.fillStyle = '#9fb3d9'; g.fillText('GAMES', 640, 160); g.fillText('POINTS', 805, 160);
    for (const i of [0, 1]) {
      const y = 245 + i * 125;
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(30, y - 70, w - 60, 108);
      g.fillStyle = COLORS[i]; g.fillRect(30, y - 70, 14, 108);
      g.fillStyle = '#fff'; g.font = '800 62px system-ui,sans-serif'; g.fillText(S.names[i].toUpperCase(), 70, y);
      if (S.srv === i) { g.fillStyle = '#d7f03c'; g.beginPath(); g.arc(580, y - 18, 16, 0, 7); g.fill(); }
      g.fillStyle = '#fff'; g.font = '900 80px system-ui,sans-serif'; g.fillText(String(S.games[i]), 655, y + 6);
      g.fillStyle = '#ffd23a'; g.fillText(pointLabel(S, i), 805, y + 6);
    }
    if (S.serveNo === 2) { g.fillStyle = '#ff8a3d'; g.font = '800 30px system-ui'; g.textAlign = 'center'; g.fillText('SECOND SERVE', w / 2, h - 20); }
  });
  $('score').innerHTML = [0, 1].map(i => `<span style="--c:${COLORS[i]}">${S.srv === i ? '● ' : ''}${esc(S.names[i])} <b>${S.games[i]}</b> <i>${pointLabel(S, i)}</i></span>`).join('');
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

let bannerT = 0;
function banner(t, sub = '') { $('bt').textContent = t; $('bs').textContent = sub; const b = $('banner'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); b.classList.remove('hidden'); bannerT = performance.now() + 2600; }
let flash = '', flashT = 0;
function status2(t, ms) { flash = t; flashT = performance.now() + ms; }
function statusText() {
  const vr = renderer.xr.isPresenting;
  if (!S) return ['', ''];
  if (performance.now() < flashT) return [flash, ''];
  if (S.phase === 'over') return [`${names[S.winner]} wins!`, mode === 'client' ? 'Waiting for the host…' : (vr ? 'Press A for a rematch' : 'Tap Rematch to play again')];
  if (S.phase === 'between') return [S.call || '', ''];
  if (S.phase === 'play' && ball.held) {
    const second = S.serveNo === 2 ? 'Second serve · ' : '';
    if (S.srv === me) return [second + 'Your serve', vr ? 'Pull a trigger to toss, then swing' : (touch ? 'Tap to toss, tap again to hit' : 'Space or click to toss, again to hit')];
    return [second + names[S.srv] + ' to serve', ''];
  }
  return ['', ''];
}
function drawStatus() {
  const [a, b] = statusText();
  status.mesh.visible = !!a;
  status.draw(a + '|' + b, (g, w, h) => {
    g.fillStyle = 'rgba(6,12,30,.78)'; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 50); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 ${b ? 84 : 100}px system-ui,sans-serif`; g.fillText(a, w / 2, b ? 120 : 160);
    if (b) { g.fillStyle = '#ffd23a'; g.font = '700 48px system-ui,sans-serif'; g.fillText(b, w / 2, 200); }
  });
  if (performance.now() > bannerT) $('banner').classList.add('hidden');
}

// ---------- your racket in VR ----------
const face0 = { c: new THREE.Vector3(), n: new THREE.Vector3(1, 0, 0), a: new THREE.Vector3(), b: new THREE.Vector3() };
const face1 = { c: new THREE.Vector3(), n: new THREE.Vector3(1, 0, 0), a: new THREE.Vector3(), b: new THREE.Vector3() };
const racketVel = new THREE.Vector3(), lastVel = new THREE.Vector3();
function readFace(f) {
  const o = myRacket.userData.face; o.getWorldPosition(f.c); o.getWorldQuaternion(tq);
  f.n.set(1, 0, 0).applyQuaternion(tq); f.a.set(0, 0, -1).applyQuaternion(tq); f.b.set(0, 1, 0).applyQuaternion(tq);
}
function updateRacket(dt) {
  face0.c.copy(face1.c); face0.n.copy(face1.n);
  readFace(face1);
  if (racketJump) { face0.c.copy(face1.c); face0.n.copy(face1.n); racketJump = false; racketVel.set(0, 0, 0); lastVel.set(0, 0, 0); return; }
  const v = tv.copy(face1.c).sub(face0.c).divideScalar(Math.max(dt, 1 / 144));
  racketVel.copy(v).multiplyScalar(0.65).addScaledVector(lastVel, 0.35); lastVel.copy(v);
}
const c0 = new THREE.Vector3(), c1 = new THREE.Vector3(), n0 = new THREE.Vector3(), n1 = new THREE.Vector3(), bA = new THREE.Vector3(), bB = new THREE.Vector3(), cp = new THREE.Vector3(), off = new THREE.Vector3();
function sweep(prevP, f0, f1) {
  c0.lerpVectors(face0.c, face1.c, f0); c1.lerpVectors(face0.c, face1.c, f1);
  n0.lerpVectors(face0.n, face1.n, f0).normalize(); n1.lerpVectors(face0.n, face1.n, f1).normalize();
  bA.fromArray(prevP); bB.fromArray(ball.p);
  const d0 = off.subVectors(bA, c0).dot(n0), d1 = off.subVectors(bB, c1).dot(n1);
  const cross = (d0 > 0) !== (d1 > 0);
  if (!cross && !(Math.abs(d1) < R && Math.abs(d1) < Math.abs(d0))) return false;
  const s = cross ? d0 / (d0 - d1) : 1;
  cp.lerpVectors(bA, bB, s); off.lerpVectors(c0, c1, s); off.subVectors(cp, off);
  const m = cfg.assist === 'easy' ? 0.07 : cfg.assist === 'normal' ? 0.045 : 0.025;
  const u = off.dot(face1.a) / (RACKET.semiL + m), w = off.dot(face1.b) / (RACKET.semiW + m);
  if (u * u + w * w > 1) return false;
  // bounce off a moving string bed
  const nOut = face1.n.clone().multiplyScalar(d0 > 0 || (d0 === 0 && d1 > 0) ? 1 : -1);
  const vb = new THREE.Vector3().fromArray(ball.v), vr = racketVel;
  const rel = vb.clone().sub(vr), vn = rel.dot(nOut);
  if (vn > 0.5) return false;
  const vt = rel.clone().addScaledVector(nOut, -vn);
  const E = BAD ? 0.62 : 0.45; // a 5 g shuttle leaves the strings much faster than the racket head
  const out = vr.clone().addScaledVector(nOut, -E * vn).addScaledVector(vt, BAD ? 0.3 : 0.55);
  if (out.length() > (BAD ? 95 : 52)) out.setLength(BAD ? 95 : 52);
  const spin = nOut.clone().cross(vt).multiplyScalar(BAD ? 0 : 0.35 / R); if (spin.length() > 380) spin.setLength(380);
  const p = cp.clone().addScaledVector(nOut, R + 0.005).toArray();
  let v = out.toArray(); const w3 = spin.toArray();
  v = assist(p, v, w3, ball.toss);
  if (doHit(me, p, v, w3)) {
    const h = racketHand(); h?.src.gamepad?.hapticActuators?.[0]?.pulse?.(Math.min(1, 0.4 + Math.hypot(...v) / 40), 45);
    return true;
  }
  return false;
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// steer a swing toward the court, as much as the assist setting allows
function assist(p, v, w, serve) {
  const k = { easy: 1, normal: 0.7, pro: 0 }[cfg.assist]; if (!k) return v;
  const o = 1 - me, f = face(me);
  const serveX = (S.srv === 0 ? 1 : -1) * S.side;
  const L = landing(p, v, w);
  const ok = L.crossed && L.clear > 0.03 && (serve ? inServiceBox(L.x, L.z, o, serveX) : inCourt(L.x, L.z, o));
  if (ok && cfg.assist !== 'easy') return v;
  const hs = Math.hypot(v[0], v[2]);
  let dx = v[0], dz = v[2];
  if (-dz * f < 0.35 * hs || hs < 1) { dx = 0; dz = -f; }
  let tx, tz;
  if (ok) { tx = L.x; tz = L.z; }
  else {
    const depth = BAD ? (serve ? (hs < 9 ? 2.4 : 5.9) : clamp(2.6 + hs * 0.12, 2.4, 6.2)) : serve ? COURT.service - 1 : clamp(6 + (hs - 10) * 0.3, 6, 10.6);
    tz = -f * depth; const t = (tz - p[2]) / dz; tx = p[0] + dx * t;
  }
  const inset = BAD ? 0.25 : 0.35, zLo = BAD ? (serve ? 2.2 : 2.1) : serve ? 2.5 : 4, zHi = BAD ? COURT.halfLen - 0.3 : serve ? COURT.service - 0.45 : COURT.halfLen - 0.5;
  if (serve) { tx = serveX > 0 ? clamp(tx, -COURT.halfW + inset, -inset) : clamp(tx, inset, COURT.halfW - inset); tz = -f * clamp(Math.abs(tz), zLo, zHi); }
  else { tx = clamp(tx, -COURT.halfW + 0.45, COURT.halfW - 0.45); tz = -f * clamp(Math.abs(tz), zLo, zHi); }
  // badminton keeps your intent: a downward swing stays a smash, an upward one a clear
  const va = BAD ? solveShot(p, tx, tz, clamp(hs, 5, 45), w, 0.15, clamp(v[1] + 3, 0, 14)) : solveShot(p, tx, tz, clamp(hs, serve ? 14 : 9, serve ? 46 : 34), w, 0.18);
  return v.map((c, i) => c + (va[i] - c) * k);
}

// ---------- VR input ----------
function vrInput(dt) {
  if (firstXR) { firstXR = false; recenter(); if (S) { const s = standSpot(me, S.srv === me, S.side); placeMe(s.x, s.z); } }
  let mx = 0, my = 0;
  for (const h of Object.values(hands)) {
    const gp = h.src.gamepad; if (!gp) continue;
    const ax = gp.axes[2] ?? 0, ay = gp.axes[3] ?? 0;
    if (Math.abs(ax) > Math.abs(mx)) mx = ax; if (Math.abs(ay) > Math.abs(my)) my = ay;
    const pressed = i => !!gp.buttons[i]?.pressed, was = i => !!h.prev[i];
    const down = i => pressed(i) && !was(i);
    if (down(0) || (h === offHand() && down(1))) tryToss();
    if (down(4)) { if (S?.phase === 'over' && mode !== 'client') rematch(); }
    if (down(5)) recenter();
    if (down(3) && voice?.stream) { voice.toggleMute(); micLabel(); }
    h.prev = gp.buttons.map(b => b.pressed);
  }
  if (Math.abs(mx) < 0.15) mx = 0; if (Math.abs(my) < 0.15) my = 0;
  if (mx || my) {
    camera.getWorldQuaternion(tq); const e = new THREE.Euler().setFromQuaternion(tq, 'YXZ');
    const sp = 4.2 * dt, s = Math.sin(e.y), c = Math.cos(e.y);
    // right = (cos, 0, -sin), forward = (-sin, 0, -cos); pushing the stick forward gives my < 0
    rig.position.x += (c * mx + s * my) * sp; rig.position.z += (-s * mx + c * my) * sp;
  }
  // keep you on your own half
  headWorld(tv); const f = face(me);
  const zMin = f > 0 ? 0.7 : -19, zMax = f > 0 ? 19 : -0.7;
  rig.position.x += clamp(tv.x, -10, 10) - tv.x; rig.position.z += clamp(tv.z, zMin, zMax) - tv.z;
}
function tryToss() {
  sfx.unlock();
  if (!S || S.phase !== 'play' || !ball.held || S.srv !== me) return;
  doToss(me, heldPos(me));
}

// ---------- flat screen (phone / computer) input ----------
let aimX = 0, aimY = 0, swingWin = 0, serveQueued = false;
function flatPress(e) {
  if (!inGame || e.target.closest('button,input,.card')) return;
  sfx.unlock();
  if (e.clientX !== undefined) { aimX = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1); aimY = clamp(1 - (e.clientY / innerHeight) * 2, -1, 1); }
  if (!S || S.phase !== 'play') { if (S?.phase === 'over' && mode !== 'client') rematch(); return; }
  if (ball.held && S.srv === me) { doToss(me, heldPos(me)); return; }
  if (ball.toss && S.srv === me) { serveQueued = true; return; }
  runner.swing(); swingWin = 0.34;
}
addEventListener('pointerdown', flatPress);
addEventListener('pointermove', e => { if (inGame && e.pointerType === 'mouse') { aimX = clamp((e.clientX / innerWidth) * 2 - 1, -1, 1); aimY = clamp(1 - (e.clientY / innerHeight) * 2, -1, 1); } });
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || !inGame) return;
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); flatPress({ target: document.body }); }
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') aimX = clamp(aimX - 0.25, -1, 1);
  if (e.code === 'ArrowRight' || e.code === 'KeyD') aimX = clamp(aimX + 0.25, -1, 1);
});
const sw = new THREE.Vector3();
// badminton on a flat screen: aim high for a clear, low for a drop, the middle to smash (or drive)
function shuttleShot(b, f) {
  const tx = aimX * f * (COURT.halfW - 0.4), high = b.p[1] > 1.9;
  if (aimY > 0.35) return solveShot(b.p, tx, -f * 6.0, 15, [0, 0, 0], 0.4, 14);
  if (aimY < -0.35) return solveShot(b.p, tx * 0.6, -f * 2.4, 6, [0, 0, 0], 0.15, 3);
  if (high) return solveShot(b.p, tx, -f * 4.4, 34, [0, 0, 0], 0.15, 0);
  return solveShot(b.p, tx, -f * 4.8, 15, [0, 0, 0], 0.3, 6);
}
function flatPlay(dt) {
  const f = face(me), b = ball;
  // run to the ball
  if (S?.phase === 'play' && b.live && !b.toss && b.lastHitter !== me && b.lastHitter >= 0) {
    if (runner.flight !== b.flight) { runner.flight = b.flight; runner.plan = planContact(b, me); }
    if (runner.plan) runner.goTo(runner.plan.x, runner.plan.z, runner.plan.y);
  } else if (S?.phase === 'play' && !b.held && !b.toss && b.lastHitter === me) runner.target.set(runner.pos.x * 0.5, 0, f * COURT.base);
  runner.speed = 5.6;
  runner.update(dt);
  // serve
  if (serveQueued && b.toss && S.srv === me && (BAD ? b.p[1] < 0.8 : b.v[1] < 0 && b.p[1] < 2.8)) {
    serveQueued = false; runner.swing();
    const serveX = (S.srv === 0 ? 1 : -1) * S.side;
    // the box is cross-court; screen right is your right (+x for player 0, -x for player 1)
    const lo = serveX > 0 ? -COURT.halfW + 0.3 : 0.3, hi = serveX > 0 ? -0.3 : COURT.halfW - 0.3;
    const tx = lo + (hi - lo) * (aimX * f + 1) / 2;
    // badminton: aim high on the screen for a long serve, low for a short one
    const v = BAD ? (aimY > 0.2 ? solveShot(b.p, tx, -f * 6.1, 12, [0, 0, 0], 0.5, 14) : solveShot(b.p, tx, -f * 2.4, 6, [0, 0, 0], 0.15, 3))
      : solveShot(b.p, tx, -f * (COURT.service - 0.7), S.serveNo === 1 ? 31 : 22, [0, 0, 0], 0.12);
    doHit(me, b.p.slice(), v, [0, 0, 0]);
  }
  if (swingWin > 0) {
    swingWin -= dt;
    if (canHit(me)) {
      runner.sweet(sw);
      if (Math.hypot(b.p[0] - sw.x, b.p[2] - sw.z) < 1.1 && Math.abs(b.p[1] - sw.y) < 0.95) {
        if (BAD) { if (doHit(me, b.p.slice(), shuttleShot(b, f), [0, 0, 0])) swingWin = 0; }
        else {
          const tx = aimX * f * (COURT.halfW - 0.7), tz = -f * clamp(8.8 + aimY * 2, 6, 11);
          const w = [-f * 110, 0, 0];
          const v = solveShot(b.p, tx, tz, 22 + Math.max(0, aimY) * 6, w, 0.2);
          if (doHit(me, b.p.slice(), v, w)) swingWin = 0;
        }
      }
    }
  }
  // chase camera behind you
  const cx = runner.pos.x * 0.75, cz = runner.pos.z + f * (BAD ? 4.3 : 5.4);
  camera.position.lerp(tv.set(cx, BAD ? 3.0 : 3.3, cz), 1 - Math.exp(-dt * 5));
  camera.lookAt(runner.pos.x * 0.35, BAD ? 1.0 : 0.4, -f * (BAD ? 3.5 : 7));
}

// where the ball sits when a server holds it
function heldPos(p) {
  if (p === me) {
    if (renderer.xr.isPresenting && offHand()) { glove.getWorldPosition(tv); return [tv.x, tv.y + 0.06, tv.z]; }
    return runner.op.toArray();
  }
  if (bot && bot.player === p) return bot.op.toArray();
  return opp.op.toArray();
}

// ---------- physics loop ----------
const prevP = [0, 0, 0];
function physics(dt, vr) {
  for (const p of [0, 1]) cool[p] = Math.max(0, cool[p] - dt);
  if (ball.held) { if (S) { const hp = heldPos(S.srv); ball.set(hp, [0, 0, 0]); ballView.set(hp, 0, dt); ballView.resetTrail(hp); } return; }
  const steps = Math.max(1, Math.ceil(dt * 240)), h = dt / steps;
  for (let i = 1; i <= steps; i++) {
    prevP[0] = ball.p[0]; prevP[1] = ball.p[1]; prevP[2] = ball.p[2];
    ball.step(h, onBallEvent);
    if (vr && racketHand() && canHit(me) && sweep(prevP, (i - 1) / steps, i / steps)) continue;
  }
  ballView.set(ball.p, Math.hypot(...ball.v), dt);
}

// ---------- networking ----------
function micLabel() {
  const b = $('mic'); b.classList.toggle('hidden', !multi());
  b.classList.toggle('live', !!voice?.stream && !voice.muted);
  b.textContent = !voice?.stream ? '🎙 Talk' : (voice.muted ? '🔇 Muted' : '🎙 Live') + (voice.count ? ' · ' + voice.count : '');
  $('mic2').textContent = b.textContent; $('mic2').classList.toggle('live', b.classList.contains('live'));
}
function shareVoice() {
  if (mode !== 'host' || !room) return;
  const ids = []; if (guest?.voice) ids.push(guest.conn.peer); if (voice?.stream) ids.push(room.peer.id);
  voice?.sync(ids); if (guest?.conn.open) guest.conn.send({ t: 'peers', ids });
}
async function toggleMic() {
  sfx.unlock();
  if (!room || voiceBusy) return;
  if (voice?.stream) { voice.toggleMute(); micLabel(); return; }
  voiceBusy = true; const v = voice;
  try {
    if (await v.start() && v === voice) { sfx.duck(true); if (mode === 'host') shareVoice(); else { room.send({ t: 'voice' }); v.sync(peerIds); } }
  } catch { lobbyMsg('Microphone blocked. Allow it in your browser settings.'); }
  voiceBusy = false; micLabel();
}
$('mic').onclick = toggleMic; $('mic2').onclick = toggleMic;
const lobbyMsg = t => { $('lobbyMsg').textContent = t; };

function lobbyList() {
  const list = [names[0] + ' (host)', mode === 'host' ? (guest ? guest.name : null) : names[1]];
  $('players').innerHTML = list.map((n, i) => `<li style="--c:${COLORS[i]}">${n ? esc(n) : '<span class="dim">Waiting for a friend…</span>'}</li>`).join('');
  $('start').classList.toggle('hidden', mode !== 'host');
  $('start').disabled = !guest; $('fmtRow').classList.toggle('hidden', mode !== 'host');
}
function gameMsg(d) {
  if (!S) return;
  if (d.t === 'pose') {
    opp.left = !!d.l; const t = opp.t; t.hp.fromArray(d.h, 0); t.hq.fromArray(d.h, 3); t.rp.fromArray(d.r, 0); t.rq.fromArray(d.r, 3); t.op.fromArray(d.o);
    if (!opp.seen) { opp.hp.copy(t.hp); opp.hq.copy(t.hq); opp.rp.copy(t.rp); opp.rq.copy(t.rq); opp.op.copy(t.op); opp.seen = true; }
  } else if (d.t === 'toss' && d.n === S.n) { ball.held = true; doToss(1 - me, d.p, d.v); }
  else if (d.t === 'retoss' && d.n === S.n) { Object.assign(ball, { held: true, live: false, toss: false }); }
  else if (d.t === 'hit' && d.n === S.n) {
    if (d.s) ball.toss = true;
    doHit(d.by, d.p, d.v, d.w, false); if (d.s) ball.serveX = d.sx;
    // catch up for the time the message spent travelling
    const lag = Math.min(0.2, rtt / 2), steps = Math.round(lag * 240);
    for (let i = 0; i < steps; i++) ball.step(1 / 240, onBallEvent);
    ballView.resetTrail(ball.p);
  } else if (d.t === 'ping') send({ t: 'pong', c: d.c });
  else if (d.t === 'pong') rtt = rtt * 0.7 + 0.3 * (performance.now() - d.c) / 1000;
}

async function createRoom() {
  sfx.unlock(); store.set('tn-name', myName()); err('Creating room…');
  try {
    const r = await hostRoom({
      onData(conn, d) {
        if (d.t === 'hello') {
          if (guest && guest.conn !== conn) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); return; }
          guest = { conn, name: cleanName(d.name), voice: false }; names[1] = guest.name;
          lobbyList(); lobbyMsg(guest.name + ' joined. Press Start when you are ready.'); sfx.beep();
          conn.send({ t: 'lobby', names, playing: inGame, sport: SPORT }); shareVoice();
          if (inGame && S) { conn.send({ t: 'start' }); publish(S.phase === 'over' ? 'over' : 'between', 'Welcome ' + guest.name, 2); }
          return;
        }
        if (!guest || guest.conn !== conn) return;
        if (d.t === 'voice') { guest.voice = true; shareVoice(); }
        else if (d.t === 'ev') resolve(d.o, d.n);
        else gameMsg(d);
      },
      onLeave(conn) {
        if (guest?.conn !== conn) return;
        guest = null; names[1] = 'Player 2'; shareVoice(); lobbyList(); opp.seen = false;
        if (inGame) { stopGame(); show('lobby'); }
        lobbyMsg('Your friend left the room.');
      },
      onError() {},
    });
    room = r; mode = 'host'; me = 0; names = [myName(), 'Player 2'];
    voice = new Voice(r.peer, micLabel); err('');
    $('code').textContent = r.code; show('lobby'); lobbyList(); lobbyMsg('Share the code or invite link with a friend.'); micLabel();
  } catch (e) { err(e.message); }
}
async function joinCode() {
  sfx.unlock(); store.set('tn-name', myName());
  const code = $('joinCode').value.trim().toUpperCase(); if (code.length !== 4) return err('Enter the 4-letter room code.');
  err('Joining…');
  try {
    const r = await joinRoom(code, code === q?.toUpperCase() ? keyFromLink() : '', {
      onData(d) {
        // the host plays the other sport: reload into it and join again
        if (d.t === 'lobby' && d.sport && d.sport !== SPORT) { location.replace(location.pathname + '?sport=' + d.sport + '&room=' + code + '&go=1' + location.hash); return; }
        if (d.t === 'lobby') { names = d.names; lobbyList(); lobbyMsg(d.playing ? 'Match in progress, joining…' : 'Waiting for the host to start…'); }
        else if (d.t === 'peers') { peerIds = d.ids; voice?.sync(d.ids); }
        else if (d.t === 'full') { err('That room already has two players.'); leave(); }
        else if (d.t === 'start') startGame();
        else if (d.t === 'state') { if (!inGame) startGame(); applyState(d.s); }
        else if (d.t === 'tolobby') { stopGame(); show('lobby'); }
        else gameMsg(d);
      },
      onClose() { if (mode === 'client') { leave(); err('The host closed the room.'); } },
    });
    room = r; mode = 'client'; me = 1; voice = new Voice(r.peer, micLabel);
    r.send({ t: 'hello', name: myName() });
    $('code').textContent = code; err(''); show('lobby'); lobbyList(); micLabel();
    if (r.relay) lobbyMsg('Connected through the backup relay.');
  } catch (e) { err(e.message); }
}
function startSolo() {
  sfx.unlock(); store.set('tn-name', myName());
  mode = 'solo'; me = 0; bot = new Bot(1, cfg.level);
  names = [myName(), 'Bot · ' + cfg.level[0].toUpperCase() + cfg.level.slice(1)];
  startGame(); newMatch('Practice match');
}
function startGame() {
  inGame = true; show('hud'); opp.seen = !!bot; micLabel();
  avatars[1 - me].group.visible = true;
  avatars.forEach((a, i) => a.setName(names[i]));
  runner.player = me; runner.face = face(me); runner.place(0, face(me) * COURT.base);
  camera.position.set(0, 3.3, face(me) * (BAD ? 11 : 18)); camera.lookAt(0, 0.4, -face(me) * (BAD ? 3.5 : 7));
  $('help').textContent = BAD ? (touch ? 'Tap to swing as the shuttle arrives. Tap high on the screen to clear, low to drop, the middle to smash.' : 'Move the mouse to aim: high clears, low drops, middle smashes. Space or click to swing.')
    : touch ? 'Tap left or right to aim, then tap to swing as the ball arrives.' : 'Move the mouse to aim. Space or click to swing as the ball arrives.';
}
function stopGame() {
  inGame = false; S = null; match = null; bot = null; ballView.show(true);
  avatars.forEach(a => { a.group.visible = false; });
}
function leave() {
  stopGame(); voice?.stop(); voice = null; room?.close(); room = null; guest = null; mode = 'menu'; sfx.duck(false);
  renderer.xr.getSession()?.end(); show('menu'); micLabel();
}
function rematch() { if (mode === 'host' || mode === 'solo') newMatch('New match'); }

$('create').onclick = createRoom; $('join').onclick = joinCode; $('solo').onclick = startSolo;
$('start').onclick = () => { if (!guest) return; send({ t: 'start' }); startGame(); newMatch('Play!'); };
$('back').onclick = leave; $('quit').onclick = leave; $('again').onclick = rematch;
$('share').onclick = async () => {
  const url = location.origin + location.pathname + '?sport=' + SPORT + '&room=' + $('code').textContent + '#k=' + room.key;
  try { if (navigator.share && touch) await navigator.share({ title: 'Grand Slam VR', text: `Play ${SPORT} with me`, url }); else { await navigator.clipboard.writeText(url); lobbyMsg('Invite link copied.'); } }
  catch { lobbyMsg(url); }
};
const q = new URLSearchParams(location.search).get('room'); if (q) $('joinCode').value = q.toUpperCase().slice(0, 4);
if (q && new URLSearchParams(location.search).get('go')) setTimeout(joinCode, 300);
// the sport switch reloads the page into the other game
for (const b of $('sport').children) {
  b.classList.toggle('on', b.dataset.v === SPORT);
  b.onclick = () => { if (b.dataset.v === SPORT) return; const u = new URLSearchParams(location.search); u.set('sport', b.dataset.v); u.delete('go'); location.search = u.toString(); };
}
for (const b of $('format').children) b.textContent = FORMATS[b.dataset.v].btn;
if (BAD) {
  document.title = 'Grand Slam VR · Badminton with friends';
  $('tag').textContent = 'Real badminton on Meta Quest 3. Swing for real, play your friends, talk while you play.';
  $('howto').textContent = 'On Quest 3: open this page in the Quest browser, create or join a room, then tap Enter VR. Swing your real arm to hit · thumbstick to move · trigger drops the shuttle for your serve (hit it underarm) · B/Y to recenter · stick click to mute.';
}
setInterval(() => { if (multi() && inGame) send({ t: 'ping', c: performance.now() }); }, 2000);

// ---------- frame ----------
const clock = new THREE.Clock();
let poseT = 0;
const hq2 = new THREE.Quaternion(), rp2 = new THREE.Vector3(), rq2 = new THREE.Quaternion(), op2 = new THREE.Vector3(), hp2 = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  const vr = renderer.xr.isPresenting;
  if (inGame && S) {
    if (vr) { vrInput(dt); rig.updateMatrixWorld(true); updateRacket(dt); }
    else flatPlay(dt);
    hostTick();
    if (bot) {
      bot.think(dt, { ball, flight: ball.flight, phase: S.phase, server: S.srv, holding: ball.held, serveX: (S.srv === 0 ? 1 : -1) * S.side, serveNo: S.serveNo,
        toss: (p, pos) => doToss(p, pos), hit: (p, pos, v, w) => doHit(p, pos, v, w), opp: vr ? headWorld(new THREE.Vector3()) : runner.pos });
      const sp = bot.update(dt);
      avatars[bot.player].pose(bot.hp, bot.hq, bot.rp, bot.rq, bot.op, dt, sp);
    } else if (opp.seen) {
      const k = 1 - Math.exp(-dt * 18), t = opp.t;
      const before = opp.hp.clone();
      opp.hp.lerp(t.hp, k); opp.hq.slerp(t.hq, k); opp.rp.lerp(t.rp, k); opp.rq.slerp(t.rq, k); opp.op.lerp(t.op, k);
      opp.speed = opp.speed * 0.9 + 0.1 * before.distanceTo(opp.hp) / dt;
      avatars[1 - me].pose(opp.hp, opp.hq, opp.rp, opp.rq, opp.op, dt, opp.speed, { left: opp.left });
    }
    avatars[1 - me].group.visible = !!bot || opp.seen;
    // you: a full body on a flat screen, just racket and glove in VR
    avatars[me].group.visible = !vr;
    if (!vr) avatars[me].pose(runner.hp, runner.hq, runner.rp, runner.rq, runner.op, dt, runner.vel.length());
    physics(dt, vr);
    // send your pose
    poseT += dt;
    if (multi() && poseT > (room?.relay ? 1 / 12 : 1 / 30)) {
      poseT = 0;
      if (vr) { camera.getWorldPosition(hp2); camera.getWorldQuaternion(hq2); myRacket.getWorldPosition(rp2); myRacket.getWorldQuaternion(rq2); glove.getWorldPosition(op2); }
      else { hp2.copy(runner.hp); hq2.copy(runner.hq); rp2.copy(runner.rp); rq2.copy(runner.rq); op2.copy(runner.op); }
      const r3 = a => Math.round(a * 1000) / 1000;
      send({ t: 'pose', l: cfg.hand === 'left' ? 1 : 0, h: [...hp2.toArray(), ...hq2.toArray()].map(r3), r: [...rp2.toArray(), ...rq2.toArray()].map(r3), o: op2.toArray().map(r3) });
    }
    drawStatus();
  } else if (!vr) {
    // menu backdrop: slow orbit
    const t = performance.now() / 1000 * 0.06;
    camera.position.set(Math.sin(t) * 19, 6.5, Math.cos(t) * 19); camera.lookAt(0, 1.5, 0);
    status.mesh.visible = false;
  }
  arena.update(dt, performance.now() / 1000);
  renderer.render(scene, camera);
});
show('menu');
window.__tennis = { ball, get S() { return S; }, runner, get bot() { return bot; }, doHit, doToss, canHit }; // for testing
