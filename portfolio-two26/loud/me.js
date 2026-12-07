// Rohit looking around. img/me.mp4 is a slow loop cut from his own footage; the top half holds the
// colour and the bottom half the matte, so a tiny shader can drop him onto either theme.
const V = '?v=81';
const lines = {
  start: "hey, I'm Rohit", about: 'hi! scroll on', skills: 'design + code = me', work: 'have a look',
  words: 'kind words', contact: "let's talk"
};
const pokes = ['ship it!', 'one more tweak...', 'is it centred?', 'coffee first'];

function shader(gl) {
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const p = gl.createProgram();
  gl.attachShader(p, make(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, `precision mediump float;varying vec2 v;uniform sampler2D t;
    void main(){
      vec3 c=texture2D(t,vec2(v.x,v.y*.5)).rgb;
      float a=clamp((texture2D(t,vec2(v.x,.5+v.y*.5)).r-.03)/.94,0.,1.);
      gl_FragColor=vec4(min(c,vec3(1.))*a,a);
    }`));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
  gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(p, 'p');
  gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]])
    gl.texParameteri(gl.TEXTURE_2D, k, w);
  return true;
}

export function createMe(host) {
  host.innerHTML = `<p class="say hand"></p><span class="stage"><span class="figure"><img src="img/me.webp${V}" alt="Rohit"><canvas width="554" height="740" aria-hidden="true"></canvas></span></span>`;
  const say = host.querySelector('.say'), cv = host.querySelector('canvas'), figure = host.querySelector('.figure');
  let section = '', poke = 0, busy;
  const speak = text => { say.textContent = text; say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop'); };
  host.addEventListener('click', () => {
    if (matchMedia('(hover:none)').matches) host.classList.toggle('colour');   // a mouse gets colour on hover instead
    speak(pokes[poke++ % pokes.length]);
    clearTimeout(busy); busy = setTimeout(() => { busy = null; speak(lines[section] || lines.start); }, 2200);
  });

  // The still picture stays unless the video is really playing (reduced motion, no WebGL, autoplay blocked).
  const gl = !matchMedia('(prefers-reduced-motion: reduce)').matches && cv.getContext('webgl', {premultipliedAlpha: true});
  if (gl && shader(gl)) {
    const video = document.createElement('video');
    video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'none';
    video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    video.className = 'reel';          // phones want it in the page, even though only the canvas is seen
    video.setAttribute('aria-hidden', 'true');
    host.append(video);
    let seen = false, raf = 0, drawn = -1;
    const draw = () => {
      raf = 0;
      if (video.readyState >= 2 && video.currentTime !== drawn) {
        drawn = video.currentTime;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        host.classList.add('ready');
      }
      if (!video.paused) raf = requestAnimationFrame(draw);
    };
    // only run while he can be seen
    const sync = () => {
      const on = seen && !document.hidden && getComputedStyle(host).visibility !== 'hidden';
      // the footage is only fetched once the visitor heads his way, so the first screen stays light
      if (!video.src && (on || scrollY > 60)) { video.preload = 'auto'; video.src = `img/me.mp4${V}`; }
      if (on && video.paused) video.play().then(() => { raf ||= requestAnimationFrame(draw); }).catch(() => {});
      else if (!on && !video.paused) video.pause();
    };
    new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; sync(); }).observe(figure);
    document.addEventListener('visibilitychange', sync);
    addEventListener('scroll', sync, {passive: true});
    setInterval(sync, 700);            // the side panel fades in and out without telling us
    addEventListener('pointerdown', sync, {passive: true});   // phones in low-power mode need a touch first
  }

  return {
    section(name) {
      if (name === section) return;
      section = name;
      if (!busy) speak(lines[name] || lines.start);
    }
  };
}
