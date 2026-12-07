// The night side: Toronto skyline over Lake Ontario, with page images as curved, lit screens.
import * as THREE from './vendor/three.module.min.js';

const full = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const sky = `
precision highp float;varying vec2 vUv;uniform float t,aspect;uniform vec2 mouse;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
const float HZ=.27;
float box(vec2 p,float x,float w,float y){return step(abs(p.x-x),w)*step(p.y,y);}
// x in screen-height units, y above the horizon
vec3 scene(vec2 p){
  float y=max(p.y,0.);
  vec3 c=mix(vec3(.13,.19,.38),vec3(.012,.025,.065),smoothstep(0.,.55,y));
  c+=vec3(.55,.22,.16)*exp(-y*13.)*.55;
  float a=fbm(vec2(p.x*1.6+t*.025,y*3.-t*.04));
  float band=exp(-pow((y-.40-.12*fbm(vec2(p.x*1.1-t*.03,2.)))*7.,2.));
  c+=mix(vec3(.04,.5,.42),vec3(.28,.18,.65),fbm(vec2(p.x*.8,t*.02)))*band*a*.85;
  vec2 g=p*190.;float s=h(floor(g));
  c+=step(.992,s)*smoothstep(.45,.0,length(fract(g)-.5))*(.55+.45*sin(t*2.+s*60.))*smoothstep(.05,.2,y);
  vec2 moon=p-vec2(aspect*(aspect<1.?.30:.44),aspect<1.?.40:.55);
  c+=vec3(1.,.93,.8)*(smoothstep(.034,.031,length(moon))+.1*exp(-length(moon)*14.));
  // skyline
  float cell=floor(p.x*38.);float centre=exp(-pow((p.x-.12)*2.1,2.));
  float top=.012+h(vec2(cell,1.))*(.035+.14*centre);
  float b=step(p.y,top)*step(.08,fract(p.x*38.));
  // CN Tower
  float tx=-.04;
  float tw=box(p,tx,mix(.011,.0035,clamp(p.y/.34,0.,1.)),.34);
  tw=max(tw,step(length((p-vec2(tx,.34))*vec2(1.,2.4)),.026));
  tw=max(tw,box(p,tx,.0042,.405));tw=max(tw,box(p,tx,.0014,.49));
  // stadium dome
  float dome=step(length((p-vec2(tx-.12,0.))*vec2(1.,1.75)),.075);
  float city=max(b,max(tw,dome));
  vec3 wall=vec3(.012,.022,.05);
  vec2 w=p*vec2(300.,230.);
  float lit=step(.72,h(floor(w)))*step(.3,fract(w.x))*step(.35,fract(w.y))*b*(1.-tw);
  wall+=mix(vec3(1.,.68,.3),vec3(.5,.75,1.),h(floor(w)+7.))*lit*.8;
  c=mix(c,wall,city);
  c+=vec3(1.,.25,.12)*step(abs(p.y-.338),.004)*tw;
  c+=vec3(1.,.2,.15)*exp(-length(p-vec2(tx,.49))*320.)*(.6+.4*sin(t*3.));
  return c;
}
void main(){
  vec2 p=vec2((vUv.x-.5)*aspect+mouse.x*.012,vUv.y-HZ+mouse.y*.006);
  vec3 c;
  if(p.y>=0.)c=scene(p);
  else{
    float d=-p.y;
    float r=(n(vec2(p.x*14.,d*120.-t*1.3))-.5)+.5*(n(vec2(p.x*45.+t*.4,d*300.-t*2.))-.5);
    vec2 q=vec2(p.x+r*d*.12,d*1.05+r*.018);
    c=scene(q)*vec3(.42,.55,.72)*(1.-d*1.4);
    c+=vec3(.1,.2,.34)*smoothstep(.2,.5,r)*(1.-d*2.5);
    c=max(c,vec3(.006,.014,.035));
  }
  c*=1.-.35*pow(length(vUv-.5)*1.25,2.);
  c+=(h(vUv*700.+fract(t))-.5)*.025;
  gl_FragColor=vec4(c,1.);
}`;
const cardV = `
varying vec2 vUv;uniform float bend,side;
void main(){
  vUv=uv;
  vec4 p=modelViewMatrix*vec4(position,1.);
  vec4 c=projectionMatrix*p;
  float arc=sin(uv.x*3.14159);
  c.y+=arc*bend;
  c.x*=1.+(c.y*c.y)*.035*side;
  gl_Position=c;
}`;
const cardF = `
precision highp float;varying vec2 vUv;uniform sampler2D map;uniform vec2 cover;uniform float bend,glow;
void main(){
  vec2 uv=(vUv-.5)*cover+.5;
  float s=.0016+abs(bend)*.12;
  vec3 c=vec3(texture2D(map,uv+vec2(s,0.)).r,texture2D(map,uv).g,texture2D(map,uv-vec2(s,0.)).b);
  vec2 e=min(vUv,1.-vUv);
  c+=vec3(.25,.45,1.)*exp(-min(e.x,e.y)*34.)*(.3+glow*.4);
  c*=.96+.04*sin(vUv.y*700.);
  gl_FragColor=vec4(c,1.);
}`;

export function createScene(canvas, state) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.autoClear = false;
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const bg = new THREE.Scene(), fg = new THREE.Scene();
  const bgU = {t: {value: 0}, aspect: {value: 1}, mouse: {value: new THREE.Vector2()}};
  bg.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({vertexShader: full, fragmentShader: sky, uniforms: bgU, depthTest: false})));
  const geo = new THREE.PlaneGeometry(1, 1, 32, 8), loader = new THREE.TextureLoader(), textures = new Map();
  const aim = new THREE.Vector2();
  let items = [], on = false, bend = 0;

  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); bgU.aspect.value = innerWidth / innerHeight; };
  addEventListener('resize', resize); resize();
  addEventListener('pointermove', e => aim.set(e.clientX / innerWidth - .5, .5 - e.clientY / innerHeight));

  function refresh() {
    items.forEach(i => { fg.remove(i.mesh); i.mesh.material.dispose(); });
    items = [...document.querySelectorAll('.gl')].map(el => {
      const img = el.matches('img') ? el : el.querySelector('img');
      const url = img.getAttribute('src');
      if (!textures.has(url)) textures.set(url, loader.load(url));
      const material = new THREE.ShaderMaterial({vertexShader: cardV, fragmentShader: cardF, depthTest: false,
        uniforms: {map: {value: textures.get(url)}, cover: {value: new THREE.Vector2(1, 1)}, bend: {value: 0}, side: {value: 1}, glow: {value: 0}}});
      const mesh = new THREE.Mesh(geo, material);
      mesh.frustumCulled = false; fg.add(mesh);
      return {el, img, mesh};
    });
  }

  function render(t) {
    if (!on) return;
    bgU.t.value = t;
    bgU.mouse.value.lerp(aim, .04);
    bend += (Math.max(-.09, Math.min(.09, state.velocity * .0022)) - bend) * .1;
    for (const {el, img, mesh} of items) {
      const r = el.getBoundingClientRect();
      const tex = mesh.material.uniforms.map.value.image;
      mesh.visible = !!tex && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      if (!mesh.visible) continue;
      mesh.scale.set(r.width / innerWidth * 2, r.height / innerHeight * 2, 1);
      mesh.position.set((r.left + r.width / 2) / innerWidth * 2 - 1, 1 - (r.top + r.height / 2) / innerHeight * 2, 0);
      const box = r.width / r.height, own = img.naturalWidth / img.naturalHeight || box;
      const u = mesh.material.uniforms;
      u.cover.value.set(Math.min(box / own, 1), Math.min(own / box, 1));
      u.bend.value = bend + .012;
      u.glow.value += ((el.parentElement.matches(':hover') ? 1 : 0) - u.glow.value) * .1;
    }
    renderer.clear();
    renderer.render(bg, cam);
    renderer.render(fg, cam);
  }
  refresh();
  return {refresh, render, run(v) { on = v; if (v) refresh(); }};
}
