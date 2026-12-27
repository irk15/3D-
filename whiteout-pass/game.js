import * as THREE from 'three';
import { SimplexNoise } from '../turbo-lib/three/math/SimplexNoise.js';
import { Reflector } from '../turbo-lib/three/objects/Reflector.js';
import { mergeGeometries } from '../turbo-lib/three/utils/BufferGeometryUtils.js';
import { stage,panel,input,synth,particles,rng,mobile,clamp,lerp } from '../turbo-lib/kit.js';
import { makeTrack } from '../turbo-lib/track.js';
import { RGBELoader } from '../turbo-lib/three/loaders/RGBELoader.js';
import { GLTFLoader } from '../turbo-lib/three/loaders/GLTFLoader.js';

// ---- photographed assets (Poly Haven, CC0)
const TL=new THREE.TextureLoader();
const tex=async(name,srgb,rx=1,ry=rx)=>{const t=await TL.loadAsync('assets/'+name);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
const IL=new THREE.ImageLoader();
const [hdr,boulder,twigC,twigA,snowD,snowN,groundD,groundN,rockD,barkD,barkN]=await Promise.all([
  new RGBELoader().loadAsync('assets/sky.hdr'), new GLTFLoader().loadAsync('assets/boulder.gltf'),
  IL.loadAsync('assets/twig_diff.jpg'), IL.loadAsync('assets/twig_alpha.png'),
  tex('snow_diff.jpg',true,13,3.5), tex('snow_nor.jpg',false,13,3.5), tex('snow_diff.jpg',true,330), tex('snow_nor.jpg',false,330),
  tex('rock_diff.jpg',true), tex('bark_diff.jpg',true,2,7), tex('bark_nor.jpg',false,2,7)]);

const {renderer,scene,camera,composer,bloom,film}=stage({exposure:1.0});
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
snowNormal.repeat.set(260,260);

// ---- HDR sky painted in code (values above 1 near the sun)
hdr.mapping=THREE.EquirectangularReflectionMapping;
const sunDir=(()=>{const {data,width:w,height:h}=hdr.image;let best=0,bx=0,by=0;const f=hdr.type===THREE.HalfFloatType?THREE.DataUtils.fromHalfFloat:v=>v;
  for(let y=0;y<h/2;y+=2)for(let x=0;x<w;x+=2){const i=(y*w+x)*4,l=f(data[i])+f(data[i+1]);if(l>best){best=l;bx=x;by=y;}}
  const az=(bx/w-.5)*Math.PI*2,el=Math.max((.5-by/h)*Math.PI,.24);return V(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)).normalize();})();
{const {data,width:w,height:h}=hdr.image,half=hdr.type===THREE.HalfFloatType,from=half?THREE.DataUtils.fromHalfFloat:v=>v,to=half?THREE.DataUtils.toHalfFloat:v=>v;
  for(let y=0;y<h;y++){const el=(.5-y/h)*Math.PI,up=Math.max(Math.sin(el),0);for(let x=0;x<w;x++){const az=(x/w-.5)*Math.PI*2,i=(y*w+x)*4;
    const u=Math.cos(el)*Math.cos(az)/(up+.2),v=Math.cos(el)*Math.sin(az)/(up+.2);
    const cl=up>0?clamp(fbm(u*.9,v*2,5)*.75+.12,0,1)*clamp(up*6,0,1):0, haze=Math.exp(-up*5.5);
    const c=[from(data[i])*1.7,from(data[i+1])*1.7,from(data[i+2])*1.7];
    const H=[1.15,.98,.92],C=[1.2,1.08,1.08];
    for(let k=0;k<3;k++)data[i+k]=to(Math.min(lerp(lerp(c[k],C[k],cl*.85),H[k],haze*.9),60000));}}
  hdr.needsUpdate=true;}
const sky=hdr, env=new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture;
const flatSky=new THREE.Color(0xa9c8de);
scene.fog=new THREE.Fog(0xd8cfd2,140,1700);
const hemi=new THREE.HemisphereLight(0xdbe8ff,0x8d93a6,1.2);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xffdcb0,2.8);sun.castShadow=true;sun.shadow.mapSize.setScalar(1024);
Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,near:1,far:300});sun.shadow.bias=-.0004;sun.shadow.normalBias=.4;sun.shadow.radius=4;scene.add(sun,sun.target);

// ---- subsurface scattering: light bleeding through snow when looking toward the sun
const sss={value:1}, sunView={value:V(0,0,1)};
function glow(mat){mat.onBeforeCompile=s=>{s.uniforms.uSSS=sss;s.uniforms.uSun=sunView;
  s.fragmentShader='uniform float uSSS;uniform vec3 uSun;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
  `float thru=pow(clamp(dot(normalize(-vViewPosition),uSun),0.,1.),3.);
   float wrap=clamp((dot(normal,uSun)+.6)/1.6,0.,1.)-clamp(dot(normal,uSun),0.,1.);
   outgoingLight+=uSSS*diffuseColor.rgb*(vec3(1.,.55,.32)*thru*.4+vec3(.18,.42,.8)*wrap*.55);
   vec3 gp=floor((vViewPosition*mat3(viewMatrix)-cameraPosition)*14.);float sp=fract(sin(dot(gp,vec3(12.99,78.23,37.72)))*43758.5453);
   outgoingLight+=uSSS*step(.9965,sp)*vec3(1.,.92,.8)*.9*smoothstep(45.,8.,length(vViewPosition));
   #include <opaque_fragment>`);};return mat;}

// ---- terrain
const SIZE=1300,SEG=mobile?220:340;
const tg=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG).rotateX(-Math.PI/2);
const tp=tg.attributes.position,hNoise=new Float32Array(tp.count),hFlat=new Float32Array(tp.count),col=new Float32Array(tp.count*3);
const treeSpots=[];
for(let i=0;i<5200;i++){const s=R()*track.length,side=R()<.5?-1:1,off=W+8+R()**1.5*95;const o=track.at(s,side*off);const {x,z}=o.pos;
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

// ---- road: a dense strip with ruts and ploughed banks shaped in real geometry
const XS=[];for(let x=-26;x<-11;x+=1)XS.push(x);for(let x=-11;x<-4.5;x+=.3)XS.push(x);for(let x=-4.5;x<4.5;x+=.17)XS.push(x);for(let x=4.5;x<11;x+=.3)XS.push(x);for(let x=11;x<=26;x+=1)XS.push(x);
const RUTS=[-3.98,-2.02,2.02,3.98,-.98,.98];
const corridor=new THREE.BufferGeometry(),flatY=[],roughY=[],rutOnly=[];
{const N=Math.round(track.length/(mobile?1.3:.9)),pos=[],uv=[],col=[],idx=[],o={pos:V(0,0,0),tan:V(0,0,0),side:V(0,0,0)};
  for(let j=0;j<=N;j++){const s=track.length*j/N;track.at(s,0,o);
    for(const x of XS){const px=o.pos.x+o.side.x*x,pz=o.pos.z+o.side.z*x,d=Math.abs(x);
      const n1=simplex.noise(px*.28,pz*.28),n2=simplex.noise(px*.9,pz*.9),n3=simplex.noise(px*2.6,pz*2.6);
      let rut=0;for(const r of RUTS){const q=Math.abs(x-r-.12*simplex.noise(s*.03,r));if(q<.34)rut=Math.max(rut,(1-(q/.34)**2)*(Math.abs(r)>1.5&&Math.abs(r)<4.1?1:.55));}
      const tread=rut*Math.sin((s+Math.abs(x)*.9)*9)*.022;
      const ridge=RUTS.reduce((a,r)=>a+Math.exp(-(((Math.abs(x-r)-.42)/.12)**2)),0)*.05;
      const road=d<W?-rut*.17+tread+ridge*(.6+n3)+n2*.022+n3*.012:0;
      const bank=Math.exp(-(((d-W-1.1)/1.15)**2))*(.95+n1*.55+Math.abs(n2)*.3);
      const lumps=clamp((d-W+.6)/2,0,1)*(Math.max(0,n1)*.45+Math.abs(n2)*.16+n3*.04);
      const g=ground(px,pz),edge=clamp((d-18)/8,0,1);
      const y=lerp(o.pos.y+.1+road+bank+lumps,g.y-.12,edge);
      roughY.push(y);flatY.push(lerp(o.pos.y+.1,g.flat-.12,edge));pos.push(px,y,pz);uv.push((x+26)/52,s/14);
      const wet=Math.min(1,rut*1.5)*(.8+n3*.3)*(Math.abs(x)>1.5?1:.45);const slush=d<W?.08+Math.max(0,n1)*.08:0;col.push(lerp(.95-slush,.09,wet),lerp(.97-slush,.12,wet),lerp(1.0-slush*.7,.18,wet));rutOnly.push(rut);}}
  const C=XS.length;for(let j=0;j<N;j++)for(let i=0;i<C-1;i++){const a=j*C+i,b=a+C;
    if(lakeness(pos[a*3],pos[a*3+2])>.55)continue;idx.push(a,a+1,b,a+1,b+1,b);}
  corridor.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));corridor.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));corridor.setAttribute('color',new THREE.Float32BufferAttribute(col,3));corridor.setIndex(idx);corridor.computeVertexNormals();}
const snowFine=dataTex(512,(u,v)=>{const h=(a,b)=>tn(a,b,18)*.5+tn(a,b,55)*.35+tn(a,b,150)*.2,e=1/512,dx=h(u+e,v)-h(u-e,v),dy=h(u,v+e)-h(u,v-e),l=Math.hypot(dx*1.6,dy*1.6,1);return[128-dx*1.6/l*127,128-dy*1.6/l*127,128+127/l];});
snowFine.repeat.set(10,3);
const roughTex=dataTex(512,(u,v)=>{const x=u*52-26;let rut=0;for(const r of[-3.98,-2.02,2.02,3.98]){const q=Math.abs(x-r);if(q<.34)rut=Math.max(rut,1-(q/.34)**2);}const g=clamp(232-rut*(195+tn(u,v,30)*70),18,255);return[g,g,g];});
const roadMat=glow(new THREE.MeshStandardMaterial({color:0xffffff,map:snowD,roughness:.8,vertexColors:true}));roadMat.color.setScalar(1.12);
{const all=corridor.index.array,P=corridor.attributes.position,step=(XS.length-1)*6*60,v=new THREE.Vector3();
  for(let a=0;a<all.length;a+=step){const g=new THREE.BufferGeometry(),part=all.slice(a,a+step),box=new THREE.Box3();
    for(const n of['position','uv','color','normal'])g.setAttribute(n,corridor.attributes[n]);g.setIndex(new THREE.BufferAttribute(part,1));
    for(const i of part)box.expandByPoint(v.fromBufferAttribute(P,i));g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=6;
    const m=new THREE.Mesh(g,roadMat);m.receiveShadow=true;scene.add(m);}}
function shapeRoad(){const p=corridor.attributes.position,src=state.noise?roughY:flatY;for(let i=0;i<p.count;i++)p.setY(i,src[i]);p.needsUpdate=true;corridor.computeVertexNormals();}
// keep the wide terrain under the corridor
for(let i=0;i<tp.count;i++){const n=track.near(tp.getX(i),tp.getZ(i),2);if(n.d<24){hNoise[i]-=1.6*clamp((24-n.d)/8,0,1);hFlat[i]-=1.6*clamp((24-n.d)/8,0,1);}}

// ---- frozen lake: true mirror under thin ice
const mirror=new Reflector(new THREE.CircleGeometry(LAKE.r,64),{textureWidth:512,textureHeight:512,color:0x8796a8,clipBias:.003});
mirror.rotation.x=-Math.PI/2;mirror.position.set(LAKE.x,0,LAKE.z);scene.add(mirror);
const crack=dataTex(512,(u,v)=>{const c=Math.abs(tn(u,v,7)),q=c<.012?90:0,n=clamp(tn(u,v,3)*90,0,90);return[150+q/2+n,175+q/3+n,200+q/4+n];},true);crack.repeat.set(5,5);
const ice=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r,64),new THREE.MeshStandardMaterial({map:crack,transparent:true,opacity:.38,roughness:.12,depthWrite:false}));
ice.rotation.x=-Math.PI/2;ice.position.set(LAKE.x,.03,LAKE.z);ice.receiveShadow=true;scene.add(ice);

// ---- trees, rocks, mountains (instanced)
const paint=(g,fn)=>{if(g.index)g=g.toNonIndexed();const p=g.attributes.position,c=[];for(let i=0;i<p.count;i++)c.push(...fn(p.getX(i),p.getY(i),p.getZ(i)));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g;};
// one painted bough: thousands of needles, snow resting on top
const bough=(()=>{const W=twigC.width,H=twigC.height,k=document.createElement('canvas');k.width=W;k.height=H;const kg=k.getContext('2d');
  kg.drawImage(twigA,0,0,W,H);const a=kg.getImageData(0,0,W,H).data;kg.drawImage(twigC,0,0);const im=kg.getImageData(0,0,W,H);for(let i=3;i<im.data.length;i+=4)im.data[i]=a[i-3];kg.putImageData(im,0,0);
  const c=document.createElement('canvas');c.width=768;c.height=512;const g=c.getContext('2d'),r=rng(11);
  // sprigs on the sheet, as fractions of it; stem at the bottom of each
  const big=[.32,.39,.34,.40],side=[.64,.45,.34,.39],small=[.64,.02,.33,.36];
  const put=(q,x,y,ang,len)=>{const sw=q[2]*W,sh=q[3]*H,w=len*sw/sh;g.save();g.translate(x,y);g.rotate(ang+Math.PI/2);g.drawImage(k,q[0]*W,q[1]*H,sw,sh,-w/2,-len,w,len);g.restore();};
  for(let i=0;i<7;i++){const x=20+i*85;for(const d of[-1,1])put(i%2?small:side,x,256,d*(.75+r()*.3),250*(1-x/900));}
  for(const d of[-.22,.22,0])put(big,10,256,d,720);
  g.globalCompositeOperation='source-atop';
  for(let i=0;i<900;i++){const x=r()*760,y=256+(r()-.5)*360*(1-x/1100),rad=3+r()*15;const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(236,243,255,.95)');gr.addColorStop(1,'rgba(225,235,250,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;})();
function fir(seed,far){const r=rng(seed),pos=[],nor=[],uv=[],H=15;
  const tiers=far?9:mobile?14:18;
  for(let i=0;i<tiers;i++){const t=i/(tiers-1),y=1.6+t*(H-2.2),len=3.7*(1-t)**.8+.45,n=far?5:mobile?6:7;
    for(let k=0;k<n;k++){const a=k/n*6.283+i*1.7+r()*.6,l=len*(.75+r()*.45),wd=l*(far?.8:.56),droop=.34+r()*.22-t*.25;
      const d=V(Math.cos(a),0,Math.sin(a)),sd=V(-d.z,0,d.x);
      const pt=(f,w,dy)=>V(0,y+dy,0).addScaledVector(d,f*l).addScaledVector(sd,w);
      // two segments so the bough sags
      const a0=pt(0,-wd*.25,0),a1=pt(0,wd*.25,0),b0=pt(.55,-wd,-droop*l*.35),b1=pt(.55,wd,-droop*l*.35),c0=pt(1,-wd*.55,-droop*l*.5),c1=pt(1,wd*.55,-droop*l*.5);
      for(const [p,u,v] of [[a0,0,0],[b0,.55,0],[a1,0,1],[a1,0,1],[b0,.55,0],[b1,.55,1],[b0,.55,0],[c0,1,0],[b1,.55,1],[b1,.55,1],[c0,1,0],[c1,1,1]]){
        pos.push(p.x,p.y,p.z);uv.push(u,v);const nn=V(d.x*.55,.85,d.z*.55).normalize();nor.push(nn.x,nn.y,nn.z);}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;}
const needleMat=new THREE.MeshStandardMaterial({color:0xc4d0dc,map:bough,alphaTest:.3,alphaToCoverage:true,side:THREE.DoubleSide,roughness:.95,envMapIntensity:.6});
needleMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);');};
const trunkMat=new THREE.MeshStandardMaterial({map:barkD,normalMap:barkN,color:0x8a7a70,roughness:1});
const trunkGeo=new THREE.CylinderGeometry(.05,.36,14,7).translate(0,7,0);
const CELL=90,cells=new Map();
treeSpots.forEach((t,i)=>{const k=`${i%3},${Math.floor(t.x/CELL)},${Math.floor(t.z/CELL)}`;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(t);});
const firs=[0,1,2].map(v=>[fir(v*5+1),fir(v*5+1,true)]);
const forest=[...cells].map(([k,list])=>{const [v,cx,cz]=k.split(',').map(Number),n=list.length;
  const a=new THREE.InstancedMesh(firs[v][0],needleMat,n),lo=new THREE.InstancedMesh(firs[v][1],needleMat,n),b=new THREE.InstancedMesh(trunkGeo,trunkMat,n);
  lo.instanceMatrix=b.instanceMatrix=a.instanceMatrix;a.castShadow=a.receiveShadow=true;scene.add(a,lo,b);return{list,a,lo,b,x:(cx+.5)*CELL,z:(cz+.5)*CELL};});
function detail(){const p=camera.position;for(const f of forest){const d=Math.hypot(f.x-p.x,f.z-p.z),near=d<(mobile?110:150);f.a.visible=near;f.lo.visible=!near&&d<900;f.b.visible=d<260;}}
const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=V(0,1,0);
function placeTrees(){for(const f of forest){f.list.forEach((t,i)=>{const y=state.noise?t.y:ground(t.x,t.z).flat;const k=t.s*(.55+((i*7)%11)*.075);M.compose(V(t.x,y,t.z),Q.setFromAxisAngle(UP,i*2.4),V(k,k*(.85+(i%7)*.07),k));f.a.setMatrixAt(i,M);});
  f.a.instanceMatrix.needsUpdate=true;for(const m of[f.a,f.lo,f.b])m.computeBoundingSphere();}}
let rockMesh;boulder.scene.updateMatrixWorld(true);boulder.scene.traverse(o=>{if(o.isMesh&&!rockMesh)rockMesh=o;});
const rg=rockMesh.geometry.clone().applyMatrix4(rockMesh.matrixWorld);rg.computeBoundingBox();{const bb=rg.boundingBox,c=bb.getCenter(V(0,0,0)),k=2/Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z);rg.translate(-c.x,-c.y,-c.z).scale(k,k,k);}
const rockMat=rockMesh.material;rockMat.onBeforeCompile=sh=>{sh.vertexShader='varying vec3 wN;\n'+sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n wN=normalize(mat3(modelMatrix*instanceMatrix)*objectNormal);');
  sh.fragmentShader='varying vec3 wN;\n'+sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.8,.85,.93),smoothstep(.45,.75,wN.y));');};
const rocks=new THREE.InstancedMesh(rg,rockMat,220);
for(let i=0;i<220;i++){const o=track.at(R()*track.length,(R()<.5?-1:1)*(W+4+R()*30));const s=.6+R()*2.2,g=ground(o.pos.x,o.pos.z);
  M.compose(V(o.pos.x,lakeness(o.pos.x,o.pos.z)>.3?-9:g.y,o.pos.z),Q.setFromAxisAngle(UP,R()*6),V(s,s,s));rocks.setMatrixAt(i,M);}
rocks.castShadow=rocks.receiveShadow=true;scene.add(rocks);
{const A=mobile?520:900,D=90,pos=[],col=[],idx=[];
  const ridge=(x,z)=>{let a=1,f=1,s=0,w=1;for(let i=0;i<7;i++){let n=1-Math.abs(simplex.noise(x*f,z*f));n*=n;s+=n*a*w;w=clamp(n*1.3,.25,1);f*=2.15;a*=.44;}return s;};
  for(let j=0;j<=D;j++){const t=j/D,rad=600+t*520;for(let i=0;i<=A;i++){const a=i/A*6.2832,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
    const env=Math.sin(Math.min(1,t*1.15)*Math.PI)**.8;const h=Math.pow(ridge(x*.0018,z*.0018)*.6,1.15)*275*env-20;pos.push(x,h,z);}}
  for(let j=0;j<D;j++)for(let i=0;i<A;i++){const a=j*(A+1)+i,b=a+A+1;idx.push(a,a+1,b,a+1,b+1,b);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const n=g.attributes.normal;for(let i=0;i<n.count;i++){const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2];const flat=n.getY(i)+fbm(x*.03,z*.03,4)*.22+(y-70)*.0016;const sn=clamp((flat-.62)*7,0,1);
    col.push(sn,sn,sn);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide});m.onBeforeCompile=sh=>{sh.uniforms.rk={value:rockD};sh.vertexShader='varying vec3 mp;varying vec3 mn;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n mp=position;mn=normal;');
  sh.fragmentShader='uniform sampler2D rk;varying vec3 mp;varying vec3 mn;\n'+sh.fragmentShader.replace('#include <color_fragment>',`vec3 w=pow(abs(normalize(mn)),vec3(4.));w/=w.x+w.y+w.z;
    vec3 rc=texture2D(rk,mp.zy*.014).rgb*w.x+texture2D(rk,mp.xz*.014).rgb*w.y+texture2D(rk,mp.xy*.014).rgb*w.z;
    float d=dot(texture2D(rk,mp.xz*.045).rgb,vec3(.33));float sn=smoothstep(.55,.95,vColor.r+(d-.28)*2.2);
    diffuseColor.rgb=mix(rc*.75,vec3(.78,.82,.9),sn);`).replace('#include <fog_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.18);');};scene.add(new THREE.Mesh(g,m));}

// ---- cars: original rally hatchback built from a side profile
const blob=(()=>{const t=dataTex(64,(u,v)=>{const d=clamp(1-Math.hypot(u-.5,v-.5)*2,0,1)*255;return[d,d,d];});return new THREE.MeshBasicMaterial({color:0x000000,alphaMap:t,transparent:true,opacity:.65,depthWrite:false});})();
const contact=[];
function caked(m){m.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 cp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cp=(modelMatrix*vec4(position,1.)).xyz; cp=position;');
  sh.fragmentShader=`varying vec3 cp;
   float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
   float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
   float snowAt(vec3 p){float n=n3(p*3.)*.45+n3(p*9.)*.3+n3(p*26.)*.25;float low=smoothstep(1.2,.4,p.y)*.3+smoothstep(-1.7,-2.3,p.z)*.07;return smoothstep(.55,.72,n+low-.06);}
  `+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float sn=snowAt(cp); float grime=smoothstep(.45,.75,n3(cp*vec3(7.,2.5,2.))*.6+n3(cp*19.)*.4)*smoothstep(1.3,.5,cp.y); diffuseColor.rgb=mix(diffuseColor.rgb*(.75+.25*smoothstep(.4,1.1,cp.y)),vec3(.13,.1,.085),grime*.55); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),sn);')
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.95,snowAt(cp));');};return m;}
// ---- lofted bodywork: cross-sections swept along the car, so every surface is rounded
const spline=keys=>z=>{let i=0;while(i<keys.length-2&&z>keys[i+1][0])i++;const a=keys[Math.max(i-1,0)],b=keys[i],c=keys[i+1],d=keys[Math.min(i+2,keys.length-1)];
  const t=clamp((z-b[0])/(c[0]-b[0]),0,1),m1=(c[1]-a[1])/((c[0]-a[0])||1)*(c[0]-b[0]),m2=(d[1]-b[1])/((d[0]-b[0])||1)*(c[0]-b[0]),t2=t*t,t3=t2*t;
  return (2*t3-3*t2+1)*b[1]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*c[1]+(t3-t2)*m2;};
function loft(z0,z1,nz,section,isGlass){const pos=[],paintI=[],glassI=[];let M=0;
  for(let j=0;j<=nz;j++){const z=z0+(z1-z0)*j/nz,half=new THREE.SplineCurve(section(z)).getPoints(22),ring=[...half,...half.slice(1,-1).reverse().map(p=>new THREE.Vector2(-p.x,p.y))];M=ring.length;for(const p of ring)pos.push(p.x,p.y,z);}
  for(let j=0;j<nz;j++)for(let i=0;i<M;i++){const a=j*M+i,b=j*M+(i+1)%M,c=a+M,d=b+M;const k=i<M/2?i:M-1-i;(isGlass&&isGlass(k/(M/2),z0+(z1-z0)*(j+.5)/nz)?glassI:paintI).push(a,b,c,b,d,c);}
  for(const [j,flip] of[[0,true],[nz,false]]){const c=pos.length/3;let y=0;for(let i=0;i<M;i++)y+=pos[(j*M+i)*3+1];pos.push(0,y/M,pos[j*M*3+2]);
    for(let i=0;i<M;i++){const a=j*M+i,b=j*M+(i+1)%M;paintI.push(...(flip?[c,b,a]:[c,a,b]));}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex([...paintI,...glassI]);g.addGroup(0,paintI.length,0);g.addGroup(paintI.length,glassI.length,1);g.computeVertexNormals();return g;}
const P=(x,y)=>new THREE.Vector2(x,y);
const beltH=spline([[-2.24,1.02],[-2.0,1.17],[-.6,1.16],[.75,1.11],[1.5,.99],[2.05,.86],[2.26,.66]]);
const wideB=spline([[-2.24,.84],[-1.95,1.0],[-1.35,1.08],[-.6,.93],[.4,.93],[1.35,1.07],[1.95,.97],[2.26,.74]]);
const arch=z=>Math.max(0,...[-1.35,1.35].map(c=>{const d=z-c;return Math.abs(d)<.62?.48+Math.sqrt(.62*.62-d*d):0;}));
const bodyGeo=loft(-2.24,2.26,110,z=>{const w=wideB(z),top=beltH(z),low=.36+Math.max(0,z-1.9)*.5+Math.max(0,-1.9-z)*.5,a=Math.max(arch(z),low);
  return[P(0,low),P(w*.62,low),P(w*.93,a),P(w,a+(top-a)*.45),P(w*.95,top-.1),P(w*.82,top),P(w*.45,top+.045),P(0,top+.055)];});
const roofH=spline([[-1.92,1.2],[-1.55,1.72],[-1.1,1.87],[-.35,1.89],[.05,1.82],[.9,1.14]]);
const cabGeo=loft(-1.92,.9,80,z=>{const top=Math.max(roofH(z),beltH(z)+.05),base=beltH(z)-.08,h=top-base,w=Math.min(.84,wideB(z)*.86);
  return[P(w,base),P(w*.985,base+h*.2),P(w*.9,base+h*.62),P(w*.8,base+h*.88),P(w*.58,top),P(0,top+.035)];},
  (k,z)=>(k<.46&&z>-1.5&&z<.62&&Math.abs(z+.72)>.07)||(k>.62&&(z<-1.42||z>.14)));
let cars_n=0;
function car(color){const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const paintM=caked(new THREE.MeshPhysicalMaterial({color,metalness:.25,roughness:.38,clearcoat:1,clearcoatRoughness:.14}));
  const dark=new THREE.MeshStandardMaterial({color:0x101216,roughness:.6}),glass=new THREE.MeshStandardMaterial({color:0x0b1420,metalness:.9,roughness:.08}),
    snow=new THREE.MeshStandardMaterial({color:0xe6ecf6,roughness:.95}),white=new THREE.MeshStandardMaterial({color:0xf2f2ee,roughness:.5});
  const add=(geo,m,x=0,y=0,z=0,p=body)=>{const e=new THREE.Mesh(geo,m);e.position.set(x,y,z);e.castShadow=true;p.add(e);return e;};
  for(const geo of[bodyGeo,cabGeo]){const e=new THREE.Mesh(geo,[paintM,glass]);e.castShadow=e.receiveShadow=true;body.add(e);}
  for(const x of[-1,1])for(const z of[-1.35,1.35]){const f=add(new THREE.TorusGeometry(.6,.055,8,28,Math.PI),dark,x*wideB(z)*.93,.48,z);f.rotation.y=Math.PI/2;}
  for(const x of[-.66,.66]){}
  add(new THREE.CapsuleGeometry(.05,1.95,6,14),paintM,0,2.02,-1.68).rotation.z=Math.PI/2;for(const x of[-1,1])add(new THREE.BoxGeometry(.05,.24,.42),dark,x*1.02,1.98,-1.66);for(const x of[-.55,.55])add(new THREE.BoxGeometry(.05,.34,.14),dark,x,1.82,-1.62);
  for(const z of[-2.2,2.22]){const b=add(new THREE.CapsuleGeometry(.14,1.55,8,16),dark,0,.56,z);b.rotation.z=Math.PI/2;}
  add(new THREE.BoxGeometry(.52,.2,.04),white,0,.9,-2.28);
  for(const x of[-.68,.68]){add(new THREE.BoxGeometry(.4,.2,.05),new THREE.MeshStandardMaterial({color:0x300000,emissive:0xff0000,emissiveIntensity:.9}),x,.93,-2.26);
    add(new THREE.BoxGeometry(.38,.18,.05),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xfff0cc,emissiveIntensity:3}),x,.84,2.27);
    add(new THREE.CylinderGeometry(.09,.09,.3,10).rotateX(Math.PI/2),dark,x*.7,.45,-2.3);}
  for(const x of[-1.02,1.02])add(new THREE.BoxGeometry(.34,.5,.05),dark,x,.36,-1.95);
  // panel detail
  for(const x of[-1.08,1.08]){add(new THREE.BoxGeometry(.24,.16,.14),dark,x,1.36,.72);add(new THREE.BoxGeometry(.04,.5,.34),dark,x*.93,.46,-1.93);}
  add(new THREE.SphereGeometry(.3,20,12),paintM,0,1.9,-.35).scale.set(.9,.35,1.1);add(new THREE.CylinderGeometry(.008,.014,1.1,5),dark,-.55,2.45,-1.1).rotation.x=-.25;
  for(const x of[-.68,.68])for(let i=-2;i<=2;i++)add(new THREE.BoxGeometry(.012,.2,.02),dark,x+i*.075,.93,-2.29);
  add(new THREE.BoxGeometry(2.04,.04,.1),white,0,2.02,-1.76);
  { const c=document.createElement('canvas');c.width=128;c.height=64;const g=c.getContext('2d');g.fillStyle='#ecece6';g.fillRect(0,0,128,64);g.fillStyle='#14161a';g.font='bold 50px sans-serif';g.textAlign='center';g.fillText(String(27+cars_n++*14),64,50);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const p=add(new THREE.PlaneGeometry(.52,.26),new THREE.MeshStandardMaterial({map:t,roughness:.6}),0,.9,-2.31);p.rotation.y=Math.PI;}
  g.wheels=[];for(const[x,z]of[[-.98,1.35],[.98,1.35],[-.98,-1.35],[.98,-1.35]]){const w=new THREE.Group();w.position.set(x,.48,z);g.add(w);
    add(new THREE.CylinderGeometry(.48,.48,.42,40).rotateZ(Math.PI/2),dark,0,0,0,w);add(new THREE.TorusGeometry(.28,.04,8,28).rotateY(Math.PI/2),white,x<0?-.22:.22,0,0,w);for(let k=0;k<6;k++)add(new THREE.BoxGeometry(.04,.07,.54),white,x<0?-.22:.22,0,0,w).rotation.x=k*Math.PI/6;
    for(let i=0;i<16;i++){const a=i/16*6.283;add(new THREE.BoxGeometry(.44,.07,.1),dark,0,Math.cos(a)*.49,Math.sin(a)*.49,w).rotation.x=a;}
    g.wheels.push(w);}
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.6,6).rotateX(-Math.PI/2),blob);sh.position.y=.1;sh.renderOrder=1;g.add(sh);contact.push(sh);
  g.body=body;scene.add(g);return g;}

// ---- headlight beams
const beamU={k:{value:1}};
const beamMat=new THREE.ShaderMaterial({uniforms:beamU,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:'varying float a;varying vec3 n,v;void main(){a=uv.y;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float k;varying float a;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(vec3(1.,.9,.7),a*a*e*.22*k);}'});
const beams=[];
function addBeams(c){for(const x of[-.68,.68]){const b=new THREE.Mesh(new THREE.ConeGeometry(2.1,17,24,1,true).translate(0,-8.5,0).rotateX(-Math.PI/2-.04),beamMat);b.position.set(x,.84,2.3);c.body.add(b);beams.push(b);}}

const colors=[0xb83212,0x1c5fbf,0xe6e4da,0x1f8a5b];
const cars=colors.map((c,i)=>{const m=car(c);addBeams(m);return{m,s:420-i*9+16,x:(i%2?3:-3),v:0,lap:0,top:i?41+i*1.6:50,me:i===0};});
cars[0].s=420;cars[0].x=0;
const me=cars[0];
const spray=particles(scene,mobile?900:2400,{size:.2,color:0xf2f6ff,opacity:.9});
const puffTex=dataTex(128,(u,v)=>{const d=Math.hypot(u-.5,v-.5)*2,n=fbm(u*7,v*7,4);const a=clamp((1-d)*1.5+n*.6-.25,0,1)*clamp((1-d)*3,0,1)*255;return[a,a,a];});
const powder=(()=>{const N=mobile?160:320,list=[],m=new THREE.SpriteMaterial({alphaMap:puffTex,color:0xf4f6ff,transparent:true,depthWrite:false});const group=new THREE.Group();scene.add(group);
  for(let i=0;i<N;i++){const sp=new THREE.Sprite(m.clone());sp.visible=false;group.add(sp);list.push({sp,v:V(0,0,0),l:0,T:1});}let n=0;
  return{group,emit(p,vx,vy,vz){const q=list[n++%N];q.sp.position.copy(p);q.v.set(vx,vy,vz);q.T=q.l=.5+R()*.6;q.sp.material.rotation=R()*6.3;q.sp.visible=true;},
    update(dt){for(const q of list){if(q.l<=0)continue;q.l-=dt;if(q.l<=0){q.sp.visible=false;continue;}q.v.multiplyScalar(1-dt*2.4);q.v.y-=dt*1.5;q.sp.position.addScaledVector(q.v,dt);const a=1-q.l/q.T;q.sp.scale.setScalar(.6+a*3.6);q.sp.material.opacity=.5*(1-a)*Math.min(1,a*7);}}};})();
const flakes=particles(scene,mobile?500:1400,{size:.16,color:0xffffff,opacity:.8});

const ctl=input(),snd=synth();
const fx={particles:true,motion:true,rough:roadRough};
panel('Snow rally techniques',[
 {name:'Procedural noise',note:'Flat white sheet becomes drifted snow',apply:v=>{state.noise=v;paintTerrain();shapeRoad();placeTrees();}},
 {name:'Normal maps',note:'Tyre tracks pressed into the road',apply:v=>{roadMat.normalMap=v?snowN:null;roadMat.normalScale.set(1.2,1.2);snowMat.normalMap=v?groundN:null;snowMat.map=groundD;roadMat.needsUpdate=snowMat.needsUpdate=true;}},
 {name:'Roughness map',note:'Ice shines, loose snow does not',apply:v=>{roadMat.roughnessMap=v?roughTex:null;roadMat.roughness=v?1:.8;roadMat.needsUpdate=true;}},
 {name:'Ambient occlusion',note:'Baked shade under trees and cars',apply:v=>{state.ao=v;paintTerrain();contact.forEach(c=>c.visible=v);}},
 {name:'HDRI sky',note:'Evening sky lights the whole scene',apply:v=>{scene.background=v?sky:flatSky;scene.environment=v?env:null;scene.environmentIntensity=1.0;hemi.intensity=v?.35:1.3;sun.color.set(v?0xffdcb0:0xffffff);scene.fog.color.set(v?0xe0d6d8:0xbfd6e8);}},
 {name:'Soft shadows',note:'The forest falls across the road',apply:v=>{sun.castShadow=v;}},
 {name:'Planar reflection',note:'The frozen lake is a mirror',apply:v=>{mirror.visible=v;ice.material.opacity=v?.38:1;ice.material.transparent=v;ice.material.needsUpdate=true;}},
 {name:'Subsurface scattering',note:'Snow glows against the sun',apply:v=>sss.value=v?1:0},
 {name:'Particles',note:'Snow thrown from every wheel',apply:v=>{fx.particles=v;spray.pts.visible=flakes.pts.visible=powder.group.visible=v;}},
 {name:'Volumetric light',note:'Headlights get a visible beam',apply:v=>beams.forEach(b=>b.visible=v)},
 {name:'Motion blur',note:'Speed smears the edges of the frame',apply:v=>fx.motion=v},
 {name:'Color grade',note:'Warm highlights, cool shadows, soft bloom',apply:v=>{film.grade.value=v?1:0;bloom.enabled=v;}},
]);

const o={pos:V(),tan:V(),side:V()},camPos=V(),look=V(),tmp=V();
const LAPS=3,START=420;let clock=-3,finished=0,last=performance.now(),frames=0,ft=0;
const hud=document.getElementById('hud'),msg=document.getElementById('msg'),stats=document.getElementById('stats');
function reset(){cars.forEach((c,i)=>{c.s=START+(i?-i*9+16:0);c.x=i?(i%2?3:-3):0;c.v=0;c.done=0;});clock=-3;finished=0;}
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
    if(!c.done&&c.s>420+LAPS*track.length){c.done=clock;if(c.me){finished=clock;}}
  }
  for(let i=1;i<4;i++){const c=cars[i],ds=c.s-me.s,dx=c.x-me.x;if(Math.abs(ds)<4.4&&Math.abs(dx)<2.2){const push=(2.2-Math.abs(dx))*(dx>0?1:-1)*.5;c.x+=push;me.x-=push;me.v*=1-dt*1.5;if(me.v>15)snd.blip(90);}}
  for(const c of cars){
    track.at(c.s,c.x,o);const y=lakeness(o.pos.x,o.pos.z)>.55?.05:o.pos.y+.06;c.m.position.set(o.pos.x,y,o.pos.z);
    const steer=c.me?k.x:0;c.m.rotation.y=Math.atan2(o.tan.x,o.tan.z)-steer*.12-track.bend(c.s)*4;
    c.m.body.rotation.z=lerp(c.m.body.rotation.z,steer*.05+track.bend(c.s)*c.v*.05,dt*6);c.m.body.position.y=Math.sin(c.s*1.7)*.025;
    c.m.wheels.forEach((w,i)=>{w.rotation.x+=c.v*dt/.48;if(i<2)w.rotation.y=-steer*.3;});
    if(fx.particles&&c.v>8&&Math.abs(c.s-me.s)<90&&lakeness(o.pos.x,o.pos.z)<.5){for(const sx of[-1,1])for(let i=0;i<(c.me?5:2);i++){
      tmp.copy(o.pos).addScaledVector(o.side,sx*(.95+R()*.3)).addScaledVector(o.tan,-2+R());tmp.y=y+.2;
      spray.emit(tmp,o.side.x*sx*R()*5+o.tan.x*c.v*.55,R()*4.5,o.side.z*sx*R()*5+o.tan.z*c.v*.55,.35+R()*.5);}
      for(const sx of[-1,1])if(R()<dt*(c.me?34:14)){tmp.copy(o.pos).addScaledVector(o.side,sx*(1.15+R()*.3)).addScaledVector(o.tan,-2.8);tmp.y=y+.45;powder.emit(tmp,o.tan.x*c.v*.7+o.side.x*sx*2,1+R()*2,o.tan.z*c.v*.7+o.side.z*sx*2);}}
  }
  track.at(me.s,me.x,o);
  if(fx.particles)for(let i=0;i<8;i++){tmp.copy(camera.position);tmp.x+=(R()-.5)*50+o.tan.x*22;tmp.z+=(R()-.5)*50+o.tan.z*22;tmp.y+=R()*14-2;flakes.emit(tmp,R()-.5,-1.5-R(),R()-.5,2.2);}
  spray.update(dt,9);powder.update(dt);flakes.update(dt);
  const portrait=camera.aspect<1;
  camPos.copy(me.m.position).addScaledVector(o.tan,-(portrait?7.6:7));camPos.y+=portrait?3.5:2.8;
  camera.position.lerp(camPos,1-Math.exp(-dt*9));look.copy(me.m.position).addScaledVector(o.tan,10);look.y+=1.5;camera.lookAt(look);
  sun.target.position.copy(me.m.position);sun.position.copy(me.m.position).addScaledVector(sunDir,120);
  camera.updateMatrixWorld();detail();sunView.value.copy(sunDir).transformDirection(camera.matrixWorldInverse);
  film.blur.value=fx.motion?clamp((me.v-18)/240,0,.2):0;
  snd.update(me.v);
  const place=1+cars.filter(c=>!c.me&&(c.done&&me.done?c.done<me.done:c.done?true:c.s>me.s)).length;
  hud.innerHTML=`<b>P${place}</b> of 4<br>Lap ${clamp(Math.floor((me.s-420)/track.length)+1,1,LAPS)} of ${LAPS}<br><b>${Math.round(me.v*2.237)}</b> mph`;
  msg.textContent=clock<0?Math.ceil(-clock):clock<1?'Go':finished?`Finished P${place}. ${mobile?'Tap':'Press R'} to race again`:'';
}
composer.renderTarget1.samples=composer.renderTarget2.samples=2;
let res=Math.min(devicePixelRatio,1.25),slow=0;const setRes=()=>{renderer.setPixelRatio(res);composer.setPixelRatio(res);};setRes();addEventListener('resize',setRes);
renderer.setAnimationLoop(()=>{const now=performance.now(),dt=Math.min((now-last)/1000,.05);last=now;if(window.__paused)return;update(dt);draw();
  frames++;ft+=dt;if(ft>.5){stats.textContent=`${Math.round(frames/ft)} fps, ${renderer.info.render.calls} draw calls`;if(frames/ft<45&&res>.7){if(++slow>3){res=Math.max(.7,res-.15);setRes();slow=0;}}else slow=0;frames=ft=0;}});
function draw(){renderer.info.reset();composer.render();}
window.__draw=draw;
window.__jump=(s)=>{const at=s<0?track.length+s:s;cars.forEach((c,i)=>{c.s=at+(i?i*7:0);c.v=45});clock=1;};
window.__close=(a,h,d)=>{const m=cars[0].m;camera.position.set(m.position.x,m.position.y,m.position.z);const v=new THREE.Vector3(Math.sin(a)*d,h,Math.cos(a)*d).applyAxisAngle(new THREE.Vector3(0,1,0),m.rotation.y);camera.position.add(v);camera.lookAt(m.position.x,m.position.y+.9,m.position.z);film.blur.value=0;__draw();__draw();};
