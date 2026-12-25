// Surface realism helpers: procedural world-space noise (albedo/roughness breakup, grime) and
// screen-space bump mapping from procedural height, injected into stock MeshStandardMaterials.
import * as THREE from 'three';

const NOISE_GLSL = `
varying vec3 vWp; varying float vWny;
uniform float uDS, uAmp, uRough, uBump, uBS, uGrime;
float _h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float _vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(_h(i), _h(i + vec2(1,0)), f.x), mix(_h(i + vec2(0,1)), _h(i + vec2(1,1)), f.x), f.y); }
float _fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * _vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
vec3 _pn(vec3 sp, vec3 sn, vec2 dh, float fd){
  vec3 sx = normalize(dFdx(sp)), sy = normalize(dFdy(sp)); vec3 r1 = cross(sy, sn), r2 = cross(sn, sx);
  float det = dot(sx, r1) * fd; vec3 g = sign(det) * (dh.x * r1 + dh.y * r2); return normalize(abs(det) * sn - g); }`;

/** o: scale (macro noise 1/m), amp (albedo breakup), rough (roughness breakup), bump (normal strength), bumpScale (1/m), grime (wall dirt toward the ground) */
export function detail(mat, o = {}) {
  const U = { uDS: o.scale ?? 0.06, uAmp: o.amp ?? 0.22, uRough: o.rough ?? 0.25, uBump: o.bump ?? 0.5, uBS: o.bumpScale ?? 14, uGrime: o.grime ?? 0 };
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, rd) => {
    prev?.(sh, rd);
    for (const k in U) sh.uniforms[k] = { value: U[k] };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying float vWny;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 _w = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _w = instanceMatrix * _w;
        #endif
        vWp = (modelMatrix * _w).xyz; vWny = normalize(mat3(modelMatrix) * objectNormal).y;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + NOISE_GLSL)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 _cp = abs(vWny) > 0.6 ? vWp.xz : vec2(vWp.x + vWp.z, vWp.y);
        float _m = _fbm(_cp * uDS), _m2 = _fbm(_cp * uDS * 3.7 + 9.0);
        diffuseColor.rgb *= 1.0 + (_m - 0.5) * uAmp * 2.0 + (_m2 - 0.5) * uAmp;
        float _gr = uGrime * (1.0 - smoothstep(0.0, 14.0, vWp.y)) * (0.4 + 0.6 * _m2);
        diffuseColor.rgb *= 1.0 - _gr * 0.55;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (_m - 0.5) * uRough + _gr * 0.25, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          float _hh = _fbm(_cp * uBS), _fw = fwidth(_cp.x) * uBS;
          float _aa = (1.0 - smoothstep(0.25, 0.9, _fw)) / (1.0 + length(vViewPosition) * 0.012);
          normal = _pn(-vViewPosition, normal, vec2(dFdx(_hh), dFdy(_hh)) * uBump * _aa * 6.0, faceDirection);
        }`);
  };
  mat.customProgramCacheKey = () => 'detail';
  return mat;
}
