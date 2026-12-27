// Source. The page loads game.min.js:  npx esbuild game.js --bundle --minify --format=esm --outfile=game.min.js
import * as THREE from 'three';
import { mergeGeometries } from '../turbo-lib/three/utils/BufferGeometryUtils.js';
import { stage,panel,input,synth,particles,rng,mobile,clamp,lerp } from '../turbo-lib/kit.js';
import { makeTrack } from '../turbo-lib/track.js';

const {renderer,scene,camera,composer,film}=stage({exposure:1.05,far:1800});
const V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0), M=new THREE.Matrix4(), Q=new THREE.Quaternion();
const SEED=20261226, R=rng(SEED), W=9;
const track=makeTrack([[0,0,-330],[190,0,-320],[320,0,-210],[300,0,-40],[180,0,30],[190,0,170],[330,0,260],[200,0,340],[-40,0,300],[-210,0,340],[-330,0,220],[-230,0,60],[-320,0,-110],[-280,0,-300],[-140,0,-350]].map(p=>V(...p)));

// ---- warm evening sky and light
const sunDir=V(-.2,.16,-.97).normalize();
scene.add(new THREE.Mesh(new THREE.SphereGeometry(1500,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:sunDir}},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 s;varying vec3 d;void main(){float u=max(d.y,0.);vec3 c=mix(vec3(.95,.42,.14),vec3(.05,.07,.2),pow(u,.45));float a=max(dot(d,s),0.);c+=vec3(1.,.6,.25)*(pow(a,30.)*.8+pow(a,900.)*5.);gl_FragColor=vec4(c,1.);}'})));
scene.fog=new THREE.Fog(0x6d3a2c,90,760);
scene.add(new THREE.HemisphereLight(0x8d8ac0,0x2a1a14,1.3));
const sun=new THREE.DirectionalLight(0xffa25a,2.2);sun.position.copy(sunDir).multiplyScalar(100);scene.add(sun);
{const env=new THREE.Scene();env.background=new THREE.Color(0x5a3448);const glow=new THREE.Mesh(new THREE.SphereGeometry(8,12,8),new THREE.MeshBasicMaterial({color:0xffb060}));glow.position.set(0,12,-60);env.add(glow);
  scene.environment=new THREE.PMREMGenerator(renderer).fromScene(env,.05).texture;}

const canvas=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};

// ---- procedural city: everything below comes from one seed
const buildings=[];
for(let x=-470;x<=470;x+=25)for(let z=-470;z<=470;z+=25){
  const px=x+(R()-.5)*4,pz=z+(R()-.5)*4,w=13+R()*8,d=13+R()*8;
  if(track.near(px,pz,2).d<W+6+Math.max(w,d)*.72)continue;
  const tall=R()<.22,h=tall?52+R()*55:14+R()*26;
  buildings.push({x:px,z:pz,w,d,h,style:(R()*4)|0,cls:tall?1:0,variant:(R()*6)|0,drawn:true});
}
const WALL=['#4a2c24','#2b3140','#57493a','#232a2c'];
function facade(g,x0,w,h,style,seed){const r=rng(seed);g.fillStyle=WALL[style];g.fillRect(x0,0,w,h);
  const cols=4,rows=8,cw=w/cols,ch=h/rows;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){g.fillStyle='#0d1018';g.fillRect(x0+i*cw+cw*.18,j*ch+ch*.2,cw*.64,ch*.62);}}
function lights(g,x0,w,h,seed){const r=rng(seed);const cols=4,rows=8,cw=w/cols,ch=h/rows;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){if(r()<.34){g.fillStyle=r()<.75?'#ffc46a':'#bcd4ff';g.fillRect(x0+i*cw+cw*.18,j*ch+ch*.2,cw*.64,ch*.62);}}}
// one shared sheet, four facade columns
const atlasMap=canvas(1024,512,g=>{for(let s=0;s<4;s++)facade(g,s*256,256,512,s,s+1);});
const atlasGlow=canvas(1024,512,g=>{g.fillStyle='#000';g.fillRect(0,0,1024,512);for(let s=0;s<4;s++)lights(g,s*256,256,512,s+11);});
const bmat=(map,em)=>new THREE.MeshStandardMaterial({map,emissiveMap:em,emissive:0xffffff,emissiveIntensity:.9,roughness:.8});
const atlasMat=bmat(atlasMap,atlasGlow);
const soloMats=[];for(let s=0;s<4;s++)for(let v=0;v<6;v++){const make=(fn,glow)=>{const t=canvas(512,512,g=>{if(glow){g.fillStyle='#000';g.fillRect(0,0,512,512);}fn(g);});t.repeat.set(4,1);t.offset.set(-s,0);return t;};
  soloMats[s*6+v]=bmat(make(g=>facade(g,0,512,512,s,s*7+v)),make(g=>lights(g,0,512,512,s*13+v),true));}
function bgeo(style,cls){const g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),uv=g.attributes.uv,n=g.attributes.normal,floors=cls?3:1;
  for(let i=0;i<uv.count;i++){if(Math.abs(n.getY(i))>.5)uv.setXY(i,(style+.02)/4,.01);else uv.setXY(i,(style+uv.getX(i)*.998+.001)/4,uv.getY(i)*floors);}return g;}
// mesh quantization: 16-bit positions, 8-bit normals
function quantize(g){const q=new THREE.BufferGeometry();q.setIndex(g.index);
  g.computeBoundingBox();const b=g.boundingBox,ext=Math.max(...[b.min,b.max].flatMap(v=>[Math.abs(v.x),Math.abs(v.y),Math.abs(v.z)]));
  const pack=(a,Type,max,div)=>{const out=new Type(a.count*a.itemSize);for(let i=0;i<out.length;i++)out[i]=Math.round(a.array[i]/div*max);return new THREE.BufferAttribute(out,a.itemSize,true);};
  q.setAttribute('position',pack(g.attributes.position,Int16Array,32767,ext));q.setAttribute('normal',pack(g.attributes.normal,Int8Array,127,1));
  if(g.attributes.uv)q.setAttribute('uv',g.attributes.uv);q.userData.scale=ext;return q;}
const geos=[];for(let s=0;s<4;s++)for(let c=0;c<2;c++)geos[s*2+c]=bgeo(s,c);

const solo=new THREE.Group(),batched=new THREE.Group();scene.add(solo,batched);
const matrixOf=b=>M.compose(V(b.x,0,b.z),Q.identity(),V(b.w,b.h,b.d));
for(const b of buildings){const m=new THREE.Mesh(geos[b.style*2+b.cls],atlasMat);m.position.set(b.x,0,b.z);m.scale.set(b.w,b.h,b.d);m.updateMatrix();m.matrixAutoUpdate=false;solo.add(m);b.mesh=m;}
const chunks=new Map();for(const b of buildings){const k=`${Math.floor((b.x+480)/240)},${Math.floor((b.z+480)/240)},${b.style},${b.cls}`;(chunks.get(k)||chunks.set(k,[]).get(k)).push(b);}
const inst=[];for(const list of chunks.values()){const im=new THREE.InstancedMesh(geos[list[0].style*2+list[0].cls],atlasMat,list.length);list.forEach((b,i)=>im.setMatrixAt(i,matrixOf(b)));im.computeBoundingSphere();batched.add(im);inst.push({im,list});}

// ---- occlusion culling: for each stretch of road, ray-march which buildings can be seen over the ones in front
const SECT=96,CELL=4,G=256,grid=new Int16Array(G*G).fill(-1);
buildings.forEach((b,i)=>{for(let x=b.x-b.w/2;x<=b.x+b.w/2;x+=CELL)for(let z=b.z-b.d/2;z<=b.z+b.d/2;z+=CELL){const gx=((x+512)/CELL)|0,gz=((z+512)/CELL)|0;grid[gz*G+gx]=i;}});
const pvs=[];for(let s=0;s<SECT;s++){const seen=new Set();for(let k=-1;k<=3;k++)for(const off of[-6,6]){const p=track.at((s+k/3)/SECT*track.length,off).pos;
  for(let a=0;a<360;a++){const dx=Math.cos(a/57.296),dz=Math.sin(a/57.296);let top=-1;
    for(let t=3;t<620&&top<.9;t+=3){const gx=((p.x+dx*t+512)/CELL)|0,gz=((p.z+dz*t+512)/CELL)|0;if(gx<0||gz<0||gx>=G||gz>=G)break;const i=grid[gz*G+gx];
      if(i>=0){const el=(buildings[i].h-6)/(t+1);if(el>top-.01){seen.add(i);top=Math.max(top,el);}}}}}
  pvs.push(seen);}
for(let s=0;s<SECT;s++){const u=new Set(pvs[s]);for(const i of pvs[(s+1)%SECT])u.add(i);for(const i of pvs[(s+SECT-1)%SECT])u.add(i);pvs[s]=u;}
const flags={occlusion:true,frustum:true,batch:true,lod:true,billboard:true,baked:true,pool:true,quant:true,trim:true,shake:true,audio:true,proc:true};
let sector=-1;
function applyVisibility(force,s){const n=Math.floor(track.wrap(s)/track.length*SECT)%SECT;if(!force&&n===sector)return;sector=n;const seen=pvs[n];
  buildings.forEach((b,i)=>{b.drawn=!flags.occlusion||seen.has(i);b.mesh.visible=b.drawn;});
  if(flags.batch)for(const c of inst){let k=0;for(const b of c.list)if(b.drawn)c.im.setMatrixAt(k++,matrixOf(b));c.im.count=k;c.im.instanceMatrix.needsUpdate=true;}}

// ---- ground, road, pavements
const ground=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x17151a,roughness:.95}));ground.position.y=-.1;scene.add(ground);
const lampS=[];for(let s=0;s<track.length;s+=26)lampS.push(s);
const roadTex=canvas(512,1024,(g,w,h)=>{g.fillStyle='#24242a';g.fillRect(0,0,w,h);for(let i=0;i<14000;i++){const v=25+R()*35|0;g.fillStyle=`rgb(${v},${v},${v+4})`;g.fillRect(R()*w,R()*h,2,2);}
  g.fillStyle='#d8d2c4';for(const u of[.25,.75])for(let y=0;y<h;y+=128)g.fillRect(u*w-3,y,6,64);g.fillStyle='#e0a826';g.fillRect(w*.5-9,0,5,h);g.fillRect(w*.5+4,0,5,h);g.fillStyle='#d8d2c4';g.fillRect(10,0,6,h);g.fillRect(w-16,0,6,h);});
roadTex.repeat.set(1,1);
// baked light: every lamp pool painted once into a texture
const reps=lampS.length;
const bake=canvas(128,128,g=>{g.fillStyle='#000';g.fillRect(0,0,128,128);for(const x of[8,120]){const gr=g.createRadialGradient(x,64,2,x,64,60);gr.addColorStop(0,'#ffb35c');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,128,128);}});
const roadMat=new THREE.MeshStandardMaterial({map:roadTex,roughness:.32,metalness:.35,emissive:0xffffff,emissiveMap:bake,emissiveIntensity:.45});
const rg=track.ribbon(-W,W,0,0,track.length,1/26);{const uv=rg.attributes.uv;rg.setAttribute('uv1',uv.clone());}
bake.repeat.set(1,1);roadTex.channel=0;scene.add(new THREE.Mesh(rg,roadMat));
const walk=new THREE.MeshStandardMaterial({color:0x4a4038,roughness:.9});scene.add(new THREE.Mesh(track.ribbon(-W-4,-W,.12),walk),new THREE.Mesh(track.ribbon(W,W+4,.12),walk));
const lamps=new THREE.InstancedMesh(new THREE.SphereGeometry(.35,8,6),new THREE.MeshBasicMaterial({color:0xffd9a0}),reps*2),poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.12,7,6).translate(0,3.5,0),walk,reps*2);
const leaf=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.7,1),new THREE.MeshStandardMaterial({roughness:1,flatShading:true}),reps*2),trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.25,2.6,6).translate(0,1.3,0),walk,reps*2);
let li=0;for(const s of lampS)for(const side of[-1,1]){const p=track.at(s,side*(W+.8)).pos;poles.setMatrixAt(li,M.makeTranslation(p.x,0,p.z));lamps.setMatrixAt(li,M.makeTranslation(p.x,7,p.z));
  const t=track.at(s+13,side*(W+3.2)).pos;trunk.setMatrixAt(li,M.makeTranslation(t.x,0,t.z));leaf.setMatrixAt(li,M.makeTranslation(t.x,3.6,t.z));leaf.setColorAt(li,new THREE.Color().setHSL(.02+R()*.08,.75,.28+R()*.14));li++;}
scene.add(lamps,poles,leaf,trunk);
const realLights=[];for(let i=0;i<24;i++){const l=new THREE.PointLight(0xffb35c,120,30,2);l.visible=false;scene.add(l);realLights.push(l);}

// ---- skyline: real towers, or flat pictures of them
const skyline=[],boards=[];
for(let k=0;k<8;k++){const g=new THREE.Group(),a=k/8*Math.PI*2,parts=[];
  for(let i=0;i<60;i++){const da=a+(R()-.5)*.8,r=660+R()*120,h=50+R()**2*190;const t=new THREE.Mesh(geos[((R()*4)|0)*2+1],atlasMat);t.position.set(Math.cos(da)*r,0,Math.sin(da)*r);t.scale.set(22+R()*22,h,22+R()*22);g.add(t);}
  scene.add(g);skyline.push(g);}
{const tmp=new THREE.Scene();tmp.add(new THREE.HemisphereLight(0xb08ac0,0x2a1a14,1.6));
  skyline.forEach((g,k)=>{const a=k/8*Math.PI*2,c=V(Math.cos(a)*720,130,Math.sin(a)*720),W2=640,H=280;
    const rt=new THREE.WebGLRenderTarget(mobile?512:1024,mobile?224:448);const cam=new THREE.OrthographicCamera(-W2/2,W2/2,H/2,-H/2,1,900);
    cam.position.set(c.x-Math.cos(a)*400,130,c.z-Math.sin(a)*400);cam.lookAt(c);tmp.add(g);renderer.setRenderTarget(rt);renderer.setClearColor(0,0);renderer.clear();renderer.render(tmp,cam);renderer.setRenderTarget(null);scene.add(g);
    const b=new THREE.Mesh(new THREE.PlaneGeometry(W2,H),new THREE.MeshBasicMaterial({map:rt.texture,transparent:true,alphaTest:.3}));b.position.copy(c);b.lookAt(0,130,0);scene.add(b);boards.push(b);});}

// ---- cars (original coupe), with a heavy and a light version
function carGeo(detail){const prof=(pts,w,bev,seg)=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return new THREE.ExtrudeGeometry(s,{depth:w,bevelSize:bev,bevelThickness:bev,bevelSegments:seg,steps:detail?24:1}).translate(0,0,-w/2).rotateY(-Math.PI/2);};
  const body=prof([[-2.3,.38],[2.2,.38],[2.42,.62],[2.1,.82],[.8,1],[-1.7,1.06],[-2.35,.98]],1.86,.12,detail?6:1);
  const roof=prof([[-1.55,1.08],[.85,1.04],[.05,1.5],[-.9,1.52]],1.5,.1,detail?6:1);
  const dark=[];for(const[x,z]of[[-.98,1.45],[.98,1.45],[-.98,-1.45],[.98,-1.45]])dark.push(new THREE.CylinderGeometry(.44,.44,.36,detail?48:8,detail?8:1).rotateZ(Math.PI/2).translate(x,.44,z).toNonIndexed());
  dark.push(new THREE.BoxGeometry(2.1,.07,.42).translate(0,1.36,-2.1).toNonIndexed(),new THREE.BoxGeometry(.07,.34,.3).translate(-.75,1.17,-2.1).toNonIndexed(),new THREE.BoxGeometry(.07,.34,.3).translate(.75,1.17,-2.1).toNonIndexed());
  return {body,roof,dark:mergeGeometries(dark)};}
const HI=carGeo(true),LO=carGeo(false);
const glassM=new THREE.MeshStandardMaterial({color:0x10141f,metalness:.9,roughness:.1}),darkM=new THREE.MeshStandardMaterial({color:0x0c0c10,roughness:.6}),
  tailM=new THREE.MeshStandardMaterial({color:0x300000,emissive:0xff1a0a,emissiveIntensity:3});
const tailG=new THREE.BoxGeometry(.6,.14,.05);
function car(color){const g=new THREE.Group(),pm=new THREE.MeshStandardMaterial({color,metalness:.6,roughness:.25});
  const parts=[new THREE.Mesh(HI.body,pm),new THREE.Mesh(HI.roof,glassM),new THREE.Mesh(HI.dark,darkM)];g.add(...parts);
  for(const x of[-.62,.62]){const t=new THREE.Mesh(tailG,tailM);t.position.set(x,.82,-2.47);g.add(t);}g.parts=parts;g.hi=true;scene.add(g);return g;}
const detail=(c,hi)=>{if(c.hi===hi&&!c.dirty)return;c.hi=hi;c.dirty=false;const s=hi?HI:LO;c.parts[0].geometry=s.body;c.parts[1].geometry=s.roof;c.parts[2].geometry=s.dark;};
const rivals=['#1747d1','#e8e4da','#c8261b','#f0a81c','#178a6a'].map((c,i)=>({m:car(c),s:14+i*9,x:(i%2?3.6:-3.6),v:0,top:46+i*1.7}));
const me={m:car('#d9dde6'),s:0,x:0,v:0,top:54};
{const stripe=new THREE.MeshStandardMaterial({color:0x1747d1,metalness:.5,roughness:.3});for(const x of[-.45,.45]){const s=new THREE.Mesh(new THREE.BoxGeometry(.22,.02,1.5),stripe);s.position.set(x,1.18,-1.6);me.m.add(s);}}
const traffic=[];for(let i=0;i<26;i++)traffic.push({m:car(['#55585f','#2d3a55','#6b2a22','#b9b4a8'][i%4]),s:80+i*track.length/26,x:[-6,-2.2,2.2,6][(R()*4)|0],v:16+R()*8});

// ---- quantization swaps every mesh geometry between full and packed
const pairs=new Map();function packed(g){if(!pairs.has(g))pairs.set(g,quantize(g));return pairs.get(g);}
const heavy=[HI.body,HI.roof,HI.dark,LO.body,LO.roof,LO.dark];
const bytes=g=>Object.values(g.attributes).reduce((a,t)=>a+t.array.byteLength,g.index?g.index.array.byteLength:0);
const fullMB=heavy.reduce((a,g)=>a+bytes(g),0)/1048576, smallMB=heavy.reduce((a,g)=>a+bytes(packed(g)),0)/1048576;
function useQuant(on){const set=on?heavy.map(packed):heavy;[HI,LO].forEach((o,i)=>{o.useBody=set[i*3];o.useRoof=set[i*3+1];o.useDark=set[i*3+2];});
  for(const c of[me,...rivals,...traffic]){const o=c.m.hi?HI:LO;[o.useBody,o.useRoof,o.useDark].forEach((g,i)=>{c.m.parts[i].geometry=g;c.m.parts[i].scale.setScalar(g.userData.scale||1);});}}
const lodTo=(c,hi)=>{if(c.hi===hi)return;c.hi=hi;const o=hi?HI:LO;[o.useBody,o.useRoof,o.useDark].forEach((g,i)=>{c.parts[i].geometry=g;c.parts[i].scale.setScalar(g.userData.scale||1);});};

// ---- sparks: a fixed pool, or a new object every time
const pool=particles(scene,400,{size:.4,color:0xffb040,opacity:1,additive:true});
const loose=[];let created=0;
function spark(p,vx,vy,vz){if(flags.pool){pool.emit(p,vx,vy,vz,.5);return;}
  const m=new THREE.Mesh(new THREE.SphereGeometry(.1,8,6),new THREE.MeshBasicMaterial({color:0xffb040}));m.position.copy(p);scene.add(m);loose.push({m,v:V(vx,vy,vz),life:.5});created++;}

// ---- audio: notes played live, or one long recording held in memory
const ctl=input(),snd=synth();let recMB=0;

let dl={raw:0,min:0};
const kit=panel('City race: speed techniques',[
 {name:'Frustum culling',note:'Skips everything outside the camera',apply:v=>{flags.frustum=v;[solo,batched].forEach(g=>g.children.forEach(m=>m.frustumCulled=v));skyline.forEach(g=>g.children.forEach(m=>m.frustumCulled=v));}},
 {name:'Occlusion culling',note:'Skips everything behind the walls',apply:v=>{flags.occlusion=v;sector=-1;}},
 {name:'Draw call batching',note:'Many buildings sent as one order',apply:v=>{flags.batch=v;solo.visible=!v;batched.visible=v;sector=-1;}},
 {name:'Level of detail',note:'Far cars lose their extra triangles',apply:v=>flags.lod=v},
 {name:'Billboard impostors',note:'The skyline becomes flat pictures',apply:v=>{flags.billboard=v;skyline.forEach(g=>g.visible=!v);boards.forEach(b=>b.visible=v);}},
 {name:'Light baking',note:'Lamp light is painted, not calculated',apply:v=>{flags.baked=v;roadMat.emissiveIntensity=v?.45:0;realLights.forEach(l=>l.visible=!v);}},
 {name:'Object pooling',note:'Reuses the same sparks',apply:v=>flags.pool=v},
 {name:'Mesh quantization',note:'Smaller numbers for every car point',apply:v=>{flags.quant=v;useQuant(v);}},
 {name:'Trim sheets',note:'One picture for every building',apply:v=>{flags.trim=v;for(const b of buildings)b.mesh.material=v?atlasMat:soloMats[b.style*6+b.variant];for(const c of inst)c.im.material=v?atlasMat:soloMats[c.list[0].style*6+c.list[0].cls];}},
 {name:'Tree shaking',note:'Build step: unused code removed (see Download)',apply:v=>flags.shake=v},
 {name:'Audio synthesis',note:'Music made from maths, not a recording',apply:v=>{flags.audio=v;recMB=v?0:120*44100*2*2/1048576;}},
 {name:'Procedural generation',note:'The city is rebuilt from one number',apply:v=>flags.proc=v},
]);

const hud=document.getElementById('hud'),msg=document.getElementById('msg'),stats=document.getElementById('stats'),map=document.getElementById('map').getContext('2d');
const o={pos:V(),tan:V(),side:V()},camPos=V(),look=V(),tmp=V(),frustum=new THREE.Frustum(),box=new THREE.Box3();
let clock=-3,done=0,last=performance.now(),frames=0,ft=0,fps=0,nitro=1,mapT=0;const LAPS=2;
function reset(){me.s=0;me.x=0;me.v=0;done=0;clock=-3;nitro=1;rivals.forEach((c,i)=>{c.s=14+i*9;c.v=0;});}
addEventListener('keydown',e=>{if(e.code==='KeyR'&&done)reset();});addEventListener('pointerdown',e=>{if(done&&clock>done+2&&e.target.tagName==='CANVAS')reset();});
function place(c,dt){track.at(c.s,c.x,o);c.m.position.copy(o.pos);c.m.rotation.y=Math.atan2(o.tan.x,o.tan.z);}
function update(dt){
  const k=ctl.read();clock+=dt;
  if(clock>0){
    const boost=k.boost&&nitro>0;nitro=clamp(nitro+(boost?-dt*.4:dt*.08),0,1);
    const target=done?20:k.brake?12:me.top+(boost?20:0);me.v+=(target-me.v)*Math.min(1,dt*(k.brake?1.6:boost?.9:.55));me.x+=k.x*dt*(7+me.v*.12);
    const b=track.bend(me.s+4);me.x+=b*me.v*me.v*dt*.1;
    if(Math.abs(me.x)>W-1.1){me.x=clamp(me.x,-W+1.1,W-1.1);me.v*=1-dt*.7;place(me);for(let i=0;i<6;i++){tmp.copy(o.pos).addScaledVector(o.side,Math.sign(me.x));tmp.y=.6;spark(tmp,(R()-.5)*8+o.tan.x*me.v*.6,R()*6,(R()-.5)*8+o.tan.z*me.v*.6);}}
    me.s+=me.v*dt;
    if(boost&&R()<.8){place(me);tmp.copy(o.pos).addScaledVector(o.tan,-2.4);tmp.y=.5;spark(tmp,o.tan.x*me.v*.5,R(),o.tan.z*me.v*.5);}
    for(const c of rivals){c.v+=(c.top-Math.abs(track.bend(c.s+6))*200-c.v)*Math.min(1,dt*.55);c.s+=c.v*dt;}
    for(const c of traffic)c.s+=c.v*dt;
    for(const c of[...rivals,...traffic]){let ds=((c.s-me.s)%track.length+track.length*1.5)%track.length-track.length/2;const dx=c.x-me.x;
      if(Math.abs(ds)<4.6&&Math.abs(dx)<2.1){me.x+=(dx>0?-1:1)*dt*9;if(ds>0)me.v=Math.min(me.v,Math.max(c.v-4,10));place(me);tmp.copy(o.pos);tmp.y=.8;for(let i=0;i<14;i++)spark(tmp,(R()-.5)*14,R()*8,(R()-.5)*14);snd.boom(.25);}}
    if(!done&&me.s>LAPS*track.length)done=clock;
  }
  place(me);
  for(const c of rivals)place(c);for(const c of traffic)place(c);
  for(const c of[me,...rivals,...traffic])lodTo(c.m,!flags.lod||c===me||c.m.position.distanceToSquared(me.m.position)<55*55);
  for(let i=loose.length-1;i>=0;i--){const p=loose[i];p.life-=dt;p.v.y-=18*dt;p.m.position.addScaledVector(p.v,dt);if(p.life<0){scene.remove(p.m);p.m.geometry.dispose();p.m.material.dispose();loose.splice(i,1);}}
  pool.update(dt,18);
  track.at(me.s,me.x,o);const portrait=camera.aspect<1;
  camPos.copy(o.pos).addScaledVector(o.tan,-(portrait?12:10));camPos.y+=portrait?5:3.6;
  camera.position.lerp(camPos,1-Math.exp(-dt*10));look.copy(o.pos).addScaledVector(o.tan,11);look.y+=1.6;camera.lookAt(look);
  applyVisibility(false,me.s);
  if(!flags.baked){const first=Math.floor(track.wrap(me.s)/26);realLights.forEach((l,i)=>{const s=lampS[(first+(i>>1))%lampS.length];l.position.copy(track.at(s,(i%2?1:-1)*(W+.5)).pos);l.position.y=6.5;});}
  film.blur.value=clamp((me.v-25)/360,0,.13);
  snd.update(me.v);
  const pos=1+rivals.filter(c=>c.s>me.s).length;
  hud.innerHTML=`<b>P${pos}</b> of 6<br>Lap ${clamp(Math.floor(me.s/track.length)+1,1,LAPS)} of ${LAPS}<br><b>${Math.round(me.v*2.237)}</b> mph<br>Nitro ${Math.round(nitro*100)}%`;
  msg.textContent=clock<0?Math.ceil(-clock):clock<1?'Go':done?`Finished P${pos}. ${mobile?'Tap':'Press R'} to race again`:'';
}
function drawMap(){camera.updateMatrixWorld();frustum.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  map.clearRect(0,0,380,380);const k=.62,X=x=>190+(x-me.m.position.x)*k,Z=z=>190+(z-me.m.position.z)*k;
  for(const b of buildings){box.min.set(b.x-b.w/2,0,b.z-b.d/2);box.max.set(b.x+b.w/2,b.h,b.z+b.d/2);const on=b.drawn&&(!flags.frustum||frustum.intersectsBox(box));map.fillStyle=on?'#ffc457':'#343945';map.fillRect(X(box.min.x),Z(box.min.z),b.w*k,b.d*k);}
  map.fillStyle='#4ee1ff';map.beginPath();map.arc(190,190,8,0,7);map.fill();}
let texMB=0;
function updateStats(){const i=renderer.info;texMB=(flags.trim?2*1024*512:48*512*512)*4*1.33/1048576;
  stats.innerHTML=`${fps} fps<br>${i.render.calls} draw calls, ${(i.render.triangles/1000|0)}k triangles<br>Facade pictures ${texMB.toFixed(1)} MB, car meshes ${(flags.quant?smallMB:fullMB).toFixed(1)} MB<br>Download ${flags.shake?dl.min:dl.raw} KB${flags.audio?'':` + ${recMB.toFixed(0)} MB recording`}${flags.proc?', city from 1 number':`, city list ${(buildings.length*28/1024).toFixed(0)} KB`}${created?`<br>${created} spark objects created`:''}<br>Map: yellow is drawn, grey is skipped`;}
fetch('build.json').then(r=>r.json()).then(j=>dl=j).catch(()=>{});
function draw(){renderer.info.reset();composer.render();if((mapT++%4)===0)drawMap();updateStats();}
renderer.setAnimationLoop(()=>{const now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;if(window.__paused)return;update(dt);draw();frames++;ft+=dt;if(ft>.5){fps=Math.round(frames/ft);frames=ft=0;}});
window.__step=update;window.__draw=draw;window.__jump=s=>{me.s=s;me.v=45;clock=1;rivals.forEach((c,i)=>c.s=s+14+i*9);};
