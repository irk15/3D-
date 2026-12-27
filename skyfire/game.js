import * as THREE from 'three';
import { SimplexNoise } from '../turbo-lib/three/math/SimplexNoise.js';
import { mergeGeometries } from '../turbo-lib/three/utils/BufferGeometryUtils.js';
import { stage,panel,input,synth,particles,rng,mobile,clamp,lerp } from '../turbo-lib/kit.js';
import { makeTrack } from '../turbo-lib/track.js';

const {renderer,scene,camera,composer,bloom,film}=stage({exposure:.95,far:6000,fov:66});
const V=(x,y,z)=>new THREE.Vector3(x,y,z), UP=V(0,1,0), M=new THREE.Matrix4(), Q=new THREE.Quaternion();
const R=rng(42), simplex=new SimplexNoise({random:rng(9)});
const fbm=(x,z,o=4)=>{let a=1,f=1,s=0;for(let i=0;i<o;i++){s+=a*simplex.noise(x*f,z*f);a*=.5;f*=2.07;}return s;};
const ridged=(x,z)=>{let a=1,f=1,s=0;for(let i=0;i<5;i++){const n=1-Math.abs(simplex.noise(x*f,z*f));s+=a*n*n;a*=.52;f*=2.1;}return s/2;};

// ---- the loop: canyon, forest, city, open sea
const track=makeTrack([[0,0,-900],[600,0,-820],[950,0,-350],[760,0,120],[980,0,620],[520,0,940],[0,0,760],[-520,0,960],[-960,0,560],[-800,0,0],[-980,0,-480],[-560,0,-880]].map(p=>V(...p)));
const L=track.length;
const zone=s=>{const u=track.wrap(s)/L;return u<.27?'canyon':u<.5?'forest':u<.74?'city':'sea';};

// ---- sunset sky, sun and environment light
const sunDir=V(.45,.2,.87).normalize();
const skyGLSL=`vec3 skyCol(vec3 d,vec3 s){float u=max(d.y,0.);vec3 c=mix(vec3(.98,.55,.33),vec3(.45,.32,.45),smoothstep(0.,.18,u));c=mix(c,vec3(.07,.15,.36),smoothstep(.12,.75,u));float a=max(dot(d,s),0.);c+=vec3(1.,.66,.34)*(pow(a,12.)*.3+pow(a,300.)*1.4)+vec3(1.,.9,.7)*smoothstep(.9992,.9996,a)*9.;return c;}`;
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{s:{value:sunDir}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform vec3 s;varying vec3 d;${skyGLSL}void main(){gl_FragColor=vec4(skyCol(normalize(d),s),1.);}`});
const skyBall=new THREE.Mesh(new THREE.SphereGeometry(4500,32,20),skyMat);scene.add(skyBall);
const env=(()=>{const e=new THREE.Scene();e.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,20),skyMat));return new THREE.PMREMGenerator(renderer).fromScene(e).texture;})();
scene.fog=new THREE.Fog(0xb98478,300,2600);
scene.add(new THREE.HemisphereLight(0xa9b8ff,0x4a3428,1.3));
const sun=new THREE.DirectionalLight(0xffb676,2.6);sun.position.copy(sunDir);scene.add(sun);

// ---- ridged fractal terrain
const SIZE=2600,SEG=mobile?230:360;
const tg=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG).rotateX(-Math.PI/2),tp=tg.attributes.position;
const rough=new Float32Array(tp.count),smooth=new Float32Array(tp.count),colR=new Float32Array(tp.count*3),colS=new Float32Array(tp.count*3);
const ZH={canyon:150,forest:80,city:26,sea:0};
const zs=[];for(let i=0;i<200;i++){let h=0;for(let k=-6;k<=6;k++)h+=ZH[zone((i+k)*L/200)]/13;zs.push(h);}
function ground(x,z){const n=track.near(x,z,3),u=n.s/L,zn=zone(n.s),wall=clamp((n.d-48)/70,0,1),H=zs[Math.floor(u*200)%200];
  if(n.d>230&&zn==='sea'){const isle=Math.max(0,fbm(x*.0028,z*.0028)-.55)*170*(.6+ridged(x*.01,z*.01));return{y:isle-14,flat:isle>8?40:-14,d:n.d,zn};}
  const base=n.d<48?-10:lerp(-10,6,clamp((n.d-48)/8,0,1));
  const y=base+wall*H*(zn==='city'?.1:.35+ridged(x*.006,z*.006));
  return {y:zn==='sea'?lerp(-14,y,.1):y,flat:n.d<60?-10:Math.round(wall*H*.9/30)*30+4,d:n.d,zn};}
const tint=(y,zn,x,z)=>{const n=fbm(x*.02,z*.02,3)*.06;if(y<3)return[.34+n,.22+n,.15];
  if(zn==='canyon'){const band=Math.sin(y*.13+fbm(x*.01,z*.01,2)*2)*.07;return[.42+band+n,.16+band*.5+n,.09];}
  if(zn==='city')return[.12,.12,.13];return y>95?[.35+n,.22,.17]:[.07+n,.15+n,.06];};
for(let i=0;i<tp.count;i++){const x=tp.getX(i),z=tp.getZ(i),g=ground(x,z);rough[i]=g.y;smooth[i]=g.flat;colR.set(tint(g.y,g.zn,x,z),i*3);colS.set(g.flat<3?[.34,.22,.15]:[.32,.24,.2],i*3);}
tg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(colR),3));
const terrain=new THREE.Mesh(tg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));scene.add(terrain);
function shapeLand(on){const src=on?rough:smooth;for(let i=0;i<tp.count;i++)tp.setY(i,src[i]);tg.attributes.color.array.set(on?colR:colS);tp.needsUpdate=tg.attributes.color.needsUpdate=true;tg.computeBoundingSphere();}

// ---- procedural foliage: each tree is grown by one branching rule
function grow(seed){const r=rng(seed),parts=[];const tintG=(g,c)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(c,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));g.deleteAttribute('uv');return g;};
  const branch=(from,dir,len,rad,depth)=>{const to=from.clone().addScaledVector(dir,len);const g=new THREE.CylinderGeometry(rad*.6,rad,len,5,1,true).translate(0,len/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP,dir));g.translate(from.x,from.y,from.z);parts.push(tintG(g,[.12,.06,.03]));
    if(depth===0){const leaf=new THREE.IcosahedronGeometry(1.5+r()*.9,0).translate(to.x,to.y,to.z);const warm=r()<.3;parts.push(tintG(leaf,warm?[.45,.14,.03]:[.05+r()*.04,.17+r()*.08,.05]));return;}
    for(let i=0;i<3;i++){const d=dir.clone().add(V(r()-.5,r()*.35,r()-.5).multiplyScalar(1.7)).normalize();branch(to,d,len*.72,rad*.6,depth-1);}};
  branch(V(0,0,0),V(0,1,0),3.6,.45,2);return mergeGeometries(parts);}
const forest=new THREE.Group();scene.add(forest);
{const spots=[];for(let i=0;i<30000&&spots.length<(mobile?1800:3600);i++){const s=(.24+R()*.29)*L,o=track.at(s,(R()<.5?-1:1)*(52+R()**1.6*190)),g=ground(o.pos.x,o.pos.z);if(g.y>1&&g.y<95&&g.d>50)spots.push([o.pos.x,g.y-1,o.pos.z]);}
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true});
 for(let v=0;v<4;v++){const list=spots.filter((_,i)=>i%4===v),im=new THREE.InstancedMesh(grow(v+2),mat,list.length);list.forEach((p,i)=>{const k=.9+R()*1.1;im.setMatrixAt(i,M.compose(V(...p),Q.setFromAxisAngle(UP,R()*6),V(k,k,k)));});forest.add(im);}}

// ---- procedural city: towers, windows with rooms behind the glass, bridges
const winU={on:{value:1}};
const towerMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.55});
towerMat.onBeforeCompile=sh=>{sh.uniforms.uOn=winU.on;
  sh.vertexShader='varying vec3 wp;varying vec3 wn;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; wn=normalize(mat3(modelMatrix*instanceMatrix)*normal);');
  sh.fragmentShader='uniform float uOn;varying vec3 wp;varying vec3 wn;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(uOn>.5&&abs(wn.y)<.5){ vec3 t=normalize(vec3(-wn.z,0.,wn.x)); vec2 p=vec2(dot(wp,t),wp.y)/vec2(4.,3.6); vec2 c=floor(p),f=fract(p);
     if(f.x>.12&&f.x<.88&&f.y>.18&&f.y<.86){ float h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);
       // interior mapping: follow the eye into a box-shaped room
       vec3 view=normalize(wp-cameraPosition); vec3 rd=vec3(dot(view,t),view.y,max(-dot(view,wn),.05)); vec3 ro=vec3(f*2.-1.,0.);
       vec3 k=(sign(rd)*vec3(1.,1.,.5)+vec3(0.,0.,.5)-ro)/rd; float m=min(min(k.x,k.y),k.z); vec3 hit=ro+rd*m;
       float shade=m==k.z?.9:(m==k.y?(rd.y>0.?1.2:.45):.65);
       vec3 room=(h<.45?mix(vec3(1.,.66,.3),vec3(.55,.7,1.),step(.34,h))*shade*(1.-hit.z*.3):vec3(.015,.02,.04)*shade);
       diffuseColor.rgb*=.15; totalEmissiveRadiance+=room*.85; } }`);};
const city=new THREE.Group();scene.add(city);
{const spots=[];for(let i=0;i<9000&&spots.length<520;i++){const s=(.51+R()*.23)*L,o=track.at(s,(R()<.5?-1:1)*(66+R()**1.4*200));const w=16+R()*18;if(track.near(o.pos.x,o.pos.z,3).d<62||spots.some(q=>Math.hypot(q[0]-o.pos.x,q[1]-o.pos.z)<(q[2]+w)*.6))continue;spots.push([o.pos.x,o.pos.z,w,40+R()**2.2*190]);}
 const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0),towerMat,spots.length);const c=new THREE.Color();
 spots.forEach((q,i)=>{im.setMatrixAt(i,M.compose(V(q[0],-10,q[1]),Q.setFromAxisAngle(UP,R()*.6),V(q[2],q[3],q[2])));im.setColorAt(i,c.setHSL(.55+R()*.12,.18,.2+R()*.3));});city.add(im);
 const red=new THREE.MeshStandardMaterial({color:0x9a2a1c,roughness:.5,metalness:.4});
 for(const u of[.56,.68]){const s=u*L,o=track.at(s),a=Math.atan2(o.tan.x,o.tan.z),g=new THREE.Group();g.position.copy(o.pos);g.rotation.y=a;
   const box=(w,h,d,x,y)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),red);m.position.set(x,y,0);g.add(m);};
   box(150,3,14,0,62);for(const x of[-46,46]){box(6,120,8,x,50);}box(98,3,5,0,108);for(let x=-70;x<=70;x+=10)box(.5,44-Math.abs(x)*.3,.5,x,84-Math.abs(x)*.15);city.add(g);}}
const traffic=[];{const g=mergeGeometries([new THREE.BoxGeometry(5,3,18),new THREE.BoxGeometry(3,3,6).translate(0,2.6,-3)]),m=new THREE.MeshStandardMaterial({color:0x8a2f26,roughness:.6});
 for(let i=0;i<14;i++){const e=new THREE.Mesh(g,m);scene.add(e);traffic.push({m:e,s:(i<8?.52+i*.025:.76+(i-8)*.035)*L,x:(i%2?1:-1)*(14+R()*26),v:6+R()*9});}}

// ---- ocean: 30 wave sizes added together, with screen-space reflections
const size=new THREE.Vector2();
const rt=new THREE.WebGLRenderTarget(16,16,{type:THREE.HalfFloatType});rt.depthTexture=new THREE.DepthTexture(16,16);
const waves=[];for(let i=0;i<30;i++){const len=110*Math.pow(.9,i),a=.6+(R()-.5)*2.4;waves.push(new THREE.Vector4(Math.cos(a)*6.283/len,Math.sin(a)*6.283/len,len*.0042,Math.sqrt(9.8*6.283/len)));}
const water=new THREE.ShaderMaterial({fog:false,uniforms:{t:{value:0},w:{value:waves},waveOn:{value:1},ssr:{value:1},sc:{value:null},dp:{value:null},res:{value:new THREE.Vector2()},proj:{value:new THREE.Matrix4()},near:{value:.3},far:{value:6000},s:{value:sunDir}},
  vertexShader:`uniform float t,waveOn;uniform vec4 w[30];varying vec3 wp;
   void main(){vec4 p=modelMatrix*vec4(position,1.);float h=0.;for(int i=0;i<12;i++)h+=sin(dot(w[i].xy,p.xz)+t*w[i].w)*w[i].z;p.y+=h*waveOn;wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:`uniform float t,waveOn,ssr,near,far;uniform vec4 w[30];uniform sampler2D sc,dp;uniform vec2 res;uniform mat4 proj;uniform vec3 s;varying vec3 wp;${skyGLSL}
   float viewZ(vec2 u){float d=texture2D(dp,u).x;return near*far/((far-near)*d-far);}
   void main(){vec2 g=vec2(0.);float fade=1./(1.+length(wp-cameraPosition)*.004);for(int i=0;i<30;i++)g+=w[i].xy*cos(dot(w[i].xy,wp.xz)+t*w[i].w)*w[i].z;
     vec3 n=normalize(vec3(-g.x*waveOn*fade,1.,-g.y*waveOn*fade));vec3 v=normalize(wp-cameraPosition);vec3 r=reflect(v,n);r.y=abs(r.y);
     vec3 refl=skyCol(r,s);
     if(ssr>.5){vec3 p=(viewMatrix*vec4(wp,1.)).xyz,d=normalize(mat3(viewMatrix)*r);float step_=2.;
       for(int i=0;i<34;i++){p+=d*step_;step_*=1.13;vec4 c=proj*vec4(p,1.);vec2 u=c.xy/c.w*.5+.5;if(c.w<0.||u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;
         float z=viewZ(u);if(p.z<z&&z-p.z<step_*2.2&&texture2D(dp,u).x<.99999){vec2 e=smoothstep(0.,.12,u)*smoothstep(0.,.12,1.-u);refl=mix(refl,texture2D(sc,u).rgb,e.x*e.y);break;}}}
     float fres=.04+.96*pow(1.-max(dot(-v,n),0.),4.);
     vec3 col=mix(vec3(.012,.085,.11),refl,clamp(fres+.12,0.,1.));col+=vec3(1.,.7,.4)*pow(max(dot(r,s),0.),260.)*3.;
     float f=smoothstep(300.,2600.,length(wp-cameraPosition));gl_FragColor=vec4(mix(col,vec3(.5,.24,.19),f),1.);}`});
const sea=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000,mobile?200:380,mobile?200:380).rotateX(-Math.PI/2),water);sea.frustumCulled=false;scene.add(sea);

// ---- clouds: ray-marched volumes, or plain blobs
const noiseGLSL=`float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float no(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
const volVS='varying vec3 lp;varying vec3 cam;void main(){lp=position;cam=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
function volume(body,uniforms){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.BackSide,uniforms,vertexShader:volVS,fragmentShader:`varying vec3 lp,cam;${noiseGLSL}
  ${body}
  void main(){vec3 rd=normalize(lp-cam);vec3 a=(-1.-cam)/rd,b=(1.-cam)/rd;vec3 mn=min(a,b),mx=max(a,b);float t0=max(max(mn.x,mn.y),max(mn.z,0.)),t1=min(min(mx.x,mx.y),mx.z);if(t1<=t0)discard;
   float st=(t1-t0)/${mobile?14:24}.;float t=t0+st*h(vec3(gl_FragCoord.xy,1.));vec4 acc=vec4(0.);
   for(int i=0;i<${mobile?14:24};i++){vec3 p=cam+rd*t;vec4 c=sampleVol(p,st);acc.rgb+=(1.-acc.a)*c.rgb*c.a;acc.a+=(1.-acc.a)*c.a;if(acc.a>.97)break;t+=st;}
   if(acc.a<.01)discard;gl_FragColor=vec4(acc.rgb/acc.a,acc.a);}`});}
const clouds=new THREE.Group(),puffs=new THREE.Group();scene.add(clouds,puffs);
{const box=new THREE.BoxGeometry(2,2,2),puff=new THREE.IcosahedronGeometry(1,1),pm=new THREE.MeshStandardMaterial({color:0xf4d9cf,flatShading:true});
 for(let i=0;i<16;i++){const o=track.at(i/16*L+R()*120,(R()-.5)*240),y=105+R()*55,sx=55+R()*55;
  const m=new THREE.Mesh(box,volume(`uniform float seed;vec4 sampleVol(vec3 p,float st){float r=length(p*vec3(1.,1.15,1.));vec3 q=p*2.6+seed;float d=no(q)*.6+no(q*2.3)*.28+no(q*5.1)*.14;d=clamp((d-.36-r*r*.5)*5.,0.,1.);
     float lit=clamp(.55+p.y*.45+dot(p,vec3(.45,.2,.87))*.35,0.,1.);return vec4(mix(vec3(.2,.17,.3),vec3(1.,.68,.52),lit),d*min(st*3.2,1.));}`,{seed:{value:i*7.3}}));
  m.position.set(o.pos.x,y,o.pos.z);m.scale.set(sx,24+R()*12,sx*.8);clouds.add(m);
  for(let k=0;k<4;k++){const e=new THREE.Mesh(puff,pm);e.position.set(o.pos.x+(k-1.5)*sx*.45,y+R()*6,o.pos.z+(R()-.5)*20);const r=10+R()*12;e.scale.set(r,r*.6,r);puffs.add(e);}}}

// ---- jets: an original twin-tail design
const pbr={list:[]};
function jet(main,accent){const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const full=(c,m,r)=>{const std=new THREE.MeshPhysicalMaterial({color:c,metalness:m,roughness:r,clearcoat:.6,envMap:env,envMapIntensity:.9}),flat=new THREE.MeshLambertMaterial({color:c,flatShading:true});const k={std,flat,meshes:[]};pbr.list.push(k);return k;};
  const skin=full(main,.65,.34),acc=full(accent,.3,.4),dark=full(0x14161c,.8,.25);
  const add=(geo,k,x=0,y=0,z=0)=>{const e=new THREE.Mesh(geo,k.std);e.position.set(x,y,z);body.add(e);k.meshes.push(e);return e;};
  const plate=(pts,th)=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));return new THREE.ExtrudeGeometry(s,{depth:th,bevelSize:.05,bevelThickness:.05,bevelSegments:2}).rotateX(Math.PI/2);};
  add(new THREE.LatheGeometry([[0,-4.2],[.62,-4],[.85,-2],[.9,0],[.66,2],[.36,3.8],[.1,5],[0,5.4]].map(p=>new THREE.Vector2(...p)),18).rotateX(Math.PI/2),skin).scale.y=.72;
  const cockpit=add(new THREE.SphereGeometry(.5,16,10),dark,0,.52,1.9);cockpit.scale.set(.85,.8,2.5);
  for(const d of[-1,1]){add(plate([[d*.6,1.6],[d*4.7,-1.7],[d*4.7,-2.5],[d*.6,-2.3]],.14),skin);
    add(plate([[d*.6,-2.6],[d*2.4,-3.9],[d*2.4,-4.4],[d*.6,-4.1]],.1),skin);
    add(plate([[d*.6,2.9],[d*1.5,1.3],[d*.6,1.2]],.08),acc,0,.05);
    const fin=add(plate([[0,0],[1.9,-1.5],[1.9,-2.25],[0,-1.9]],.1).rotateZ(Math.PI/2),acc,d*.75,.3,-2);fin.rotation.z=-d*.32;
    add(new THREE.BoxGeometry(.66,.66,3.6),skin,d*.86,-.16,-1.2);add(new THREE.CylinderGeometry(.34,.4,.7,16,1,true).rotateX(Math.PI/2),dark,d*.55,-.06,-4.2);
    add(new THREE.CylinderGeometry(.13,.13,2.4,8).rotateX(Math.PI/2),dark,d*2.7,-.34,-1.2);add(new THREE.ConeGeometry(.13,.5,8).rotateX(Math.PI/2),acc,d*2.7,-.34,.2);}
  g.flames=[];for(const d of[-1,1]){const f=new THREE.Mesh(new THREE.ConeGeometry(.3,3.4,14,1,true).rotateX(-Math.PI/2).translate(0,0,-1.7),new THREE.MeshBasicMaterial({color:0x86a8ff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}));f.position.set(d*.55,-.06,-4.5);body.add(f);g.flames.push(f);}
  g.body=body;scene.add(g);return g;}
const me={m:jet(0x7d8799,0xe0641c),s:40,x:0,y:28,v:120,vx:0,vy:0,hp:100};
const foes=[];for(let i=0;i<6;i++)foes.push({m:jet(0x3a3438,0xa51f2a),s:me.s+260+i*230,x:0,y:30,v:100,hp:3,seed:i*9});

// ---- ray-marched vapour cone around the jet
const vapU={k:{value:0},t:{value:0}};
const vapour=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),volume(`uniform float k,t;vec4 sampleVol(vec3 p,float st){float back=clamp((.75-p.z)*.62,0.,1.);float r=length(p.xy);float shell=exp(-pow((r-back*.85-.12)*8.,2.))*smoothstep(1.,.55,-p.z)*step(p.z,.75);
   float d=shell*(.5+no(p*9.+vec3(0.,0.,t*22.)))*k;return vec4(vec3(1.,.93,.9),clamp(d*st*2.6,0.,1.));}`,vapU));
vapour.scale.set(5.6,3.6,4.2);vapour.position.z=-.8;me.m.add(vapour);

// ---- fire and smoke: particle simulation, or cubes
const fire=particles(scene,mobile?900:2200,{size:3.4,color:0xff8a2a,opacity:.85,additive:true}),smoke=particles(scene,mobile?600:1600,{size:5.5,color:0x4a4046,opacity:.45});
const cubes=[];{const g=new THREE.BoxGeometry(1.4,1.4,1.4),m=new THREE.MeshBasicMaterial({color:0xffa030});for(let i=0;i<90;i++){const e=new THREE.Mesh(g,m);e.visible=false;scene.add(e);cubes.push({e,v:V(0,0,0),l:0});}}
let sim=true,cube=0;
function burst(p,n,speed){if(sim){for(let i=0;i<n;i++){const d=V(R()-.5,R()-.5,R()-.5).normalize().multiplyScalar(R()*speed);fire.emit(p,d.x,d.y,d.z,.3+R()*.6);if(i%2)smoke.emit(p,d.x*.5,d.y*.5+6,d.z*.5,1+R()*1.4);}}
  else for(let i=0;i<Math.min(n/6,14);i++){const c=cubes[cube++%cubes.length];c.e.position.copy(p);c.v.set(R()-.5,R()-.5,R()-.5).multiplyScalar(speed);c.l=.8;c.e.visible=true;}}
const bullets=[];{const g=new THREE.CylinderGeometry(.12,.12,7,6).rotateX(Math.PI/2),m=new THREE.MeshBasicMaterial({color:0xff6a3a});for(let i=0;i<60;i++){const e=new THREE.Mesh(g,m);e.visible=false;scene.add(e);bullets.push({e,v:V(0,0,0),l:0,foe:false});}}
let bi=0;function shoot(from,to,foe){const b=bullets[bi++%bullets.length];b.e.position.copy(from);b.v.copy(to).sub(from).normalize().multiplyScalar(foe?260:620);b.e.lookAt(to);b.l=1.6;b.foe=foe;b.e.visible=true;}

const ctl=input(),snd=synth();let ssrOn=true,vapOn=true,rayOn=true;
panel('Fighter jet techniques',[
 {name:'PBR materials',note:'Jets get real metal and paint',apply:v=>pbr.list.forEach(k=>k.meshes.forEach(m=>m.material=v?k.std:k.flat))},
 {name:'Ridged fractal terrain',note:'Flat blocks become rough canyon rock',apply:shapeLand},
 {name:'Procedural foliage',note:'A forest grown from one branching rule',apply:v=>forest.visible=v},
 {name:'Particle simulation',note:'Fire and smoke in place of cubes',apply:v=>sim=v},
 {name:'Procedural city',note:'Windows with rooms behind the glass',apply:v=>winU.on.value=v?1:0},
 {name:'Screen-space reflections',note:'The water mirrors what is around it',apply:v=>{ssrOn=v;water.uniforms.ssr.value=v?1:0;}},
 {name:'Ocean wave spectrum',note:'30 sizes of waves added together',apply:v=>water.uniforms.waveOn.value=v?1:0},
 {name:'Ray-marched vapour',note:'A cone of mist forms at full speed',apply:v=>{vapOn=v;vapour.visible=v;}},
 {name:'Volumetric clouds',note:'3D clouds you can fly through',apply:v=>{clouds.visible=v;puffs.visible=!v;}},
 {name:'God rays',note:'Sunbeams you can see in the air',apply:v=>rayOn=v},
 {name:'Anamorphic lens',note:'Long light streaks, like a film camera',apply:v=>film.streak.value=v?.55:0},
]);

const hud=document.getElementById('hud'),msg=document.getElementById('msg'),aim=document.getElementById('aim'),stats=document.getElementById('stats');
const o={pos:V(0,0,0),tan:V(0,0,0),side:V(0,0,0)},camPos=V(0,0,0),look=V(0,0,0),tmp=V(0,0,0),fwd=V(0,0,0);
let time=0,score=0,cool=0,last=performance.now(),frames=0,ft=0,dead=0;const GOAL=15;
function pose(c,bank,pitch){track.at(c.s,c.x,o);c.m.position.set(o.pos.x,c.y,o.pos.z);c.m.rotation.set(0,Math.atan2(o.tan.x,o.tan.z),0);c.m.body.rotation.set(-pitch,0,bank);}
const floor=c=>{track.at(c.s,c.x,o);return Math.max(ground(o.pos.x,o.pos.z).y,0)+6;};
function reset(){me.hp=100;score=0;me.y=40;me.x=0;dead=0;foes.forEach((f,i)=>{f.s=me.s+260+i*230;f.hp=3;});}
addEventListener('keydown',e=>{if(e.code==='KeyR'&&(dead||score>=GOAL))reset();});addEventListener('pointerdown',e=>{if((dead||score>=GOAL)&&e.target.tagName==='CANVAS')reset();});
function update(dt){
  const k=ctl.read();time+=dt;const alive=!dead;
  if(alive){const top=k.boost?215:k.y<0&&mobile?110:130;me.v+=(top-me.v)*Math.min(1,dt*1.2);
    me.vx+=(k.x*46-me.vx)*Math.min(1,dt*5);me.vy+=(k.y*34-me.vy)*Math.min(1,dt*5);me.x=clamp(me.x+me.vx*dt,-58,58);me.y+=me.vy*dt;me.s+=me.v*dt;
    const low=floor(me);if(me.y<low){if(me.y<low-2){me.hp-=dt*20;burst(me.m.position,3,14);}me.y=lerp(me.y,low,dt*8);}me.y=Math.min(me.y,170);}
  pose(me,me.vx*.022+track.bend(me.s+20)*14,me.vy*.008);
  for(const f of me.m.flames){f.scale.set(1,1,(k.boost?1.7:.8)+R()*.25);}
  // enemies
  let lock=null,best=1e9;
  for(const f of foes){
    if(f.down>0){f.down-=dt;f.y-=dt*30;f.s+=f.v*dt*.6;pose(f,f.down*9,-.4);burst(f.m.position,3,8);if(f.down<=0){burst(f.m.position,120,40);f.hp=3;f.s=me.s+1100+R()*300;f.y=20+R()*70;f.m.visible=true;}continue;}
    f.v=lerp(f.v,f.s-me.s>420?70:108,dt);f.s+=f.v*dt;if(f.s<me.s-60){f.s=me.s+700+R()*500;}
    f.x=Math.sin(time*.5+f.seed)*30;f.y=Math.max(floor(f)+8,38+Math.sin(time*.7+f.seed)*26);pose(f,-Math.cos(time*.5+f.seed)*.6,0);
    for(const fl of f.m.flames)fl.scale.z=.7+R()*.2;
    const ahead=f.s-me.s;if(ahead>15&&ahead<460&&Math.hypot(f.x-me.x,f.y-me.y)<18+ahead*.06&&ahead<best){best=ahead;lock=f;}
    if(alive&&ahead>40&&ahead<300&&R()<dt*.45){tmp.copy(me.m.position);tmp.x+=(R()-.5)*16;tmp.y+=(R()-.5)*10;shoot(f.m.position,tmp,true);}
  }
  track.at(me.s+200,me.x,o);const nose=V(o.pos.x,me.y,o.pos.z);
  cool-=dt;if(k.fire&&cool<=0&&alive){cool=.09;const to=lock?lock.m.position:nose;const d=to.distanceTo(me.m.position);
    if(lock){tmp.copy(to);const lead=V(0,0,1).applyQuaternion(lock.m.quaternion).multiplyScalar(lock.v*d/620);tmp.add(lead);shoot(me.m.position,tmp,false);}else shoot(me.m.position,to,false);snd.blip(180);}
  for(const b of bullets){if(b.l<=0)continue;b.l-=dt;const steps=4;for(let i=0;i<steps&&b.l>0;i++){b.e.position.addScaledVector(b.v,dt/steps);
      if(b.foe){if(alive&&b.e.position.distanceTo(me.m.position)<4){me.hp-=7;burst(b.e.position,14,12);snd.boom(.3);b.l=0;}}
      else for(const f of foes)if(!(f.down>0)&&b.e.position.distanceTo(f.m.position)<8){b.l=0;f.hp--;burst(b.e.position,18,16);if(f.hp<=0){score++;f.down=1.1;snd.boom(.6);}break;}}
    b.e.visible=b.l>0;}
  if(me.hp<=0&&!dead){dead=1;burst(me.m.position,300,50);snd.boom(.8);me.m.visible=false;}if(!dead)me.m.visible=true;
  me.hp=Math.min(100,me.hp+dt*1.5);
  for(const t of traffic){t.s+=t.v*dt;track.at(t.s,t.x,o);t.m.position.set(o.pos.x,.8,o.pos.z);t.m.rotation.y=Math.atan2(o.tan.x,o.tan.z);if(sim&&t.m.position.distanceTo(me.m.position)<350&&R()<dt*14){tmp.copy(t.m.position).addScaledVector(o.tan,-10);tmp.y=.5;smoke.emit(tmp,(R()-.5)*3,.3,(R()-.5)*3,1.4);}}
  for(const c of cubes){if(c.l<=0)continue;c.l-=dt;c.v.y-=18*dt;c.e.position.addScaledVector(c.v,dt);c.e.visible=c.l>0;}
  fire.update(dt,-3);smoke.update(dt,-2);
  // camera
  track.at(me.s,me.x,o);fwd.copy(o.tan);const portrait=camera.aspect<1;
  camPos.copy(me.m.position).addScaledVector(fwd,-(portrait?27:22));camPos.y+=(portrait?8:6)-me.vy*.08;camera.position.lerp(camPos,1-Math.exp(-dt*11));
  look.copy(me.m.position).addScaledVector(fwd,30);look.y+=2;camera.up.set(o.side.x*me.vx*.004,1,o.side.z*me.vx*.004).normalize();camera.lookAt(look);camera.updateMatrixWorld();
  skyBall.position.copy(camera.position);water.uniforms.t.value=time;vapU.t.value=time;vapU.k.value=clamp((me.v-160)/45,0,1);vapour.visible=vapOn&&vapU.k.value>.02;
  tmp.copy(camera.position).addScaledVector(sunDir,1000).project(camera);const facing=camera.getWorldDirection(fwd).dot(sunDir);film.sun.value.set(tmp.x*.5+.5,tmp.y*.5+.5);film.rays.value=rayOn?clamp(facing*1.4,0,1):0;
  film.blur.value=clamp((me.v-140)/900,0,.07);
  tmp.copy(lock?lock.m.position:nose).project(camera);aim.style.left=(tmp.x*.5+.5)*innerWidth+'px';aim.style.top=(-tmp.y*.5+.5)*innerHeight+'px';aim.className=lock?'lock':'';
  snd.update(me.v*.4);
  hud.innerHTML=`<b>${score}</b> of ${GOAL} down<br>Hull ${Math.max(0,Math.round(me.hp))}%<br><b>${Math.round(me.v*5)}</b> km/h`;
  msg.textContent=dead?`Shot down. ${mobile?'Tap':'Press R'} to fly again`:score>=GOAL?`Sky cleared. ${mobile?'Tap':'Press R'} to fly again`:'';
}
function draw(){renderer.info.reset();
  if(ssrOn){renderer.getDrawingBufferSize(size);const w=size.x>>1,h=size.y>>1;if(rt.width!==w||rt.height!==h)rt.setSize(w,h);
    sea.visible=false;const c=clouds.visible;clouds.visible=false;renderer.setRenderTarget(rt);renderer.clear();renderer.render(scene,camera);renderer.setRenderTarget(null);sea.visible=true;clouds.visible=c;
    water.uniforms.sc.value=rt.texture;water.uniforms.dp.value=rt.depthTexture;water.uniforms.proj.value=camera.projectionMatrix;}
  composer.render();}
renderer.setAnimationLoop(()=>{const now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;if(window.__paused)return;update(dt);draw();frames++;ft+=dt;if(ft>.5){stats.textContent=`${Math.round(frames/ft)} fps`;frames=ft=0;}});
window.__step=update;window.__draw=draw;window.__jump=(u)=>{me.s=u*L;me.y=40;foes.forEach((f,i)=>f.s=me.s+90+i*150);};
