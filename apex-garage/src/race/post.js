// Race graphics: live cube-map reflections, cinematic grade pass, contact shadows, wet puddles.
import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { canvasTex } from './tracks.js';

/* ───────── cinematic grade (after tone mapping): vignette, contrast, saturation, CA, grain ───────── */
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, time: { value: 0 }, vignette: { value: 0.32 }, contrast: { value: 1.08 },
    saturation: { value: 1.12 }, lift: { value: new THREE.Vector3(0, 0, 0) }, gain: { value: new THREE.Vector3(1, 1, 1) },
    ca: { value: 0 }, grain: { value: 0.035 }, flash: { value: 0 }
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, vignette, contrast, saturation, ca, grain, flash; uniform vec3 lift, gain; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      // chromatic aberration grows toward the edges (speed effect)
      vec2 off = d * ca * r2 * 2.0;
      vec3 c = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      c = c * gain + lift * (1.0 - c);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c = (c - 0.5) * contrast + 0.5;
      c *= 1.0 - vignette * smoothstep(0.08, 0.62, r2 * 1.6);
      c += (hash(vUv * 731.0 + time) - 0.5) * grain;
      c = mix(c, vec3(1.0), flash);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`
};
export const GRADES = {
  city: { lift: [0.0, 0.0, 0.025], gain: [1.0, 0.98, 1.04], saturation: 1.18, contrast: 1.1, vignette: 0.38 },
  coast: { lift: [0.02, 0.008, 0.0], gain: [1.05, 1.0, 0.94], saturation: 1.1, contrast: 1.06, vignette: 0.3 },
  docks: { lift: [0.01, 0.0, 0.03], gain: [1.02, 0.97, 1.03], saturation: 1.1, contrast: 1.1, vignette: 0.36 }
};
export function createGradePass() {
  const p = new ShaderPass(GradeShader);
  p.enabled = false;
  p.setTheme = (id) => {
    const g = GRADES[id] || GRADES.city, u = p.uniforms;
    u.lift.value.set(...g.lift); u.gain.value.set(...g.gain);
    u.saturation.value = g.saturation; u.contrast.value = g.contrast; u.vignette.value = g.vignette;
  };
  return p;
}

/* ───────── screen-space ambient occlusion (alchemy-style, depth only): contact darkening in creases, under cars, along walls ───────── */
const AoShader = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, near: { value: 0.25 }, far: { value: 2400 }, proj: { value: new THREE.Vector2(1, 1) }, res: { value: new THREE.Vector2(1, 1) }, radius: { value: 1.6 }, strength: { value: 0.85 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `#include <packing>
    uniform sampler2D tDiffuse, tDepth; uniform float near, far, radius, strength; uniform vec2 proj, res; varying vec2 vUv;
    float vz(vec2 uv){ return perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
    vec3 vp(vec2 uv, float z){ return vec3((uv * 2.0 - 1.0) * vec2(-z / proj.x, -z / proj.y), z); }
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    void main(){
      vec4 col = texture2D(tDiffuse, vUv);
      float d0 = texture2D(tDepth, vUv).x;
      if (d0 > 0.99999) { gl_FragColor = col; return; }
      float z = perspectiveDepthToViewZ(d0, near, far);
      if (-z > 90.0) { gl_FragColor = col; return; }
      vec3 P = vp(vUv, z);
      vec3 n = normalize(cross(dFdx(P), dFdy(P)));
      float rot = ign(gl_FragCoord.xy) * 6.2831853, occ = 0.0;
      float rpx = radius * proj.y * 0.5 * res.y / -z; // world radius in pixels
      rpx = clamp(rpx, 2.0, 90.0);
      for (int i = 0; i < 12; i++) {
        float t = (float(i) + 0.5) / 12.0, a = rot + float(i) * 2.399963;
        vec2 uv = vUv + vec2(cos(a), sin(a)) * t * rpx / res;
        vec3 S = vp(uv, vz(uv)); vec3 v = S - P; float vv = dot(v, v);
        occ += max(0.0, dot(v, n) - 0.02 * -z * 0.05) / (vv + 0.0025) * smoothstep(radius * 2.0, radius * 0.5, sqrt(vv));
      }
      float ao = 1.0 - clamp(occ / 12.0 * radius * strength * 1.4, 0.0, 0.85);
      float l = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
      ao = mix(ao, 1.0, smoothstep(1.2, 4.0, l)); // never darken lights and emissives
      ao = mix(ao, 1.0, smoothstep(40.0, 90.0, -z));
      gl_FragColor = vec4(col.rgb * ao, col.a);
    }`
};
export function createAoPass(camera) {
  const p = new ShaderPass(AoShader);
  p.enabled = false;
  const base = p.render.bind(p);
  p.render = function (renderer, writeBuffer, readBuffer, dt, mask) {
    const u = this.uniforms, sz = renderer.getDrawingBufferSize(new THREE.Vector2());
    u.tDepth.value = readBuffer.depthTexture;
    if (!u.tDepth.value) return;
    u.near.value = camera.near; u.far.value = camera.far;
    u.proj.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]);
    u.res.value.copy(sz);
    base(renderer, writeBuffer, readBuffer, dt, mask);
  };
  return p;
}

/* ───────── live reflections: a cube camera that follows the player ───────── */
export function createReflections(renderer) {
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: false });
  const cam = new THREE.CubeCamera(0.5, 600, rt);
  let n = 0;
  return {
    texture: rt.texture,
    enabled: true,
    // one cube face per frame (full refresh every 6 frames), vehicles hidden: ~1 small extra render/frame
    update(scene, pos, hide, staticEnv) {
      if (!this.enabled) return;
      const face = n++ % 6;
      if (face === 0) { cam.position.set(pos.x, pos.y + 1.2, pos.z); cam.updateMatrixWorld(true); }
      hide.forEach((o) => (o.visible = false));
      const fog = scene.fog; scene.fog = null; // reflections read clearer without fog
      const env = scene.environment; scene.environment = staticEnv || null; // no feedback loop
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt, face);
      renderer.render(scene, cam.children[face]);
      renderer.setRenderTarget(prev);
      scene.environment = env; scene.fog = fog;
      hide.forEach((o) => (o.visible = true));
      if (face === 5) rt.texture.needsPMREMUpdate = true;
    },
    dispose() { rt.dispose(); }
  };
}

/* ───────── soft contact shadow under each vehicle ───────── */
let shadowTex = null;
export function contactShadow(size, bike) {
  shadowTex ||= canvasTex(128, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(0,0,0,.92)'); gr.addColorStop(0.55, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.scale(1, h / w); g.fillStyle = gr; g.fillRect(0, 0, w, w); g.restore();
  });
  shadowTex.wrapS = shadowTex.wrapT = THREE.ClampToEdgeWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: shadowTex, transparent: true, depthWrite: false, opacity: bike ? 0.55 : 0.8,
    polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8
  }));
  m.rotation.x = -Math.PI / 2;
  m.scale.set(size.x * (bike ? 1.6 : 1.3), size.z * 1.15, 1);
  m.position.y = 0.05;
  m.renderOrder = 1;
  return m;
}

/* ───────── wet-road puddles (roughness map) ───────── */
let puddleTex = null;
export function puddles() {
  puddleTex ||= canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = 'rgb(150,150,150)'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgb(8,8,8)'); gr.addColorStop(0.7, 'rgb(25,25,25)'); gr.addColorStop(1, 'rgba(150,150,150,0)');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * (0.4 + Math.random() * 0.5), Math.random() * 3, 0, 7); g.fill();
    }
  }, { srgb: false, repeat: [1, 0.35] });
  return puddleTex;
}
