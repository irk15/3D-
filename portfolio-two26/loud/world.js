// The desktop first screen: one living 3D world. Four districts stand on a ring (brand, web, motion, 3D);
// look around by dragging, pick one to fly in, and "See the work" opens that discipline in the Work section.
const wide = matchMedia('(min-width:1001px)');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const root = document.querySelector('.world');
const V = '?v=81';

const AREAS = [
  {key: 'Brand', name: 'Brand & packaging', cat: 'Branding & Packaging', line: 'Identities, packaging and print that hold together from the shelf to the screen.'},
  {key: 'Web', name: 'Web & UX', cat: 'Web & UX', line: 'Research-led interfaces, designed and hand-coded, from Shopify stores to custom sites.'},
  {key: 'Motion', name: 'Motion & advertising', cat: 'Motion & Advertising', line: 'Ads, AI video and motion systems, cut to fit every screen.'},
  {key: '3D', name: '3D, games & apps', cat: '3D, Games & Apps', line: 'Real-time worlds, WebXR and playable tools that run right in the browser.'}
];

if (root) {
  const nav = root.querySelector('.w-nav'), card = root.querySelector('.w-card'), tip = root.querySelector('.w-tip'), canvas = root.querySelector('canvas');
  nav.innerHTML = AREAS.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false">${a.key}</button>`).join('');
  let started = false;
  const start = () => {
    if (started || !wide.matches) return;
    started = true;
    import(`./vendor/three.js${V}`).then(T => build(T)).catch(err => { console.warn('world unavailable', err); root.classList.add('flat'); });
  };
  const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { near.disconnect(); start(); } }, {rootMargin: '20% 0px'});
  near.observe(root);
  wide.addEventListener('change', start);

  function build(T) {
    const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
    const C = {bone: new T.Color(), bg: new T.Color(), mute: new T.Color(), hot: new T.Color(), face: new T.Color()};
    const pal = () => {
      C.bone.set(css('--bone') || '#eeeae0'); C.bg.set(css('--bg') || '#101114'); C.mute.set(css('--mute') || '#95969c'); C.hot.set(css('--hot') || '#ff5b2e');
      C.face.copy(C.bg).lerp(C.bone, .018);
    };
    pal();

    const renderer = new T.WebGLRenderer({canvas, alpha: true, antialias: true, powerPreference: 'high-performance'});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    const scene = new T.Scene();
    scene.fog = new T.Fog(C.bg, 15, 38);
    const camera = new T.PerspectiveCamera(40, 1, .1, 80);
    const world = new T.Group(); scene.add(world);

    /* ----- materials: faces hide what is behind them, edges draw the form ----- */
    const mats = [];
    const makeMats = () => {
      const m = {
        fill: new T.MeshBasicMaterial({color: C.face, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1}),
        line: new T.LineBasicMaterial({color: C.bone, transparent: true, opacity: .95}), hl: 0
      };
      mats.push(m); return m;
    };
    const solid = (geo, M, edge = 28) => {
      const g = new T.Group();
      g.add(new T.Mesh(geo, M.fill), new T.LineSegments(new T.EdgesGeometry(geo, edge), M.line));
      return g;
    };
    const lineMat = new T.LineBasicMaterial({color: C.mute, transparent: true, opacity: .55});

    /* ----- the ground: rings and spokes that read as a stage ----- */
    const ground = new T.Group(); world.add(ground);
    const circle = (r, n = 96) => {
      const pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
      return new T.BufferGeometry().setFromPoints(pts);
    };
    const R = 6.4;
    [3.2, R, 11.5, 16, 21].forEach((r, i) => { const l = new T.LineLoop(circle(r, 128), lineMat); l.position.y = -1.25; l.material = lineMat; ground.add(l); });
    {
      const pts = [];
      for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * 3.2, -1.25, Math.sin(a) * 3.2), new T.Vector3(Math.cos(a) * 21, -1.25, Math.sin(a) * 21)); }
      ground.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({color: C.mute, transparent: true, opacity: .16})));
    }
    const dust = (() => {
      const n = 520, p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = 2 + Math.random() * 19; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = -1 + Math.random() * 9; p[i * 3 + 2] = Math.sin(a) * r; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
      const pts = new T.Points(g, new T.PointsMaterial({color: C.mute, size: .045, transparent: true, opacity: .7, depthWrite: false}));
      world.add(pts); return pts;
    })();

    /* ----- the four districts ----- */
    const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const builders = [
      // BRAND: a fan of cards, a bottle and a box
      (M) => {
        const g = new T.Group(), fan = [];
        for (let i = 0; i < 5; i++) {
          const piv = new T.Group(); piv.position.set(-.2, -.7, i * .06);
          const c = solid(new T.BoxGeometry(1.5, 1.05, .04), M); c.position.set(0, .62, 0); piv.add(c); g.add(piv); fan.push(piv);
        }
        const bottle = new T.Group();
        const body = solid(new T.CylinderGeometry(.34, .34, 1.15, 24), M), neck = solid(new T.CylinderGeometry(.13, .15, .42, 18), M), cap = solid(new T.CylinderGeometry(.16, .16, .14, 18), M);
        neck.position.y = .78; cap.position.y = 1.06; bottle.add(body, neck, cap); bottle.position.set(1.75, -.1, .5); g.add(bottle);
        const box = solid(new T.BoxGeometry(.85, 1.1, .6), M); box.position.set(-1.8, -.15, .55); box.rotation.y = .5; g.add(box);
        return {g, tick: (t, k) => { fan.forEach((p, i) => { p.rotation.z = (i - 2) * (.16 + .22 * k) + Math.sin(t * .8 + i) * .02; }); bottle.rotation.y = t * .5; box.rotation.y = .5 + Math.sin(t * .5) * .25; }};
      },
      // WEB: stacked browser windows with a cursor
      (M) => {
        const g = new T.Group(), layers = [];
        for (let i = 0; i < 4; i++) {
          const l = new T.Group();
          l.add(solid(new T.BoxGeometry(2.5, 1.55, .05), M));
          const bar = solid(new T.BoxGeometry(2.5, .16, .06), M); bar.position.y = .7; l.add(bar);
          const hero = solid(new T.BoxGeometry(1.5, .62, .07), M); hero.position.set(-.4, .08, 0); l.add(hero);
          const col = solid(new T.BoxGeometry(.5, .62, .07), M); col.position.set(.85, .08, 0); l.add(col);
          const row = solid(new T.BoxGeometry(2.1, .1, .07), M); row.position.set(0, -.55, 0); l.add(row);
          g.add(l); layers.push(l);
        }
        g.rotation.y = -.45;
        const cur = solid(new T.ConeGeometry(.11, .3, 3), M); cur.rotation.z = Math.PI * .8; g.add(cur);
        return {g, tick: (t, k) => {
          layers.forEach((l, i) => { l.position.set(i * (.12 + .1 * k), i * .1 + Math.sin(t + i) * .05, -i * (.4 + .5 * k)); });
          cur.position.set(Math.sin(t * .8) * .8, Math.cos(t * .6) * .35 + .1, .25);
        }};
      },
      // MOTION: a knot in motion with a play marker circling it
      (M) => {
        const g = new T.Group();
        const knot = solid(new T.TorusKnotGeometry(.85, .24, 110, 10, 2, 3), M, 22); g.add(knot);
        const play = solid(new T.ConeGeometry(.2, .42, 3), M); g.add(play);
        const ring = new T.LineLoop(circle(1.7, 80), M.line); g.add(ring);
        return {g, tick: (t, k) => {
          knot.rotation.set(t * .45, t * .6, 0); knot.scale.setScalar(1 + .12 * k);
          const a = t * (1.1 + k); play.position.set(Math.cos(a) * 1.7, Math.sin(a * .5) * .3, Math.sin(a) * 1.7); play.rotation.set(0, -a, Math.PI / 2);
          ring.rotation.set(.35, 0, 0);
        }};
      },
      // 3D: a small city of blocks under a turning solid
      (M) => {
        const g = new T.Group(), blocks = [];
        const unit = new T.BoxGeometry(.4, 1, .4); unit.translate(0, .5, 0);
        for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) {
          const b = solid(unit, M); b.position.set((x - 2) * .55, -.7, (z - 2) * .55);
          g.add(b); blocks.push({b, h: .25 + rnd() * 1.35, p: rnd() * 6});
        }
        const gem = solid(new T.IcosahedronGeometry(.55, 0), M); gem.position.y = 2.05; g.add(gem);
        return {g, tick: (t, k) => {
          blocks.forEach(o => { o.b.scale.y = Math.max(.05, o.h * (1 + .22 * Math.sin(t * 1.3 + o.p)) * (1 + .3 * k)); });
          gem.rotation.set(t * .6, t * .8, 0); gem.position.y = 1.95 + Math.sin(t) * .08 + .35 * k;
        }};
      }
    ];
    const hitGeo = new T.SphereGeometry(2.3, 12, 8), hitMat = new T.MeshBasicMaterial({visible: false});
    const districts = builders.map((build, i) => {
      const M = makeMats(), d = build(M), pivot = new T.Group(), a = i / 4 * Math.PI * 2 + Math.PI / 4;
      pivot.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
      pivot.rotation.y = -a + Math.PI / 2;               // each one faces outwards, towards the viewer when it is in front
      const plate = solid(new T.CylinderGeometry(2.55, 2.7, .12, 56), M, 50); plate.position.y = -1.31; pivot.add(plate);
      d.g.position.y = .2; pivot.add(d.g);
      const hit = new T.Mesh(hitGeo, hitMat); hit.userData.i = i; hit.position.y = .3; pivot.add(hit);
      world.add(pivot);
      return {M, tick: d.tick, pivot, hit, a, born: calm ? 0 : 1.1 + i * .22, hl: 0, k: 0};
    });
    const hits = districts.map(d => d.hit);

    /* ----- state, camera, input ----- */
    let hovered = -1, focus = -1, yaw = 0, spin = calm ? 0 : .07, drag = null, vel = 0;
    const mouse = {x: 0, y: 0, sx: 0, sy: 0}, ray = new T.Raycaster(), ndc = new T.Vector2();
    const camPos = new T.Vector3(0, 9, 28), camLook = new T.Vector3(0, 0, 0);
    const wantPos = new T.Vector3(), wantLook = new T.Vector3();
    let tipDirty = false;

    function resize() {
      const w = root.clientWidth, h = root.clientHeight; if (!w || !h) return;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < 1.5 ? 50 : 42; camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(root); resize();

    const pick = e => {
      const r = canvas.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const h = ray.intersectObjects(hits, false)[0];
      return h ? h.object.userData.i : -1;
    };
    const setHover = i => {
      if (i === hovered) return;
      hovered = i; root.classList.toggle('hover', i >= 0 && focus < 0);
      nav.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === i));
    };
    function setFocus(i) {
      focus = i;
      root.classList.toggle('is-focus', i >= 0);
      nav.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', j === i));
      if (i >= 0) {
        card.querySelector('h2').textContent = AREAS[i].name;
        card.querySelector('p').textContent = AREAS[i].line;
        card.hidden = false; card.classList.remove('in'); void card.offsetWidth; card.classList.add('in');
      } else card.hidden = true;
      tip.style.opacity = 0;
    }
    canvas.addEventListener('pointerdown', e => { drag = {x: e.clientX, y: e.clientY, moved: 0}; canvas.setPointerCapture(e.pointerId); canvas.classList.add('grab'); });
    canvas.addEventListener('pointermove', e => {
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width - .5; mouse.y = (e.clientY - r.top) / r.height - .5;
      if (drag) {
        const dx = e.clientX - drag.x; drag.x = e.clientX; drag.moved += Math.abs(dx);
        if (focus < 0) { yaw += dx * .006; vel = dx * .006; }
      } else {
        setHover(pick(e));
        tip.style.transform = `translate(${e.clientX - r.left + 16}px,${e.clientY - r.top + 14}px)`;
        tip.textContent = hovered >= 0 && focus < 0 ? AREAS[hovered].name : '';
        tip.style.opacity = hovered >= 0 && focus < 0 ? 1 : 0;
      }
    });
    canvas.addEventListener('pointerup', e => {
      canvas.classList.remove('grab');
      const was = drag; drag = null;
      if (was && was.moved < 6) { const i = pick(e); if (i >= 0) setFocus(i === focus ? -1 : i); else if (focus >= 0) setFocus(-1); }
    });
    canvas.addEventListener('pointerleave', () => { if (!drag) { setHover(-1); tip.style.opacity = 0; } });
    nav.addEventListener('click', e => { const b = e.target.closest('button'); if (b) setFocus(+b.dataset.i === focus ? -1 : +b.dataset.i); });
    nav.addEventListener('pointerover', e => { const b = e.target.closest('button'); if (b && focus < 0) setHover(+b.dataset.i); });
    nav.addEventListener('pointerleave', () => { if (focus < 0) setHover(-1); });
    card.querySelector('[data-back]').addEventListener('click', () => setFocus(-1));
    card.querySelector('[data-open]').addEventListener('click', () => {
      const cat = AREAS[focus].cat, b = [...document.querySelectorAll('#work [data-cat]')].find(x => x.dataset.cat === cat && x.closest('#work') && x.tagName === 'BUTTON' && x.getAttribute('aria-pressed') !== null);
      b?.click();
      document.getElementById('work')?.scrollIntoView({behavior: 'smooth'});
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && focus >= 0 && !document.querySelector('dialog[open]')) setFocus(-1); });

    /* ----- theme: follow the light/dark switch ----- */
    const recolor = () => {
      pal(); scene.fog.color.copy(C.bg);
      mats.forEach(m => m.fill.color.copy(C.face));
      lineMat.color.copy(C.mute); dust.material.color.copy(C.mute);
    };
    new MutationObserver(() => requestAnimationFrame(recolor)).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

    /* ----- the loop ----- */
    let on = false, last = performance.now(), t = 0, frameId = 0;
    const ease = x => 1 - Math.pow(1 - x, 3);
    const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
    function frame(now) {
      frameId = requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;

      // ring: drifts by itself, follows a drag, and turns the chosen district to the front when one is picked
      if (focus >= 0) {
        const want = districts[focus].a - Math.PI / 2;           // district at angle a to the front (+z)
        let d = (((want - yaw) % 6.2832) + 9.4248) % 6.2832 - 3.1416;
        yaw += d * (1 - Math.exp(-3.2 * dt)); vel = 0;
      } else if (!drag) { yaw += (spin * dt) + vel; vel *= Math.pow(.04, dt); }
      world.rotation.y = yaw;

      mouse.sx = damp(mouse.sx, mouse.x, 3, dt); mouse.sy = damp(mouse.sy, mouse.y, 3, dt);
      const intro = calm ? 1 : ease(Math.min(1, t / 2.4));
      if (focus >= 0) { wantPos.set(mouse.sx * .8, 2.6 - mouse.sy * .4, R + 6.4); wantLook.set(0, .2, R); }
      else { wantPos.set(mouse.sx * 2.4, 7.6 + mouse.sy * 1.2 + (1 - intro) * 7, 17.5 + (1 - intro) * 9); wantLook.set(0, -2.1, 0); }
      camPos.x = damp(camPos.x, wantPos.x, 3.2, dt); camPos.y = damp(camPos.y, wantPos.y, 3.2, dt); camPos.z = damp(camPos.z, wantPos.z, 3.2, dt);
      camLook.x = damp(camLook.x, wantLook.x, 3.2, dt); camLook.y = damp(camLook.y, wantLook.y, 3.2, dt); camLook.z = damp(camLook.z, wantLook.z, 3.2, dt);
      camera.position.copy(camPos); camera.lookAt(camLook);
      dust.rotation.y = t * .01;

      districts.forEach((d, i) => {
        const born = Math.min(1, Math.max(0, (t - (calm ? -9 : .15 + i * .2)) / 1.2));
        const s = calm ? 1 : 1 - Math.pow(1 - born, 3) * 0 - (1 - ease(born)) * 1;       // grows in, one after another
        d.pivot.scale.setScalar(Math.max(.001, s)); d.pivot.position.y = -(1 - ease(born)) * 2;
        d.k = damp(d.k, i === focus ? 1 : 0, 3, dt);
        d.hl = damp(d.hl, (i === focus || (i === hovered && focus < 0)) ? 1 : 0, 9, dt);
        d.M.line.color.copy(C.bone).lerp(C.hot, d.hl);
        d.M.line.opacity = focus >= 0 && i !== focus ? .38 : .95;
        d.tick(t, d.k);
        d.pivot.visible = s > .002;
      });
      renderer.render(scene, camera);
    }
    const run = () => { if (!frameId && on) { last = performance.now(); frameId = requestAnimationFrame(frame); } };
    const halt = () => { cancelAnimationFrame(frameId); frameId = 0; };
    new IntersectionObserver(es => { on = es.at(-1).isIntersecting; on ? run() : halt(); }).observe(root);
    document.addEventListener('visibilitychange', () => document.hidden ? halt() : run());
    root.classList.add('live');
    // lets tests and the settle glide know the world is ready
    root.dataset.ready = '1';
    window.__world = {setFocus};
  }
}
