import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { City, makeMaterials, makeSea, makeSky, U } from './world.js';
import { Ground, Vehicle, SPEC } from './physics.js';
import { Traffic } from './traffic.js';
import { Sound } from './audio.js';

const $ = s => document.querySelector(s), V3 = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
const touch = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('touch'); if (touch) document.body.classList.add('touch');
const Q = touch ? { dpr: Math.min(devicePixelRatio, 1.6), shadow: 1536, shadowR: 65, lod: .58, aniso: 4, traffic: 26, peds: 60, far: .8, msaa: 2 } : { dpr: Math.min(devicePixelRatio, 1.75), shadow: 3072, shadowR: 110, lod: 1, aniso: 8, traffic: 46, peds: 130, far: 1, msaa: 4 };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('vela-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('vela-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const say = t => { $('#msg').textContent = t; };

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { say('This browser could not start 3D graphics. Try another browser or turn on hardware acceleration.'); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .12, 7000);
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: Q.msaa }), comp = new EffectComposer(renderer, rt), bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .2, .5, .95);
comp.addPass(new RenderPass(scene, cam)); comp.addPass(bloom); comp.addPass(new OutputPass());
let dpr = Q.dpr; const size = () => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); comp.setPixelRatio(dpr); comp.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }; addEventListener('resize', size);

// ---------- loading, with real progress
const FILES = { stat: ['data/static.json', 3.6], lib: ['data/lib.json', 4.3], car: ['data/car.json', 2.4], bike: ['data/bike.json', 1.6], city: ['data/city.json', .7] }, got = {}; const total = Object.values(FILES).reduce((a, f) => a + f[1], 0) * 1e6;
const prog = () => { $('#bar i').style.width = Math.min(96, 100 * Object.values(got).reduce((a, b) => a + b, 0) / total) + '%'; };
const load = async k => { const r = await fetch(FILES[k][0]); if (!r.ok) throw Error(FILES[k][0]); if (!r.body) return r.arrayBuffer(); const rd = r.body.getReader(), P = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; P.push(value); got[k] = n += value.length; prog(); } const o = new Uint8Array(n); let i = 0; for (const p of P) { o.set(p, i); i += p.length; } return o.buffer; };
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
let raw; try { raw = Object.fromEntries(await Promise.all(Object.keys(FILES).map(async k => [k, await load(k)]))); } catch (e) { say('The city could not be loaded. Check your connection and reload the page.'); throw e; }
say('Building the streets'); await new Promise(r => setTimeout(r, 30));
const D = JSON.parse(new TextDecoder().decode(raw.city)), G = new Ground(D); // the Blender exports travel as base64 text, so they also load for people the page is shared with
const unpack = b => { const t = atob(JSON.parse(new TextDecoder().decode(b))[0].glb), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; }, parse = b => gl.parseAsync(unpack(b), ''), [stat, lib, carG, bikeG] = await Promise.all([parse(raw.stat), parse(raw.lib), parse(raw.car), parse(raw.bike)]);
const mgr = new THREE.LoadingManager(), ready = new Promise(r => { mgr.onLoad = r; }), tl = new THREE.TextureLoader(mgr);
const M = makeMaterials(tl, Q), sky = makeSky(scene, tl, renderer); makeSea(scene); await ready;
sky.sun.shadow.mapSize.set(Q.shadow, Q.shadow); const sc = sky.sun.shadow.camera; sc.left = sc.bottom = -Q.shadowR; sc.right = sc.top = Q.shadowR; sc.near = 60; sc.far = 800; sky.sun.shadow.bias = -.00035; sky.sun.shadow.normalBias = .05;
const city = new City(scene, M, lib.scene, stat.scene, D, Q), traffic = new Traffic(scene, city, D, Q.traffic, Q.peds), sound = new Sound();

// ---------- the two vehicles
const PIV = {
  car: { wFL: [.822, .35, 1.325], wFR: [-.822, .35, 1.325], wRL: [.8025, .35, -1.325], wRR: [-.8025, .35, -1.325], kL: [.69, .35, 1.325], kR: [-.69, .35, 1.325], sw: [.35, .64, .19], dL: [.915, .5, .64], dR: [-.915, .5, .64], lid: [0, .76, .8], cover: [0, 1.12, -.462] },
  bike: { fw: [0, .3, .75], rw: [0, .316, -.75], st: [0, .2852, .7183] }
};
const PAINT = { car: [['Rosso', null], ['Nero', 0x0b0c0f], ['Giallo', 0xf2b705], ['Blu', 0x0c3f9e], ['Bianco', 0xe9ebee], ['Verde', 0x0e4a33]], bike: [['Racing green', null], ['Black', 0x101113], ['Red', 0xa50f14], ['Silver', 0xaeb4ba], ['Blue', 0x14498f], ['Orange', 0xd9540f]] };
function build(gltf, kind) {
  const P = PIV[kind], root = new THREE.Group(), tilt = new THREE.Group(), g = { body: new THREE.Group() }; root.add(tilt); tilt.add(g.body); root.rotation.order = 'YXZ'; tilt.rotation.order = 'YXZ';
  const mat = {
    paint: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .32, metalness: .35, clearcoat: 1, clearcoatRoughness: .04, envMapIntensity: 1.25 }), panel: null,
    metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .88 }), carbon: new THREE.MeshPhysicalMaterial({ vertexColors: true, color: 0x777777, roughness: .45, metalness: .3, clearcoat: .6, clearcoatRoughness: .2 }),
    rubber: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x8a8a8a, roughness: .88 }), leather: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), plastic: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: kind === 'car' ? 0x1a2226 : 0xdde6ea, roughness: .03, metalness: 0, transparent: true, opacity: kind === 'car' ? .42 : .5, envMapIntensity: 1.6, depthWrite: false }), visor: new THREE.MeshStandardMaterial({ color: 0x07090c, roughness: .08, metalness: .4 }),
    lens: new THREE.MeshStandardMaterial({ color: 0xe8f0f4, emissive: 0xfff2da, emissiveIntensity: .25, roughness: .1 }), tail: new THREE.MeshStandardMaterial({ color: 0xb01010, emissive: 0xff1408, emissiveIntensity: .25, roughness: .3 })
  };
  mat.panel = mat.paint.clone(); for (const k of ['panel', 'carbon', 'leather', 'metal', 'plastic']) mat[k].side = THREE.DoubleSide, mat[k].shadowSide = THREE.FrontSide;
  for (const k in P) { const q = g[k] = new THREE.Group(); q.position.set(...P[k]); g.body.add(q); }
  gltf.scene.updateMatrixWorld(true); const list = []; gltf.scene.traverse(o => { if (o.isMesh) list.push(o); });
  for (const o of list) {
    let n = o; while (n && !/__/.test(n.name)) n = n.parent; const k = n.name.split('__')[0], cls = o.material.name, rider = k === 'rider'; let m = mat[cls] || mat.plastic; if (cls === 'paint' && /^(body|st|dL|dR|lid|cover)$/.test(k)) m = mat.panel;
    if (rider) { g.rider ||= new THREE.Group(); if (!g.rider.parent) g.body.add(g.rider); }
    const mesh = new THREE.Mesh(o.geometry, m); mesh.applyMatrix4(o.matrixWorld); mesh.castShadow = cls !== 'glass'; mesh.receiveShadow = true; if (cls === 'glass') mesh.renderOrder = 3; (rider ? g.rider : g[k] || g.body).add(mesh);
  }
  const beam = new THREE.SpotLight(0xfff0d6, 0, 75, .52, .75, 1.4), tg = new THREE.Object3D(); beam.position.set(0, kind === 'car' ? .7 : .95, kind === 'car' ? 2.3 : .95); tg.position.set(0, kind === 'car' ? -.5 : .1, 22); beam.target = tg; g.body.add(beam, tg);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(kind === 'car' ? 2.7 : .9, kind === 'car' ? 5.2 : 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radial('0,0,0', .8), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); blob.position.y = .03; root.add(blob);
  if (kind === 'car') { const fw = new THREE.Mesh(new THREE.BoxGeometry(1.5, .65, .03), new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: .9 })); fw.position.set(0, .468, .74); g.body.add(fw); }   // bulkhead ahead of the dashboard
  scene.add(root); return { kind, root, tilt, g, mat, beam, spin: 0, open: 0, paint(c) { mat.panel.vertexColors = c == null; mat.panel.color.set(c ?? 0xffffff); mat.panel.needsUpdate = true; } };
}
function radial(rgb, a) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(.45, `rgba(${rgb},${a * .45})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const RIG = { car: build(carG, 'car'), bike: build(bikeG, 'bike') }, PHY = { car: new Vehicle(G, 'car'), bike: new Vehicle(G, 'bike') };
const paintIx = store.get('paint', { car: 0, bike: 0 }); for (const k in RIG) RIG[k].paint(PAINT[k][paintIx[k]]?.[1]);

// ---------- street lights, ferris wheel, loose objects, smoke and skid marks
const lampG = new THREE.Group(); scene.add(lampG);
{
  const L = [...D.place.lamp.map(p => [p, 2.7, 8.2, 21]), ...D.place.lampp.map(p => [p, 0, 3.8, 9])], m = new THREE.Matrix4(), pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: radial('255,190,112', .26), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, fog: false }), L.length), glow = new Float32Array(L.length * 3);
  L.forEach(([p, off, h, s], i) => { const x = p[0] + Math.sin(p[3]) * off, y = p[1] - Math.cos(p[3]) * off, hill = y > 395 || p[2] > .6; m.makeScale(hill ? 0 : s, 1, hill ? 0 : s).setPosition(x, Math.max(.17, p[2] + .03), -y); pool.setMatrixAt(i, m); glow.set([x, p[2] + h, -y], i * 3); });
  pool.frustumCulled = false; lampG.add(pool); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(glow, 3)); const pt = new THREE.Points(pg, new THREE.PointsMaterial({ map: radial('255,210,140', 1), size: 3.4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); pt.frustumCulled = false; lampG.add(pt);
}
const wheel = new THREE.Group(); wheel.position.set(D.wheel[0], D.wheel[2], -D.wheel[1]); scene.add(wheel); for (const [g, m] of city.get('wheel', 0)) { const o = new THREE.Mesh(g, m); o.castShadow = true; wheel.add(o); }
const cabins = city.get('cabin', 0).map(([g, m]) => { const o = new THREE.InstancedMesh(g, M.flat, 24); o.frustumCulled = false; o.castShadow = true; scene.add(o); return o; });
const loose = []; const KNOCK = ['cone', 'bin', 'cafe', 'plant'];
function knock(v) { if (v.speed < 1.5) return; for (const n of KNOCK) { const T = city.types[n]; if (!T) continue; for (let i = 0; i < T.cnt; i++) { if (T.hide[i]) continue; const dx = T.pos[i * 3] - v.x, dy = -T.pos[i * 3 + 2] - v.y; if (dx * dx + dy * dy > (v.kind === 'car' ? 3.4 : 1.1) || Math.abs(T.pos[i * 3 + 1] - v.z) > 1.5) continue; T.hide[i] = 1; const g = new THREE.Group(); for (const [ge, m] of city.get(n, 0)) { const o = new THREE.Mesh(ge, m); o.castShadow = true; g.add(o); } g.position.set(T.pos[i * 3], T.pos[i * 3 + 1] + .1, T.pos[i * 3 + 2]); scene.add(g); const s = v.vx; loose.push({ g, t: 0, v: new V3(-Math.sin(v.yaw) * s * .8 + dx * 2, 2 + Math.abs(s) * .18, -Math.cos(v.yaw) * s * .8 - dy * 2), w: new V3(Math.random() * 9 - 4, Math.random() * 6 - 3, Math.random() * 9 - 4), T, i }); v.vx *= n === 'cone' ? .995 : .96; sound.thud(Math.min(6, v.speed * .4)); } } }
const NS = 90, smoke = { i: 0, p: new Float32Array(NS * 3), a: new Float32Array(NS), s: new Float32Array(NS), v: new Float32Array(NS * 3) }; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(smoke.p, 3)); sg.setAttribute('a', new THREE.BufferAttribute(smoke.a, 1)); sg.setAttribute('s', new THREE.BufferAttribute(smoke.s, 1));
const smokeM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: radial('255,255,255', .5) }, c: { value: new THREE.Color(.8, .8, .8) }, h: { value: 800 } }, vertexShader: 'attribute float a,s;varying float A;uniform float h;void main(){A=a;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=s*h/-p.z;p.z+=s*.55;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform sampler2D m;uniform vec3 c;varying float A;void main(){gl_FragColor=vec4(c,texture2D(m,gl_PointCoord).a*A);}' }), smokeP = new THREE.Points(sg, smokeM); smokeP.frustumCulled = false; scene.add(smokeP);
const puff = (x, y, z, a) => { const i = smoke.i++ % NS; smoke.p.set([x, y, z], i * 3); smoke.a[i] = a; smoke.s[i] = .5; smoke.v.set([(Math.random() - .5) * 1.2, .7 + Math.random() * .6, (Math.random() - .5) * 1.2], i * 3); };
const NK = 900, sk = { i: 0, p: new Float32Array(NK * 18), a: new Float32Array(NK * 6), last: {} }, skG = new THREE.BufferGeometry(); skG.setAttribute('position', new THREE.BufferAttribute(sk.p, 3)); const skM = new THREE.Mesh(skG, new THREE.MeshBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); skM.frustumCulled = false; scene.add(skM);
function skid(id, x, y, z, rx, ry, on, w) { const l = sk.last[id]; if (!on) { sk.last[id] = null; return; } const A = [x - rx * w, z + .03, -(y - ry * w)], B = [x + rx * w, z + .03, -(y + ry * w)]; if (l) { if (Math.hypot(l.x - x, l.y - y) < .25) return; sk.p.set([...l.A, ...l.B, ...A, ...B, ...A, ...l.B], (sk.i++ % NK) * 18); skG.attributes.position.needsUpdate = true; } sk.last[id] = { A, B, x, y }; }

// ---------- state, menu and controls
let kind = store.get('kind', 'car'), mode = 'menu', view = 0, time = 'day', orbit = { a: .75, b: .16, drag: 0 }, shake = 0, doors = 0; const keys = {}, tc = { steer: 0, gas: 0, brake: 0, hand: 0 }, SHOW = { car: [-7, -435.5, 2.35], bike: [-12.5, -436, 2.5] };
const LM = [['Pier Wheel', 60, -622], ['City Hall', 300, -185], ['The Spire', 240, 32], ['Harbour Bridge', 658, 15], ['Container Port', 880, -3 + 15], ['Lighthouse', 972, 300], ['Lookout Observatory', 55, 812], ['Old Church', 120, 190], ['Lake Park', -180, 35], ['Plaza Hall', 0, -318]], found = new Set(store.get('found', []));
const TIMES = [['day', 'Day'], ['sunset', 'Sunset'], ['night', 'Night']], lab = t => TIMES.find(q => q[0] === t)[1];
function setTime(t) { time = t; sky.set(t); const n = U.night.value; lampG.visible = n > .3; lampG.children[0].material.opacity = n; M.sign.emissiveIntensity = .1 + n * 1.25; bloom.strength = .12 + n * .42; bloom.threshold = n > .9 ? .8 : 1; for (const k in RIG) { RIG[k].mat.lens.emissiveIntensity = .25 + n * 3; } $('#time').textContent = lab(TIMES[(TIMES.findIndex(q => q[0] === t) + 1) % 3][0]); smokeM.uniforms.c.value.setScalar(n > .9 ? .22 : .78); menu(); }
function menu() {
  $('#kinds').innerHTML = ['car', 'bike'].map(k => `<button data-k="${k}" aria-pressed="${k === kind}"><b>${SPEC[k].name}</b><small>${k === 'car' ? 'Twin-turbo V8, 330 km/h' : 'Flat twin, 235 km/h'}</small></button>`).join('');
  $('#paints').innerHTML = PAINT[kind].map(([n, c], i) => `<button class="sw" data-p="${i}" aria-label="${n}" title="${n}" aria-pressed="${paintIx[kind] === i}" style="background:${c == null ? (kind === 'car' ? '#b3121d' : '#2f5d50') : '#' + c.toString(16).padStart(6, '0')}"></button>`).join('');
  $('#times').innerHTML = TIMES.map(([k, n]) => `<button data-t="${k}" aria-pressed="${k === time}">${n}</button>`).join(''); $('#doors').style.visibility = kind === 'car' ? '' : 'hidden'; $('#doors').textContent = doors ? 'Close it up' : 'Open it up'; $('#swap').textContent = kind === 'car' ? 'Bike' : 'Car';
}
$('#menu').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) { kind = b.dataset.k; doors = 0; store.set('kind', kind); menu(); } if (b.dataset.p) { paintIx[kind] = +b.dataset.p; RIG[kind].paint(PAINT[kind][+b.dataset.p][1]); store.set('paint', paintIx); menu(); } if (b.dataset.t) setTime(b.dataset.t); if (b.id === 'doors') { doors ^= 1; menu(); } if (b.id === 'go') drive(); });
function garage() { mode = 'menu'; for (const k in PHY) PHY[k].reset(...SHOW[k]); $('#menu').hidden = false; $('#hud').hidden = true; camP = null; orbit = { a: .75, b: .14, drag: 0 }; menu(); sound.toggle(false); }
function drive() { mode = 'drive'; doors = 0; const v = PHY[kind]; v.reset(-60, -425, -Math.PI / 2); $('#menu').hidden = true; $('#hud').hidden = false; camP = null; sound.toggle(store.get('sound', true)); $('#snd').textContent = sound.on ? 'Sound off' : 'Sound on'; if (found.size === 0) toast('Explore Vela Bay', `${LM.length} landmarks to find`); document.activeElement?.blur(); }
function swap() { const o = PHY[kind], v0 = o.vx; kind = kind === 'car' ? 'bike' : 'car'; PHY[kind].reset(o.x, o.y, o.yaw); PHY[kind].vx = Math.min(v0, SPEC[kind].top); o.reset(...SHOW[o.kind]); camP = null; store.set('kind', kind); menu(); }
const nextTime = () => setTime(TIMES[(TIMES.findIndex(q => q[0] === time) + 1) % 3][0]), reset = () => { const v = PHY[kind]; v.reset(...v.safe); camP = null; };
const act = { swap, cam: () => { view = (view + 1) % 4; camP = null; }, time: nextTime, reset, home: garage, snd: () => { sound.toggle(!sound.on); store.set('sound', sound.on); $('#snd').textContent = sound.on ? 'Sound off' : 'Sound on'; }, mini: () => openMap(true), mapx: () => openMap(false) }; for (const k in act) $('#' + k).addEventListener('click', e => { act[k](); e.currentTarget.blur(); });
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Space' && e.target.closest?.('button')) return; keys[e.code] = 1; if (mode === 'menu') { if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { kind = kind === 'car' ? 'bike' : 'car'; doors = 0; menu(); } if (e.code === 'Enter' && !e.target.closest?.('button')) drive(); return; } if (/Arrow|Space/.test(e.code)) e.preventDefault(); ({ KeyC: act.cam, KeyV: swap, KeyT: nextTime, KeyR: reset, KeyM: () => openMap($('#map').hidden), KeyH: () => sound.horn(), Escape: () => $('#map').hidden ? garage() : openMap(false) })[e.code]?.(); });
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
for (const [id, k] of [['gas', 'gas'], ['brk', 'brake'], ['drift', 'hand']]) { const b = $('#' + id), s = v => e => { e.preventDefault(); tc[k] = v; b.classList.toggle('on', !!v); if (v) b.setPointerCapture?.(e.pointerId); }; b.addEventListener('pointerdown', s(1)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, s(0)); }
{ const s = $('#stick'), k = s.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(), R = r.width / 2 - 36, x = cl(e.clientX - r.left - r.width / 2, -R, R); k.style.transform = `translateX(${x}px)`; const q = x / R; tc.steer = -Math.sign(q) * Math.abs(q) ** 1.35; }; s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', mv); const up = e => { if (e.pointerId === id) { id = null; tc.steer = 0; k.style.transform = ''; } }; s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); }
{ let p = null; const c = $('#gl'); c.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; orbit.drag = 1; }); addEventListener('pointermove', e => { if (!p || !e.buttons) return; orbit.a -= (e.clientX - p[0]) * .006; orbit.b = cl(orbit.b + (e.clientY - p[1]) * .004, .02, 1.2); p = [e.clientX, e.clientY]; orbit.idle = 0; }); addEventListener('pointerup', () => { p = null; orbit.drag = 0; }); }
for (const n of ['gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
let tt; function toast(a, b) { const t = $('#toast'); t.firstElementChild.textContent = a; t.lastElementChild.textContent = b; t.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => { t.style.opacity = 0; }, 3600); }
function input() {
  const c = { steer: 0, gas: 0, brake: 0, hand: 0 }, k = (...a) => a.some(x => keys[x]); c.steer = (k('ArrowLeft', 'KeyA') ? 1 : 0) - (k('ArrowRight', 'KeyD') ? 1 : 0) + tc.steer; c.gas = k('ArrowUp', 'KeyW') ? 1 : tc.gas; c.brake = k('ArrowDown', 'KeyS') ? 1 : tc.brake; c.hand = k('Space') ? 1 : tc.hand;
  for (const g of navigator.getGamepads?.() || []) if (g) { const x = Math.abs(g.axes[0]) > .12 ? g.axes[0] : 0; c.steer -= Math.sign(x) * x * x; c.gas = Math.max(c.gas, g.buttons[7]?.value || 0); c.brake = Math.max(c.brake, g.buttons[6]?.value || 0); c.hand = c.hand || (g.buttons[0]?.pressed ? 1 : 0); } c.steer = cl(c.steer, -1, 1); return c;
}

// ---------- map
const MW = 1100, MH = 990, mx = x => (x + 900) * MW / 2000, my = y => (1000 - y) * MH / 1800, base = document.createElement('canvas'); base.width = MW; base.height = MH;
{
  const c = base.getContext('2d'), im = c.createImageData(MW, MH); for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) { const x = i * 2000 / MW - 900, y = 1000 - j * 1800 / MH, h = G.field(x, y), s = G.field(x + 6, y - 6), k = cl(1 + (h - s) * .07, .75, 1.25); const q = h < -1.7 ? [31, 92, 118] : h < 1 && y < -440 ? [222, 204, 160] : [112 - h * .25, 138 - h * .1, 92]; im.data.set([q[0] * k, q[1] * k, q[2] * k, 255], (j * MW + i) * 4); } c.putImageData(im, 0, 0);
  const R = (x0, y0, x1, y1, f) => { c.fillStyle = f; c.fillRect(mx(x0), my(y1), mx(x1) - mx(x0), my(y0) - my(y1)); }; R(-552, -430, 560, 362, '#4b5157'); R(760, -330, 1010, 330, '#4b5157'); for (const b of D.blocks) R(...b, '#cfcac0'); for (const [i, j] of [[2, 4], [2, 3], [3, 3], [3, 2]]) { const b = D.blocks[i * 7 + j]; R(b[0] + 4, b[1] + 4, b[2] - 4, b[3] - 4, '#7fa565'); } for (const b of D.col) if (b[4] > 15) R(b[0], b[1], b[2], b[3], '#a59d92'); R(545, 9, 770, 31, '#4b5157'); R(52, -640, 68, -446, '#a88a66'); R(30, -700, 90, -640, '#a88a66');
  c.strokeStyle = '#4b5157'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); D.hill.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](mx(p[0]), my(p[1]))); c.stroke(); c.fillStyle = '#4b5157'; c.beginPath(); D.pad.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](mx(p[0]), my(p[1]))); c.fill();
}
const mini = $('#mini canvas').getContext('2d'); function drawMini(v) { const c = mini, S = 264, z = 1.05 + Math.max(0, 1 - v.speed / 50) * .5; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#1f5c76'; c.fillRect(0, 0, S, S); c.translate(S / 2, S * .6); c.rotate(v.yaw); c.scale(z * 1.5, z * 1.5); c.translate(-mx(v.x), -my(v.y)); c.drawImage(base, 0, 0); for (const l of LM) { c.fillStyle = found.has(l[0]) ? '#fff' : '#ff4b2b'; c.beginPath(); c.arc(mx(l[1]), my(l[2]), 5, 0, TAU); c.fill(); } c.fillStyle = '#ffd34d'; for (const q of traffic.cars) c.fillRect(mx(q.x) - 1.2, my(q.y) - 1.2, 2.4, 2.4); c.setTransform(1, 0, 0, 1, S / 2, S * .6); c.fillStyle = '#fff'; c.strokeStyle = '#10161d'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.stroke(); c.fill(); }
function openMap(o) { $('#map').hidden = !o; if (!o) return; const c = $('#map canvas').getContext('2d'), v = PHY[kind]; c.drawImage(base, 0, 0); c.textAlign = 'center'; c.font = '600 31px Saira,sans-serif'; c.lineJoin = 'round'; for (const l of LM) { const x = mx(l[1]), y = my(l[2]); c.fillStyle = found.has(l[0]) ? '#fff' : '#ff4b2b'; c.strokeStyle = '#10161d'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.stroke(); c.fill(); c.fillStyle = '#fff'; c.lineWidth = 6; const tx = cl(x, 150, MW - 120), ty = /Port|City|Plaza/.test(l[0]) ? y + 40 : y - 20; c.strokeText(l[0], tx, ty); c.fillText(l[0], tx, ty); } c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(mx(v.x), my(v.y), 9, 0, TAU); c.stroke(); c.fill(); }
$('#map canvas').addEventListener('click', e => { const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) * MW / r.width, y = (e.clientY - r.top) * MH / r.height; let b = null, m = 90; for (const l of LM) { const d = Math.hypot(mx(l[1]) - x, my(l[2]) - y); if (d < m) { m = d; b = l; } } if (b) { const T = { 'Pier Wheel': [60, -560, Math.PI], 'City Hall': [300, -211, 0], 'The Spire': [180, 60, -1.57], 'Harbour Bridge': [552, 15, -1.57], 'Container Port': [788, 60, 0], 'Lighthouse': [960, 300, -1.57], 'Lookout Observatory': [70, 800, .6], 'Old Church': [66, 190, 0], 'Lake Park': [-180, -20, 0], 'Plaza Hall': [0, -424, -1.57] }[b[0]]; PHY[kind].reset(...T); camP = null; openMap(false); } });
const dial = $('#dial').getContext('2d'); function drawDial(v) { const c = dial, cx = 190, cy = 180, R = 150, a0 = Math.PI * .86, a1 = Math.PI * 2.14, f = v.rpm / SPEC[v.kind].rmax; c.clearRect(0, 0, 380, 300); c.lineCap = 'butt'; c.lineWidth = 16; c.strokeStyle = 'rgba(10,14,20,.5)'; c.beginPath(); c.arc(cx, cy, R, a0, a1); c.stroke(); c.strokeStyle = f > .88 ? '#ff4b2b' : '#fff'; c.beginPath(); c.arc(cx, cy, R, a0, a0 + (a1 - a0) * cl(f, 0, 1)); c.stroke(); c.strokeStyle = '#ff4b2b'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, R + 13, a0 + (a1 - a0) * .88, a1); c.stroke(); c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 12; c.textAlign = 'center'; c.font = '700 112px "Saira Condensed",sans-serif'; c.fillText(Math.round(v.speed * 3.6), cx, cy + 24); c.font = '600 28px Saira,sans-serif'; c.fillText('km/h', cx, cy + 62); c.font = '700 44px "Saira Condensed",sans-serif'; c.fillText(v.vx < -.3 ? 'R' : v.speed < .2 ? 'N' : v.gear, cx, cy - 78); c.shadowBlur = 0; }

// ---------- per frame
let camP = null, last = performance.now(), acc = 0, fc = 0, ft = 0, slow = 0, yawC = 0; const look = new V3(), tmp = new V3(), eu = new THREE.Euler(), qt = new THREE.Quaternion(), cm = new THREE.Matrix4();
function pose(R, v, dt, active) {
  const g = R.g, bike = R.kind === 'bike'; R.root.position.set(v.x, v.z + (v.kind === 'car' ? .002 : 0), -v.y); R.root.rotation.set(0, v.yaw + Math.PI, 0);
  const show = mode === 'menu'; if (bike) { R.tilt.rotation.set(-v.pitch * 1 - v.bp, 0, show ? 0 : -v.lean); } else { R.tilt.rotation.set(-v.pitch, 0, -v.roll); g.body.rotation.set(0, 0, 0); }
  R.spin += v.vx * dt / .33; const s = R.spin % TAU;
  if (bike) { g.fw.rotation.x = s; g.rw.rotation.x = s + (v.spin ? performance.now() * .05 : 0); const ax = tmp.set(0, .9063, -.4226).normalize(), st = show ? .28 : v.st * .9 * Math.max(.25, 1 - v.speed / 30); g.st.quaternion.setFromAxisAngle(ax, st); const o = new V3(...PIV.bike.fw).sub(new V3(...PIV.bike.st)).applyQuaternion(g.st.quaternion).add(new V3(...PIV.bike.st)); g.fw.position.copy(o); g.fw.quaternion.copy(g.st.quaternion).multiply(qt.setFromAxisAngle(tmp.set(1, 0, 0), s)); if (g.rider) { g.rider.visible = !show && !(active && view === 2); g.rider.rotation.z = -v.lean * .12; } }
  else {
    const st = show ? .35 : v.st; for (const k of ['wFL', 'wFR']) { g[k].rotation.order = 'YXZ'; g[k].rotation.y = st; g[k].rotation.x = s; } g.kL.rotation.y = g.kR.rotation.y = st; g.wRL.rotation.x = g.wRR.rotation.x = s + (v.spin ? performance.now() * .04 : 0);
    g.sw.rotation.set(0, 0, 0); g.sw.rotateOnAxis(tmp.set(0, .4, -.9).normalize(), -st * 3.2 * -1); R.open += ((show && doors && kind === 'car' ? 1 : 0) - R.open) * Math.min(1, dt * 4); const o = R.open; g.dL.rotation.y = -o * -1.05 * -1; g.dR.rotation.y = o * -1.05 * -1; g.lid.rotation.x = -o * .9 * 1; g.cover.rotation.x = o * .85;
    // body squat and roll while the wheels stay planted
    const by = v.bp, br = v.br; for (const q of g.body.children) { if (/^(wFL|wFR|wRL|wRR|kL|kR)$/.test(Object.keys(g).find(k => g[k] === q) || '')) continue; } g.body.rotation.x = -by * .45; g.body.rotation.z = -br * .45;
  }
  const n = U.night.value, br = active && mode === 'drive' && (ctl.brake > 0 || ctl.hand); R.mat.tail.emissiveIntensity = br ? 5 : .25 + n * 1.6; R.beam.intensity = active && n > .3 ? (bike ? 300 : 460) * n : 0; R.beam.visible = R.beam.intensity > 0;
}
let ctl = { steer: 0, gas: 0, brake: 0, hand: 0 };
function camera(v, dt) {
  const up = innerHeight > innerWidth;
  if (mode === 'menu') {
    orbit.idle = (orbit.idle ?? 9) + dt; if (!orbit.drag && orbit.idle > 2) orbit.a += dt * .09; const d = (kind === 'car' ? 6.1 : 3.7) * (up ? 1.95 : 1), t = new V3(v.x, v.z + (kind === 'car' ? .55 : .62) - (up ? .5 : .1), -v.y), b = orbit.b, a = orbit.a + v.yaw + Math.PI; const sh = up ? 0 : d * (innerHeight < 480 ? .2 : .08); t.x -= Math.cos(a) * sh; t.z += Math.sin(a) * sh; tmp.set(t.x + Math.sin(a) * Math.cos(b) * d, t.y + .25 + Math.sin(b) * d, t.z + Math.cos(a) * Math.cos(b) * d); if (!camP) { camP = tmp.clone(); look.copy(t); } camP.lerp(tmp, Math.min(1, dt * 6)); look.lerp(t, Math.min(1, dt * 6)); cam.position.copy(camP); cam.lookAt(look); cam.fov += ((up ? 52 : 40) - cam.fov) * .2; cam.updateProjectionMatrix(); return;
  }
  const sp = v.speed, R = RIG[kind], car = kind === 'car'; let fov = (up ? 72 : 58) + Math.min(22, sp * .26);
  const vel = sp > 4 && v.vx > 0 ? Math.atan2(v.vy, v.vx) * -.55 : 0; yawC = camP ? yawC + Math.atan2(Math.sin(v.yaw + vel - yawC), Math.cos(v.yaw + vel - yawC)) * Math.min(1, dt * (view === 1 ? 7 : 4.6)) : v.yaw;
  if (view < 2) {
    const d = (car ? [6.1, 4.5][view] : [4.3, 3.1][view]) + sp * .012, h = car ? [2.05, 1.45][view] : [1.95, 1.65][view], back = v.vx < -1.5 && ctl.brake ? Math.PI : 0, a = yawC + back + (orbit.drag || (orbit.idle = (orbit.idle ?? 9) + dt) < 2.5 ? orbit.a - .75 : (orbit.a = .75, 0));
    const cx = v.x + Math.sin(a) * d, cy = v.y - Math.cos(a) * d; let k = 1; for (let i = 2; i <= 8; i++) { const px = v.x + (cx - v.x) * i / 8, py = v.y + (cy - v.y) * i / 8; for (const q of G.near(px, py)) if (q.t === 0 && q.c[4] > 3 && px > q.c[0] - .3 && px < q.c[2] + .3 && py > q.c[1] - .3 && py < q.c[3] + .3) { k = Math.min(k, (i - 1) / 8); } }
    const ex = v.x + (cx - v.x) * k, ey = v.y + (cy - v.y) * k, gy = G.at(ex, ey), y = Math.max(v.z + h, gy + .6); if (!camP) { camP = new V3(ex, y, -ey); } camP.x = ex; camP.z = -ey; camP.y += (y - camP.y) * Math.min(1, dt * 7); cam.position.copy(camP); look.set(v.x - Math.sin(v.yaw) * 2.5, camP.y - h + (car ? .95 : 1.15), -(v.y + Math.cos(v.yaw) * 2.5)); if (back) look.set(v.x, v.z + 1, -v.y); cam.up.set(0, 1, 0); cam.lookAt(look);
  } else if (view === 2) { camP ||= new V3(); const e = car ? [.35, .97, -.02] : [0, 1.56, .2]; R.root.updateMatrixWorld(true); cam.position.set(...e).applyMatrix4(R.g.body.matrixWorld); look.set(e[0] * .9, e[1] - (car ? .22 : .5), e[2] + 6).applyMatrix4(R.g.body.matrixWorld); cam.up.set(0, 1, 0); if (!car) cam.up.applyAxisAngle(tmp.set(-Math.sin(v.yaw), 0, -Math.cos(v.yaw)), v.lean * -.55 * -1); cam.lookAt(look); fov += 8; }
  else { camP ||= new V3(); orbit.a += orbit.drag ? 0 : dt * .12; const d = car ? 7.5 : 5, a = orbit.a + v.yaw; cam.position.set(v.x + Math.sin(a) * d, Math.max(v.z + .7 + orbit.b * 5, G.at(v.x + Math.sin(a) * d, v.y - Math.cos(a) * d) + .4), -v.y + Math.cos(a) * d); cam.up.set(0, 1, 0); cam.lookAt(v.x, v.z + .7, -v.y); fov = up ? 64 : 46; }
  shake *= Math.exp(-dt * 6); const q = shake * .02 + (sp > 45 ? (sp - 45) * .00022 : 0) + (v.surf < .9 ? sp * .0006 : 0); cam.position.x += (Math.random() - .5) * q; cam.position.y += (Math.random() - .5) * q; cam.fov += (fov - cam.fov) * Math.min(1, dt * 5); cam.updateProjectionMatrix();
}
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; tick(dt); ft += dt; if (++fc === 50) { const f = fc / ft; fc = ft = 0; if (mode === 'drive' || slow === 0) { if (f < 38 && dpr > .8) { dpr = Math.max(.8, dpr - .2); size(); } else if (f > 57 && dpr < Q.dpr && ++slow > 6) { dpr = Math.min(Q.dpr, dpr + .1); slow = 1; size(); } } } requestAnimationFrame(frame);
}
function tick(dt) {
  U.time.value += dt; const v = PHY[kind], paused = !$('#map').hidden;
  if (mode === 'drive' && !paused) {
    ctl = input(); acc += dt; while (acc > 1 / 120) { v.step(1 / 120, ctl, traffic.cars); acc -= 1 / 120; } knock(v);
    if (v.hit > 1) { shake = Math.min(14, shake + v.hit); sound.thud(v.hit); } v.hit = 0; if (v.land) { shake += v.land; sound.thud(v.land); v.land = 0; } if (v.wet) { toast('Splash', 'Back on the road'); reset(); }
    const fx = -Math.sin(v.yaw), fy = Math.cos(v.yaw), L = SPEC[kind].L / 2, sl = v.slip > .24 && !v.air && v.speed > 3, dust = v.surf < .9 && v.speed > 5; for (const s of kind === 'car' ? [-.8, .8] : [0]) { const x = v.x - fx * L + fy * s, y = v.y - fy * L - fx * s, z = v.z; skid(s, x, y, G.at(x, y), fy, -fx, sl && v.surf === 1, kind === 'car' ? .14 : .07); if ((sl || dust || v.spin) && Math.random() < dt * 38) puff(x, z + .15, -y, dust ? .35 : .5); }
    for (const l of LM) if (!found.has(l[0]) && Math.hypot(l[1] - v.x, l[2] - v.y) < 48) { found.add(l[0]); store.set('found', [...found]); toast(l[0], found.size === LM.length ? 'You found every landmark' : `${found.size} of ${LM.length} landmarks found`); }
  }
  for (const k in RIG) pose(RIG[k], PHY[k], k === kind && mode === 'drive' ? dt : 0.0001 + (mode === 'menu' ? dt : 0), k === kind);
  if (!paused) traffic.update(dt, v, G);
  wheel.rotation.z += dt * .06; for (let i = 0; i < 24; i++) { const a = TAU * i / 24 + wheel.rotation.z; cm.makeTranslation(wheel.position.x + 28 * Math.cos(a), wheel.position.y + 28 * Math.sin(a), wheel.position.z); for (const o of cabins) o.setMatrixAt(i, cm); } for (const o of cabins) o.instanceMatrix.needsUpdate = true;
  for (let i = loose.length - 1; i >= 0; i--) { const o = loose[i]; o.t += dt; if (o.t < 4) { o.v.y -= 11 * dt; o.g.position.addScaledVector(o.v, dt); const gy = G.at(o.g.position.x, -o.g.position.z) + .12; if (o.g.position.y < gy) { o.g.position.y = gy; o.v.y *= -.35; o.v.x *= .7; o.v.z *= .7; o.w.multiplyScalar(.6); } o.g.rotation.x += o.w.x * dt; o.g.rotation.y += o.w.y * dt; o.g.rotation.z += o.w.z * dt; } if (o.t > 40 || loose.length > 24) { scene.remove(o.g); o.T.hide[o.i] = 0; loose.splice(i, 1); } }
  for (let i = 0; i < NS; i++) { smoke.a[i] *= Math.exp(-dt * 1.7); smoke.s[i] += dt * 1.9; for (let k = 0; k < 3; k++) smoke.p[i * 3 + k] += smoke.v[i * 3 + k] * dt; } for (const k in sg.attributes) sg.attributes[k].needsUpdate = true; smokeM.uniforms.h.value = innerHeight * dpr;
  camera(v, dt); cam.updateMatrixWorld(); city.cos = Math.cos(Math.atan(Math.tan(cam.fov * Math.PI / 360) * Math.hypot(1, cam.aspect)) + .18); city.update(cam, Q.far); sky.follow(tmp.set(v.x, v.z, -v.y), Q); sky.dome.position.copy(cam.position);
  if (mode === 'drive') { drawDial(v); if (fc % 2 === 0) drawMini(v); sound.update(v, paused ? 0 : ctl.gas, Math.max(0, v.y + 470)); }
  renderer.info.reset(); comp.render(dt);
}
size(); setTime(store.get('time', 'day') in sky.P ? store.get('time', 'day') : 'day'); garage(); cam.position.set(0, 3, 430); city.cos = .4; city.update(cam, Q.far, true);
window.__vela = { PHY, RIG, cam, renderer, city, traffic, tick, setTime, drive, garage, keys, get kind() { return kind; }, set view(v) { view = v; camP = null; }, swap, scene, D, G, orbit, ctl: () => ctl, set dpr(x) { dpr = x; size(); } };
try { tick(.016); } catch (e) { say('The 3D view stopped: ' + e.message); throw e; }
$('#bar i').style.width = '100%'; $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 700); requestAnimationFrame(frame);
