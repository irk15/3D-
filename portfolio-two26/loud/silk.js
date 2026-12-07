// Background: folds of satin that drift slowly, gather towards the pointer and catch its light.
// Black satin with an orange edge light on the dark theme, pearl satin on the white one.
const canvas = document.getElementById('aurora');
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = matchMedia('(max-width:1000px),(pointer:coarse)').matches;

const FRAG = `precision highp float;
uniform vec2 res,at;uniform float time,light;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float folds(vec2 p,vec2 m){
  float t=time*.075;
  vec2 q=vec2(noise(p*1.1+t),noise(p*1.1-t+4.3));
  float d=length(p-m);
  p+=q*1.25+(p-m)*exp(-d*d*5.)*.5;
  return sin(p.x*3.1+p.y*1.7+noise(p*1.4+t)*3.2)*.5+.5*noise(p*1.8-t);
}
void main(){
  vec2 uv=gl_FragCoord.xy/res,asp=vec2(res.x/res.y,1.);
  // on tall screens, zoom by width so the folds keep their breadth
  float zoom=1.35*max(1.,.9/asp.x);
  vec2 p=uv*asp*zoom,m=at*asp*zoom;
  const float e=.006;
  float v=folds(p,m);
  vec3 n=normalize(vec3(v-folds(p+vec2(e,0),m),v-folds(p+vec2(0,e),m),e*2.2));
  vec3 lamp=normalize(vec3((m-p)*.9,.7));
  float lit=max(dot(n,lamp),0.);
  float shine=pow(max(dot(reflect(-lamp,n),vec3(0,0,1)),0.),18.);
  float rim=pow(max(dot(n,normalize(vec3(-.8,-.5,.4))),0.),6.);
  float near=exp(-dot(p-m,p-m)*2.4);
  vec3 hot=vec3(1.,.357,.18);
  vec3 dark=vec3(.043,.043,.047)+vec3(.095)*lit*lit+vec3(.28)*shine*(.25+.75*near)+hot*rim*.17;
  vec3 pale=mix(vec3(.855,.855,.85),vec3(.965,.965,.957),smoothstep(.05,.85,lit))+vec3(.05)*shine*(.4+near);
  pale=mix(pale,vec3(1.,.66,.52),rim*.16);
  vec3 col=mix(dark,pale,light);
  col+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*mix(.014,.008,light);
  gl_FragColor=vec4(col,1.);
}`;

function start() {
  const gl = canvas.getContext('webgl', {alpha: false, depth: false, stencil: false, antialias: false});
  if (!gl) return;
  const shader = (kind, src) => {
    const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(['res', 'at', 'time', 'light'].map(n => [n, gl.getUniformLocation(prog, n)]));

  // satin is soft, so it is painted below screen resolution and scaled up
  let width = 0, height = 0;
  function size() {
    if (innerWidth === width && Math.abs(innerHeight - height) < 160) return; // ignore mobile toolbar jitter
    width = innerWidth; height = innerHeight;
    const q = Math.min(small ? .7 : .55, 760 / width);
    canvas.width = Math.round(width * q); canvas.height = Math.round(height * q);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  size();

  let target = null, x = .68, y = .66, light = root.dataset.theme === 'light' ? 1 : 0, clock = 7;
  const aim = e => target = [e.clientX / innerWidth, 1 - e.clientY / innerHeight];
  addEventListener('pointermove', aim, {passive: true});
  addEventListener('pointerdown', aim, {passive: true});
  addEventListener('touchmove', e => aim(e.touches[0]), {passive: true});
  document.documentElement.addEventListener('pointerleave', () => target = null);

  function paint() {
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform2f(u.at, x, y);
    gl.uniform1f(u.time, clock);
    gl.uniform1f(u.light, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.style.display = 'none'; });
  addEventListener('resize', () => { size(); paint(); });
  new MutationObserver(() => { if (calm) { light = root.dataset.theme === 'light' ? 1 : 0; paint(); } }).observe(root, {attributeFilter: ['data-theme']});
  paint();
  if (calm) return;

  // no point painting what nobody can see: the 3D journey and an open project both cover it
  let covered = false;
  const journey = document.getElementById('journey'), project = document.querySelector('dialog.case');
  const check = () => {
    const r = journey.getBoundingClientRect();
    covered = (r.top <= 0 && r.bottom >= innerHeight) || project.open;
  };
  setInterval(check, 250);

  let then = performance.now();
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - then) / 1000, .1);
    if (dt < .031) return;             // slow folds look the same at 30 frames a second
    then = now;
    if (covered) return;
    clock += dt;
    // with nothing pointing at it, the light wanders on its own
    const [tx, ty] = target || [.5 + .32 * Math.sin(clock * .21), .55 + .28 * Math.cos(clock * .29)];
    const ease = Math.min(1, dt * 2.6);
    x += (tx - x) * ease; y += (ty - y) * ease;
    light += ((root.dataset.theme === 'light' ? 1 : 0) - light) * Math.min(1, dt * 6);
    paint();
  });
}
try { start(); } catch (err) { console.warn('Silk background unavailable', err); canvas.style.display = 'none'; }
