// Shared engine: renderer, post effects, technique switches, input, synth audio.
import * as THREE from 'three';
import { EffectComposer } from './three/postprocessing/EffectComposer.js';
import { RenderPass } from './three/postprocessing/RenderPass.js';
import { ShaderPass } from './three/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from './three/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './three/postprocessing/OutputPass.js';

export const mobile = matchMedia('(pointer:coarse)').matches;
export const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
export function rng(seed){ return ()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t^=t+Math.imul(t^t>>>7,61|t); return((t^t>>>14)>>>0)/4294967296; }; }

export function stage({fov=62,far=2500,exposure=1}={}){
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  const pr=Math.min(devicePixelRatio,mobile?1.5:1.75);
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth,innerHeight);
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=exposure;
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.info.autoReset=false;
  document.body.prepend(renderer.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(fov,innerWidth/innerHeight,.3,far);
  // multisampled, high-precision buffer: without it the effects chain has no anti-aliasing
  const composer=new EffectComposer(renderer,new THREE.WebGLRenderTarget(innerWidth,innerHeight,{type:THREE.HalfFloatType,samples:4}));
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.45,.5,.92);
  composer.addPass(bloom); composer.addPass(new OutputPass());
  const film=new ShaderPass({uniforms:{tDiffuse:{value:null},blur:{value:0},grade:{value:1},streak:{value:0},rays:{value:0},sun:{value:new THREE.Vector2(.5,.7)}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tDiffuse;uniform float blur,grade,streak,rays;uniform vec2 sun;varying vec2 v;
    float hi(vec3 c){return max(dot(c,vec3(.3,.6,.1))-.78,0.);}
    void main(){
      vec2 d=v-vec2(.5,.46); vec3 c=texture2D(tDiffuse,v).rgb;
      if(blur>.001){ float k=blur*smoothstep(.08,.6,length(d)); vec3 a=c; for(int i=1;i<9;i++) a+=texture2D(tDiffuse,v-d*k*float(i)/8.).rgb; c=a/9.; }
      if(rays>.001){ vec2 p=v,s=(sun-v)/24.; float w=1.,g=0.; for(int i=0;i<24;i++){p+=s; g+=hi(texture2D(tDiffuse,p).rgb)*w; w*=.93;} c+=vec3(1.,.82,.58)*g*rays*.22; }
      if(streak>.001){ float g=0.; for(int i=-14;i<=14;i++){ float f=float(i); g+=hi(texture2D(tDiffuse,v+vec2(f*.012,0.)).rgb)*(1.-abs(f)/15.); } c+=vec3(.35,.6,1.)*g*streak*.3; }
      if(grade>.5){ float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,1.12); c*=mix(vec3(.9,.98,1.1),vec3(1.09,1.,.9),smoothstep(.2,.85,l)); c=mix(c,c*c*(3.-2.*c),.35); c*=1.-.5*dot(d,d); }
      gl_FragColor=vec4(c,1.);
    }`});
  composer.addPass(film);
  const resize=()=>{camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?fov+14:fov;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setPixelRatio(pr);composer.setSize(innerWidth,innerHeight);};
  addEventListener('resize',resize); resize();
  return {renderer,scene,camera,composer,bloom,film:film.uniforms};
}

// One switch per technique, so each can be seen on its own.
export function panel(title,list){
  const el=document.createElement('div'); el.id='tech';
  el.innerHTML=`<button id="tbtn">Techniques</button><div id="tbody"><h2>${title}</h2><div class="row"><button data-a="0">All off</button><button data-a="1">All on</button><button data-a="tour">Play one by one</button></div><ul></ul></div>`;
  document.body.append(el);
  const ul=el.querySelector('ul'); const toast=document.createElement('div'); toast.id='toast'; document.body.append(toast);
  let timer;
  const say=t=>{toast.innerHTML=`<b>${t.name}</b><span>${t.note}</span>`;toast.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>toast.classList.remove('show'),2400);};
  const set=(t,on,quiet)=>{t.on=on;t.box.checked=on;t.apply(on);if(!quiet)say(t);};
  for(const t of list){ const li=document.createElement('li'); li.innerHTML=`<label><input type="checkbox" checked><span><b>${t.name}</b><small>${t.note}</small></span></label>`; ul.append(li); t.box=li.querySelector('input'); t.box.onchange=()=>set(t,t.box.checked); set(t,t.start!==false,true); }
  el.querySelector('#tbtn').onclick=()=>el.classList.toggle('open');
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ clearInterval(timer); const a=b.dataset.a;
    if(a!=='tour'){list.forEach(t=>set(t,a==='1',true));return;}
    el.classList.remove('open'); list.forEach(t=>set(t,false,true)); let i=0;
    const step=()=>{ if(i>=list.length)return clearInterval(timer); set(list[i++],true); }; step(); timer=setInterval(step,2800); });
  return {list,set};
}

export function input(){
  const k={}; const s={x:0,y:0,boost:false,brake:false,fire:false};
  addEventListener('keydown',e=>{k[e.code]=1;if(/Arrow|Space/.test(e.code))e.preventDefault();});
  addEventListener('keyup',e=>k[e.code]=0); addEventListener('blur',()=>{for(const i in k)k[i]=0;});
  const t={};
  if(mobile){ const p=document.createElement('div'); p.id='pads';
    p.innerHTML='<div class="l"><button data-k="L">◀</button><button data-k="R">▶</button><button data-k="U">▲</button><button data-k="D">▼</button></div><div class="r"><button data-k="F">Fire</button><button data-k="B">Boost</button></div>';
    document.body.append(p);
    p.querySelectorAll('button').forEach(b=>{const n=b.dataset.k;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);t[n]=1;};b.onpointerup=b.onpointercancel=()=>t[n]=0;});
  }
  s.read=()=>{ s.x=((k.ArrowRight||k.KeyD||t.R)?1:0)-((k.ArrowLeft||k.KeyA||t.L)?1:0);
    s.y=((k.ArrowUp||k.KeyW||t.U)?1:0)-((k.ArrowDown||k.KeyS||t.D)?1:0);
    s.boost=!!(k.ShiftLeft||k.ShiftRight||t.B); s.fire=!!(k.Space||t.F); s.brake=s.y<0; return s; };
  return s;
}

// Every sound is generated in code: no audio files to download.
export function synth(){
  let ac,eng,engG,wind,master,noise,next=0,step=0,on={music:true};
  const start=()=>{ if(ac){ac.resume();return;} ac=new AudioContext(); master=ac.createGain(); master.gain.value=.5; master.connect(ac.destination);
    eng=ac.createOscillator(); eng.type='sawtooth'; const lp=ac.createBiquadFilter(); lp.frequency.value=420; engG=ac.createGain(); engG.gain.value=.08; eng.connect(lp).connect(engG).connect(master); eng.start();
    noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate); const d=noise.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const n=ac.createBufferSource(); n.buffer=noise; n.loop=true; const bp=ac.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=700; wind=ac.createGain(); wind.gain.value=0; n.connect(bp).connect(wind).connect(master); n.start(); };
  addEventListener('pointerdown',start); addEventListener('keydown',start);
  addEventListener('keydown',e=>{if(e.code==='KeyM'&&ac)master.gain.value=master.gain.value?0:.5;});
  const tone=(f,t,dur,v,type)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g).connect(master);o.start(t);o.stop(t+dur);};
  return { on,
    update(speed){ if(!ac)return; eng.frequency.value=48+(speed%22)*3+speed*1.3; wind.gain.value=Math.min(speed/300,.25);
      if(next<ac.currentTime)next=ac.currentTime;
      while(on.music&&next<ac.currentTime+.15){ const root=[55,55,65.4,49][(step>>4)%4];
        if(step%4===0)tone(root,next,.18,.22,'triangle'); if(step%2===0)tone(root*[4,6,8,6,5,6,8,12][(step>>1)%8],next,.12,.05,'square'); next+=.115; step++; } },
    boom(v=.5){ if(!ac)return; const n=ac.createBufferSource(),g=ac.createGain(),lp=ac.createBiquadFilter(); n.buffer=noise; lp.frequency.value=500; g.gain.setValueAtTime(v,ac.currentTime); g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.6); n.connect(lp).connect(g).connect(master); n.start(); n.stop(ac.currentTime+.6); },
    blip(f=880){ if(ac)tone(f,ac.currentTime,.1,.12,'square'); } };
}

// Soft round sprite and a fixed pool of particles that get reused.
export function particles(scene,max,{size=1,color=0xffffff,opacity=.8,additive=false}={}){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const pos=new Float32Array(max*3),vel=new Float32Array(max*3),life=new Float32Array(max);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const pts=new THREE.Points(geo,new THREE.PointsMaterial({map:new THREE.CanvasTexture(c),size,color,transparent:true,opacity,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending}));
  pts.frustumCulled=false;scene.add(pts);pos.fill(-9999);let n=0;
  return { pts,
    emit(p,vx,vy,vz,l=1){const i=n++%max;pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z;vel[i*3]=vx;vel[i*3+1]=vy;vel[i*3+2]=vz;life[i]=l;},
    update(dt,grav=0){for(let i=0;i<max;i++){if(life[i]<=0)continue;life[i]-=dt;if(life[i]<=0){pos[i*3+1]=-9999;continue;}vel[i*3+1]-=grav*dt;for(let j=0;j<3;j++)pos[i*3+j]+=vel[i*3+j]*dt;}geo.attributes.position.needsUpdate=true;} };
}
