// The stadium, ball, rackets, avatars and in-world text panels.
import * as THREE from 'three';
import { COURT, R, netHeight } from './physics.js';

export function makeRenderer(canvas, high) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, high ? 2 : 1.25));
  r.setSize(innerWidth, innerHeight);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.xr.enabled = true;
  if (r.xr.setFoveation) r.xr.setFoveation(0.4);
  return r;
}

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// ---------- court surface: colours and every line painted into one texture (no z-fighting) ----------
function courtTexture(high) {
  const W = 22, L = 40, ppm = high ? 96 : 64; // 22 m x 40 m at 96 px per metre
  return canvasTex(W * ppm, L * ppm, (g, w, h) => {
    const X = x => (x + W / 2) * ppm, Z = z => (z + L / 2) * ppm;
    g.fillStyle = '#2f7a55'; g.fillRect(0, 0, w, h);
    // grain
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = '#2c5fb0';
    g.fillRect(X(-COURT.halfWD - 0.2), Z(-COURT.halfLen - 0.2), (COURT.halfWD * 2 + 0.4) * ppm, (COURT.halfLen * 2 + 0.4) * ppm);
    for (let i = 0; i < 14000; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`; g.fillRect(X(-5.6) + Math.random() * 11.2 * ppm, Z(-12) + Math.random() * 24 * ppm, 2, 2); }
    g.fillStyle = '#f4f6f8'; const lw = 0.05 * ppm;
    const line = (x0, z0, x1, z1) => g.fillRect(X(Math.min(x0, x1)) - lw / 2, Z(Math.min(z0, z1)) - lw / 2, Math.abs(x1 - x0) * ppm + lw, Math.abs(z1 - z0) * ppm + lw);
    const hl = COURT.halfLen, hw = COURT.halfW, hd = COURT.halfWD, sv = COURT.service;
    line(-hd, -hl, hd, -hl); line(-hd, hl, hd, hl); // baselines
    line(-hd, -hl, -hd, hl); line(hd, -hl, hd, hl); // doubles sidelines
    line(-hw, -hl, -hw, hl); line(hw, -hl, hw, hl); // singles sidelines
    line(-hw, -sv, hw, -sv); line(-hw, sv, hw, sv); // service lines
    line(0, -sv, 0, sv); // centre service line
    line(0, -hl, 0, -hl + 0.1); line(0, hl - 0.1, 0, hl); // centre marks
    g.font = `900 ${1.1 * ppm}px system-ui,sans-serif`; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.22)';
    g.save(); g.translate(X(0), Z(15.2)); g.fillText('NEON ALLEY OPEN', 0, 0); g.restore();
    g.save(); g.translate(X(0), Z(-15.2)); g.rotate(Math.PI); g.fillText('NEON ALLEY OPEN', 0, 0); g.restore();
  });
}

function merge(geos) {
  const parts = geos.map(g => g.index ? g.toNonIndexed() : g);
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const arrs = parts.map(p => p.attributes[name].array), n = arrs.reduce((a, b) => a + b.length, 0);
    const buf = new Float32Array(n); let o = 0; for (const a of arrs) { buf.set(a, o); o += a.length; }
    out.setAttribute(name, new THREE.BufferAttribute(buf, parts[0].attributes[name].itemSize));
  }
  return out;
}

export function buildStadium(scene, high) {
  scene.background = new THREE.Color('#0b1226');
  scene.fog = new THREE.Fog('#0d1630', 60, 170);
  // sky dome: dusk gradient
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; void main(){ float h = p.y;
      vec3 c = mix(vec3(.95,.45,.28), vec3(.26,.18,.42), smoothstep(-.02,.18,h));
      c = mix(c, vec3(.03,.05,.13), smoothstep(.15,.6,h));
      float s = fract(sin(dot(floor(p.xz*420.),vec2(12.9898,78.233)))*43758.5453);
      c += step(.9975,s)*smoothstep(.25,.6,h)*.8;
      gl_FragColor = vec4(c,1.); }`,
  }));
  scene.add(sky);

  scene.add(new THREE.HemisphereLight('#bcd2ff', '#1c2a22', 1.1));
  const sun = new THREE.DirectionalLight('#fff3df', 1.9); sun.position.set(-8, 30, 10); scene.add(sun);
  const fill = new THREE.DirectionalLight('#9fb8ff', 0.6); fill.position.set(10, 20, -20); scene.add(fill);

  const tex = courtTexture(high);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(22, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0 }));
  court.rotation.x = -Math.PI / 2; scene.add(court);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(90, 110), new THREE.MeshLambertMaterial({ color: '#1f4a37' }));
  apron.rotation.x = -Math.PI / 2; apron.position.y = -0.02; scene.add(apron);

  // net
  const netTex = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(20,20,24,.95)'; g.lineWidth = 5; g.strokeRect(0, 0, w, h); }, [12.8 / 0.045, 1 / 0.045]);
  const netGeo = new THREE.PlaneGeometry(COURT.netPost * 2, 1, 40, 1);
  const pos = netGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), top = pos.getY(i) > 0; pos.setY(i, top ? netHeight(x) - 0.03 : 0.02); }
  netGeo.computeVertexNormals();
  const netMesh = new THREE.Mesh(netGeo, new THREE.MeshBasicMaterial({ map: netTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
  scene.add(netMesh);
  const white = new THREE.MeshStandardMaterial({ color: '#f5f5f2', roughness: 0.6 });
  const tapeGeo = new THREE.BoxGeometry(COURT.netPost * 2, 0.06, 0.02, 40, 1, 1);
  const tp = tapeGeo.attributes.position;
  for (let i = 0; i < tp.count; i++) tp.setY(i, tp.getY(i) + netHeight(tp.getX(i)) - 0.03);
  tapeGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(tapeGeo, white));
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.9, 0.025), white); strap.position.y = 0.45; scene.add(strap);
  const postMat = new THREE.MeshStandardMaterial({ color: '#1d3b2c', roughness: 0.4, metalness: 0.5 });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.07, 12), postMat); p.position.set(s * COURT.netPost, 0.535, 0); scene.add(p); }

  // advertising boards (one texture, eight boxes)
  const adTex = canvasTex(2048, 128, (g, w, h) => {
    const words = ['NEON ALLEY OPEN', 'IRK SPORTS', 'ACE', 'QUEST LEAGUE', 'GRAND SLAM VR'];
    const cols = ['#0e2e6b', '#13151f', '#6b0e3c'];
    let x = 0, i = 0; while (x < w) { const wd = 410; g.fillStyle = cols[i % 3]; g.fillRect(x, 0, wd, h); g.fillStyle = i % 2 ? '#ffd23a' : '#fff';
      g.font = '900 64px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[i % words.length], x + wd / 2, h / 2 + 3); x += wd; i++; }
  }, [2, 1]);
  const adMat = new THREE.MeshStandardMaterial({ map: adTex, emissive: '#ffffff', emissiveMap: adTex, emissiveIntensity: 0.55, roughness: 0.5 });
  const boards = [[0, 18.6, 20, 0], [0, -18.6, 20, Math.PI], [10.4, 0, 36, -Math.PI / 2], [-10.4, 0, 36, Math.PI / 2]];
  for (const [x, z, len, ry] of boards) { const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.95, 0.12), adMat); b.position.set(x, 0.475, z); b.rotation.y = ry; scene.add(b); }

  // stands: stepped tiers, then the crowd as two instanced meshes
  const ROWS = high ? 14 : 9, stepGeo = new THREE.BoxGeometry(1, 1, 1);
  const tiers = new THREE.InstancedMesh(stepGeo, new THREE.MeshLambertMaterial({ color: '#2a3550' }), ROWS * 4);
  const seats = []; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), v = new THREE.Vector3();
  let ti = 0;
  const sides = [ // [centre offset along normal, length, rotation, normal x, normal z]
    { d: 19.6, len: 24, ry: 0, nx: 0, nz: 1 }, { d: 19.6, len: 24, ry: Math.PI, nx: 0, nz: -1 },
    { d: 11.4, len: 40, ry: Math.PI / 2, nx: 1, nz: 0 }, { d: 11.4, len: 40, ry: -Math.PI / 2, nx: -1, nz: 0 },
  ];
  for (const s of sides) {
    for (let r = 0; r < ROWS; r++) {
      const out = s.d + 1 + r * 0.95, y = 1.0 + r * 0.5;
      v.set(s.nx * out, y / 2, s.nz * out); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.ry); sc.set(s.len + r * 1.9, y, 0.95);
      m.compose(v, q, sc); tiers.setMatrixAt(ti++, m);
      const n = Math.floor((s.len + r * 1.9) / 0.62);
      for (let k = 0; k < n; k++) {
        if (Math.random() < 0.18) continue;
        const t = (k + 0.5) / n - 0.5, along = t * (s.len + r * 1.9);
        // along runs perpendicular to the normal
        seats.push([s.nx * out + (s.nz !== 0 ? along : 0), y, s.nz * out + (s.nx !== 0 ? along : 0), s.ry]);
      }
    }
  }
  scene.add(tiers);
  const N = seats.length;
  const bodyGeo = new THREE.CapsuleGeometry(0.2, 0.32, 2, 6); bodyGeo.translate(0, 0.36, 0);
  const headGeo = new THREE.SphereGeometry(0.12, 7, 5); headGeo.translate(0, 0.86, 0);
  const bodies = new THREE.InstancedMesh(bodyGeo, new THREE.MeshLambertMaterial(), N);
  const heads = new THREE.InstancedMesh(headGeo, new THREE.MeshLambertMaterial(), N);
  const shirt = ['#e8e8e8', '#ff4f6e', '#3b82f6', '#ffd23a', '#22c55e', '#111827', '#f97316', '#a855f7', '#0ea5e9', '#ffffff'];
  const skin = ['#f1c7a5', '#d9a07b', '#a86b45', '#6b4128', '#e8b48f'];
  const c = new THREE.Color();
  const base = new Float32Array(N * 4);
  seats.forEach(([x, y, z, ry], i) => {
    base.set([x, y, z, Math.random() * 6.28], i * 4);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry + Math.PI); v.set(x, y, z); sc.setScalar(0.9 + Math.random() * 0.2);
    m.compose(v, q, sc); bodies.setMatrixAt(i, m); heads.setMatrixAt(i, m);
    bodies.setColorAt(i, c.set(shirt[i * 7 % shirt.length])); heads.setColorAt(i, c.set(skin[i * 3 % skin.length]));
  });
  scene.add(bodies, heads);
  // crowd jumps when a point is won
  let cheerT = 0;
  const crowd = {
    cheer(s = 1) { cheerT = 2.2 * s; },
    update(dt) {
      if (cheerT <= 0) return; cheerT -= dt; const amp = Math.min(1, cheerT) * 0.22, t = performance.now() / 1000;
      for (let i = 0; i < N; i++) {
        bodies.getMatrixAt(i, m); m.decompose(v, q, sc);
        v.y = base[i * 4 + 1] + Math.max(0, Math.sin(t * 11 + base[i * 4 + 3])) * amp;
        m.compose(v, q, sc); bodies.setMatrixAt(i, m); heads.setMatrixAt(i, m);
      }
      bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    },
  };

  // floodlight towers
  const glowTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,245,220,.55)'); r.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#3b4252', metalness: 0.6, roughness: 0.5 });
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fffaf0' });
  for (const [x, z] of [[-30, -38], [30, -38], [-30, 38], [30, 38]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 30, 8), poleMat); pole.position.set(x, 15, z); scene.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 0.4), lampMat); lamp.position.set(x * 0.97, 30.5, z * 0.97); lamp.lookAt(0, 0, 0); scene.add(lamp);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
    glow.scale.setScalar(16); glow.position.copy(lamp.position); scene.add(glow);
  }

  // umpire chair
  const chairMat = new THREE.MeshStandardMaterial({ color: '#16324f', roughness: 0.5 });
  const chair = new THREE.Group();
  for (const [x, z] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 2, 0.07), chairMat); l.position.set(x, 1, z); chair.add(l); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.9), chairMat); seat.position.y = 2; chair.add(seat);
  const umpire = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.45, 3, 8), new THREE.MeshLambertMaterial({ color: '#1e293b' })); umpire.position.y = 2.5; chair.add(umpire);
  const uh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshLambertMaterial({ color: '#d9a07b' })); uh.position.y = 3.0; chair.add(uh);
  chair.position.set(-7.3, 0, 0); scene.add(chair);

  return { crowd };
}

// ---------- ball ----------
export function makeBall(scene) {
  const tex = canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#d7f03c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,200,${Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); }
    g.strokeStyle = '#f7ffe6'; g.lineWidth = 6; g.beginPath();
    for (let x = 0; x <= w; x += 2) { const y = h / 2 + Math.sin(x / w * Math.PI * 4) * h * 0.28; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 20, 14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, emissive: '#3a4a00', emissiveIntensity: 0.5 }));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(R * 1.3, 16), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.003;
  // a soft trail so the ball is easy to follow
  const TN = 10, tpos = new Float32Array(TN * 3);
  const trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3));
  const tcol = new Float32Array(TN * 3); for (let i = 0; i < TN; i++) { const a = 1 - i / TN; tcol.set([0.85 * a, 1 * a, 0.3 * a], i * 3); }
  trailGeo.setAttribute('color', new THREE.BufferAttribute(tcol, 3));
  const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
  trail.frustumCulled = false;
  scene.add(mesh, shadow, trail);
  let roll = 0;
  return {
    mesh,
    show(v) { mesh.visible = shadow.visible = trail.visible = v; },
    set(p, speed, dt) {
      mesh.position.set(p[0], p[1], p[2]);
      roll += speed * dt * 8; mesh.rotation.set(roll, roll * 0.3, 0);
      shadow.position.set(p[0], 0.003, p[2]); const s = Math.max(0.4, 1 - p[1] * 0.12); shadow.scale.setScalar(s); shadow.material.opacity = 0.55 * s;
      tpos.copyWithin(3, 0, (TN - 1) * 3); tpos[0] = p[0]; tpos[1] = p[1]; tpos[2] = p[2];
      trailGeo.attributes.position.needsUpdate = true; trail.visible = mesh.visible && speed > 6;
    },
    resetTrail(p) { for (let i = 0; i < TN; i++) tpos.set(p, i * 3); },
  };
}

// ---------- racket: handle along -Z from the hand, face normal along +X ----------
export const RACKET = { head: 0.47, semiL: 0.165, semiW: 0.13 };
export function makeRacket(color = '#ff2d6f') {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.3 });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.9 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.27, 8), gripMat);
  handle.rotation.x = Math.PI / 2; handle.position.z = -0.08; g.add(handle);
  const butt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), frameMat); butt.rotation.x = Math.PI / 2; butt.position.z = 0.055; g.add(butt);
  for (const s of [-1, 1]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.13), frameMat);
    t.position.set(0, s * 0.03, -0.265); t.rotation.x = s * 0.42; g.add(t);
  }
  const ring = new THREE.TorusGeometry(0.15, 0.009, 6, 40); ring.rotateY(Math.PI / 2); ring.scale(1, RACKET.semiW / 0.15, RACKET.semiL / 0.15);
  const head = new THREE.Mesh(ring, frameMat); head.position.z = -RACKET.head; g.add(head);
  const strTex = canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.save(); c.beginPath(); c.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2); c.clip();
    c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(250,250,240,.95)'; c.lineWidth = 2.2;
    for (let i = 8; i < w; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    c.fillStyle = color; c.font = '900 90px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.globalAlpha = 0.5; c.fillText('A', w / 2, h / 2); c.restore();
  });
  const strGeo = new THREE.PlaneGeometry(RACKET.semiL * 2, RACKET.semiW * 2); strGeo.rotateY(Math.PI / 2);
  const strings = new THREE.Mesh(strGeo, new THREE.MeshBasicMaterial({ map: strTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  strings.position.z = -RACKET.head; g.add(strings);
  const face = new THREE.Object3D(); face.position.z = -RACKET.head; g.add(face); g.userData.face = face;
  return g;
}

// ---------- player avatar (opponent, bot, or yourself on a flat screen) ----------
export function makeAvatar(color, name) {
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color, roughness: 0.6 });
  const skin = new THREE.MeshStandardMaterial({ color: '#d9a07b', roughness: 0.7 });
  const body = new THREE.Group(); g.add(body);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 4, 12), shirt); torso.position.y = 1.2; body.add(torso);
  const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.28, 12), new THREE.MeshStandardMaterial({ color: '#f1f1f1', roughness: 0.7 })); shorts.position.y = 0.86; body.add(shorts);
  const legGeo = new THREE.CapsuleGeometry(0.07, 0.62, 3, 8);
  const legs = [-1, 1].map(s => { const l = new THREE.Mesh(legGeo, skin); l.position.set(s * 0.09, 0.4, 0); body.add(l); return l; });
  const head = new THREE.Group(); g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), skin));
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.1), new THREE.MeshStandardMaterial({ color: '#101114', roughness: 0.15, metalness: 0.6 }));
  visor.position.set(0, 0.01, -0.08); head.add(visor);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 6, 20), shirt); band.rotation.x = Math.PI / 2; band.position.y = 0.04; head.add(band);
  const racket = makeRacket(color); g.add(racket);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin); g.add(hand);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; g.add(blob);
  const tag = textSprite(name, color); g.add(tag);
  let walk = 0;
  return {
    group: g, racket, head, hand,
    setName(n) { tag.material.map.dispose(); tag.material.map = textSprite(n, color).material.map; },
    // head position + quaternion drive the body; the body hangs under the head and turns with its yaw
    pose(hp, hq, rp, rq, op, dt, speed = 0) {
      head.position.copy(hp); head.quaternion.copy(hq);
      const e = new THREE.Euler().setFromQuaternion(hq, 'YXZ');
      body.position.set(hp.x, Math.min(0, hp.y - 1.62), hp.z); body.rotation.y = e.y;
      walk += dt * speed * 7; legs[0].rotation.x = Math.sin(walk) * 0.5 * Math.min(1, speed); legs[1].rotation.x = -legs[0].rotation.x;
      racket.position.copy(rp); racket.quaternion.copy(rq);
      hand.position.copy(op);
      blob.position.set(hp.x, 0.002, hp.z);
      tag.position.set(hp.x, hp.y + 0.45, hp.z);
    },
  };
}

export function textSprite(text, color = '#fff') {
  const t = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = 'rgba(8,12,28,.72)'; g.beginPath(); g.roundRect(4, 14, w - 8, h - 28, 40); g.fill();
    g.strokeStyle = color; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#fff'; g.font = '800 58px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true })); s.scale.set(0.8, 0.2, 1); return s;
}

// a flat panel drawn with the 2D canvas API; redraw only when its contents change
export function makePanel(w, h, pw, ph, opts = {}) {
  const c = document.createElement('canvas'); c.width = pw; c.height = ph; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: !opts.overlay, depthTest: !opts.overlay, side: THREE.DoubleSide, fog: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  if (opts.overlay) mesh.renderOrder = 10;
  let key = '';
  return { mesh, draw(k, fn) { if (k === key) return; key = k; g.clearRect(0, 0, pw, ph); fn(g, pw, ph); tex.needsUpdate = true; } };
}
