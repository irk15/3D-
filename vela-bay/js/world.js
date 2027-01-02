// City rendering: sky, materials, instanced buildings and props with two levels of detail.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const U = { time: { value: 0 }, night: { value: 0 }, wet: { value: 0 } };   // shared shader inputs
const V = THREE.Vector3;
const FLAT = {            // roughness, metalness, glow
  metal: [.42, .55, 0], dark: [.6, .1, 0], emis: [.6, 0, 1], red: [.5, 0, .9], paint: [.75, 0, 0], awning: [.85, 0, 0],
  skin: [.8, 0, 0], tyre: [.9, 0, 0], cglass: [.06, .2, 0], water: [.08, 0, 0]
};
const FLATCOL = { metal: [.55, .57, .6], dark: [.06, .065, .07], emis: [1, .85, .6], red: [1, .05, .03], paint: [.9, .9, .88], awning: [1, 1, 1], skin: [1, 1, 1], tyre: [.03, .03, .03], cglass: [.02, .025, .03], water: [.03, .13, .16] };
const TINTS = [[1, 1, 1], [1, .93, .84], [.86, .9, .97], [1, .86, .74], [.9, .98, .9], [1, .97, .8], [.82, .8, .82], [1, .9, .9]];
const CARS = [0xd9dcdf, 0x17181b, 0x8d9297, 0x9c1717, 0x1b3f7a, 0xe9e6dc, 0x245243, 0x5a6470].map(c => new THREE.Color(c));

export function makeMaterials(tl, q) {
  const M = {}, tex = (f, srgb) => { const t = tl.load('tex/' + f); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = q.aniso; t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const std = (n, o = {}) => {
    const m = new THREE.MeshStandardMaterial({ map: tex(n + '_d.webp', 1), normalMap: tex(n + '_n.webp'), roughnessMap: tex(n + '_r.webp'), vertexColors: true, ...o });
    m.name = n; return M[n] = m;
  };
  std('asphalt', { color: 0xd8d6d2, normalScale: new THREE.Vector2(.7, .7) }); std('walk', { color: 0xe4dfd8 }); std('plaza'); std('brick'); std('brickd', { color: 0xffeedd }); std('plaster', { normalScale: new THREE.Vector2(.5, .5) }); std('concrete', { normalScale: new THREE.Vector2(.5, .5) });
  std('grass', { roughness: 1 }); std('sand'); std('rock'); std('rooftile'); std('wood'); std('cobble'); std('bark'); std('marble', { normalScale: new THREE.Vector2(.5, .5) });
  // break up tiling on large surfaces with a slow world-space tint
  for (const n of ['asphalt', 'grass', 'rock', 'sand', 'walk']) M[n].onBeforeCompile = s => {
    s.uniforms.uWet = U.wet;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP;uniform float uWet;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      {float a=vn(vWP.xz*.07)*.6+vn(vWP.xz*.31)*.4;diffuseColor.rgb*=.8+.4*a;${n === 'asphalt' ? 'float pt=smoothstep(.72,.78,vn(vWP.xz*.13+40.));diffuseColor.rgb*=1.-.22*pt;diffuseColor.rgb*=1.-.5*uWet;' : ''}
      ${n !== 'asphalt' && n !== 'walk' ? 'vec3 far=texture2D(map,vMapUv*.13).rgb;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+far*vColor.rgb*.55,.55);' : ''}}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      ${n === 'asphalt' || n === 'walk' ? 'roughnessFactor=mix(roughnessFactor,.1+.5*smoothstep(.35,.75,vn(vWP.xz*.22)),uWet);' : ''}`);
  };
  // glass with a room behind every pane (interior mapping); rooms switch their lights on at night
  const room = (n, shop) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: shop ? .12 : .07, metalness: 0, envMapIntensity: shop ? .7 : 1.25 }); m.name = n;
    m.onBeforeCompile = s => {
      s.uniforms.uNight = U.night;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec3 vWN;varying vec2 vRU;varying float vSeed;')
        .replace('#include <project_vertex>', `#include <project_vertex>
        mat4 iM=modelMatrix;
        #ifdef USE_INSTANCING
        iM=modelMatrix*instanceMatrix;
        #endif
        vSeed=fract(dot(iM[3].xyz,vec3(.0137,.07,.0191)));vWP=(iM*vec4(transformed,1.)).xyz;vWN=normalize(mat3(iM)*objectNormal);vRU=uv;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP;varying vec3 vWN;varying vec2 vRU;varying float vSeed;uniform float uNight;
        float h1(vec2 p){p=fract(p*vec2(123.34,456.21)+vSeed);p+=dot(p,p+45.32);return fract(p.x*p.y);}`)
        .replace('#include <map_fragment>', `
        vec2 cell=floor(vRU),f=fract(vRU);vec3 gN=normalize(vWN),gT=normalize(cross(vec3(0,1,0),gN));vec3 vd=normalize(vWP-cameraPosition);
        vec3 d=vec3(dot(vd,gT),vd.y,max(-dot(vd,gN),.02));d*=vec3(${shop ? '.3,.36' : '.33,.34'},${shop ? '.2' : '.24'});
        vec3 o=vec3(f,0.),id=1./d;vec3 k=abs(id)-o*id;k.z=id.z;float tx=(d.x>0.?1.-o.x:-o.x)/d.x,ty=(d.y>0.?1.-o.y:-o.y)/d.y,tz=1./d.z;float t=min(min(tx,ty),tz);vec3 hp=o+d*t;
        float r1=h1(cell+.3),r2=h1(cell+7.7),r3=h1(cell+19.1);
        vec3 wall=mix(vec3(.62,.56,.48),vec3(.45,.52,.58),r2)*(.7+.5*r3),c;
        if(t==tz){c=wall;${shop ? `float sh=step(.12,fract(hp.y*4.));vec2 gq=floor(vec2(hp.x*9.,hp.y*4.));c=mix(vec3(.25,.18,.12),mix(wall,vec3(h1(gq+cell*3.),h1(gq+cell*5.+2.),h1(gq+cell*7.+4.))*.9,.75),sh);` : `vec2 pq=abs(hp.xy-vec2(.3+.4*r1,.58));if(pq.x<.13&&pq.y<.1)c=vec3(r3,.4*r2+.2,r1)*.6+.1;if(hp.y<.3&&abs(hp.x-.5)<.33)c*=.45;`}}
        else if(t==ty)c=d.y>0.?vec3(.85,.83,.78):vec3(.3,.22,.16)*(.7+.5*r2);else c=wall*.78;
        c*=1.-.35*hp.z;
        ${shop ? 'float lit=.55+.45*step(.12,r1);vec3 lc=mix(vec3(1.,.82,.58),vec3(.9,.95,1.),step(.7,r2));' : `float cur=step(.62,r2)*step(f.x,.25+.5*r3)+step(.8,r3)*step(.45+.3*r1,f.y);if(cur>.5){c=vec3(.75,.71,.64)*(.8+.2*sin(f.x*70.));}
        float lit=step(.52,r1)*(.5+.5*r3);vec3 lc=mix(vec3(1.,.74,.44),vec3(.82,.9,1.),step(.78,r2));`}
        float aa=clamp(max(fwidth(vRU.x),fwidth(vRU.y))*1.4-.25,0.,1.);c=mix(c,vec3(.36,.34,.31),aa);lit=mix(lit,${shop ? '.8' : '.3'},aa);
        float fr=min(min(f.x,1.-f.x)*1.1,min(f.y,1.-f.y));float mull=1.-smoothstep(.02,.04+aa,fr);
        vec3 tint=vColor.rgb;vec3 roomL=c*lc*lit*mix(${shop ? '.55' : '.1'},${shop ? '1.9' : '1.15'},uNight)*(1.-mull*.8);
        diffuseColor.rgb=c*${shop ? '.35' : '.16'}*tint*(1.-mull)+tint*.05;`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=roomL*mix(vec3(1.),tint+.25,.6);')
        .replace('#include <color_fragment>', '')
        .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\nmaterial.specularColor=mix(vec3(${shop ? '.09' : '.24'}),tint*.55,${shop ? '.0' : '.55'});`);
    };
    return M[n] = m;
  };
  room('glass'); room('shop', 1);
  const signs = tex('signs.webp', 1); M.sign = new THREE.MeshStandardMaterial({ map: signs, emissiveMap: signs, emissive: 0xffffff, emissiveIntensity: .12, roughness: .5, name: 'sign' });
  const lt = tex('leaves.webp', 1); lt.wrapS = lt.wrapT = THREE.ClampToEdgeWrapping;
  const leaf = M.leaves = new THREE.MeshStandardMaterial({ map: lt, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .8, color: 0xdfe6c8, name: 'leaves' });
  const sway = s => {
    s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float ph=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17;transformed.x+=sin(uT*1.3+ph+position.y*.6)*.02*position.y;transformed.z+=cos(uT*1.1+ph+position.x)*.014*position.y;transformed.y+=sin(uT*3.1+ph+position.x*2.+position.z*3.)*.02;
      #endif`);
  };
  leaf.onBeforeCompile = s => {
    sway(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(position.x,max(.6,length(position.xz)*.7),position.z));');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.05*(1.-uNightL);').replace('#include <common>', '#include <common>\nuniform float uNightL;'); s.uniforms.uNightL = U.night;
  };
  M.leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: lt, alphaTest: .42, side: THREE.DoubleSide });
  const flat = (walk, car) => {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, color: 0xffffff });
    m.onBeforeCompile = s => {
      s.uniforms.uN = U.night; s.uniforms.uT = U.time;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 mr;varying vec3 vMR;uniform float uT;${walk ? 'attribute vec2 limb;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvMR=mr;${walk ? `
        float wp=instanceMatrix[3].x*3.+instanceMatrix[3].z*3.7;float am=limb.x*.62*sin(uT*6.2+wp);float pv=abs(limb.x)>.9?.92:1.42;if(abs(limb.x)>.1){float yy=transformed.y-pv,zz=transformed.z;transformed.y=pv+yy*cos(am)-zz*sin(am);transformed.z=yy*sin(am)+zz*cos(am);}transformed.y+=abs(sin(uT*6.2+wp))*.03;` : ''}`);
      if (car) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `vColor=color;
        #ifdef USE_INSTANCING_COLOR
        if(mr.z<-.5)vColor=instanceColor;
        #endif`);
      if (walk) s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `vColor=color;
        #ifdef USE_INSTANCING_COLOR
        if(mr.z<-.5)vColor*=instanceColor;
        #endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMR;uniform float uN;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMR.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.y;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*max(vMR.z,0.)*mix(.25,3.2,uN);');
    };
    return m;
  };
  M.flat = flat(); M.flatCar = flat(0, 1); M.ped = flat(1, 0);
  M.flatP = flat(); M.flatP.polygonOffset = true; M.flatP.polygonOffsetFactor = -4; M.flatP.polygonOffsetUnits = -4;
  return M;
}

function toFlat(g, mat, kind) {       // several plain materials share one draw call
  const n = g.attributes.position.count, c = new Float32Array(n * 3), mr = new Float32Array(n * 3), b = FLATCOL[mat] || [1, 1, 1], f = FLAT[mat] || [.32, .25, 0], s = g.attributes.color;
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) c[i * 3 + k] = b[k] * (s ? s.getComponent(i, k) : 1);
    mr[i * 3] = f[0]; mr[i * 3 + 1] = f[1]; mr[i * 3 + 2] = mat === 'car' || (kind === 'ped' && mat === 'awning') ? -1 : f[2];
  }
  const o = new THREE.BufferGeometry(); o.setIndex(g.index); const cp = a => { const r = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) r[i * 3 + k] = a.getComponent(i, k); return new THREE.BufferAttribute(r, 3); };
  o.setAttribute('position', cp(g.attributes.position)); o.setAttribute('normal', cp(g.attributes.normal)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.setAttribute('mr', new THREE.BufferAttribute(mr, 3));
  if (kind === 'ped') { const l = new Float32Array(n * 2); for (let i = 0; i < n; i++) l[i * 2] = g.attributes.uv ? g.attributes.uv.getX(i) : 0; o.setAttribute('limb', new THREE.BufferAttribute(l, 2)); }
  return o;
}
const isFlat = m => m in FLAT || m === 'car';
const BUILD = /^(T\d|M\d|H\d|CHURCH|HALL|SPIRE|WARE|CRANE|LIGHT|OBS|GAS)$/, TREE = /^(tree\d|fir|palm)$/, CAR = /^(sedan|hatch|suv|van|bus)$/;
const RANGE = n => n[0] === 'T' || n === 'SPIRE' ? [320, 4000] : BUILD.test(n) ? [150, 2600] : n === 'fir' ? [60, 1500] : TREE.test(n) ? [75, 800] : CAR.test(n) ? [0, 330] : /wbase|wheel|boat|sail|bill/.test(n) ? [0, 2000] : n === 'bush' ? [45, 190] : /lamp$|^tl|cont|fount|gaz/.test(n) ? [0, 420] : [0, 170];

export class City {
  constructor(scene, M, lib, stat, data, q) {
    this.scene = scene; this.M = M; this.types = {}; this.q = q; this.frame = 0;
    // fixed ground, roads and bridge
    stat.updateMatrixWorld(true); const g = this.ground = new THREE.Group(); scene.add(g);
    const buckets = {};
    stat.traverse(o => {
      if (!o.isMesh) return; const n = o.material.name, k = (o.parent.name.match(/^[a-z]+_\d+_\d+/) || o.name.match(/^[a-z]+_\d+_\d+/) || [o.name.startsWith('mount') || o.parent.name.startsWith('mount') ? 'mountains' : 'x'])[0];
      let geo = o.geometry; geo = isFlat(n) ? toFlat(geo, n) : geo; if (isFlat(n)) geo.applyMatrix4(o.matrixWorld);
      const fk = k + (isFlat(n) ? '|flat' : '|' + n + o.id); (buckets[fk] ||= { n, k, list: [], mw: o.matrixWorld, flat: isFlat(n) }).list.push(geo);
    });
    for (const b of Object.values(buckets)) {
      const geo = b.list.length > 1 ? mergeGeometries(b.list) : b.list[0], paint = b.k[0] === 'p';
      const m = new THREE.Mesh(geo, b.flat ? (paint ? M.flatP : M.flat) : M[b.n]); if (!b.flat) m.applyMatrix4(b.mw); m.matrixAutoUpdate = false; m.updateMatrix(); m.receiveShadow = b.k !== 'mountains'; m.castShadow = b.k[0] === 's'; g.add(m);
    }
    // library
    const parts = {}; lib.updateMatrixWorld(true);
    lib.traverse(o => { if (!o.isMesh) return; let p = o; while (p && !/__\d$/.test(p.name)) p = p.parent; const key = (p ? p.name : o.name.replace(/_\d+$/, '')); (parts[key] ||= []).push(o); });
    const get = (n, l) => {
      const src = parts[n + '__' + l]; if (!src) return null; const fl = [], out = [];
      for (const o of src) {
        const m = o.material.name; if (isFlat(m)) { const f = toFlat(o.geometry, m, n === 'ped' ? 'ped' : ''); f.applyMatrix4(o.matrixWorld); fl.push(f); }
        else { const ge = o.geometry.clone(); for (const a of ['position']) { const s = ge.attributes[a], r = new Float32Array(s.count * 3); for (let i = 0; i < s.count; i++) for (let k = 0; k < 3; k++) r[i * 3 + k] = s.getComponent(i, k); ge.setAttribute(a, new THREE.BufferAttribute(r, 3)); } ge.applyMatrix4(o.matrixWorld); out.push([ge, M[m], m]); }
      }
      if (fl.length) out.push([fl.length > 1 ? mergeGeometries(fl) : fl[0], n === 'ped' ? M.ped : CAR.test(n) ? M.flatCar : M.flat, 'flat']);
      return out;
    };
    this.get = get;
    const m4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), up = new V(0, 1, 0);
    for (const [n, arr] of Object.entries(data.place)) {
      const cnt = arr.length, T = { n, cnt, pos: new Float32Array(cnt * 3), mat: new Float32Array(cnt * 16), tint: new Uint8Array(cnt), hide: new Uint8Array(cnt), lod: [], r: RANGE(n) };
      arr.forEach((p, i) => { m4.compose(new V(p[0], p[2], -p[1]), qa.setFromAxisAngle(up, p[3]), new V(p[4], p[4], p[4])); m4.toArray(T.mat, i * 16); T.pos.set([p[0], p[2], -p[1]], i * 3); T.tint[i] = p[5]; });
      T.rad = BUILD.test(n) ? 130 : 14;
      for (let l = 0; l < 2; l++) {
        const ps = get(n, l); if (!ps) break;
        T.lod.push(ps.map(([geo, mat, mn]) => {
          const im = new THREE.InstancedMesh(geo, mat, cnt); im.count = 0; im.frustumCulled = false; im.receiveShadow = true;
          im.castShadow = !/^(sign|shop)$/.test(mn) && !/^(bol|cone|hyd|bin|plant|cafe|cont)$/.test(n) && !(l && /^(bush|fir)$/.test(n)); if (mn === 'leaves') im.customDepthMaterial = M.leafDepth;
          if ((BUILD.test(n) && /^(brick|brickd|plaster|concrete|marble)$/.test(mn)) || CAR.test(n)) { im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cnt * 3).fill(1), 3); im.userData.tint = 1; }
          scene.add(im); return im;
        }));
      }
      if (T.lod.length === 1 && T.r[0]) T.r[0] = 0;
      this.types[n] = T;
    }
    this.list = Object.values(this.types);
  }
  update(cam, far = 1, force) {
    const d = new V(); cam.getWorldDirection(d); const P = cam.position, step = force ? 1 : 6, sl = Math.hypot(d.x, d.z) || 1, dx = d.x / sl, dz = d.z / sl, high = Math.abs(d.y) > .6; this.frame++;
    for (let t = 0; t < this.list.length; t++) {
      if (!force && (t + this.frame) % step) continue;
      const T = this.list[t], r0 = T.lod.length > 1 ? T.r[0] * this.q.lod : 1e9, r1 = T.r[1] * far, n = [0, 0], car = CAR.test(T.n);
      for (let i = 0; i < T.cnt; i++) {
        if (T.hide[i]) continue;
        const x = T.pos[i * 3] - P.x, y = T.pos[i * 3 + 1] - P.y, z = T.pos[i * 3 + 2] - P.z, D = Math.sqrt(x * x + y * y * .5 + z * z); if (D > r1) continue;
        const f = x * dx + z * dz; if (!high && f < -T.rad - 25) continue; if (!high && D > T.rad * 2 + 60 && f < D * this.cos - T.rad) continue;
        const l = D < r0 ? 0 : 1, k = n[l]++;
        for (const m of T.lod[l]) { const a = m.instanceMatrix.array, o = k * 16, s = i * 16; for (let e = 0; e < 16; e++) a[o + e] = T.mat[s + e]; if (m.userData.tint) { const c = car ? CARS[(T.tint[i] * 3 + i) % 8] : null, q = TINTS[T.tint[i]]; m.instanceColor.array.set(c ? [c.r, c.g, c.b] : q, k * 3); } }
      }
      T.lod.forEach((L, l) => { for (const m of L) { m.count = n[l]; m.visible = n[l] > 0; if (n[l]) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n[l] * 16); m.instanceMatrix.needsUpdate = true; if (m.userData.tint) m.instanceColor.needsUpdate = true; } } });
    }
  }
}

export function makeSky(scene, tl, renderer) {
  const t = { day: tl.load('tex/sky_day.webp'), sunset: tl.load('tex/sky_sunset.webp') };
  for (const k in t) { t[k].mapping = THREE.EquirectangularReflectionMapping; t[k].colorSpace = THREE.SRGBColorSpace; t[k].generateMipmaps = false; t[k].minFilter = THREE.LinearFilter; }
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: t.day }, b: { value: t.sunset }, w: { value: new V(1, 0, 0) }, uT: U.time, moon: { value: new V(-.4, .55, -.6).normalize() }, hz: { value: new THREE.Color() }, gain: { value: 1 } },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform sampler2D a,b;uniform vec3 w,moon,hz;uniform float uT,gain;
      float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 n=normalize(d);vec2 uv=vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(max(n.y,.004),-1.,1.))*.31830989+.5);vec3 c=vec3(0.);
      if(w.x>.001)c+=w.x*texture2D(a,uv).rgb*1.15;if(w.y>.001)c+=w.y*texture2D(b,uv).rgb*1.2;
      if(w.z>.001){vec3 s=mix(vec3(.035,.045,.085),vec3(.006,.01,.028),pow(max(n.y,0.),.5));vec3 g=floor(n*190.);float r=h(g);vec3 f=fract(n*190.)-.5;s+=smoothstep(.16,.0,length(f))*step(.985,r)*(.5+.5*sin(uT*2.+r*900.))*smoothstep(.02,.25,n.y)*vec3(.9,.95,1.);
        float m=dot(n,moon);s+=vec3(.95,.93,.85)*smoothstep(.99955,.99975,m)*1.6+vec3(.12,.15,.22)*pow(max(m,0.),180.);s+=vec3(.16,.09,.05)*exp(-max(n.y,0.)*9.);c+=w.z*s;}
      gl_FragColor=vec4(c*gain,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5000, 48, 24), mat); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);
  const dir = (u, v) => { const th = (u - .5) * 2 * Math.PI, ph = (v - .5) * Math.PI; return new V(Math.cos(th) * Math.cos(ph), Math.sin(ph), Math.sin(th) * Math.cos(ph)); };
  const P = {
    day: { w: [1, 0, 0], sun: dir(.5952, .7666), sc: 0xfff1dc, si: 3.7, env: 1.25, hemi: .75, fog: 0xa9c3dc, fd: .00042, n: 0, exp: .95 },
    sunset: { w: [0, 1, 0], sun: dir(.605, .575), sc: 0xff9c58, si: 3.3, env: 1.05, hemi: .5, fog: 0xc7a7a6, fd: .00055, n: .55, exp: 1.0 },
    night: { w: [0, 0, 1], sun: new V(-.4, .55, -.6).normalize(), sc: 0x9db4e8, si: .7, env: 2.6, hemi: .75, fog: 0x141824, fd: .0006, n: 1, exp: 1.12 }
  };
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight(0xbfd6ff, 0x6a5b48, .4); scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xffffff, .0004);
  const pm = new THREE.PMREMGenerator(renderer), es = new THREE.Scene(), ed = new THREE.Mesh(dome.geometry, mat); es.add(ed); const gr = new THREE.Mesh(new THREE.CircleGeometry(4000, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x77736c })); gr.position.y = -60; es.add(gr);
  const env = {}; let cur = 'day';
  const set = k => {
    cur = k; const p = P[k]; mat.uniforms.w.value.set(...p.w); U.night.value = p.n; sun.color.set(p.sc); sun.intensity = p.si; hemi.intensity = p.hemi; scene.fog.color.set(p.fog); scene.fog.density = p.fd; renderer.toneMappingExposure = p.exp; gr.material.color.set(k === 'night' ? 0x1a1a20 : k === 'sunset' ? 0x6b5148 : 0x77736c);
    if (env[k]) env[k].dispose(); env[k] = pm.fromScene(es, 0, 1, 9000); scene.environment = env[k].texture; scene.environmentIntensity = p.env;
  };
  return { set, get cur() { return cur; }, P, sun, dome, tex: t, follow(p, q) { const s = P[cur].sun, r = q.shadowR, tx = 2 * r / q.shadow; const x = Math.round(p.x / tx) * tx, z = Math.round(p.z / tx) * tx; sun.target.position.set(x, p.y, z); sun.position.set(x, p.y, z).addScaledVector(s, 420); dome.position.copy(p); } };
}

export function makeSea(scene) {
  const S = 256, d = new Uint8Array(S * S * 4), H = new Float32Array(S * S), W = []; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, f = 1 + Math.floor(Math.random() * 11); W.push([Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), Math.random() * 6.28, 1 / (1 + f * .8)]); }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let h = 0; for (const w of W) h += w[3] * Math.sin((w[0] * x + w[1] * y) / S * 6.2832 + w[2]); H[y * S + x] = h; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], b = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x], n = new V(-a * 1.3, -b * 1.3, 1).normalize(); d.set([n.x * 127 + 128, n.y * 127 + 128, n.z * 127 + 128, 255], (y * S + x) * 4); }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ color: 0x0b3a46, roughness: .09, metalness: 0, normalMap: t, envMapIntensity: 1.3 });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;uniform float uT;')
      .replace('#include <normal_fragment_maps>', `vec2 q=vWP.xz;vec3 n1=texture2D(normalMap,q*.021+uT*vec2(.006,.004)).xyz*2.-1.,n2=texture2D(normalMap,q*.083-uT*vec2(.011,-.013)).xyz*2.-1.,n3=texture2D(normalMap,q*.0043+uT*.0012).xyz*2.-1.;float fd=1./(1.+length(vWP-cameraPosition)*.004);vec2 nn=(n1.xy*.5+n2.xy*.35*fd+n3.xy*.5)*.38;normal=normalize((viewMatrix*vec4(normalize(vec3(nn.x,1.,nn.y)),0.)).xyz);`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat sh=smoothstep(-512.,-476.,-vWP.z)*step(abs(vWP.x),556.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.5,.48),sh*.75);float fo=smoothstep(.55,.95,sin(vWP.z*.35-uT*.9+sin(vWP.x*.05)*2.)*.5+.5)*smoothstep(-500.,-482.,-vWP.z)*step(abs(vWP.x),556.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.92,.92),fo*.7);`);
  };
  const o = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000, 1, 1).rotateX(-Math.PI / 2), m); o.geometry.attributes.uv.needsUpdate = true; o.position.y = -1.8; o.receiveShadow = true; scene.add(o); return o;
}
