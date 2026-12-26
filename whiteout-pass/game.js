import * as THREE from 'three';
import { SimplexNoise } from '../turbo-lib/three/math/SimplexNoise.js';
import { Reflector } from '../turbo-lib/three/objects/Reflector.js';
import { mergeGeometries } from '../turbo-lib/three/utils/BufferGeometryUtils.js';
import { stage,panel,input,synth,particles,rng,mobile,clamp,lerp } from '../turbo-lib/kit.js';
import { makeTrack } from '../turbo-lib/track.js';

const {renderer,scene,camera,composer,bloom,film}=stage({exposure:.95});
const R=rng(7), simplex=new SimplexNoise({random:rng(3)});
const fbm=(x,z,o=4)=>{let a=1,f=1,s=0;for(let i=0;i<o;i++){s+=a*simplex.noise(x*f,z*f);a*=.5;f*=2.03;}return s;};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

// ---- track: a mountain loop with one flat stretch across a frozen lake
const ctrl=[[0,0,-300],[170,0,-270],[300,4,-150],[270,14,20],[330,18,190],[170,12,300],[0,6,230],[-150,16,310],[-310,9,190],[-260,0,20],[-300,0,-150],[-170,0,-280]].map(p=>V(...p));
const track=makeTrack(ctrl), W=7;
const LAKE={x:-150,z:-270,r:150};
const lakeness=(x,z)=>clamp((LAKE.r-Math.hypot(x-LAKE.x,z-LAKE.z))/30,0,1);

// ---- code-generated textures
function dataTex(n,fn,srgb){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=fn(x/n,y/n),i=(y*n+x)*4;im.data[i]=v[0];im.data[i+1]=v[1];im.data[i+2]=v[2];im.data[i+3]=255;}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;}
// tileable noise
const tn=(u,v,f)=>{const a=u*Math.PI*2,b=v*Math.PI*2,r=f/6.283;return simplex.noise4d(Math.cos(a)*r,Math.sin(a)*r,Math.cos(b)*r,Math.sin(b)*r);};
const tracksAt=(u,v)=>{let d=0;for(const c of[.34,.66]){const q=Math.abs(u-c-.015*tn(c,v,3));if(q<.055)d=Math.max(d,1-(q/.055)**4);}return d;};
const height=(u,v)=>-tracksAt(u,v)*(1.6+.7*Math.sign(Math.sin((v*46+Math.abs(u-.5)*30)*6.283)))+tn(u,v,26)*.35;
const roadNormal=dataTex(512,(u,v)=>{const e=1/512,dx=(height(u+e,v)-height(u-e,v))*.9,dy=(height(u,v+e)-height(u,v-e))*.9,l=Math.hypot(dx,dy,1);return[128-dx/l*127,128-dy/l*127,128+127/l];});
const roadColor=dataTex(512,(u,v)=>{const t=tracksAt(u,v),n=tn(u,v,9)*14;return[lerp(232,112,t)+n,lerp(238,136,t)+n,lerp(246,165,t)+n];},true);
const roadRough=dataTex(256,(u,v)=>{const ice=tracksAt(u,v)*(.6+tn(u,v,5));const g=clamp(235-ice*215,20,255);return[g,g,g];});
const snowNormal=dataTex(256,(u,v)=>{const h=(a,b)=>tn(a,b,22)*.9+tn(a,b,70)*.35,e=1/256,dx=h(u+e,v)-h(u-e,v),dy=h(u,v+e)-h(u,v-e),l=Math.hypot(dx,dy,1);return[128-dx/l*127,128-dy/l*127,128+127/l];});
snowNormal.repeat.set(220,220);

// ---- HDR sky painted in code (values above 1 near the sun)
const sunDir=V(-.35,.22,.91).normalize();
function makeSky(){const w=1024,h=512,d=new Float32Array(w*h*4);
  for(let y=0;y<h;y++){const el=(y/h-.5)*Math.PI;for(let x=0;x<w;x++){const az=(x/w-.5)*Math.PI*2;
    const dir=V(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));const s=Math.max(dir.dot(sunDir),0),up=Math.max(dir.y,0);
    let r=lerp(.95,.16,up**.5),g=lerp(.66,.3,up**.5),b=lerp(.55,.62,up**.5);
    const cl=clamp(fbm(dir.x*2.4/(up+.25),dir.z*5/(up+.25),5)*.8,0,1)*clamp(up*6,0,1)*.75;
    r=lerp(r,1.15,cl);g=lerp(g,.74,cl);b=lerp(b,.72,cl);
    const glow=s**8*.6+s**400*3+(s>.9995?14:0);r+=glow;g+=glow*.72;b+=glow*.45;
    if(dir.y<0){r=.4;g=.45;b=.55;}
    d.set([r,g,b,1],(y*w+x)*4);}}
  const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
const sky=makeSky(), env=new THREE.PMREMGenerator(renderer).fromEquirectangular(sky).texture;
const flatSky=new THREE.Color(0xa9c8de);
scene.fog=new THREE.Fog(0xc9b4b2,140,900);
const hemi=new THREE.HemisphereLight(0xdbe8ff,0x8d93a6,1.2);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffd2a0,2.4);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?1024:2048);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:300});sun.shadow.bias=-.0004;sun.shadow.normalBias=.4;sun.shadow.radius=4;scene.add(sun,sun.target);

// ---- subsurface scattering: light bleeding through snow when looking toward the sun
const sss={value:1}, sunView={value:V(0,0,1)};
function glow(mat){mat.onBeforeCompile=s=>{s.uniforms.uSSS=sss;s.uniforms.uSun=sunView;
  s.fragmentShader='uniform float uSSS;uniform vec3 uSun;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
  `float thru=pow(clamp(dot(normalize(-vViewPosition),uSun),0.,1.),3.);
   float wrap=clamp((dot(normal,uSun)+.6)/1.6,0.,1.)-clamp(dot(normal,uSun),0.,1.);
   outgoingLight+=uSSS*diffuseColor.rgb*(vec3(1.,.55,.32)*thru*.4+vec3(.18,.42,.8)*wrap*.55);
   #include <opaque_fragment>`);};return mat;}

// ---- terrain
const SIZE=1300,SEG=mobile?220:340;
const tg=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG).rotateX(-Math.PI/2);
const tp=tg.attributes.position,hNoise=new Float32Array(tp.count),hFlat=new Float32Array(tp.count),col=new Float32Array(tp.count*3);
const treeSpots=[];
for(let i=0;i<4200;i++){const s=R()*track.length,side=R()<.5?-1:1,off=W+7+R()**1.7*85;const o=track.at(s,side*off);const {x,z}=o.pos;
  if(track.near(x,z).d<W+6||lakeness(x,z)>0)continue;treeSpots.push({x,z,s:.7+R()*1.1,y:0});}
const occl=new Map();for(const t of treeSpots){const k=`${Math.round(t.x/6)},${Math.round(t.z/6)}`;occl.set(k,(occl.get(k)||0)+1);}
function ground(x,z){const n=track.near(x,z,3),d=n.d,far=clamp((d-W-3)/70,0,1),lk=lakeness(x,z);
  const roll=fbm(x*.008,z*.008)*16*far+Math.max(0,fbm(x*.003+9,z*.003))*70*clamp((d-60)/120,0,1)+n.y*(1);
  const bank=Math.exp(-(((d-W-1.6)/1.5)**2))*(1.1+.6*simplex.noise(x*.15,z*.15));
  const lump=fbm(x*.07,z*.07,3)*.55*clamp((d-W)/4,0,1);
  let y=roll+bank+lump-(d<W+.5?.25:0); if(lk>0)y=lerp(y,-.6,lk);
  return {y,flat:lk>0?lerp(n.y-.25,-.6,lk):n.y-.25,d};}
for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i),g=ground(x,z);hNoise[i]=g.y;hFlat[i]=g.flat;
  const around=[-1,0,1].reduce((a,dx)=>a+[-1,0,1].reduce((b,dz)=>b+(occl.get(`${Math.round(x/6)+dx},${Math.round(z/6)+dz}`)||0),0),0);
  col[i*3]=1-clamp(around*.075,0,.55);col[i*3+1]=fbm(x*.02,z*.02);}
for(const t of treeSpots)t.y=ground(t.x,t.z).y-.3;
tg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(tp.count*3).fill(1),3));
const snowMat=glow(new THREE.MeshStandardMaterial({color:0xf1f4fa,roughness:.9,vertexColors:true}));
const terrain=new THREE.Mesh(tg,snowMat);terrain.receiveShadow=true;scene.add(terrain);
const state={noise:true,ao:true};
function paintTerrain(){const c=tg.attributes.color;for(let i=0;i<tp.count;i++){tp.setY(i,state.noise?hNoise[i]:hFlat[i]);
  const ao=state.ao?col[i*3]:1,n=state.noise?col[i*3+1]*.06:0;c.setXYZ(i,ao*(.95+n),ao*(.97+n),ao*(1+n*.5)+(1-ao)*.08);}
  tp.needsUpdate=c.needsUpdate=true;tg.computeVertexNormals();}

// ---- road (skips the lake, where the ice itself is the road)
let lakeS=[];for(let s=0;s<track.length;s+=4){const p=track.at(s).pos;if(lakeness(p.x,p.z)>.55)lakeS.push(s);}
const roadMat=new THREE.MeshStandardMaterial({color:0xffffff,map:roadColor,roughness:.85,metalness:0,polygonOffset:true,polygonOffsetFactor:-2});
const roadGeo=track.ribbon(-W,W,.06,0,track.length,1/14);
{const keep=[],ix=roadGeo.index.array,p=roadGeo.attributes.position;for(let i=0;i<ix.length;i+=3){if(lakeness(p.getX(ix[i]),p.getZ(ix[i]))<.55)keep.push(ix[i],ix[i+1],ix[i+2]);}roadGeo.setIndex(keep);}
const road=new THREE.Mesh(roadGeo,roadMat);road.receiveShadow=true;scene.add(road);

// ---- frozen lake: true mirror under thin ice
const mirror=new Reflector(new THREE.CircleGeometry(LAKE.r,64),{textureWidth:mobile?512:1024,textureHeight:mobile?512:1024,color:0x8796a8,clipBias:.003});
mirror.rotation.x=-Math.PI/2;mirror.position.set(LAKE.x,0,LAKE.z);scene.add(mirror);
const crack=dataTex(512,(u,v)=>{const c=Math.abs(tn(u,v,7)),q=c<.012?90:0,n=clamp(tn(u,v,3)*90,0,90);return[150+q/2+n,175+q/3+n,200+q/4+n];},true);crack.repeat.set(5,5);
const ice=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r,64),new THREE.MeshStandardMaterial({map:crack,transparent:true,opacity:.38,roughness:.12,depthWrite:false}));
ice.rotation.x=-Math.PI/2;ice.position.set(LAKE.x,.03,LAKE.z);ice.receiveShadow=true;scene.add(ice);

// ---- trees, rocks, mountains (instanced)
const paint=(g,fn)=>{if(g.index)g=g.toNonIndexed();const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++)c.push(...fn(p.getX(i),p.getY(i),p.getZ(i)));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g;};
const tiers=[];for(let i=0;i<7;i++){const g=new THREE.ConeGeometry(2.7-i*.33,2.1,11,2,true);const p=g.attributes.position;
  for(let j=0;j<p.count;j++){if(p.getY(j)<0){const k=1+(j%2?-.28:.12)+R()*.1;p.setX(j,p.getX(j)*k);p.setZ(j,p.getZ(j)*k);p.setY(j,p.getY(j)-R()*.3);}}
  g.translate(0,2.2+i*1.05,0);g.computeVertexNormals();tiers.push(paint(g,(x,y)=>{const top=(y-(2.2+i*1.05)+1.1)/2.1,sn=top>.35+R()*.3;return sn?[.82,.87,.95]:[.025+top*.03,.085+top*.06,.075+top*.06];}));}
tiers.push(paint(new THREE.CylinderGeometry(.3,.45,3,6).translate(0,1.2,0),()=>[.1,.055,.03]));
const trees=new THREE.InstancedMesh(mergeGeometries(tiers),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}),treeSpots.length);
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=V(0,1,0);
function placeTrees(){treeSpots.forEach((t,i)=>{const y=state.noise?t.y:ground(t.x,t.z).flat;M.compose(V(t.x,y,t.z),Q.setFromAxisAngle(UP,i*2.4),V(t.s,t.s*(.9+(i%5)*.09),t.s));trees.setMatrixAt(i,M);});trees.instanceMatrix.needsUpdate=true;trees.computeBoundingSphere();}
trees.castShadow=true;scene.add(trees);
const rg=new THREE.IcosahedronGeometry(1,1);{const p=rg.attributes.position;for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i),k=1+simplex.noise3d(v.x*1.7,v.y*1.7,v.z*1.7)*.4;p.setXYZ(i,v.x*k,v.y*k*.7,v.z*k);}rg.computeVertexNormals();}
const rocks=new THREE.InstancedMesh(paint(rg,(x,y)=>y>.25?[.8,.85,.93]:[.09,.095,.11]),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,flatShading:true}),220);
for(let i=0;i<220;i++){const o=track.at(R()*track.length,(R()<.5?-1:1)*(W+4+R()*30));const s=.6+R()*2.2,g=ground(o.pos.x,o.pos.z);
  M.compose(V(o.pos.x,lakeness(o.pos.x,o.pos.z)>.3?-9:g.y,o.pos.z),Q.setFromAxisAngle(UP,R()*6),V(s,s,s));rocks.setMatrixAt(i,M);}
rocks.castShadow=rocks.receiveShadow=true;scene.add(rocks);
{const g=new THREE.CylinderGeometry(690,880,240,220,24,true),p=g.attributes.position,c=[];
  for(let i=0;i<p.count;i++){const v=V().fromBufferAttribute(p,i),a=Math.atan2(v.z,v.x),t=(v.y+120)/240;const n=fbm(Math.cos(a)*5,Math.sin(a)*5,5),peak=.45+n*.42;
    const h=t*peak,k=1-t*.2+fbm(a*11,t*9,4)*.06;p.setXYZ(i,v.x*k,h*240-15,v.z*k);const sn=fbm(a*17,t*13,4)*.35+t>.62;c.push(...(sn?[.72,.76,.86]:[.13,.14,.2]));}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:THREE.DoubleSide})));}

// ---- cars: original rally hatchback built from a side profile
const blob=(()=>{const t=dataTex(64,(u,v)=>{const d=clamp(1-Math.hypot(u-.5,v-.5)*2,0,1)*255;return[d,d,d];});return new THREE.MeshBasicMaterial({color:0x000000,alphaMap:t,transparent:true,opacity:.65,depthWrite:false});})();
const contact=[];
function car(color){const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const paintM=new THREE.MeshPhysicalMaterial({color,metalness:.35,roughness:.35,clearcoat:1,clearcoatRoughness:.12});
  const dark=new THREE.MeshStandardMaterial({color:0x101216,roughness:.6}),glass=new THREE.MeshStandardMaterial({color:0x0b1420,metalness:.9,roughness:.08}),
    snow=new THREE.MeshStandardMaterial({color:0xe6ecf6,roughness:.95}),white=new THREE.MeshStandardMaterial({color:0xf2f2ee,roughness:.5});
  const add=(geo,m,x=0,y=0,z=0,p=body)=>{const e=new THREE.Mesh(geo,m);e.position.set(x,y,z);e.castShadow=true;p.add(e);return e;};
  const prof=(pts,w,bev)=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));
    return new THREE.ExtrudeGeometry(s,{depth:w,bevelSize:bev,bevelThickness:bev,bevelSegments:4}).translate(0,0,-w/2).rotateY(-Math.PI/2);};
  // profile x = forward (+z after rotation)
  add(prof([[-2.05,.45],[2.0,.45],[2.14,.82],[1.6,1.02],[.72,1.13],[-1.95,1.17],[-2.12,.8]],1.78,.13),paintM);
  add(prof([[-1.78,1.2],[.82,1.17],[.12,1.77],[-1.18,1.83],[-1.7,1.55]],1.52,.09),glass);
  add(prof([[-1.3,1.8],[.14,1.76],[.02,1.9],[-1.2,1.94]],1.5,.06),paintM);
  for(const x of[-.66,.66]){add(new THREE.BoxGeometry(.1,.66,.14),paintM,x*1.16,1.5,-1.55).rotation.x=.55;add(new THREE.BoxGeometry(.3,.02,3.9),white,x*.55,1.32,.2).scale.set(.8,1,.35);}
  add(new THREE.BoxGeometry(2,.07,.42),paintM,0,1.98,-1.55);for(const x of[-1,1])add(new THREE.BoxGeometry(.07,.3,.5),dark,x,1.93,-1.55);
  add(new THREE.BoxGeometry(1.9,.3,.28),dark,0,.55,-2.14);add(new THREE.BoxGeometry(1.9,.3,.28),dark,0,.55,2.12);
  add(new THREE.BoxGeometry(.52,.2,.04),white,0,.9,-2.28);
  for(const x of[-.68,.68]){add(new THREE.BoxGeometry(.4,.2,.05),new THREE.MeshStandardMaterial({color:0x300000,emissive:0xff1508,emissiveIntensity:2.2}),x,.93,-2.26);
    add(new THREE.BoxGeometry(.38,.18,.05),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff0cc,emissiveIntensity:3}),x,.84,2.27);
    add(new THREE.CylinderGeometry(.09,.09,.3,10).rotateX(Math.PI/2),dark,x*.7,.45,-2.3);}
  // caked snow
  for(let i=0;i<70;i++){const s=add(new THREE.IcosahedronGeometry(.04+R()*.07,0),snow,(R()-.5)*1.8,.45+R()**2*.45,R()<.75?-2.27:-1.9);s.scale.z=.3;s.castShadow=false;}
  g.wheels=[];for(const[x,z]of[[-.98,1.35],[.98,1.35],[-.98,-1.35],[.98,-1.35]]){const w=new THREE.Group();w.position.set(x,.48,z);g.add(w);
    add(new THREE.CylinderGeometry(.48,.48,.42,22).rotateZ(Math.PI/2),dark,0,0,0,w);add(new THREE.CylinderGeometry(.29,.29,.45,8).rotateZ(Math.PI/2),white,0,0,0,w);
    for(let i=0;i<16;i++){const a=i/16*6.283;add(new THREE.BoxGeometry(.44,.07,.1),dark,0,Math.cos(a)*.49,Math.sin(a)*.49,w).rotation.x=a;}
    add(new THREE.BoxGeometry(.5,.22,1.2),paintM,x*.97,1.03,z);g.wheels.push(w);}
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6).rotateX(-Math.PI/2),blob);sh.position.y=.1;sh.renderOrder=1;g.add(sh);contact.push(sh);
  g.body=body;scene.add(g);return g;}

// ---- headlight beams
const beamU={k:{value:1}};
const beamMat=new THREE.ShaderMaterial({uniforms:beamU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:'varying float a;varying vec3 n,v;void main(){a=uv.y;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float k;varying float a;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(vec3(1.,.9,.7),a*a*e*.22*k);}'});
const beams=[];
function addBeams(c){for(const x of[-.68,.68]){const b=new THREE.Mesh(new THREE.ConeGeometry(2.1,17,24,1,true).translate(0,-8.5,0).rotateX(-Math.PI/2-.04),beamMat);b.position.set(x,.84,2.3);c.body.add(b);beams.push(b);}}

const colors=[0xc7401f,0x1c5fbf,0xe6e4da,0x1f8a5b];
const cars=colors.map((c,i)=>{const m=car(c);addBeams(m);return{m,s:-i*9-6,x:(i%2?3:-3),v:0,lap:0,top:i?41+i*1.6:50,me:i===0};});
cars[0].s=-34;cars[0].x=0;
const me=cars[0];
const spray=particles(scene,mobile?900:2400,{size:.55,color:0xe8efff,opacity:.75});
const flakes=particles(scene,mobile?500:1400,{size:.16,color:0xffffff,opacity:.8});

const ctl=input(),snd=synth();
const fx={particles:true,motion:true,rough:roadRough};
panel('Snow rally techniques',[
 {name:'Procedural noise',note:'Flat white sheet becomes drifted snow',apply:v=>{state.noise=v;paintTerrain();placeTrees();}},
 {name:'Normal maps',note:'Tyre tracks pressed into the road',apply:v=>{roadMat.normalMap=v?roadNormal:null;snowMat.normalMap=v?snowNormal:null;roadMat.needsUpdate=snowMat.needsUpdate=true;}},
 {name:'Roughness map',note:'Ice shines, loose snow does not',apply:v=>{roadMat.roughnessMap=v?roadRough:null;roadMat.roughness=v?1:.85;roadMat.needsUpdate=true;}},
 {name:'Ambient occlusion',note:'Baked shade under trees and cars',apply:v=>{state.ao=v;paintTerrain();contact.forEach(c=>c.visible=v);}},
 {name:'HDRI sky',note:'Evening sky lights the whole scene',apply:v=>{scene.background=v?sky:flatSky;scene.environment=v?env:null;scene.environmentIntensity=.75;hemi.intensity=v?.25:1.3;sun.color.set(v?0xffc68a:0xffffff);scene.fog.color.set(v?0xc4a9ab:0xbfd6e8);}},
 {name:'Soft shadows',note:'The forest falls across the road',apply:v=>{sun.castShadow=v;}},
 {name:'Planar reflection',note:'The frozen lake is a mirror',apply:v=>{mirror.visible=v;ice.material.opacity=v?.38:1;ice.material.transparent=v;ice.material.needsUpdate=true;}},
 {name:'Subsurface scattering',note:'Snow glows against the sun',apply:v=>sss.value=v?1:0},
 {name:'Particles',note:'Snow thrown from every wheel',apply:v=>{fx.particles=v;spray.pts.visible=flakes.pts.visible=v;}},
 {name:'Volumetric light',note:'Headlights get a visible beam',apply:v=>beams.forEach(b=>b.visible=v)},
 {name:'Motion blur',note:'Speed smears the edges of the frame',apply:v=>fx.motion=v},
 {name:'Color grade',note:'Warm highlights, cool shadows, soft bloom',apply:v=>{film.grade.value=v?1:0;bloom.enabled=v;}},
]);

const o={pos:V(),tan:V(),side:V()},camPos=V(),look=V(),tmp=V();
const LAPS=3;let clock=-3,finished=0,last=performance.now(),frames=0,ft=0;
const hud=document.getElementById('hud'),msg=document.getElementById('msg'),stats=document.getElementById('stats');
function reset(){cars.forEach((c,i)=>{c.s=i?-i*9-6:-34;c.x=i?(i%2?3:-3):0;c.v=0;c.done=0;});clock=-3;finished=0;}
addEventListener('keydown',e=>{if(e.code==='KeyR'&&finished)reset();});addEventListener('pointerdown',e=>{if(finished&&clock>finished+2&&e.target.tagName==='CANVAS')reset();});
window.__step=(dt)=>update(dt);
function update(dt){
  const k=ctl.read();clock+=dt;const racing=clock>0;
  for(const c of cars){
    const b=track.bend(c.s+4);
    if(racing){ if(c.me&&!c.done){const boost=k.boost?14:0,target=k.brake?14:c.top+boost;c.v+=(target-c.v)*Math.min(1,dt*(k.brake?1.6:.55));c.x+=k.x*dt*(6+c.v*.12);}
      else{c.v+=((c.done?20:c.top-Math.abs(b)*180)-c.v)*Math.min(1,dt*.6);const want=Math.sin(c.s*.013+c.top)*3.4;c.x+=clamp(want-c.x,-1,1)*dt*4;} }
    c.x+=b*c.v*c.v*dt*(c.me?.13:.03);
    if(Math.abs(c.x)>W-1.2){c.x=clamp(c.x,-W+1.2,W-1.2);c.v*=1-dt*.9;}
    c.s+=c.v*dt;
    if(!c.done&&c.s>LAPS*track.length){c.done=clock;if(c.me){finished=clock;}}
  }
  for(let i=1;i<4;i++){const c=cars[i],ds=c.s-me.s,dx=c.x-me.x;if(Math.abs(ds)<4.4&&Math.abs(dx)<2.2){const push=(2.2-Math.abs(dx))*(dx>0?1:-1)*.5;c.x+=push;me.x-=push;me.v*=1-dt*1.5;if(me.v>15)snd.blip(90);}}
  for(const c of cars){
    track.at(c.s,c.x,o);const y=lakeness(o.pos.x,o.pos.z)>.55?.05:o.pos.y+.06;c.m.position.set(o.pos.x,y,o.pos.z);
    const steer=c.me?k.x:0;c.m.rotation.y=Math.atan2(o.tan.x,o.tan.z)-steer*.12-track.bend(c.s)*4;
    c.m.body.rotation.z=lerp(c.m.body.rotation.z,steer*.05+track.bend(c.s)*c.v*.05,dt*6);c.m.body.position.y=Math.sin(c.s*1.7)*.025;
    c.m.wheels.forEach((w,i)=>{w.rotation.x+=c.v*dt/.48;if(i<2)w.rotation.y=-steer*.3;});
    if(fx.particles&&c.v>8&&Math.abs(c.s-me.s)<90&&lakeness(o.pos.x,o.pos.z)<.5){for(const sx of[-1,1])for(let i=0;i<(c.me?5:2);i++){
      tmp.copy(o.pos).addScaledVector(o.side,sx*(.95+R()*.3)).addScaledVector(o.tan,-2+R());tmp.y=y+.2;
      spray.emit(tmp,o.side.x*sx*R()*5+o.tan.x*c.v*.55,R()*4.5,o.side.z*sx*R()*5+o.tan.z*c.v*.55,.35+R()*.5);}}
  }
  track.at(me.s,me.x,o);
  if(fx.particles)for(let i=0;i<8;i++){tmp.copy(camera.position);tmp.x+=(R()-.5)*50+o.tan.x*22;tmp.z+=(R()-.5)*50+o.tan.z*22;tmp.y+=R()*14-2;flakes.emit(tmp,R()-.5,-1.5-R(),R()-.5,2.2);}
  spray.update(dt,9);flakes.update(dt);
  const portrait=camera.aspect<1;
  camPos.copy(me.m.position).addScaledVector(o.tan,-(portrait?11.5:9.6));camPos.y+=portrait?5.2:3.9;
  camera.position.lerp(camPos,1-Math.exp(-dt*9));look.copy(me.m.position).addScaledVector(o.tan,9);look.y+=1.2;camera.lookAt(look);
  sun.target.position.copy(me.m.position);sun.position.copy(me.m.position).addScaledVector(sunDir,120);
  camera.updateMatrixWorld();sunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
  film.blur.value=fx.motion?clamp((me.v-18)/300,0,.16):0;
  snd.update(me.v);
  const place=1+cars.filter(c=>!c.me&&(c.done&&me.done?c.done<me.done:c.done?true:c.s>me.s)).length;
  hud.innerHTML=`<b>P${place}</b> of 4<br>Lap ${clamp(Math.floor(me.s/track.length)+1,1,LAPS)} of ${LAPS}<br><b>${Math.round(me.v*2.237)}</b> mph`;
  msg.textContent=clock<0?Math.ceil(-clock):clock<1?'Go':finished?`Finished P${place}. ${mobile?'Tap':'Press R'} to race again`:'';
}
renderer.setAnimationLoop(()=>{const now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;if(window.__paused)return;update(dt);draw();
  frames++;ft+=dt;if(ft>.5){stats.textContent=`${Math.round(frames/ft)} fps, ${renderer.info.render.calls} draw calls`;frames=ft=0;}});
function draw(){renderer.info.reset();composer.render();}
window.__draw=draw;
window.__jump=(s)=>{const at=s<0?track.length+s:s;cars.forEach((c,i)=>{c.s=at+(i?i*7:0);c.v=45});clock=1;};
