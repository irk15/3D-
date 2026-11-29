import * as THREE from 'three';
import { EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass, Reflector, RoundedBoxGeometry } from 'three';
import { COLORS, START_R, PTYPES } from './sim.js';

const PCOL = { turbo:0x27e8ff, titan:0xffb020, shock:0xd45cff };
const V = THREE.Vector3;

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8; return t;
}
const glowTex = () => canvasTex(128,128,(g)=>{ const r = g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.35,'rgba(255,255,255,.35)'); r.addColorStop(1,'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0,0,128,128); });

export class Gfx {
  constructor(canvas, quality) {
    this.hi = quality === 'high';
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias:!this.hi, powerPreference:'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, this.hi ? 1.75 : 1.25));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
    r.shadowMap.enabled = this.hi; r.shadowMap.type = THREE.PCFShadowMap;
    const s = this.scene = new THREE.Scene();
    s.fog = new THREE.FogExp2(0x120b2c, 0.0058);
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 900); this.camera.layers.enable(1);
    this.glow = glowTex();
    this.shake = 0; this.t = 0; this.cars = []; this.pick = new Map(); this.rings = [];
    this.look = new V(); this.camPos = new V(0, 40, 55); this.camera.position.copy(this.camPos);
    this.buildEnv(); this.buildSky(); this.buildCity(); this.buildArena(); this.buildParticles(); this.buildRain();
    s.add(new THREE.HemisphereLight(0x8fa8ff, 0x261033, 0.7));
    const key = new THREE.DirectionalLight(0xcdd8ff, 1.9); key.position.set(-18, 38, 14);
    if (this.hi) { key.castShadow = true; key.shadow.mapSize.set(2048,2048);
      Object.assign(key.shadow.camera, { left:-27, right:27, top:27, bottom:-27, near:5, far:90 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03; }
    s.add(key);
    for (const [c,x,z] of [[0xff1f8f,-26,-12],[0x12d8ff,26,10]]) { const l = new THREE.PointLight(c, 900, 70, 2); l.position.set(x,9,z); s.add(l); }
    this.composer = new EffectComposer(r, new THREE.WebGLRenderTarget(1,1,{ type:THREE.HalfFloatType, samples:this.hi?4:0 }));
    this.composer.addPass(new RenderPass(s, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256,256), 0.55, 0.45, 0.88); this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.grade = new ShaderPass({ uniforms:{ tDiffuse:{value:null}, uHit:{value:0} },
      vertexShader:`varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D tDiffuse; uniform float uHit; varying vec2 vUv;
      void main(){ vec2 d=vUv-.5; float ab=.0006+uHit*.0035;
        vec3 c=vec3(texture2D(tDiffuse,vUv-d*ab*2.).r, texture2D(tDiffuse,vUv).g, texture2D(tDiffuse,vUv+d*ab*2.).b);
        c*=1.-smoothstep(.28,.85,length(d))*.55; gl_FragColor=vec4(c,1.); }` });
    this.composer.addPass(this.grade);
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h); this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h);
    this.camera.aspect = w/h; this.camera.updateProjectionMatrix();
  }
  buildEnv() {
    const e = new THREE.Scene(); e.background = new THREE.Color(0x0b0a1e);
    const add = (c, i, x,y,z, w,h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(i), side:THREE.DoubleSide }));
      m.position.set(x,y,z); m.lookAt(0,0,0); e.add(m); };
    add(0xff2d90, 5, -10,2,-4, 3,9); add(0x20d8ff, 5, 10,3,2, 3,9); add(0xffffff, 3, 0,10,0, 8,8);
    add(0xffa040, 3, 3,1,-10, 8,1.2); add(0x7050ff, 2, -2,2,10, 12,2);
    const p = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = p.fromScene(e, 0.03).texture; this.scene.environmentIntensity = 0.85; p.dispose();
  }
  buildSky() {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({ side:THREE.BackSide, fog:false, depthWrite:false,
      vertexShader:`varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 p; float h(vec3 q){return fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);}
      void main(){ vec3 d=normalize(p); float y=d.y;
        vec3 c=mix(vec3(.30,.07,.25),vec3(.035,.025,.11),smoothstep(-.12,.22,y)); c=mix(c,vec3(.004,.006,.025),smoothstep(.2,.8,y));
        if(y<-.12) c=mix(c,vec3(.015,.008,.04),smoothstep(-.12,-.6,y));
        vec3 g=floor(d*230.); float st=step(.9975,h(g))*smoothstep(.05,.3,y); c+=st*h(g+1.)*.9;
        float m=dot(d,normalize(vec3(.35,.2,-1.))); c+=vec3(1.,.92,.85)*smoothstep(.9993,.99945,m)*1.6+vec3(.35,.2,.4)*pow(max(m,0.),90.)*.5;
        gl_FragColor=vec4(c,1.); }` }));
    this.scene.add(sky);
  }
  buildCity() {
    const tex = [0,1,2].map(k => canvasTex(128, 256, (g,w,h) => {
      g.fillStyle = '#05060d'; g.fillRect(0,0,w,h);
      const pal = [['#ffd9a0','#fff1d6'],['#8fe4ff','#d9f6ff'],['#ff9ad0','#c7a6ff']][k];
      for (let y = 4; y < h; y += 9) { const row = Math.random(); for (let x = 4; x < w; x += 10) {
        if (Math.random() < (row < .15 ? .8 : .22)) { g.globalAlpha = .25 + Math.random()*.75; g.fillStyle = pal[Math.random()<.5?0:1]; g.fillRect(x,y,6,5); } } }
    }));
    const geo = new THREE.BoxGeometry(1,1,1); geo.translate(0,-0.5,0);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), n = this.hi ? 90 : 50;
    const mats = tex.map(t => new THREE.MeshStandardMaterial({ color:0x0c0e1c, roughness:.35, metalness:.7, emissive:0xffffff, emissiveMap:t, emissiveIntensity:1.15 }));
    const meshes = mats.map(m => { const im = new THREE.InstancedMesh(geo, m, n); this.scene.add(im); return im; });
    const count = [0,0,0]; const strips = [];
    for (let i = 0; i < n*3; i++) {
      const a = Math.random()*Math.PI*2, d = 48 + Math.pow(Math.random(),.8)*230;
      const front = Math.sin(a) > 0.35; // keep the camera side low so nothing blocks the view
      const top = front ? -22 - Math.random()*30 : -28 + Math.random()*Math.min(75, d*.42);
      const w = 7 + Math.random()*13, hgt = top + 120, x = Math.cos(a)*d, z = Math.sin(a)*d, k = i%3;
      m4.compose(new V(x, top, z), q, new V(w, hgt, w));
      meshes[k].setMatrixAt(count[k]++, m4);
      if (Math.random() < .3) strips.push([x, top, z, w]);
    }
    // texture repeats scaled per building height through UVs in the shader
    for (const m of mats) m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vEmissiveMapUv = uv * vec2(sc.x/14., sc.y/30.);
          if (abs(normal.y) > .5) vEmissiveMapUv = vec2(0.);
        #endif`);
    };
    for (const t of tex) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const neon = [0xff2d90, 0x20d8ff, 0x9b5cff, 0xffb020];
    for (const [x,y,z,w] of strips) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(w*1.01, .5, w*1.01)),
        new THREE.LineBasicMaterial({ color:new THREE.Color(neon[Math.random()*4|0]).multiplyScalar(2.2) }));
      e.position.set(x,y,z); this.scene.add(e);
    }
    // searchlights
    this.beams = [];
    for (let i = 0; i < 4; i++) {
      const g = new THREE.CylinderGeometry(9, .6, 160, 24, 1, true); g.translate(0,80,0);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
        uniforms:{ c:{value:new THREE.Color(neon[i])} },
        vertexShader:`varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform vec3 c; varying vec2 u; void main(){ gl_FragColor=vec4(c, pow(1.-u.y,2.)*.09); }` }));
      m.position.set([-70,75,-110,100][i], -30, [-80,-70,20,10][i]); this.scene.add(m); this.beams.push(m);
    }
    // flying traffic
    this.traffic = [];
    for (let i = 0; i < 26; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map:this.glow, color:i%2?0xff5030:0xbfe8ff, blending:THREE.AdditiveBlending, depthWrite:false }));
      sp.scale.set(2.4,.9,1); sp.userData = { r:55+Math.random()*90, y:-35+Math.random()*28, a:Math.random()*6.3, v:(.04+Math.random()*.09)*(i%2?1:-1) };
      this.scene.add(sp); this.traffic.push(sp);
    }
  }
  buildArena() {
    const R = START_R, a = this.arena = new THREE.Group(); this.scene.add(a);
    const floorTex = canvasTex(2048, 2048, (g,w) => {
      const c = w/2; g.fillStyle = '#10121f'; g.fillRect(0,0,w,w);
      for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(${150+Math.random()*80|0},${160+Math.random()*80|0},255,${Math.random()*.05})`; g.fillRect(Math.random()*w, Math.random()*w, 2+Math.random()*3, 2+Math.random()*3); }
      g.strokeStyle = 'rgba(120,150,255,.16)'; g.lineWidth = 3;
      for (let r = 1; r <= 6; r++) { g.beginPath(); g.arc(c,c,c*r/6.2,0,7); g.stroke(); }
      for (let i = 0; i < 24; i++) { const t = i/24*6.2832; g.beginPath(); g.moveTo(c+Math.cos(t)*c*.32, c+Math.sin(t)*c*.32); g.lineTo(c+Math.cos(t)*c, c+Math.sin(t)*c); g.stroke(); }
      g.strokeStyle = '#27dfff'; g.lineWidth = 12; g.beginPath(); g.arc(c,c,c*.32,0,7); g.stroke();
      g.strokeStyle = '#ff2d90'; g.lineWidth = 7; g.beginPath(); g.arc(c,c,c*.345,0,7); g.stroke();
      g.fillStyle = '#eaf6ff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 italic 150px system-ui, Arial';
      g.fillText('BUMPER', c, c-80); g.fillStyle = '#ff5aa8'; g.fillText('BRAWL', c, c+85);
    });
    const floorMat = new THREE.MeshStandardMaterial({ map:floorTex, roughness:.28, metalness:.55, emissive:0xffffff, emissiveMap:floorTex, emissiveIntensity:.17,
      transparent:this.hi, opacity:this.hi ? .8 : 1 });
    if (this.hi) {
      const mirror = new Reflector(new THREE.CircleGeometry(R, 96), { textureWidth:768, textureHeight:768, color:0x6a7090 });
      mirror.rotation.x = -Math.PI/2; mirror.position.y = -0.04; a.add(mirror);
      // keep name tags out of the floor reflection
      const reflect = mirror.onBeforeRender;
      mirror.onBeforeRender = (...args) => { for (const c of this.cars) c.tag.layers.disableAll(); reflect.apply(mirror, args); for (const c of this.cars) c.tag.layers.set(1); };
    }
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 96), floorMat);
    floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; a.add(floor);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(R, R*.9, 1.8, 96, 1, true), new THREE.MeshStandardMaterial({ color:0x1b1e33, roughness:.3, metalness:.9 }));
    slab.position.y = -0.92; a.add(slab);
    this.rim = new THREE.MeshBasicMaterial({ color:new THREE.Color(0x27dfff).multiplyScalar(1.5) });
    this.rim2 = new THREE.MeshBasicMaterial({ color:new THREE.Color(0xff2d90).multiplyScalar(2) });
    for (const [r,y,t,m] of [[R,.02,.16,this.rim],[R*.985,-.8,.07,this.rim2],[R*.905,-1.8,.12,this.rim2]]) {
      const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 160), m); o.rotation.x = Math.PI/2; o.position.y = y; a.add(o);
    }
    this.segments = [];
    const bar = new THREE.BoxGeometry(.5,.07,1.5);
    for (let i = 0; i < 48; i++) { const t = i/48*6.2832, m = new THREE.Mesh(bar, new THREE.MeshBasicMaterial({ color:0x27dfff }));
      m.position.set(Math.cos(t)*(R-1.3), .04, Math.sin(t)*(R-1.3)); m.rotation.y = -t+Math.PI/2; a.add(m); this.segments.push(m); }
    // tower under the arena
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(6, 8, 110, 8), new THREE.MeshStandardMaterial({ color:0x0d0f1e, roughness:.4, metalness:.8 }));
    tower.position.y = -57; this.scene.add(tower);
    for (let i = 0; i < 9; i++) { const o = new THREE.Mesh(new THREE.TorusGeometry(6.4+i*.2, .12, 6, 8), i%2?this.rim2:this.rim); o.rotation.x = Math.PI/2; o.position.y = -6-i*9; this.scene.add(o); }
    // outer ghost ring showing the original edge
    const ghost = new THREE.Mesh(new THREE.TorusGeometry(R+1.4, .05, 6, 160), new THREE.MeshBasicMaterial({ color:0x4a3a8a }));
    ghost.rotation.x = Math.PI/2; ghost.position.y = -1.5; this.scene.add(ghost);
  }
  makeCar(i, name, me) {
    const col = new THREE.Color(COLORS[i%8]), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const paint = new THREE.MeshPhysicalMaterial({ color:col, roughness:.22, metalness:.55, clearcoat:1, clearcoatRoughness:.08, emissive:col, emissiveIntensity:.06 });
    const dark = new THREE.MeshStandardMaterial({ color:0x0a0b10, roughness:.55, metalness:.4 });
    const chrome = new THREE.MeshStandardMaterial({ color:0xdfe6ff, roughness:.12, metalness:1 });
    const lit = c => new THREE.MeshBasicMaterial({ color:new THREE.Color(c).multiplyScalar(2.6) });
    const mesh = (geo, mat, x=0,y=0,z=0, parent=body) => { const m = new THREE.Mesh(geo, mat); m.position.set(x,y,z); m.castShadow = true; parent.add(m); return m; };
    const bumper = mesh(new THREE.TorusGeometry(1, .24, 16, 48), dark, 0,.42,0); bumper.rotation.x = Math.PI/2; bumper.scale.set(.96,1.14,1);
    const trim = mesh(new THREE.TorusGeometry(1.2, .035, 6, 64), lit(col), 0,.42,0); trim.rotation.x = Math.PI/2; trim.scale.set(.98,1.15,1);
    const hull = mesh(new THREE.SphereGeometry(1, 40, 20, 0, 6.2832, 0, Math.PI/2), paint, 0,.42,0); hull.scale.set(.96,.52,1.14);
    mesh(new THREE.CylinderGeometry(.95,.8,.28,40), chrome, 0,.3,0).scale.z = 1.16;
    mesh(new RoundedBoxGeometry(.95,.38,.7,4,.17), paint, 0,.86,.55).rotation.x = .18;
    mesh(new RoundedBoxGeometry(1.15,.5,.3,4,.13), paint, 0,.99,-.68).rotation.x = -.2;
    const seat = mesh(new THREE.TorusGeometry(.47,.09,10,32), dark, 0,.9,-.13); seat.rotation.x = Math.PI/2;
    mesh(new THREE.CapsuleGeometry(.24,.24,6,16), dark, 0,1.1,-.22);
    mesh(new THREE.SphereGeometry(.34,32,20), paint, 0,1.55,-.18);
    const visor = mesh(new THREE.SphereGeometry(.348,32,12,Math.PI*.15,Math.PI*.7,Math.PI*.32,Math.PI*.28), new THREE.MeshStandardMaterial({ color:0x05080f, roughness:.05, metalness:1 }), 0,1.55,-.18); visor.scale.setScalar(1.015);
    const wheel = mesh(new THREE.TorusGeometry(.2,.04,8,24), chrome, 0,1.12,.24); wheel.rotation.x = -.9;
    for (const x of [-.45,.45]) { mesh(new THREE.SphereGeometry(.11,16,10), lit(0xfff3d0), x,.72,.93); mesh(new THREE.BoxGeometry(.28,.09,.06), lit(0xff1030), x,.82,-.97);
      const ex = mesh(new THREE.CylinderGeometry(.12,.15,.35,16), chrome, x*.8,.5,-1.17); ex.rotation.x = Math.PI/2; }
    const pole = mesh(new THREE.CylinderGeometry(.025,.025,1.7,6), chrome, .55,1.8,-.8); pole.rotation.x = -.1;
    mesh(new THREE.SphereGeometry(.11,12,8), lit(col), .55,2.68,-.89);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(4.6,5), new THREE.MeshBasicMaterial({ map:this.glow, color:col, transparent:true, opacity:.75, blending:THREE.AdditiveBlending, depthWrite:false }));
    under.rotation.x = -Math.PI/2; under.position.y = .07; g.add(under);
    const flame = new THREE.Group(); body.add(flame);
    for (const x of [-.36,.36]) { const f = new THREE.Mesh(new THREE.ConeGeometry(.2,1.5,16,1,true), new THREE.MeshBasicMaterial({ color:new THREE.Color(0x55bbff).multiplyScalar(3), transparent:true, opacity:.85, blending:THREE.AdditiveBlending, depthWrite:false }));
      f.rotation.x = -Math.PI/2; f.position.set(x,.5,-1.95); flame.add(f); }
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ transparent:true, depthTest:false, toneMapped:false }));
    tag.position.y = 3.6; tag.scale.set(5.4,1.8,1); tag.renderOrder = 10; tag.layers.set(1); g.add(tag);
    this.scene.add(g);
    return { g, body, under, flame, tag, name, me, col, dmg:-1, lean:0, ph:0 };
  }
  drawTag(c, dmg) {
    c.dmg = dmg; c.tag.material.map?.dispose();
    c.tag.material.map = canvasTex(384,128,(g)=>{ g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 42px system-ui, Arial'; g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,10,.75)';
      const label = c.me ? '▼ YOU' : c.name; g.strokeText(label,192,38); g.fillStyle = c.me ? '#ffffff' : '#' + c.col.getHexString(); g.fillText(label,192,38);
      g.font = '900 46px system-ui, Arial'; g.strokeText(dmg+'%',192,90); g.fillStyle = dmg < 50 ? '#ffffff' : dmg < 100 ? '#ffd23a' : '#ff4a3a'; g.fillText(dmg+'%',192,90); });
    c.tag.material.needsUpdate = true;
  }
  setRoster(roster, me) {
    for (const c of this.cars) { this.scene.remove(c.g); c.g.traverse(o => { o.geometry?.dispose(); o.material?.map && o.material.map !== this.glow && o.material.map.dispose(); o.material?.dispose(); }); }
    this.cars = roster.map((p,i) => this.makeCar(i, p.name, i === me)); this.me = me;
  }
  buildParticles() {
    const n = this.pn = this.hi ? 900 : 400; this.parts = []; this.pi = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n*3).fill(-999),3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n*3),3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size:.55, map:this.glow, vertexColors:true, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false }));
    this.points.frustumCulled = false; this.scene.add(this.points);
    for (let i = 0; i < n; i++) this.parts.push({ life:0, p:new V(), v:new V(), c:new THREE.Color(), max:1, grav:0 });
  }
  spawn(x,y,z, vx,vy,vz, color, life, grav=18, boost=2.5) {
    const p = this.parts[this.pi = (this.pi+1)%this.pn];
    p.p.set(x,y,z); p.v.set(vx,vy,vz); p.c.set(color).multiplyScalar(boost); p.life = p.max = life; p.grav = grav;
  }
  burst(x,y,z, color, n, speed) {
    for (let i = 0; i < n; i++) { const a = Math.random()*6.283, s = speed*(.3+Math.random());
      this.spawn(x,y,z, Math.cos(a)*s, Math.random()*speed*.8, Math.sin(a)*s, color, .3+Math.random()*.6); }
  }
  ring(x,z,color,size) {
    const m = new THREE.Mesh(new THREE.RingGeometry(.82,1,64), new THREE.MeshBasicMaterial({ color:new THREE.Color(color).multiplyScalar(2.5), transparent:true, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, depthWrite:false }));
    m.rotation.x = -Math.PI/2; m.position.set(x,.15,z); this.scene.add(m); this.rings.push({ m, t:0, size });
  }
  buildRain() {
    const n = this.hi ? 700 : 250, a = new Float32Array(n*6);
    for (let i = 0; i < n; i++) { const x = (Math.random()-.5)*90, y = Math.random()*40, z = (Math.random()-.5)*90; a.set([x,y,z,x+.08,y+.9,z], i*6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a,3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color:0x8fb0ff, transparent:true, opacity:.18, depthWrite:false }));
    this.rain.frustumCulled = false; this.scene.add(this.rain);
  }
  makePickup(kind) {
    const col = PCOL[kind], g = new THREE.Group();
    const geo = kind === 'turbo' ? new THREE.ConeGeometry(.5,1.2,4) : kind === 'titan' ? new RoundedBoxGeometry(.9,.9,.9,3,.18) : new THREE.IcosahedronGeometry(.68,0);
    const core = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color:col, emissive:col, emissiveIntensity:1.8, roughness:.2, metalness:.5 })); core.position.y = 1.3; g.add(core);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(1.05,.05,8,48), new THREE.MeshBasicMaterial({ color:new THREE.Color(col).multiplyScalar(2) })); halo.position.y = 1.3; g.add(halo);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,5,32,1,true), new THREE.MeshBasicMaterial({ color:col, transparent:true, opacity:.12, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide })); beam.position.y = 2.5; g.add(beam);
    const lab = new THREE.Sprite(new THREE.SpriteMaterial({ transparent:true, depthTest:false, toneMapped:false, map:canvasTex(256,64,(c)=>{ c.font='900 38px system-ui, Arial'; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=8; c.strokeStyle='#000a'; c.strokeText(kind.toUpperCase(),128,32); c.fillStyle='#fff'; c.fillText(kind.toUpperCase(),128,32); }) }));
    lab.scale.set(3,.75,1); lab.position.y = 2.8; lab.layers.set(1); g.add(lab);
    g.userData = { core, halo }; this.scene.add(g); return g;
  }
  event(e) {
    if (e.t === 'hit') { this.burst(e.x,.8,e.z, 0xffc060, 12+e.p*50|0, 5+e.p*14); this.ring(e.x,e.z,0xffffff,1.5+e.p*3);
      this.shake = Math.max(this.shake, (e.a === this.me || e.b === this.me) ? e.p*1.4 : e.p*.5); }
    if (e.t === 'pick') { const c = PCOL[e.k]; this.burst(e.x,1.2,e.z,c,50,10); this.ring(e.x,e.z,c,e.k === 'shock' ? 12 : 3); if (e.k === 'shock') this.shake = 1.1; }
    if (e.t === 'fall') { const c = COLORS[e.id%8]; this.burst(e.x,.5,e.z,c,70,13); this.ring(e.x,e.z,c,5); this.shake = Math.max(this.shake,.8); }
    if (e.t === 'boost' && this.cars[e.id]) { const p = this.cars[e.id].g.position; this.ring(p.x,p.z,0x55bbff,2.5); }
    if (e.t === 'end' && e.w >= 0) this.confetti = 3;
  }
  // state: interpolated snapshot, or null for the menu fly-around
  render(state, dt) {
    this.t += dt; const t = this.t;
    const rad = state ? state.rd : START_R, sc = rad/START_R;
    this.arena.scale.set(sc,1,sc);
    const closing = state && state.ph === 'play' && this.lastRad > rad + 1e-5; this.lastRad = rad;
    this.rim.color.set(closing ? 0xff3040 : 0x27dfff).multiplyScalar(closing ? 1.8+Math.sin(t*12)*.6 : 1.5);
    this.segments.forEach((m,i) => m.material.color.set(closing ? 0xff3040 : 0x27dfff).multiplyScalar(.3 + 1.2*Math.pow(.5+.5*Math.sin(t*4 - i*.52),6)));
    let focus = null;
    this.cars.forEach((c,i) => {
      const s = state?.c[i]; if (!s) { c.g.visible = false; return; }
      const [x,y,z,h,vx,vz,alive,out,dmg,,boost,turbo,titan] = s;
      c.g.visible = !out; c.g.position.set(x,y,z); c.body.scale.setScalar(1.18);
      const sp = Math.hypot(vx,vz), side = vx*Math.cos(h) - vz*Math.sin(h);
      c.lean += (Math.max(-.22,Math.min(.22,side*.018)) - c.lean)*Math.min(1,dt*10);
      c.g.rotation.y = h; c.body.rotation.z = c.lean; c.body.position.y = Math.sin(t*22+i)*.012*Math.min(1,sp/6);
      if (!alive) { c.ph += dt*5; c.body.rotation.x = c.ph; } else { c.ph = 0; c.body.rotation.x = 0; }
      const k = titan > 0 ? 1.4 : 1; c.g.scale.setScalar(c.g.scale.x + (k - c.g.scale.x)*Math.min(1,dt*8));
      c.under.visible = !!alive; c.under.scale.setScalar(c.me ? 1.15+Math.sin(t*6)*.08 : 1);
      c.flame.visible = boost > 0 || turbo > 0; c.flame.scale.set(1,1,(boost > 0 ? 1 : .55)*(.8+Math.random()*.4)); c.flame.position.z = (1-c.flame.scale.z)*-1.2;
      c.tag.visible = !!alive; if (c.dmg !== dmg) this.drawTag(c, dmg);
      if (alive && (boost > 0 || (Math.abs(side) > 5))) for (let k=0;k<2;k++) this.spawn(x-Math.sin(h)*1.4+(Math.random()-.5), .25, z-Math.cos(h)*1.4+(Math.random()-.5), -vx*.15, Math.random()*2, -vz*.15, boost>0?0x3aa0ff:c.col, .45, 4, 1.6);
      if (i === this.me && alive) focus = [x,z];
    });
    const seen = new Set();
    for (const [id,k,x,z] of state?.p || []) {
      seen.add(id); let p = this.pick.get(id); if (!p) { p = this.makePickup(PTYPES[k]); this.pick.set(id,p); }
      p.position.set(x,0,z); p.userData.core.rotation.y = t*2.4; p.userData.core.position.y = 1.3+Math.sin(t*3+id)*.22; p.userData.halo.rotation.set(Math.PI/2+Math.sin(t*2)*.5, t, 0);
    }
    for (const [id,p] of this.pick) if (!seen.has(id)) { this.scene.remove(p); p.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this.pick.delete(id); }
    if (this.confetti > 0) { this.confetti -= dt; const w = state?.c[state.w]; if (w) for (let i=0;i<5;i++) this.spawn(w[0]+(Math.random()-.5)*6, 7+Math.random()*2, w[2]+(Math.random()-.5)*6, (Math.random()-.5)*5, Math.random()*5, (Math.random()-.5)*5, COLORS[Math.random()*8|0], 1.4, 9, 2); }
    const pos = this.points.geometry.attributes.position, colr = this.points.geometry.attributes.color;
    this.parts.forEach((p,i) => {
      if (p.life <= 0) { pos.setXYZ(i,0,-999,0); return; }
      p.life -= dt; p.v.y -= p.grav*dt; p.p.addScaledVector(p.v,dt);
      const f = Math.max(0,p.life/p.max); pos.setXYZ(i,p.p.x,p.p.y,p.p.z); colr.setXYZ(i,p.c.r*f,p.c.g*f,p.c.b*f);
    });
    pos.needsUpdate = colr.needsUpdate = true;
    for (let i = this.rings.length-1; i >= 0; i--) { const r = this.rings[i]; r.t += dt*2.4;
      if (r.t >= 1) { this.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.rings.splice(i,1); continue; }
      r.m.scale.setScalar(.3 + r.size*(1-Math.pow(1-r.t,3))); r.m.material.opacity = 1-r.t; }
    const rp = this.rain.geometry.attributes.position, ra = rp.array;
    for (let i = 0; i < ra.length; i += 6) { ra[i+1] -= 30*dt; ra[i+4] -= 30*dt; if (ra[i+1] < -5) { ra[i+1] += 42; ra[i+4] += 42; } } rp.needsUpdate = true;
    this.beams.forEach((b,i) => b.rotation.set(Math.sin(t*.23+i*2)*.4, 0, Math.cos(t*.19+i)*.45));
    for (const s of this.traffic) { const u = s.userData; u.a += u.v*dt; s.position.set(Math.cos(u.a)*u.r, u.y, Math.sin(u.a)*u.r); }
    // camera: frame the whole arena on any screen shape, leaning toward the player
    const asp = this.camera.aspect, tanV = Math.tan(this.camera.fov*Math.PI/360);
    const tgt = new V(), want = new V();
    if (state) {
      const portrait = asp < 1;
      const fit = Math.max((rad*(portrait?1.0:.98)+1.5)/(tanV*asp), (rad*.74+2.5)/tanV);
      const dist = Math.max(27, Math.min(portrait?100:66, fit));
      const follow = .2;
      if (focus) tgt.set(focus[0]*follow, 0, focus[1]*follow);
      tgt.z += 1.2;
      const el = portrait ? 1.02 : .86;
      want.set(tgt.x, Math.sin(el)*dist, tgt.z + Math.cos(el)*dist);
    } else {
      const d = asp < 1 ? 66 : 46, a = t*.09; want.set(Math.sin(a)*d, 17+Math.sin(t*.2)*3, Math.cos(a)*d); tgt.set(0,1,0);
    }
    const k = Math.min(1, dt*(state?3.5:1.2));
    this.camPos.lerp(want,k); this.look.lerp(tgt,k);
    this.camera.position.copy(this.camPos);
    this.camera.position.x += (Math.random()-.5)*this.shake; this.camera.position.y += (Math.random()-.5)*this.shake;
    this.camera.lookAt(this.look); this.grade.uniforms.uHit.value = this.shake; this.shake *= Math.exp(-7*dt);
    this.composer.render(dt);
  }
}
