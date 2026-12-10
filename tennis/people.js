// Animated players (CC0 Quaternius mannequin), the umpire, ball kids and courtside props.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from './vendor/jsm/utils/SkeletonUtils.js';
import { loadBin } from './stadium.js';
import { makeRacket, textSprite } from './scene.js';

let base = null;
export const ready = new GLTFLoader().loadAsync('./assets/player.glb').then(g => { base = g; return g; }).catch(e => { console.warn('player model failed', e); return null; });

const bn = n => THREE.PropertyBinding.sanitizeNodeName(n);
const UP = new THREE.Vector3(0, 1, 0);
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

// rotate `bone` so the chain end moves toward `target` (one CCD step), with a little damping
function aim(bone, end, target, k = 1) {
  bone.getWorldPosition(v1); end.getWorldPosition(v2);
  const from = v2.sub(v1).normalize(), to = v3.copy(target).sub(v1).normalize();
  q1.setFromUnitVectors(from, to); if (k < 1) q1.slerp(q2.identity(), 1 - k);
  bone.getWorldQuaternion(q2); q2.premultiply(q1);
  bone.parent.getWorldQuaternion(v1q); v1q.invert(); bone.quaternion.copy(v1q.multiply(q2));
  bone.updateMatrixWorld(true);
}
const v1q = new THREE.Quaternion();
function ik(upper, lower, hand, target) { for (let i = 0; i < 4; i++) { aim(lower, hand, target, 0.9); aim(upper, hand, target, 0.8); } }

export function makePerson(color, name) {
  const g = new THREE.Group();
  const racket = makeRacket(color); g.add(racket);
  const tag = textSprite(name, color); g.add(tag);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.45, 24), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  blob.rotation.x = -Math.PI / 2; g.add(blob);
  const p = { group: g, racket, mixer: null, body: null, bones: {}, actions: {}, cur: null, yaw: 0, celebrateT: 0, hand: new THREE.Vector3(), off: new THREE.Vector3() };
  p.setName = n => { tag.material.map.dispose(); tag.material.map = textSprite(n, color).material.map; };
  const build = gl => {
    if (!gl) return;
    const body = cloneSkinned(gl.scene);
    const shirt = new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.1 });
    const joints = new THREE.MeshStandardMaterial({ color: '#20232b', roughness: 0.35, metalness: 0.4 });
    body.traverse(o => { if (o.isMesh) { o.material = o.material.name === 'M_Main' ? shirt : joints; o.castShadow = true; o.frustumCulled = false; } });
    g.add(body); p.body = body;
    for (const n of ['DEF-upper_arm.R', 'DEF-forearm.R', 'DEF-hand.R', 'DEF-upper_arm.L', 'DEF-forearm.L', 'DEF-hand.L', 'DEF-spine.003', 'DEF-head', 'DEF-neck', 'DEF-spine.001']) p.bones[n] = body.getObjectByName(bn(n));
    p.mixer = new THREE.AnimationMixer(body);
    for (const c of gl.animations) p.actions[c.name] = p.mixer.clipAction(c);
    play(p, 'Sword_Idle', 0);
  };
  ready.then(build);

  // hp/hq: head pose; rp/rq: racket pose (world); op: off hand. speed in m/s.
  p.pose = (hp, hq, rp, rq, op, dt, speed = 0, opts = {}) => {
    const e = new THREE.Euler().setFromQuaternion(hq, 'YXZ');
    let dy = e.y - p.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); p.yaw += dy * Math.min(1, dt * 10);
    racket.position.copy(rp); racket.quaternion.copy(rq);
    blob.position.set(hp.x, 0.003, hp.z);
    tag.position.set(hp.x, hp.y + 0.5, hp.z);
    if (!p.body) return;
    // the model faces +z; a head yaw of 0 looks toward -z, so turn it around
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    p.body.position.set(hp.x + fx * 0.08, Math.min(0, hp.y - 1.6) * 0.6, hp.z + fz * 0.08);
    p.body.rotation.y = p.yaw + Math.PI;
    p.celebrateT -= dt;
    const want = p.celebrateT > 0 ? 'Jump_Loop' : speed > 3.2 ? 'Sprint_Loop' : speed > 0.9 ? 'Jog_Fwd_Loop' : 'Sword_Idle';
    if (want !== p.cur) play(p, want, 0.22);
    const a = p.actions[p.cur]; if (a && (p.cur === 'Jog_Fwd_Loop' || p.cur === 'Sprint_Loop')) a.timeScale = Math.max(0.6, speed / (p.cur === 'Sprint_Loop' ? 5 : 2.4));
    p.mixer.update(dt);
    p.body.updateMatrixWorld(true);
    if (p.celebrateT > 0) return;
    // turn the shoulders toward the racket, then reach both hands
    const b = p.bones;
    const sp = b['DEF-spine.003'];
    if (sp) {
      sp.getWorldPosition(v1); const rx = rp.x - v1.x, rz = rp.z - v1.z;
      const twist = Math.atan2(rx, rz) - (p.yaw + Math.PI);
      const tw = Math.atan2(Math.sin(twist), Math.cos(twist)) * 0.25;
      sp.rotateY(Math.max(-0.6, Math.min(0.6, tw))); sp.updateMatrixWorld(true);
    }
    const [ua, fa, hd] = opts.left ? ['DEF-upper_arm.L', 'DEF-forearm.L', 'DEF-hand.L'] : ['DEF-upper_arm.R', 'DEF-forearm.R', 'DEF-hand.R'];
    if (b[ua] && b[fa] && b[hd]) ik(b[ua], b[fa], b[hd], p.hand.copy(rp));
    const [ua2, fa2, hd2] = opts.left ? ['DEF-upper_arm.R', 'DEF-forearm.R', 'DEF-hand.R'] : ['DEF-upper_arm.L', 'DEF-forearm.L', 'DEF-hand.L'];
    if (b[ua2] && b[fa2] && b[hd2] && op) ik(b[ua2], b[fa2], b[hd2], p.off.copy(op));
    // head follows the real head's pitch
    const hb = b['DEF-head']; if (hb) { hb.rotateX(-e.x * 0.5); hb.updateMatrixWorld(true); }
  };
  p.celebrate = () => { p.celebrateT = 1.6; };
  return p;
}
function play(p, name, fade) {
  const next = p.actions[name]; if (!next) return;
  const prev = p.cur && p.actions[p.cur];
  next.reset().setEffectiveWeight(1).play();
  if (prev && prev !== next) prev.crossFadeTo(next, fade, false);
  p.cur = name;
}

// ---------- umpire, ball kids, benches and TV cameras ----------
export function courtside(scene) {
  const g = new THREE.Group(); scene.add(g);
  const navy = new THREE.MeshStandardMaterial({ color: '#16324f', roughness: 0.45, metalness: 0.2 });
  const white = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.5 });
  const black = new THREE.MeshStandardMaterial({ color: '#16181d', roughness: 0.4, metalness: 0.5 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cfd6df', roughness: 0.2, metalness: 1 });
  // umpire's chair: a proper tall chair with a ladder and a canopy
  const chair = new THREE.Group(); chair.position.set(-7.0, 0, 0); g.add(chair);
  for (const [x, z] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 8), chrome); l.position.set(x, 1.05, z); chair.add(l); }
  for (let i = 1; i < 6; i++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 6), chrome); r.rotation.z = Math.PI / 2; r.position.set(0, i * 0.35, -0.4); chair.add(r); }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 1.0), navy); seat.position.y = 2.1; chair.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.08), navy); back.position.set(0, 2.55, -0.48); chair.add(back);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.35, 0.3), navy); desk.position.set(0, 2.35, 0.45); chair.add(desk);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.3), white); canopy.position.y = 3.65; chair.add(canopy);
  for (const x of [-0.55, 0.55]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.15, 6), chrome); p.position.set(x, 3.07, -0.55); chair.add(p); }
  chair.rotation.y = Math.PI / 2; // facing the court (+x)
  chair.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // player benches on the other side of the net
  for (const s of [-1, 1]) {
    const bench = new THREE.Group(); bench.position.set(7.6, 0, s * 1.6); g.add(bench);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 1.8), navy); top.position.y = 0.48; bench.add(top);
    const backr = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 1.8), navy); backr.position.set(0.3, 0.8, 0); bench.add(backr);
    for (const z of [-0.8, 0.8]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.48, 0.05), chrome); leg.position.set(0, 0.24, z); bench.add(leg); }
    const towel = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.5), white); towel.position.set(0, 0.54, -0.4); bench.add(towel);
    const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.7, 4, 10), new THREE.MeshStandardMaterial({ color: s > 0 ? '#ff2d6f' : '#19b8ff', roughness: 0.5 })); bag.rotation.x = Math.PI / 2; bag.position.set(-0.05, 0.16, 0.3); bench.add(bag);
    const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), new THREE.MeshStandardMaterial({ color: '#d7f03c', roughness: 0.4 })); cooler.position.set(0.1, 0.25, s * 1.25); bench.add(cooler);
  }
  // broadcast cameras on tripods behind each baseline and at the side
  for (const [x, z, ry] of [[-7, 19.2, 0], [7, -19.2, Math.PI], [9.6, 9, Math.PI / 2], [-9.6, -9, -Math.PI / 2]]) {
    const cam = new THREE.Group(); cam.position.set(x, 0, z); cam.rotation.y = ry; g.add(cam);
    for (let i = 0; i < 3; i++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.5, 6), black); const a = i / 3 * Math.PI * 2; leg.position.set(Math.cos(a) * 0.25, 0.72, Math.sin(a) * 0.25); leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); cam.add(leg); }
    const bodyC = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.6), black); bodyC.position.y = 1.55; cam.add(bodyC);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.55, 16), black); lens.rotation.x = Math.PI / 2; lens.position.set(0, 1.55, -0.55); cam.add(lens);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.085, 16), new THREE.MeshStandardMaterial({ color: '#10243a', roughness: 0.05, metalness: 1 })); glass.position.set(0, 1.55, -0.83); glass.rotation.y = Math.PI; cam.add(glass);
    const tally = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2020' })); tally.position.set(0.1, 1.74, -0.2); cam.add(tally);
  }
  // baked umpire and ball kids (static poses, one draw call each)
  const kidSpots = [[6.6, 0.35, -Math.PI / 2], [6.6, -0.35, -Math.PI / 2], [-3.8, 17.9, Math.PI], [3.8, 17.9, Math.PI], [-3.8, -17.9, 0], [3.8, -17.9, 0]];
  loadBin('./assets/umpire.bin').then(geo => {
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, color: '#2a4a7a', roughness: 0.5 }));
    m.position.set(-7.05, 1.62, 0.1); m.rotation.y = Math.PI / 2; m.castShadow = true; g.add(m);
  });
  loadBin('./assets/kid.bin').then(geo => {
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, color: '#7c3aed', roughness: 0.5 }), kidSpots.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    kidSpots.forEach(([x, z, ry], i) => { q.setFromAxisAngle(UP, ry); m4.compose(new THREE.Vector3(x, 0, z), q, new THREE.Vector3(0.8, 0.8, 0.8)); im.setMatrixAt(i, m4); });
    g.add(im);
  });
  return g;
}
