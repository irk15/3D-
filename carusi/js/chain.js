// Permanent jewellery: a 3D cable-chain bracelet you can turn and re-metal.
import * as THREE from 'three';
import { RoomEnvironment } from '../vendor/RoomEnvironment.js';

const canvas = document.querySelector('.chain');
const stage = document.querySelector('.jw-stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { stage.classList.add('no-gl'); }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  cam.position.set(0, 0, 7.2);

  const key = new THREE.DirectionalLight(0xfff1d6, 2.2); key.position.set(3, 4, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xd4ad66, 1.4); rim.position.set(-4, -2, -3); scene.add(rim);

  const METALS = {
    silver: { color: new THREE.Color('#e9ecef'), rough: 0.18 },
    gold: { color: new THREE.Color('#f5c66a'), rough: 0.2 },
    filled: { color: new THREE.Color('#dba862'), rough: 0.3 }
  };
  const mat = new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.2, color: METALS.gold.color.clone(), clearcoat: 0.4, clearcoatRoughness: 0.2 });

  const bracelet = new THREE.Group();
  scene.add(bracelet);

  // cable chain links
  const R = 1.45, count = 34;
  const linkGeo = new THREE.TorusGeometry(0.15, 0.04, 14, 36);
  linkGeo.scale(1.55, 1, 1);
  const links = new THREE.InstancedMesh(linkGeo, mat, count);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    pos.set(Math.cos(a) * R, Math.sin(a) * R, 0);
    q.setFromAxisAngle(Z, a + Math.PI / 2);                 // long axis along the tangent
    if (i % 2) { q2.setFromAxisAngle(X, Math.PI / 2); q.multiply(q2); } // alternate links interlock
    m4.compose(pos, q, one);
    links.setMatrixAt(i, m4);
  }
  bracelet.add(links);

  // tiny weld ring + a disc charm
  const charm = new THREE.Group();
  const jump = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 12, 28), mat);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 48), mat);
  disc.rotation.x = Math.PI / 2;
  disc.position.y = -0.3;
  jump.position.y = -0.08;
  charm.add(jump, disc);
  charm.position.set(0, -R - 0.05, 0.02);
  bracelet.add(charm);

  bracelet.rotation.set(-1.05, 0, 0.18);

  // interaction: drag with inertia, idle spin
  let rotY = 0.4, velY = 0, dragging = false, px = 0, tilt = -1.05, tiltVel = 0, py = 0;
  stage.addEventListener('pointerdown', e => { dragging = true; px = e.clientX; py = e.clientY; stage.setPointerCapture(e.pointerId); stage.style.cursor = 'grabbing'; });
  stage.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - px, dy = e.clientY - py; px = e.clientX; py = e.clientY;
    velY = dx * 0.008; tiltVel = dy * 0.004;
  });
  const end = () => { dragging = false; stage.style.cursor = ''; };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);

  // metal switch
  let targetMetal = METALS.gold;
  document.querySelectorAll('[data-metal]').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('[data-metal]').forEach(x => x.setAttribute('aria-checked', x === b ? 'true' : 'false'));
    targetMetal = METALS[b.dataset.metal];
    velY += 0.12; // a little flourish
    if (!running) frame();
  }));

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  let visible = false, running = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !running) loop(); }, { rootMargin: '100px' }).observe(stage);

  function frame() {
    if (!dragging) {
      velY *= 0.94; tiltVel *= 0.9;
      if (!reduce) rotY += 0.0035;
      tilt += (-1.05 - tilt) * 0.03;
    }
    rotY += velY; tilt = Math.max(-1.6, Math.min(-0.2, tilt + tiltVel));
    bracelet.rotation.x = tilt;
    bracelet.rotation.z = rotY;
    charm.rotation.z = -rotY * 0.0; // charm stays with its link
    mat.color.lerp(targetMetal.color, 0.08);
    mat.roughness += (targetMetal.rough - mat.roughness) * 0.08;
    renderer.render(scene, cam);
  }
  function loop() {
    running = visible;
    if (!visible) return;
    frame();
    requestAnimationFrame(loop);
  }
  frame();
}
