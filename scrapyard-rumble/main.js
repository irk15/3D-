// Scrapyard Rumble - boot, game loop, quality ladder
import { createSim, DT, KILL_LIMIT } from './sim.js';
import { Gfx } from './gfx.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { AudioFx } from './audio.js';

const qs = new URLSearchParams(location.search);
const coarse = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
if (coarse) document.body.classList.add('coarse');
const PRESETS = {
  high: { aa: true, pr: Math.min(devicePixelRatio || 1, 2), shadows: true, shadowSize: 2048, particles: 1100 },
  med: { aa: !coarse, pr: Math.min(devicePixelRatio || 1, 1.5), shadows: true, shadowSize: 1024, particles: 700 },
  low: { aa: false, pr: Math.min(devicePixelRatio || 1, 1), shadows: false, shadowSize: 512, particles: 400 },
};
let qname = qs.get('q') || localStorage.getItem('sr-q') || 'auto'; try { localStorage.getItem('x'); } catch (e) { /* storage blocked */ }
const base = qname === 'auto' ? (coarse ? 'med' : 'high') : qname; const q = { ...PRESETS[base], keepBuffer: qs.has('keep') };
$('qsel').value = qname;
function $(id) { return document.getElementById(id); }

const sim = await createSim({ player: false });
const canvas = $('c'), gfx = new Gfx(canvas, sim, q), hud = new Hud(sim, gfx), input = new Input(), audio = new AudioFx();
const ME = 0; let playing = false, last = performance.now(), acc = 0;
try { const gl = gfx.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gfx.gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown'; } catch (e) { gfx.gpu = 'unknown'; }
$('gpuName').textContent = (gfx.gpu || '').slice(0, 38);
addEventListener('resize', () => gfx.resize());

function startGame() {
  if (playing) return; playing = true; input.enabled = true; const car = sim.cars[ME]; car.isPlayer = true; car.brain = null; car.input.throttle = 0; car.input.fire = false;
  sim.restart(); $('menu').style.display = 'none'; document.body.classList.add('playing'); audio.start(); gfx.camInit = false; hud.msg('FIRST TO ' + KILL_LIMIT + ' WRECKS', '', 2200);
  if (coarse && document.documentElement.requestFullscreen && !qs.has('nofs')) document.documentElement.requestFullscreen().catch(() => {});
}
$('playBtn').addEventListener('click', startGame);
addEventListener('keydown', (e) => { if (!playing && (e.code === 'Enter' || e.code === 'Space') && $('menu').style.display !== 'none') { e.preventDefault(); startGame(); } });
$('qsel').addEventListener('change', (e) => { try { localStorage.setItem('sr-q', e.target.value); } catch (er) { /* ignore */ } location.search = '?q=' + e.target.value; });
input.onMute = () => audio.toggleMute();

// ---------- perf overlay + report (F8) ----------
const perfEl = $('perf'); let perfOn = false; const ft = []; let slowN = 0, worst = 0;
input.onF8 = () => { perfOn = !perfOn; perfEl.classList.toggle('show', perfOn); if (perfOn) { const rep = report(); perfEl.dataset.rep = JSON.stringify(rep); try { navigator.clipboard.writeText(JSON.stringify(rep, null, 1)); } catch (e) { /* ignore */ } } };
function report() { const s = [...ft].sort((a, b) => a - b); return { gpu: gfx.gpu, ua: navigator.userAgent, quality: base, pr: gfx.renderer.getPixelRatio(), w: gfx.w, h: gfx.h, medianMs: +(s[s.length >> 1] || 0).toFixed(1), p95Ms: +(s[Math.floor(s.length * 0.95)] || 0).toFixed(1), worstMs: +worst.toFixed(1), shadows: gfx.renderer.shadowMap.enabled, calls: gfx.renderer.info.render.calls, tris: gfx.renderer.info.render.triangles }; }
function perfText() { const r = report(); return `FPS ${(1000 / (r.medianMs || 16)).toFixed(0)}  median ${r.medianMs}ms  p95 ${r.p95Ms}ms\nres ${gfx.w}x${gfx.h} @${r.pr.toFixed(2)}  shadows ${r.shadows ? 'on' : 'off'}\ncalls ${r.calls}  tris ${(r.tris / 1000).toFixed(0)}k\n${(gfx.gpu || '').slice(0, 46)}\n(report copied to clipboard)`; }

// ---------- quality ladder: dynamic resolution, then shadows ----------
let adaptT = 3, adaptOn = qname === 'auto' && !qs.has('noadapt'), frames = 0;
function adapt(dt) {
  if (!adaptOn || !playing) return; adaptT -= dt; if (adaptT > 0 || ft.length < 40) return; const s = ft.slice(-40).sort((a, b) => a - b), med = s[20];
  const pr = gfx.renderer.getPixelRatio();
  if (med > 24) { adaptT = 1.5; if (pr > 0.6) gfx.setPixelRatio(Math.max(0.6, pr - 0.15)); else if (gfx.renderer.shadowMap.enabled) gfx.setShadows(false); }
  else if (med < 11.5 && pr < q.pr - 0.01) { adaptT = 2.5; gfx.setPixelRatio(Math.min(q.pr, pr + 0.1)); }
}

// ---------- main loop ----------
function frame(now) {
  requestAnimationFrame(frame); let dt = (now - last) / 1000; last = now; if (dt > 0.25) dt = 0.25; if (dt <= 0) return; frames++;
  if (frames > 30) { const ms = dt * 1000; ft.push(ms); if (ft.length > 240) ft.shift(); worst = Math.max(worst * 0.995, ms); }
  const car = sim.cars[ME];
  if (playing) { const s = input.read(), ci = car.input; ci.steer = s.steer; ci.throttle = s.throttle; ci.fire = s.fire && car.alive; ci.boost = s.boost; ci.flip = s.flip; }
  acc += dt; let n = 0; while (acc >= DT && n < 5) { sim.step(); acc -= DT; n++; } if (n === 5) acc = 0;
  const cp = gfx.camera.position, ev = sim.drain();
  for (const e of ev) { gfx.handle(e, ME); if (playing) { audio.event(e, cp, ME); hud.event(e, ME); } }
  gfx.update(dt, acc / DT, ME, null);
  if (playing) { hud.update(dt, ME); audio.engine(car, car.alive); if (perfOn && frames % 20 === 0) perfEl.textContent = perfText(); }
  gfx.render(); adapt(dt);
}
$('loading').style.display = 'none'; $('menu').style.display = 'grid';
if (qs.has('autostart')) startGame();
window.__game = { sim, gfx, hud, start: startGame, step: (n = 1, dt = DT) => { for (let i = 0; i < n; i++) { sim.step(); } for (const e of sim.drain()) gfx.handle(e, ME); gfx.update(dt, 1, ME, null); if (playing) hud.update(dt, ME); gfx.render(); }, report };
if (qs.has('manual')) { /* test harness drives frames */ } else requestAnimationFrame(frame);
