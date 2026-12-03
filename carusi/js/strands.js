// Hero: a curtain of silky strands that part around the cursor / finger.
import * as THREE from 'three';

const canvas = document.querySelector('.strands');
const hero = document.querySelector('.hero');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = innerWidth <= 800;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
} catch (e) { canvas.remove(); }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.75 : 2));
  renderer.setClearColor(0x0e1612, 1);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 10);
  cam.position.z = 1;

  const N = mobile ? 1300 : 2800, S = 34;
  const verts = N * S * 2;
  const aRoot = new Float32Array(verts * 3);
  const aT = new Float32Array(verts);
  const aSeed = new Float32Array(verts);
  let v = 0;
  for (let i = 0; i < N; i++) {
    // cluster strands into locks, more density to the right on desktop
    const lock = Math.floor(Math.random() * (mobile ? 22 : 40));
    const u = (lock + Math.random() * 1.4) / (mobile ? 22 : 40);
    const rx = mobile ? -1.15 + u * 2.3 : -0.35 + Math.pow(u, 0.85) * 1.55;
    const ry = 1.08 + Math.random() * 0.12;
    const len = 1.7 + Math.random() * 0.9;
    const seed = Math.random();
    for (let s = 0; s < S; s++) {
      for (let k = 0; k < 2; k++) {
        aRoot[v * 3] = rx; aRoot[v * 3 + 1] = ry; aRoot[v * 3 + 2] = len;
        aT[v] = (s + k) / S;
        aSeed[v] = seed + lock * 0.013;
        v++;
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
  geo.setAttribute('aRoot', new THREE.BufferAttribute(aRoot, 3));
  geo.setAttribute('aT', new THREE.BufferAttribute(aT, 1));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(aSeed, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);

  const uniforms = {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uMouse: { value: new THREE.Vector2(9, 9) },
    uVel: { value: new THREE.Vector2() },
    uRadius: { value: mobile ? 0.34 : 0.26 },
    uScroll: { value: 0 },
    uReveal: { value: 0 },
    uMobile: { value: mobile ? 1 : 0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 aRoot; attribute float aT; attribute float aSeed;
      uniform float uTime, uAspect, uRadius, uScroll, uReveal, uMobile;
      uniform vec2 uMouse, uVel;
      varying float vA; varying float vShade; varying float vSheen;
      void main(){
        float t = aT;
        float sd = aSeed * 6.2831;
        float x = aRoot.x * (uMobile > .5 ? uAspect : uAspect);
        float y = aRoot.y - t * aRoot.z * mix(.2, 1., uReveal);
        // lock-level flow + fine strand wiggle, stronger toward the tips
        float flow = sin(t * 2.6 + uTime * .45 + sd) * .07 + sin(t * 6.5 - uTime * .7 + sd * 3.) * .018;
        x += flow * t;
        x += sin(y * 1.5 + uTime * .3) * .09 * t;
        // scroll: the curtain parts outward
        x += (x - .35 * uAspect) * uScroll * .35 * t;
        // comb: push away from the pointer, drag along with its velocity
        vec2 d = vec2(x, y) - uMouse;
        float f = exp(-dot(d, d) / (uRadius * uRadius));
        float tipW = smoothstep(.0, .35, t);
        x += sign(d.x) * f * .2 * tipW + uVel.x * f * .55 * tipW;
        y += uVel.y * f * .25 * tipW - f * .03 * tipW;
        gl_Position = vec4(x / uAspect, y, 0., 1.);
        float h = fract(sin(aSeed * 91.7) * 4375.5);
        vA = (.05 + .32 * h) * smoothstep(0., .06, t) * (1. - smoothstep(.82, 1., t)) * uReveal;
        vShade = clamp(h * .7 + t * .35, 0., 1.);
        vSheen = pow(max(0., sin(y * 2.4 - uTime * .55 + x * .5 + aSeed)), 14.) + f * .6;
      }`,
    fragmentShader: /* glsl */`
      varying float vA; varying float vShade; varying float vSheen;
      void main(){
        vec3 deep = vec3(.42, .29, .13);
        vec3 gold = vec3(.83, .68, .40);
        vec3 cham = vec3(.97, .88, .70);
        vec3 c = mix(deep, gold, vShade);
        c = mix(c, cham, clamp(vSheen, 0., 1.) * .85);
        gl_FragColor = vec4(c, vA * (1. + vSheen * 1.6));
      }`
  });
  scene.add(new THREE.LineSegments(geo, mat));

  // pointer
  const target = new THREE.Vector2(9, 9), m = new THREE.Vector2(9, 9), last = new THREE.Vector2(9, 9);
  let lastMove = -1e9, userActive = false;
  const toWorld = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    return [((cx - r.left) / r.width * 2 - 1) * uniforms.uAspect.value, -((cy - r.top) / r.height * 2 - 1)];
  };
  hero.addEventListener('pointermove', e => {
    const [x, y] = toWorld(e.clientX, e.clientY);
    target.set(x, y); lastMove = performance.now(); userActive = true;
  }, { passive: true });
  hero.addEventListener('pointerdown', e => {
    const [x, y] = toWorld(e.clientX, e.clientY);
    target.set(x, y); m.set(x, y); last.set(x, y); lastMove = performance.now(); userActive = true;
  }, { passive: true });

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    uniforms.uAspect.value = w / h;
  }
  resize();
  addEventListener('resize', resize);

  let visible = true, start = performance.now();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(hero);

  // reveal after intro
  const reveal = () => {
    const t0 = performance.now();
    const step = () => {
      const k = Math.min(1, (performance.now() - t0) / 2200);
      uniforms.uReveal.value = 1 - Math.pow(1 - k, 3);
      if (k < 1) requestAnimationFrame(step);
    };
    step();
  };
  if (reduce) uniforms.uReveal.value = 1;
  else addEventListener('carusi:intro', reveal, { once: true });
  setTimeout(() => { if (uniforms.uReveal.value === 0) reveal(); }, 3600);

  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    if (!visible) return;
    const now = performance.now();
    const time = (now - start) / 1000;
    uniforms.uTime.value = reduce ? 4 : time;

    // idle "ghost comb" until the visitor interacts (and again after a pause)
    if (!userActive || now - lastMove > 4500) {
      const a = uniforms.uAspect.value;
      const cx = mobile ? 0 : .45 * a;
      target.set(cx + Math.sin(time * .5) * a * (mobile ? .6 : .45), Math.sin(time * .83) * .45);
    }
    m.lerp(target, .12);
    const vel = m.clone().sub(last);
    uniforms.uVel.value.lerp(vel.multiplyScalar(6).clampLength(0, .6), .2);
    last.copy(m);
    uniforms.uMouse.value.copy(m);

    const sc = Math.min(1, scrollY / innerHeight);
    uniforms.uScroll.value = sc;

    renderer.render(scene, cam);
    if (!reduce) raf = requestAnimationFrame(loop);
  }
  loop();
}
