import * as THREE from 'three';
import { W, L, PR, MR, GOAL } from './physics.js';

export const COLORS = [0x2bf3ff, 0xff2bd6, 0x5dff9b, 0xffb02b];

export function makeScene() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07030f);
  scene.fog = new THREE.Fog(0x07030f, 40, 90);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xbfb0ff, 0x1a0a30, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(4, 12, 6); scene.add(sun);
  for (const [x, z, c] of [[-7, 6, 0xff2bd6], [7, -6, 0x2bf3ff]]) {
    const l = new THREE.PointLight(c, 90, 30); l.position.set(x, 4, z); scene.add(l);
  }
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.2, ...o });
  const glow = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  const add = (geo, m, x = 0, y = 0, z = 0, parent = scene) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const tex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };

  // playing surface
  const surface = tex(500, 900, (g, w, h) => {
    g.fillStyle = '#dfe9ff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9db0d855';
    for (let y = 12; y < h; y += 25) for (let x = 12; x < w; x += 25) { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }
    g.lineWidth = 6; g.strokeStyle = '#e0289f';
    g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 80, 0, 7); g.stroke();
    g.strokeStyle = '#1976d2';
    for (const y of [0, h]) { g.beginPath(); g.arc(w / 2, y, 135, 0, 7); g.stroke(); }
  });
  add(new THREE.PlaneGeometry(W, L), mat(0xffffff, { map: surface, roughness: 0.25 })).rotation.x = -Math.PI / 2;
  box(W + 1.4, 1.2, L + 1.4, mat(0x1b0d36, { metalness: 0.5 }), 0, -0.62, 0);
  const rail = mat(0x2a1752, { metalness: 0.6 });
  for (const s of [-1, 1]) {
    box(0.6, 0.6, L + 1.2, rail, s * (W / 2 + 0.3), 0.28, 0);
    box(0.07, 0.07, L, glow(s > 0 ? 0x7a2bff : 0x7a2bff), s * (W / 2 + 0.05), 0.55, 0);
    const seg = (W - GOAL) / 2, c = s > 0 ? COLORS[0] : COLORS[1];
    for (const k of [-1, 1]) {
      box(seg, 0.6, 0.6, rail, k * (GOAL / 2 + seg / 2), 0.28, s * (L / 2 + 0.3));
      box(seg, 0.08, 0.08, glow(c), k * (GOAL / 2 + seg / 2), 0.6, s * (L / 2 + 0.05));
    }
    box(GOAL, 0.05, 0.9, mat(0x000000), 0, 0.01, s * (L / 2 + 0.5));
    box(GOAL, 0.12, 0.12, glow(c), 0, 0.05, s * (L / 2 + 0.98));
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(0.8, 4, 0.8, rail, x * (W / 2 - 0.2), -3.2, z * (L / 2 - 0.6));

  // bowling alley around the table
  const carpet = tex(512, 512, (g, w) => {
    g.fillStyle = '#12082a'; g.fillRect(0, 0, w, w);
    let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const c = ['#ff2bd6', '#2bf3ff', '#ffd12b', '#7a2bff'];
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = c[i % 4] + '99'; g.lineWidth = 4; g.save(); g.translate(rnd() * w, rnd() * w); g.rotate(rnd() * 7);
      g.beginPath();
      if (i % 3 === 0) g.arc(0, 0, 10, 0, 7);
      else if (i % 3 === 1) { g.moveTo(-16, 0); g.quadraticCurveTo(-8, -14, 0, 0); g.quadraticCurveTo(8, 14, 16, 0); }
      else { g.moveTo(0, -12); g.lineTo(11, 9); g.lineTo(-11, 9); g.closePath(); }
      g.stroke(); g.restore();
    }
  });
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping; carpet.repeat.set(8, 8);
  add(new THREE.PlaneGeometry(120, 120), new THREE.MeshBasicMaterial({ map: carpet, color: 0x777777 }), 0, -5.2, 0).rotation.x = -Math.PI / 2;
  const wood = mat(0x8a5a2b, { roughness: 0.2 });
  const pinGeo = new THREE.LatheGeometry([[0, 0], [.28, 0], [.45, .5], [.36, 1], [.17, 1.4], [.24, 1.75], [.18, 2], [0, 2.05]].map(a => new THREE.Vector2(...a)), 16);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = sx * (11 + i * 5);
    box(3.6, 0.3, 50, wood, x, -5, -4);
    for (const e of [-2, 2]) box(0.12, 0.1, 50, glow(COLORS[(i + (sx > 0 ? 1 : 0)) % 4]), x + e, -4.9, -4);
    for (let row = 0; row < 4; row++) for (let k = 0; k <= row; k++)
      add(pinGeo, mat(0xf4f0ff), x + (k - row / 2) * 0.85, -4.85, -22 - row * 0.8);
  }

  const mallets = COLORS.map(c => {
    const g = new THREE.Group(); scene.add(g);
    add(new THREE.CylinderGeometry(MR, MR, 0.35, 40), mat(c, { emissive: c, emissiveIntensity: 0.25 }), 0, 0.18, 0, g);
    add(new THREE.CylinderGeometry(0.28, 0.36, 0.55, 24), mat(c), 0, 0.6, 0, g);
    add(new THREE.SphereGeometry(0.31, 24, 16), mat(c), 0, 0.9, 0, g);
    add(new THREE.TorusGeometry(MR - 0.08, 0.05, 8, 40), glow(0xffffff), 0, 0.37, 0, g).rotation.x = Math.PI / 2;
    const ring = add(new THREE.RingGeometry(MR + 0.12, MR + 0.25, 40), glow(c), 0, 0.02, 0, g);
    ring.rotation.x = -Math.PI / 2; g.userData.ring = ring; g.visible = false; return g;
  });
  const puck = new THREE.Group(); scene.add(puck);
  add(new THREE.CylinderGeometry(PR, PR, 0.22, 36), mat(0x16101f), 0, 0.12, 0, puck);
  add(new THREE.TorusGeometry(PR - 0.1, 0.05, 8, 36), glow(0xffd12b), 0, 0.24, 0, puck).rotation.x = Math.PI / 2;

  let view = 1;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    // pull back until every table corner sits inside the frame, below the scoreboard
    for (let d = 18; d < 90; d += 0.5) {
      camera.position.set(0, d * 0.84, view * d * 0.55); camera.lookAt(0, 0, view * 0.6); camera.updateMatrixWorld();
      let ok = true;
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        const v = new THREE.Vector3(x * (W / 2 + 0.6), 0.5, z * (L / 2 + 1)).project(camera);
        if (Math.abs(v.x) > 0.98 || v.y > 0.74 || v.y < -0.82) ok = false;
      }
      if (ok) break;
    }
  }
  addEventListener('resize', resize); resize();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2), hit = new THREE.Vector3();
  return {
    renderer, mallets, puck,
    setView(v) { view = v; resize(); },
    pick(px, py) {
      ray.setFromCamera(new THREE.Vector2(px / innerWidth * 2 - 1, -(py / innerHeight) * 2 + 1), camera);
      return ray.ray.intersectPlane(plane, hit);
    },
    render() { renderer.render(scene, camera); }
  };
}
