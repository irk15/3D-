// Scrapyard Rumble - rendering (three.js). Reads the sim, never writes to it.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/three/BufferGeometryUtils.js';
import { ARENA, CAR, SPAWNS, eulerYX, MAX_HP } from './sim.js';
import { buildDetail } from './props.js';

const TAU = Math.PI * 2;
function canvasTex(size, draw, repeat, srgb = true, aniso = 8) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); draw(g, size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
function rnd(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function speckle(g, S, n, r, a0, a1, light = 255, dark = 0) { for (let i = 0; i < n; i++) { const v = r() < 0.5 ? dark : light; g.fillStyle = `rgba(${v},${v},${v},${a0 + r() * (a1 - a0)})`; g.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); } }

function worldUV(geo, scale) { // box-projected UVs from world-space positions
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u * scale, v * scale); }
}

const SKY_VS = 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }';
const SKY_FS = `varying vec3 vDir; uniform vec3 uSun;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
void main(){ vec3 d = normalize(vDir); float y = clamp(d.y,-0.2,1.0);
  vec3 hor = vec3(1.0,0.72,0.46), mid = vec3(0.42,0.60,0.88), top = vec3(0.12,0.28,0.62);
  vec3 c = mix(hor, mid, smoothstep(0.0,0.28,y)); c = mix(c, top, smoothstep(0.22,0.9,y));
  float sd = max(dot(d, normalize(uSun)),0.); c += vec3(1.0,0.78,0.5)*pow(sd,6.)*0.55 + vec3(1.0,0.9,0.7)*pow(sd,600.)*6.;
  if(d.y>0.02){ vec2 q = d.xz/(d.y+0.25)*1.6; float cl = fbm(q*1.3+3.1); cl = smoothstep(0.5,0.82,cl); vec3 cc = mix(vec3(1.0,0.82,0.66), vec3(0.95), smoothstep(0.1,0.5,y)); c = mix(c, cc, cl*0.75*smoothstep(0.02,0.2,y)); }
  if(d.y<0.0) c = mix(hor*0.8, vec3(0.34,0.29,0.24), smoothstep(0.0,-0.15,d.y));
  gl_FragColor = vec4(c,1.0); }`;

const PART_VS = `attribute float aSize; attribute float aAlpha; attribute vec3 aColor; varying float vA; varying vec3 vC; uniform float uScale;
void main(){ vA=aAlpha; vC=aColor; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = clamp(aSize*uScale/max(0.5,-mv.z), 0.0, 220.0); }`;
const PART_FS = `varying float vA; varying vec3 vC; uniform float uSoft;
void main(){ vec2 d = gl_PointCoord-0.5; float r = length(d)*2.0; float a = smoothstep(1.0, uSoft, r); if(a<0.01) discard; gl_FragColor = vec4(vC, a*vA); }`;

class Particles {
  constructor(scene, n, additive, soft) {
    this.n = n; this.i = 0; this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3); this.col = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n);
    this.life = new Float32Array(n); this.max = new Float32Array(n); this.grow = new Float32Array(n); this.grav = new Float32Array(n); this.drag = new Float32Array(n); this.s0 = new Float32Array(n); this.a0 = new Float32Array(n);
    const g = this.geo = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.mat = new THREE.ShaderMaterial({ vertexShader: PART_VS, fragmentShader: PART_FS, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uScale: { value: 500 }, uSoft: { value: soft } } });
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5); this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = additive ? 6 : 5; scene.add(this.pts);
  }
  emit(x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav = 0, drag = 0) {
    if (!(x === x && y === y && z === z && vx === vx && vy === vy && vz === vz)) return;
    const i = this.i; this.i = (i + 1) % this.n; const k = i * 3;
    this.pos[k] = x; this.pos[k + 1] = y; this.pos[k + 2] = z; this.vel[k] = vx; this.vel[k + 1] = vy; this.vel[k + 2] = vz; this.col[k] = r; this.col[k + 1] = g; this.col[k + 2] = b;
    this.life[i] = life; this.max[i] = life; this.s0[i] = size; this.grow[i] = grow; this.a0[i] = a; this.grav[i] = grav; this.drag[i] = drag; this.size[i] = size; this.alpha[i] = a;
  }
  update(dt) {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt; const k = i * 3, t = 1 - Math.max(0, this.life[i]) / this.max[i];
      const dr = Math.max(0, 1 - this.drag[i] * dt); this.vel[k] *= dr; this.vel[k + 2] *= dr; this.vel[k + 1] = this.vel[k + 1] * dr - this.grav[i] * dt;
      this.pos[k] += this.vel[k] * dt; this.pos[k + 1] += this.vel[k + 1] * dt; this.pos[k + 2] += this.vel[k + 2] * dt;
      if (this.pos[k + 1] < 0.05 && this.grav[i] > 0) { this.pos[k + 1] = 0.05; this.vel[k + 1] *= -0.3; this.vel[k] *= 0.6; this.vel[k + 2] *= 0.6; }
      this.size[i] = this.s0[i] + this.grow[i] * t; this.alpha[i] = this.a0[i] * (1 - t) * (t < 0.08 ? t / 0.08 : 1);
    }
    const g = this.geo.attributes; g.position.needsUpdate = true; g.aSize.needsUpdate = true; g.aAlpha.needsUpdate = true; g.aColor.needsUpdate = true;
  }
}

export class Gfx {
  constructor(canvas, sim, q) {
    this.sim = sim; this.q = q; this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: q.aa, powerPreference: 'high-performance', preserveDrawingBuffer: !!q.keepBuffer });
    r.setPixelRatio(q.pr); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95; r.shadowMap.enabled = q.shadows; r.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog(0xcbb79a, 140, 520);
    this.camera = new THREE.PerspectiveCamera(70, 1, 0.3, 1200); this.camPos = new THREE.Vector3(0, 10, -20); this.camLook = new THREE.Vector3(); this.shake = 0; this.fov = 70; this.camMode = 'chase'; this.orbit = 0; this.camInit = false;
    this.sunDir = new THREE.Vector3(-0.55, 0.62, 0.45).normalize();
    this.buildSky(); this.buildLights(); this.buildTextures(); this.buildArena(); this.buildBackdrop(); this.buildPickups(); buildDetail(this);
    this.carViews = sim.cars.map((c) => this.buildCar(c));
    this.sparks = new Particles(this.scene, q.particles, true, 0.0); this.smoke = new Particles(this.scene, q.particles, false, 0.2);
    this.buildTracers(); this.buildDebris(); this.t = 0; this.alpha = 1; this.tmpV = new THREE.Vector3(); this.tmpQ = new THREE.Quaternion(); this.tmpQ2 = new THREE.Quaternion();
    this.resize();
  }
  setPixelRatio(v) { this.renderer.setPixelRatio(v); this.resize(); }
  resize() { const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.w = w; this.h = h; this.updateScale(); }
  updateScale() { if (!this.sparks) return; const s = this.renderer.getPixelRatio() * this.h / (2 * Math.tan(this.camera.fov * Math.PI / 360)); this.sparks.mat.uniforms.uScale.value = s; this.smoke.mat.uniforms.uScale.value = s; }
  setShadows(on) { this.renderer.shadowMap.enabled = on; this.sun.castShadow = on; this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }

  buildSky() {
    const mat = new THREE.ShaderMaterial({ vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: this.sunDir.clone() } } });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), mat); dome.renderOrder = -10; dome.frustumCulled = false; this.dome = dome; this.scene.add(dome);
    const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), mat)); const pm = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pm.fromScene(es, 0.0, 0.1, 100).texture; this.scene.environment = this.envMap; this.scene.environmentIntensity = 0.85; pm.dispose();
  }
  buildLights() {
    const s = this.sun = new THREE.DirectionalLight(0xffe0b0, 3.4); s.castShadow = this.q.shadows; s.shadow.mapSize.set(this.q.shadowSize, this.q.shadowSize);
    const c = s.shadow.camera; c.left = -48; c.right = 48; c.top = 48; c.bottom = -48; c.near = 1; c.far = 220; s.shadow.bias = -0.0004; s.shadow.normalBias = 0.06;
    this.scene.add(s, s.target); this.scene.add(new THREE.HemisphereLight(0xa8c4f0, 0x6f5d47, 0.75));
  }
  buildTextures() {
    const asphalt = canvasTex(1024, (g, S) => { const r = rnd(7); g.fillStyle = '#3b3a3c'; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S, rad = 20 + r() * 90, v = 30 + r() * 26; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, rad); gr.addColorStop(0, `rgba(${v},${v},${v + 2},0.35)`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x + dx - rad, y + dy - rad, rad * 2, rad * 2); } }
      speckle(g, S, 26000, r, 0.1, 0.5, 190, 10); g.strokeStyle = 'rgba(8,8,9,0.7)'; g.lineWidth = 1.2;
      for (let i = 0; i < 22; i++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 60; y += (r() - 0.3) * 60; g.lineTo(x, y); } g.stroke(); } }, 36);
    this.asphalt = asphalt;
    this.concrete = canvasTex(512, (g, S) => { const r = rnd(11); g.fillStyle = '#a19c93'; g.fillRect(0, 0, S, S); for (let i = 0; i < 70; i++) { const v = 120 + r() * 60; g.fillStyle = `rgba(${v},${v - 4},${v - 10},0.25)`; g.fillRect(r() * S, r() * S, 30 + r() * 120, 30 + r() * 90); }
      speckle(g, S, 9000, r, 0.1, 0.35, 230, 50); g.strokeStyle = 'rgba(40,36,30,0.35)'; g.lineWidth = 2; g.strokeRect(0, 0, S, S); for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(r() * S, r() * S); g.lineTo(r() * S, r() * S); g.stroke(); } }, 0);
    this.rib = canvasTex(256, (g, S) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#777'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(x, 0, 16, S); }
      const r = rnd(5); speckle(g, S, 4000, r, 0.1, 0.4, 255, 40); for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(120,60,20,${0.1 + r() * 0.2})`; g.fillRect(r() * S, r() * S, 2 + r() * 14, 5 + r() * 40); } }, 0);
    this.plate = canvasTex(256, (g, S) => { g.fillStyle = '#4a4d52'; g.fillRect(0, 0, S, S); g.fillStyle = '#6a6e75'; for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) { g.save(); g.translate(x + 16, y + 16); g.rotate(((x + y) / 32 % 2 ? 0.8 : -0.8)); g.fillRect(-9, -2, 18, 4); g.restore(); } speckle(g, S, 3000, rnd(2), 0.1, 0.3, 200, 20); }, 0);
    this.hazard = canvasTex(128, (g, S) => { g.fillStyle = '#e9b21a'; g.fillRect(0, 0, S, S); g.fillStyle = '#17181a'; for (let i = -S; i < S * 2; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 16, 0); g.lineTo(i + 16 - S, S); g.lineTo(i - S, S); g.closePath(); g.fill(); } }, 0);
    for (const t of [this.concrete, this.rib, this.plate, this.hazard]) { t.repeat.set(1, 1); }
  }
  buildArena() {
    const S = ARENA + 6, scene = this.scene;
    const gm = new THREE.MeshStandardMaterial({ map: this.asphalt, roughness: 0.93, metalness: 0, bumpMap: this.asphalt, bumpScale: 1.4, color: 0xffffff });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, S * 2), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: 0x8c7a5e, roughness: 1 })); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.06; outer.receiveShadow = true; scene.add(outer);
    const N = 2048, mark = canvasTex(N, (g) => { const X = (x) => (x + S) / (2 * S) * N, Z = (z) => (z + S) / (2 * S) * N, m = N / (2 * S); g.clearRect(0, 0, N, N); const r = rnd(3);
      g.strokeStyle = 'rgba(232,196,60,0.9)'; g.lineWidth = 0.35 * m; g.setLineDash([2.2 * m, 1.6 * m]); g.beginPath(); g.arc(X(0), Z(0), 26 * m, 0, TAU); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), 40 * m, 0, TAU); g.stroke(); g.setLineDash([]);
      g.strokeStyle = 'rgba(236,236,230,0.85)'; g.lineWidth = 0.28 * m; g.strokeRect(X(-ARENA + 4), Z(-ARENA + 4), (ARENA * 2 - 8) * m, (ARENA * 2 - 8) * m);
      for (const sp of SPAWNS) { g.save(); g.translate(X(sp.x), Z(sp.z)); g.rotate(-sp.ry + Math.PI); g.strokeStyle = 'rgba(240,240,235,0.8)'; g.lineWidth = 0.22 * m; g.strokeRect(-3 * m, -5 * m, 6 * m, 10 * m); g.beginPath(); g.moveTo(-1.4 * m, 3 * m); g.lineTo(0, 0.8 * m); g.lineTo(1.4 * m, 3 * m); g.stroke(); g.restore(); }
      for (let i = 0; i < 160; i++) { const x = (r() * 2 - 1) * 80, z = (r() * 2 - 1) * 80, a = r() * TAU; g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.strokeStyle = `rgba(10,10,10,${0.12 + r() * 0.22})`; g.lineWidth = (0.3 + r() * 0.2) * m; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(6 * m, 2 * m, 10 * m, -2 * m, (14 + r() * 20) * m, 1 * m); g.stroke(); g.restore(); }
      for (let i = 0; i < 24; i++) { const x = (r() * 2 - 1) * 80, z = (r() * 2 - 1) * 80, rad = (1 + r() * 3) * m, gr = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), rad); gr.addColorStop(0, 'rgba(8,8,10,0.4)'); gr.addColorStop(1, 'rgba(8,8,10,0)'); g.fillStyle = gr; g.fillRect(X(x) - rad, Z(z) - rad, rad * 2, rad * 2); } }, 0, true, 8);
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, S * 2), new THREE.MeshStandardMaterial({ map: mark, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    decal.rotation.x = -Math.PI / 2; decal.position.y = 0.012; decal.receiveShadow = true; scene.add(decal);
    // static geometry merged by material
    const groups = new Map(); const mk = (key, mat) => { if (!groups.has(key)) groups.set(key, { mat, geos: [] }); return groups.get(key); };
    const concrete = new THREE.MeshStandardMaterial({ map: this.concrete, roughness: 0.92, bumpMap: this.concrete, bumpScale: 1.2 });
    const concreteDark = new THREE.MeshStandardMaterial({ map: this.concrete, roughness: 0.95, color: 0xb9b2a4 });
    const steel = new THREE.MeshStandardMaterial({ map: this.plate, roughness: 0.55, metalness: 0.6 });
    const hazard = new THREE.MeshStandardMaterial({ map: this.hazard, roughness: 0.6, metalness: 0.2 });
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    for (const o of this.sim.layout) {
      const g = new THREE.BoxGeometry(o.hx * 2, o.hy * 2, o.hz * 2); const q = eulerYX(o.ry, o.rx); qq.set(q.x, q.y, q.z, q.w); m4.compose(new THREE.Vector3(o.x, o.y, o.z), qq, one); g.applyMatrix4(m4);
      let grp, sc = 0.22;
      if (o.kind === 'container') { const key = 'c' + o.color; grp = mk(key, new THREE.MeshStandardMaterial({ map: this.rib, color: o.color, roughness: 0.6, metalness: 0.35, bumpMap: this.rib, bumpScale: 2 })); sc = 0.45; }
      else if (o.kind === 'ramp' || o.kind === 'kicker') { grp = mk('steel', steel); sc = 0.3; } else if (o.kind === 'barrier') { grp = mk('cd', concreteDark); } else if (o.kind === 'wall') { grp = mk('wall', concrete); sc = 0.16; } else grp = mk('con', concrete);
      worldUV(g, sc); grp.geos.push(g);
      if (o.kind === 'pillar') { const h = new THREE.BoxGeometry(o.hx * 2 + 0.06, 0.9, o.hz * 2 + 0.06); const qh = eulerYX(o.ry, 0); qq.set(qh.x, qh.y, qh.z, qh.w); m4.compose(new THREE.Vector3(o.x, 0.7, o.z), qq, one); h.applyMatrix4(m4); worldUV(h, 0.5); mk('haz', hazard).geos.push(h); }
      if (o.kind === 'kicker' || o.kind === 'ramp') { /* edge strip */ const e = new THREE.BoxGeometry(o.hx * 2 + 0.1, 0.12, 0.5); const qe = eulerYX(o.ry, o.rx); qq.set(qe.x, qe.y, qe.z, qe.w); const off = new THREE.Vector3(0, 0.34, o.hz - 0.25).applyQuaternion(qq); m4.compose(new THREE.Vector3(o.x + off.x, o.y + off.y, o.z + off.z), qq, one); e.applyMatrix4(m4); worldUV(e, 0.5); mk('haz', hazard).geos.push(e); }
    }
    for (const [, grp] of groups) { const geo = mergeGeometries(grp.geos, false); const mesh = new THREE.Mesh(geo, grp.mat); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); }
    // floodlight towers
    const towerGeo = [], headGeo = [];
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = sx * (ARENA - 3), z = sz * (ARENA - 3); const pole = new THREE.CylinderGeometry(0.35, 0.5, 26, 6); pole.translate(x, 13, z); towerGeo.push(pole); const head = new THREE.BoxGeometry(5, 1.6, 0.8); head.rotateY(Math.atan2(-sx, -sz)); head.translate(x, 26.5, z); headGeo.push(head); }
    const tw = new THREE.Mesh(mergeGeometries(towerGeo), new THREE.MeshStandardMaterial({ color: 0x55575c, roughness: 0.6, metalness: 0.7 })); tw.castShadow = true; this.scene.add(tw);
    this.scene.add(new THREE.Mesh(mergeGeometries(headGeo), new THREE.MeshBasicMaterial({ color: 0xfff0c8, toneMapped: false })));
  }
  buildBackdrop() {
    const r = rnd(99), cols = [0x7b3f2a, 0x8d5a34, 0x5d6168, 0x39506b, 0x7a2f2a, 0x8a7f6a, 0x4d5a45, 0xa07a2a]; const N = 520;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.4, map: this.rib }), N); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    for (let i = 0; i < N; i++) { const a = r() * TAU, d = ARENA + 36 + Math.pow(r(), 1.6) * 130, tier = Math.floor(r() * 4); const sx = 3 + r() * 8, sy = 1.5 + r() * 1.2, sz = 2 + r() * 5; const x = Math.cos(a) * d, z = Math.sin(a) * d; const y = sy / 2 + tier * 1.9 * (1 - Math.min(1, (d - ARENA) / 100));
      e.set((r() - 0.5) * 0.25, r() * TAU, (r() - 0.5) * 0.25); q.setFromEuler(e); m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setHex(cols[(r() * cols.length) | 0])); }
    mesh.castShadow = false; mesh.receiveShadow = true; this.scene.add(mesh);
    const crane = []; for (const [x, z, a] of [[-150, -110, 0.6], [140, 130, 2.4], [160, -90, 3.9]]) { const mast = new THREE.BoxGeometry(2.4, 60, 2.4); mast.translate(x, 30, z); const arm = new THREE.BoxGeometry(70, 1.8, 1.8); arm.rotateY(a); arm.translate(x, 58, z); crane.push(mast, arm); }
    this.scene.add(new THREE.Mesh(mergeGeometries(crane), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.7, metalness: 0.3 })));
  }
  buildPickups() {
    this.pickups = []; const base = new THREE.MeshStandardMaterial({ color: 0x1fd07a, emissive: 0x0fb060, emissiveIntensity: 1.6, roughness: 0.3, metalness: 0.2 });
    for (const pk of this.sim.pickups) { const g = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 0.45), base), b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 1.5), base); g.add(a, b); const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.07, 6, 24), new THREE.MeshBasicMaterial({ color: 0x66ffb0, toneMapped: false })); ring.rotation.x = Math.PI / 2; g.add(ring); g.position.set(pk.x, pk.y + 0.9, pk.z); this.scene.add(g); this.pickups.push(g); }
  }
  // ---------- cars ----------
  buildCar(car) {
    const root = new THREE.Group(), paint = new THREE.MeshPhysicalMaterial({ color: car.color, metalness: 0.55, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.25, vertexColors: true, envMapIntensity: 1.1 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.55, metalness: 0.8 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x0b1118, roughness: 0.08, metalness: 0.9, vertexColors: true, envMapIntensity: 1.6 });
    const mkBody = (w, h, l, sx, sy, sz, ox, oy, oz, taper) => { const g = new THREE.BoxGeometry(w, h, l, sx, sy, sz); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (taper) taper(p, i, x, y, z, w, h, l); } g.translate(ox, oy, oz); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); g.computeVertexNormals(); return g; };
    const lower = mkBody(1.76, 0.66, 4.3, 8, 3, 18, 0, -0.02, 0, (p, i, x, y, z, w, h, l) => { const ty = (y + h / 2) / h; const f = 1 - 0.1 * ty; p.setX(i, x * f); if (z > 1.0 && y > 0) p.setY(i, y - (z - 1.0) * 0.17); if (z < -1.4 && y > 0) p.setY(i, y - (-1.4 - z) * 0.1); if (Math.abs(z) > 2.0) p.setX(i, p.getX(i) * (1 - (Math.abs(z) - 2.0) * 0.08)); });
    const cab = mkBody(1.5, 0.5, 2.0, 6, 3, 8, 0, 0.55, -0.35, (p, i, x, y, z, w, h, l) => { const ty = (y + h / 2) / h; p.setX(i, x * (1 - 0.2 * ty)); p.setZ(i, z * (1 - 0.18 * ty) - (z > 0 ? 0 : 0)); });
    const body = new THREE.Mesh(lower, paint), cabin = new THREE.Mesh(cab, glass); body.castShadow = cabin.castShadow = true; root.add(body, cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.07, 1.42), paint.clone()); roof.material.vertexColors = false; roof.position.set(0, 0.83, -0.35); roof.castShadow = true; root.add(roof);
    const add = (geo, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.castShadow = true; root.add(m); return m; };
    add(new THREE.BoxGeometry(2.05, 0.3, 0.38), dark, 0, -0.18, 2.2); add(new THREE.BoxGeometry(2.0, 0.26, 0.34), dark, 0, -0.18, -2.2);
    for (const sx of [-0.7, 0, 0.7]) add(new THREE.ConeGeometry(0.13, 0.55, 6), dark, sx, -0.16, 2.55, Math.PI / 2);
    for (const sx of [-1, 1]) { add(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8), dark, sx * 0.55, 0.36, 1.85, Math.PI / 2); add(new THREE.BoxGeometry(0.1, 0.5, 0.9), dark, sx * 0.93, -0.12, 0, 0, 0); add(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), dark, sx * 0.5, 0.1, -2.28, Math.PI / 2); }
    const lamp = new THREE.MeshBasicMaterial({ color: 0xfff4d0, toneMapped: false }), tail = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
    for (const sx of [-0.62, 0.62]) { add(new THREE.BoxGeometry(0.34, 0.12, 0.05), lamp, sx, 0.0, 2.15); add(new THREE.BoxGeometry(0.34, 0.1, 0.05), tail, sx, 0.05, -2.16); }
    const bar = add(new THREE.BoxGeometry(1.2, 0.09, 0.14), dark, 0, 0.9, -0.1); void bar;
    // wheels
    const wheels = [], tireGeo = new THREE.CylinderGeometry(CAR.wheelR, CAR.wheelR, 0.38, 20), tire = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.92 }), hub = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, roughness: 0.35, metalness: 0.9 });
    tireGeo.rotateZ(Math.PI / 2); const spokeGeo = new THREE.BoxGeometry(0.06, 0.5, 0.07);
    for (let k = 0; k < 4; k++) { const steer = new THREE.Group(), spin = new THREE.Group(); const t = new THREE.Mesh(tireGeo, tire); t.castShadow = true; spin.add(t); for (let s = 0; s < 3; s++) { const sp = new THREE.Mesh(spokeGeo, hub); sp.rotation.x = s * Math.PI / 3; sp.position.x = k % 2 === 0 ? 0.2 : -0.2; spin.add(sp); } steer.add(spin); root.add(steer); wheels.push({ steer, spin }); }
    this.scene.add(root);
    const view = { car, root, body, cabin, paint, wheels, dent: [body, cabin].map(m => ({ mesh: m, orig: m.geometry.attributes.position.array.slice(), acc: new Float32Array(m.geometry.attributes.position.count), dirty: false })), smokeT: 0, pos: new THREE.Vector3(), quat: new THREE.Quaternion(), wasAlive: true };
    return view;
  }
  dent(view, lp, amt, big) {
    if (!(lp[0] === lp[0] && lp[1] === lp[1] && lp[2] === lp[2] && amt === amt)) return;
    const R = 1.05 + Math.min(0.8, amt * 6), cx = -lp[0], cy = 0, cz = -lp[2], cl = Math.hypot(cx, cz) || 1, ix = cx / cl, iz = cz / cl;
    for (const d of view.dent) {
      const p = d.mesh.geometry.attributes.position, col = d.mesh.geometry.attributes.color, a = p.array, c = col.array;
      for (let i = 0; i < p.count; i++) { const dx = a[i * 3] - lp[0], dy = a[i * 3 + 1] - lp[1], dz = a[i * 3 + 2] - lp[2], dd = Math.sqrt(dx * dx + dy * dy * 1.6 + dz * dz); if (dd > R) continue;
        const f = 1 - dd / R, k = f * f * (3 - 2 * f), n = 0.65 + 0.7 * ((Math.sin(i * 12.9898 + lp[0] * 78.233 + lp[2] * 37.7) * 43758.5453) % 1 + 1) % 1; let mv = amt * 3.4 * k * n; if (d.acc[i] + mv > 0.7) mv = Math.max(0, 0.7 - d.acc[i]); d.acc[i] += mv;
        a[i * 3] += ix * mv; a[i * 3 + 2] += iz * mv; a[i * 3 + 1] -= mv * 0.25; const dk = 1 - 0.45 * k * Math.min(1, amt * 9); c[i * 3] = Math.max(0.18, c[i * 3] * dk); c[i * 3 + 1] = Math.max(0.18, c[i * 3 + 1] * dk); c[i * 3 + 2] = Math.max(0.18, c[i * 3 + 2] * dk); }
      p.needsUpdate = true; col.needsUpdate = true; d.dirty = true;
    }
  }
  repair(view) { for (const d of view.dent) { const g = d.mesh.geometry; g.attributes.position.array.set(d.orig); g.attributes.position.needsUpdate = true; g.attributes.color.array.fill(1); g.attributes.color.needsUpdate = true; d.acc.fill(0); g.computeVertexNormals(); d.dirty = false; } }
  // ---------- tracers / debris ----------
  buildTracers() {
    this.tracers = []; const g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.MeshBasicMaterial({ color: 0xffd486, toneMapped: false, transparent: true, opacity: 0.95 });
    for (let i = 0; i < 48; i++) { const t = new THREE.Mesh(g, m); t.visible = false; t.frustumCulled = false; this.scene.add(t); this.tracers.push({ mesh: t, life: 0 }); } this.ti = 0;
  }
  buildDebris() {
    this.debris = []; const g = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.6, metalness: 0.6 })); m.visible = false; m.castShadow = true; this.scene.add(m); this.debris.push({ m, v: new THREE.Vector3(), w: new THREE.Vector3(), life: 0 }); } this.di = 0;
  }
  // ---------- events ----------
  handle(e, viewCar) {
    const S = this.sparks, K = this.smoke, cams = this.camera.position;
    switch (e.t) {
      case 'shot': { const t = this.tracers[this.ti++ % this.tracers.length]; const a = this.tmpV.set(e.from[0], e.from[1], e.from[2]); const dx = e.to[0] - e.from[0], dy = e.to[1] - e.from[1], dz = e.to[2] - e.from[2], len = Math.hypot(dx, dy, dz), L = Math.min(len, 24); if (len < 0.05) break;
        t.mesh.position.set(e.from[0] + dx / len * L / 2, e.from[1] + dy / len * L / 2, e.from[2] + dz / len * L / 2); t.mesh.scale.set(0.045, 0.045, L); t.mesh.lookAt(e.to[0], e.to[1], e.to[2]); t.mesh.visible = true; t.life = 0.05; void a;
        S.emit(e.from[0], e.from[1], e.from[2], dx / len * 6, dy / len * 6, dz / len * 6, 0.07, 1.6, 0.5, 1, 0.82, 0.4, 0.95);
        if (e.hit) { const n = e.hitCar >= 0 ? 4 : 3; for (let i = 0; i < n; i++) S.emit(e.to[0], e.to[1], e.to[2], (Math.random() - 0.5) * 9, 2 + Math.random() * 6, (Math.random() - 0.5) * 9, 0.35 + Math.random() * 0.3, 0.22, 0, 1, 0.68 + Math.random() * 0.2, 0.25, 1, 22, 0.5); if (e.hitCar < 0) K.emit(e.to[0], e.to[1] + 0.2, e.to[2], 0, 0.8, 0, 0.8, 0.5, 1.4, 0.55, 0.5, 0.45, 0.45, -0.3, 1); } break; }
      case 'dent': { const v = this.carViews[e.car]; this.dent(v, e.p, e.amt, e.big); if (e.big) { const p = this.carWorld(v, e.p); for (let i = 0; i < 9; i++) S.emit(p.x, p.y, p.z, (Math.random() - 0.5) * 14, 1 + Math.random() * 7, (Math.random() - 0.5) * 14, 0.4 + Math.random() * 0.4, 0.3, 0, 1, 0.7, 0.28, 1, 24, 0.4); } if (e.car === viewCar) this.shake = Math.min(1.2, this.shake + e.amt * 8 + 0.1); break; }
      case 'crash': { const p = e.pos; for (let i = 0; i < 14; i++) S.emit(p[0], p[1], p[2], (Math.random() - 0.5) * 16, 1 + Math.random() * 8, (Math.random() - 0.5) * 16, 0.35 + Math.random() * 0.5, 0.34, 0, 1, 0.72, 0.3, 1, 24, 0.3); for (let i = 0; i < 4; i++) K.emit(p[0], p[1] + 0.4, p[2], (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3, 1.1, 1.4, 2.5, 0.45, 0.42, 0.4, 0.5, 0, 1.5); const d = Math.hypot(p[0] - cams.x, p[2] - cams.z); if (d < 40) this.shake = Math.min(1.4, this.shake + Math.min(0.7, e.power * 0.03) * (1 - d / 40)); break; }
      case 'boom': { const p = e.pos, c = new THREE.Color(e.color); for (let i = 0; i < 46; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, s = 6 + Math.random() * 16, sq = Math.sqrt(1 - u * u); S.emit(p[0], p[1] + 0.6, p[2], Math.cos(a) * sq * s, Math.abs(u) * s * 0.9 + 3, Math.sin(a) * sq * s, 0.6 + Math.random() * 0.9, 0.4 + Math.random() * 0.4, 0.2, 1, 0.45 + Math.random() * 0.45, 0.12, 1, 14, 0.6); }
        S.emit(p[0], p[1] + 0.8, p[2], 0, 0, 0, 0.35, 5, 14, 1, 0.8, 0.5, 0.95); S.emit(p[0], p[1] + 0.8, p[2], 0, 0, 0, 0.55, 3, 10, 1, 0.45, 0.1, 0.9);
        for (let i = 0; i < 22; i++) K.emit(p[0] + (Math.random() - 0.5) * 2, p[1] + 0.5, p[2] + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 7, 2 + Math.random() * 6, (Math.random() - 0.5) * 7, 1.8 + Math.random() * 1.6, 1.6, 5, 0.12, 0.11, 0.1, 0.8, -1.2, 1.2);
        for (let i = 0; i < 9; i++) { const d = this.debris[this.di++ % this.debris.length]; d.m.visible = true; d.m.position.set(p[0], p[1] + 0.6, p[2]); d.m.scale.set(0.3 + Math.random() * 0.7, 0.15 + Math.random() * 0.3, 0.4 + Math.random() * 0.9); d.m.material.color.copy(i % 3 ? c : new THREE.Color(0x222222)); d.v.set((Math.random() - 0.5) * 16, 6 + Math.random() * 10, (Math.random() - 0.5) * 16); d.w.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); d.life = 4; }
        const dd = Math.hypot(p[0] - cams.x, p[2] - cams.z); if (dd < 70) this.shake = Math.min(1.6, this.shake + 1 - dd / 70); break; }
      case 'respawn': { const v = this.carViews[e.car]; this.repair(v); v.root.visible = true; v.smokeT = 0; v.snap = true; break; }
      case 'pickup': { const p = e.pos; for (let i = 0; i < 20; i++) S.emit(p[0], p[1] + 0.8, p[2], (Math.random() - 0.5) * 5, 2 + Math.random() * 6, (Math.random() - 0.5) * 5, 0.8, 0.3, 0, 0.3, 1, 0.6, 1, 0, 1); break; }
    }
  }
  carWorld(v, lp) { const p = v.car.body.translation(), q = v.car.body.rotation(); this.tmpQ.set(q.x, q.y, q.z, q.w); return new THREE.Vector3(lp[0], lp[1], lp[2]).applyQuaternion(this.tmpQ).add(new THREE.Vector3(p.x, p.y, p.z)); }

  // ---------- per frame ----------
  update(dt, alpha, viewCar, camCtl) {
    this.t += dt; this.alpha = alpha; const S = this.sparks, K = this.smoke;
    for (const v of this.carViews) {
      const car = v.car; v.root.visible = car.alive;
      if (!car.alive) { v.wasAlive = false; continue; }
      const p = car.body.translation(), q = car.body.rotation(), pp = car.prevP, pq = car.prevQ;
      if (v.snap || Math.hypot(p.x - pp[0], p.z - pp[2]) > 6) { v.pos.set(p.x, p.y, p.z); v.quat.set(q.x, q.y, q.z, q.w); v.snap = false; }
      else { v.pos.set(pp[0] + (p.x - pp[0]) * alpha, pp[1] + (p.y - pp[1]) * alpha, pp[2] + (p.z - pp[2]) * alpha); this.tmpQ.set(pq[0], pq[1], pq[2], pq[3]); this.tmpQ2.set(q.x, q.y, q.z, q.w); v.quat.copy(this.tmpQ).slerp(this.tmpQ2, alpha); }
      v.root.position.copy(v.pos); v.root.quaternion.copy(v.quat);
      const vc = car.vc, rem = !!car.remote; if (rem) car.wheelRot += car.fwdSpeed / CAR.wheelR * dt; for (let k = 0; k < 4; k++) { const w = v.wheels[k], cp = vc.wheelChassisConnectionPointCs(k), sl = rem ? 0.4 : vc.wheelSuspensionLength(k); w.steer.position.set(cp.x, cp.y - (sl == null ? CAR.susRest : sl), cp.z); w.steer.rotation.y = k < 2 ? car.steer : 0; w.spin.rotation.x = rem ? -car.wheelRot : -(vc.wheelRotation(k) || 0);
        if (!rem && car.grounded && car.speed > 7 && k > 1 && Math.abs(vc.wheelSideImpulse(k) || 0) > 5.5 && Math.random() < 0.5) { const cpx = vc.wheelContactPoint(k); if (cpx) K.emit(cpx.x, cpx.y + 0.1, cpx.z, (Math.random() - 0.5) * 1.5, 0.6, (Math.random() - 0.5) * 1.5, 0.9, 0.8, 1.8, 0.62, 0.55, 0.45, 0.35, -0.2, 1); } }
      for (const d of v.dent) if (d.dirty) { d.mesh.geometry.computeVertexNormals(); d.dirty = false; }
      v.smokeT -= dt; const hpf = car.hp / MAX_HP;
      if (hpf < 0.5 && v.smokeT <= 0) { v.smokeT = hpf < 0.25 ? 0.03 : 0.07; const e = this.carWorld(v, [0, 0.4, 1.4]); K.emit(e.x, e.y, e.z, (Math.random() - 0.5) * 0.8, 1.6 + Math.random(), (Math.random() - 0.5) * 0.8, 1.3, 0.7, 2.2, hpf < 0.25 ? 0.07 : 0.3, hpf < 0.25 ? 0.07 : 0.28, hpf < 0.25 ? 0.07 : 0.28, 0.65, -0.5, 0.8); if (hpf < 0.25) S.emit(e.x, e.y, e.z, (Math.random() - 0.5), 1.5 + Math.random() * 1.5, (Math.random() - 0.5), 0.45, 0.5, 0.2, 1, 0.5, 0.12, 0.9, -1, 0.5); }
      if (car.boosting) for (const sx of [-0.5, 0.5]) { const e = this.carWorld(v, [sx, 0.1, -2.35]), f = new THREE.Vector3(0, 0, -1).applyQuaternion(v.quat); S.emit(e.x, e.y, e.z, f.x * 9, f.y * 9, f.z * 9, 0.22, 0.75, 0.2, 0.5, 0.7, 1, 0.9, 0, 3); S.emit(e.x, e.y, e.z, f.x * 5, f.y * 5, f.z * 5, 0.3, 0.45, 0.8, 1, 0.55, 0.15, 0.8, 0, 2); }
    }
    for (const t of this.tracers) if (t.life > 0) { t.life -= dt; if (t.life <= 0) t.mesh.visible = false; else t.mesh.material.opacity = 0.95; }
    for (const d of this.debris) if (d.life > 0) { d.life -= dt; d.v.y -= 22 * dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt; if (d.m.position.y < 0.15) { d.m.position.y = 0.15; d.v.y *= -0.35; d.v.x *= 0.7; d.v.z *= 0.7; d.w.multiplyScalar(0.7); } if (d.life <= 0) d.m.visible = false; }
    this.sparks.update(dt); this.smoke.update(dt);
    this.pickups.forEach((g, i) => { const pk = this.sim.pickups[i]; g.visible = pk.cd <= 0; g.rotation.y += dt * 1.8; g.position.y = pk.y + 0.9 + Math.sin(this.t * 2.5 + i) * 0.15; });
    this.updateCamera(dt, viewCar, camCtl);
    this.dome.position.copy(this.camera.position);
    const cx = Math.round(this.camera.position.x), cz = Math.round(this.camera.position.z); this.sun.target.position.set(cx, 0, cz); this.sun.position.set(cx + this.sunDir.x * 120, this.sunDir.y * 120, cz + this.sunDir.z * 120);
  }
  updateCamera(dt, viewCar, ctl) {
    const cam = this.camera, v = this.carViews[viewCar], car = v.car; let tp, tl, fov = 68;
    if (car.alive) {
      const f = new THREE.Vector3(0, 0, 1).applyQuaternion(v.quat), lv = car.body.linvel(), vel = new THREE.Vector3(lv.x, 0, lv.z), sp = vel.length(); this.lastPos = v.pos.clone(); this.orbit = Math.atan2(f.x, f.z);
      const dir = f.clone(); dir.y = 0; dir.normalize(); if (sp > 6) dir.lerp(vel.clone().normalize(), 0.35).normalize();
      const dist = 9.2 + Math.min(3, sp * 0.06) + (car.boosting ? 1.6 : 0); tp = v.pos.clone().addScaledVector(dir, -dist); tp.y = v.pos.y + 3.9 + Math.min(1.2, sp * 0.02); tl = v.pos.clone().addScaledVector(dir, 7); tl.y = v.pos.y + 1.1; fov = 68 + Math.min(14, sp * 0.28) + (car.boosting ? 9 : 0);
      if (ctl && ctl.look) { const a = ctl.look; const cs = Math.cos(a), sn = Math.sin(a); const ox = tp.x - v.pos.x, oz = tp.z - v.pos.z; tp.x = v.pos.x + ox * cs - oz * sn; tp.z = v.pos.z + ox * sn + oz * cs; }
    } else { this.orbit += dt * 0.35; const c = this.lastPos || new THREE.Vector3(); tp = new THREE.Vector3(c.x + Math.sin(this.orbit) * 15, 8, c.z + Math.cos(this.orbit) * 15); tl = c.clone(); tl.y = 1; fov = 62; }
    if (!this.camInit) { this.camPos.copy(tp); this.camLook.copy(tl); this.camInit = true; }
    const kp = 1 - Math.exp(-dt * (car.alive ? 9 : 3)), kl = 1 - Math.exp(-dt * 12); this.camPos.lerp(tp, kp); this.camLook.lerp(tl, kl);
    if (this.camPos.y < 1.2) this.camPos.y = 1.2;
    cam.position.copy(this.camPos); this.shake = Math.max(0, this.shake - dt * 2.6); if (this.shake > 0) { const s = this.shake * 0.28; cam.position.x += (Math.random() - 0.5) * s; cam.position.y += (Math.random() - 0.5) * s; cam.position.z += (Math.random() - 0.5) * s; }
    cam.lookAt(this.camLook); this.fov += (fov - this.fov) * Math.min(1, dt * 4); if (Math.abs(cam.fov - this.fov) > 0.05) { cam.fov = this.fov; cam.updateProjectionMatrix(); this.updateScale(); }
  }
  project(x, y, z, out) { this.tmpV.set(x, y, z).project(this.camera); out.x = (this.tmpV.x * 0.5 + 0.5) * this.w; out.y = (-this.tmpV.y * 0.5 + 0.5) * this.h; out.z = this.tmpV.z; return out; }
  render() { this.renderer.render(this.scene, this.camera); }
}
