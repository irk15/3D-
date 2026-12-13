/* Where I've been: a pinned GSAP scroll journey (Mumbai > Kingston > Toronto).
   One master timeline is scrubbed by ScrollTrigger. A plane follows a drawn route,
   the camera follows the plane, parallax layers and colours change per chapter. */
(function () {
  'use strict';
  var sec = document.querySelector('.section-journey');
  if (!sec || !window.gsap || !window.ScrollTrigger) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  gsap.registerPlugin(ScrollTrigger);

  var scroller = document.querySelector('.page') || window;
  var scene = sec.querySelector('.jr-scene');
  var track = sec.querySelector('.jr-track');
  var svg = sec.querySelector('.jr-route');
  var chaps = [].slice.call(sec.querySelectorAll('.jr-chap'));
  var L_stars = sec.querySelector('.jr-stars'), L_ghost = sec.querySelector('.jr-ghosts'), L_sky = sec.querySelector('.jr-sky');
  var odo = sec.querySelector('.jr-odo'), bar = sec.querySelector('.jr-hud-bar b'), idxEl = sec.querySelector('.jr-idx');
  var hint = sec.querySelector('.jr-hint');
  var navT = document.querySelector('.navbar-timing');
  var logoT = document.querySelector('.navbar-logo svg text');
  var navW = document.querySelector('.navbar-wrap');
  function navPaint(c, bg) { if (navT) navT.style.color = c; if (logoT) logoT.style.fill = c; if (navW) navW.style.backgroundColor = (c && bg && window.innerWidth < 768) ? bg : ''; }
  var cityEls = [].slice.call(sec.querySelectorAll('.jr-hud-route span'));
  var n = chaps.length;
  var NS = 'http://www.w3.org/2000/svg';

  var T = [
    { bg: [20, 16, 43], fg: [244, 239, 230], ac: [184, 240, 74] },
    { bg: [91, 63, 166], fg: [244, 239, 230], ac: [184, 240, 74] },
    { bg: [20, 16, 43], fg: [244, 239, 230], ac: [255, 122, 89] },
    { bg: [217, 204, 245], fg: [20, 16, 43], ac: [91, 63, 166] },
    { bg: [184, 240, 74], fg: [20, 16, 43], ac: [20, 16, 43] },
    { bg: [20, 16, 43], fg: [244, 239, 230], ac: [184, 240, 74] }
  ];
  var CITY = ['', 'mumbai', 'mumbai', 'kingston', 'toronto', 'toronto'];
  var LABEL = ['START', 'MUMBAI 2016', 'MUMBAI 2021', 'KINGSTON 2023', 'TORONTO 2025', 'NEXT STOP'];
  var YEARS = [2016, 2018, 2022, 2024, 2026, 2026];
  var GAP = [1, 1, 1.7, 1, 1];
  var BEND = [[.06, .1], [-.1, .08], [-.34, 0], [.1, -.08], [-.06, .06]];
  var DY = [0, -.03, .02, -.05, 0, -.02];
  var rgb = function (a) { return 'rgb(' + a.join(',') + ')'; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function el(name, attrs) { var e = document.createElementNS(NS, name); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }

  /* skyline landmarks, drawn bottom-centre at (0,0), y up is negative */
  var LM = {
    gateway: 'M-80,0 V-120 H80 V0 H44 V-70 A44,44 0 0 0 -44,-70 V0 Z M-30,-120 a30,30 0 0 1 60,0 Z M-78,-120 v-30 a12,12 0 0 1 24,0 v30 Z M54,-120 v-30 a12,12 0 0 1 24,0 v30 Z',
    towers: 'M-90,0 V-210 H-46 V0 Z M-36,0 V-270 H10 V0 Z M20,0 V-180 H64 V0 Z M74,0 V-120 H110 V0 Z',
    hall: 'M-120,0 V-60 H120 V0 Z M-50,-60 V-100 H50 V-60 Z M-30,-100 V-130 H30 V-100 Z M-30,-130 a30,34 0 0 1 60,0 Z M-2,-164 V-205 H2 V-164 Z',
    cn: 'M-10,0 L-5,-240 H5 L10,0 Z M-26,-250 h52 l-6,-22 h-40 Z M-3,-272 L-1,-410 H1 L3,-272 Z M100,0 V-30 a60,50 0 0 1 120,0 V0 Z',
    cluster: 'M-120,0 V-160 H-76 V0 Z M-66,0 V-230 H-16 V0 Z M-6,0 V-130 H40 V0 Z M50,0 V-190 H98 V0 Z M108,0 V-100 H150 V0 Z'
  };

  var ctx = null, W0 = 0, rebuildT = 0;

  function cleanup() {
    navPaint('');
    if (ctx) { ctx.revert(); ctx = null; }
    [svg, L_stars, L_ghost, L_sky, odo].forEach(function (e) { e.innerHTML = ''; });
    gsap.set([track, L_stars, L_ghost, L_sky], { clearProps: 'transform' });
    chaps.forEach(function (c) { c.style.cssText = ''; });
    sec.querySelectorAll('.jr-rev, .jr-year, .jr-ch').forEach(function (e) { e.style.cssText = ''; });
  }

  function build() {
    cleanup();
    sec.classList.add('jr-live');
    var vw = scene.clientWidth, H = scene.clientHeight;
    W0 = vw;
    var mob = vw < 768, lock = mob ? .5 : .3, sp = (mob ? 1 : .95) * vw;
    var baseY = (mob ? .8 : .78) * H;
    var x0 = lock * vw, Xs = [], Ys = [], x = x0;
    for (var i = 0; i < n; i++) { Xs.push(x); Ys.push(baseY + DY[i] * H); if (i < n - 1) x += GAP[i] * sp; }
    var last = Xs[n - 1], endX = last + .5 * vw, W = endX + (1 - lock) * vw;

    /* ---- route path ---- */
    var d = 'M' + (x0 - .35 * vw) + ',' + (Ys[0] + .05 * H) + ' C' + (x0 - .22 * vw) + ',' + (Ys[0] + .05 * H) + ' ' + (x0 - .1 * vw) + ',' + Ys[0] + ' ' + x0 + ',' + Ys[0];
    for (i = 0; i < n - 1; i++) {
      var s = GAP[i] * sp;
      d += ' C' + (Xs[i] + .5 * s) + ',' + (Ys[i] + BEND[i][0] * H) + ' ' + (Xs[i + 1] - .5 * s) + ',' + (Ys[i + 1] + BEND[i][1] * H) + ' ' + Xs[i + 1] + ',' + Ys[i + 1];
    }
    var endY = mob ? Ys[n - 1] - .07 * H : -.14 * H;
    d += ' C' + (last + .25 * vw) + ',' + (Ys[n - 1] - .02 * H) + ' ' + (endX - .15 * vw) + ',' + (mob ? endY + .03 * H : -.05 * H) + ' ' + endX + ',' + endY;

    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var pDash = el('path', { d: d, 'class': 'jr-dash' }), pGlow = el('path', { d: d, 'class': 'jr-glow' }), pDraw = el('path', { d: d, 'class': 'jr-draw' });
    svg.appendChild(pDash); svg.appendChild(pGlow); svg.appendChild(pDraw);
    var len = pDraw.getTotalLength();
    [pGlow, pDraw].forEach(function (p) { p.style.strokeDasharray = len + ' ' + len; p.style.strokeDashoffset = len; });

    var N = 900, sx = new Float32Array(N + 1);
    for (i = 0; i <= N; i++) sx[i] = pDraw.getPointAtLength(len * i / N).x;
    function pAtX(xx) {
      if (xx <= sx[0]) return 0; if (xx >= sx[N]) return 1;
      var lo = 0, hi = N, m;
      while (hi - lo > 1) { m = (lo + hi) >> 1; if (sx[m] < xx) lo = m; else hi = m; }
      return (lo + (xx - sx[lo]) / ((sx[hi] - sx[lo]) || 1)) / N;
    }
    var pS = Xs.map(pAtX); sec.__pS = pS;

    /* ---- stations ---- */
    var dots = [], halos = [], labels = [];
    for (i = 0; i < n; i++) {
      var g = el('g', { transform: 'translate(' + Xs[i] + ' ' + Ys[i] + ')' });
      var halo = el('circle', { r: 14, 'class': 'jr-halo', opacity: .4 });
      var ring = el('circle', { r: 9, 'class': 'jr-ring' });
      var dot = el('circle', { r: 5, 'class': 'jr-fill' });
      var lab = el('text', { y: 38, 'text-anchor': 'middle' }); lab.textContent = LABEL[i];
      g.appendChild(halo); g.appendChild(ring); g.appendChild(dot); g.appendChild(lab); svg.appendChild(g);
      halos.push(halo); dots.push(dot); labels.push(lab);
    }
    var plane = el('g', { 'class': 'jr-plane' });
    plane.appendChild(el('circle', { r: 24 }));
    plane.appendChild(el('path', { d: 'M22,0 L-15,-13 L-6,0 L-15,13 Z' }));
    svg.appendChild(plane);

    /* ---- parallax layers ---- */
    var layers = [{ e: L_stars, f: .15 }, { e: L_ghost, f: .4 }, { e: L_sky, f: .75 }];
    function Lw(f) { return vw + f * (W - vw); }
    function Lx(f, xt) { return f * (xt - lock * vw) + .5 * vw; }
    layers.forEach(function (l) { l.e.style.width = Lw(l.f) + 'px'; });

    var r = rng(7), k = H / 900, sv;
    /* stars + clouds */
    sv = el('svg', { width: Lw(.15), height: H }); L_stars.appendChild(sv);
    for (i = 0; i < 150; i++) sv.appendChild(el('circle', { cx: r() * Lw(.15), cy: r() * H * .62, r: .7 + r() * 1.6, fill: 'currentColor', opacity: (.12 + r() * .4).toFixed(2) }));
    for (i = 0; i < 7; i++) sv.appendChild(el('ellipse', { cx: r() * Lw(.15), cy: H * (.1 + r() * .5), rx: 90 + r() * 200, ry: 14 + r() * 26, fill: 'currentColor', opacity: .05 }));

    /* ghost city names */
    [['MUMBAI', (Xs[1] + Xs[2]) / 2], ['KINGSTON', Xs[3]], ['TORONTO', (Xs[4] + Xs[5]) / 2]].forEach(function (w) {
      var gd = document.createElement('div'); gd.className = 'jr-ghost'; gd.textContent = w[0]; gd.style.left = Lx(.4, w[1]) + 'px'; L_ghost.appendChild(gd);
    });

    /* skyline */
    var fs = .75, LW = Lw(fs);
    sv = el('svg', { width: LW, height: H }); L_sky.appendChild(sv);
    var o0 = Lx(fs, Xs[2] + .55 * sp), o1 = Lx(fs, Xs[3] - .5 * sp);
    function row(op, hmin, hmax, wmin, wmax) {
      var xx = 0, gp = el('g', { fill: 'currentColor', opacity: op });
      while (xx < LW) {
        var bw = (wmin + r() * (wmax - wmin)) * k, bh = (hmin + r() * (hmax - hmin)) * k;
        if (!(xx + bw > o0 && xx < o1)) gp.appendChild(el('rect', { x: xx, y: H - bh, width: bw, height: bh }));
        xx += bw + r() * 6 * k;
      }
      sv.appendChild(gp);
    }
    row(.05, 60, 190, 24, 60); row(.09, 22, 100, 16, 44);
    function lm(name, xt, off, sc) {
      var p = el('path', { d: LM[name], fill: 'currentColor', opacity: .2, 'fill-rule': 'evenodd', transform: 'translate(' + (Lx(fs, xt) + off * vw) + ' ' + H + ') scale(' + (k * sc * (mob ? .55 : 1)) + ')' });
      sv.appendChild(p);
    }
    lm('gateway', Xs[1], .22, 1.1); lm('towers', Xs[2], .2, 1); lm('hall', Xs[3], .2, 1.1); lm('cn', Xs[4], .18, 1.1); lm('cluster', Xs[5], .2, 1);
    /* ocean waves between Mumbai and Kingston */
    for (var wv = 0; wv < 3; wv++) {
      var wy = H - (14 + wv * 18) * k, wd = 'M' + o0 + ',' + wy;
      for (var wx = o0; wx < o1; wx += 60 * k) wd += ' q' + (15 * k) + ',' + (-9 * k) + ' ' + (30 * k) + ',0 t' + (30 * k) + ',0';
      sv.appendChild(el('path', { d: wd, fill: 'none', stroke: 'currentColor', 'stroke-opacity': .16 - wv * .03, 'stroke-width': 2 }));
    }

    /* ---- chapter placement ---- */
    var cw = mob ? .84 * vw : Math.min(.56 * vw, 780), ctop = (mob ? .155 : .17) * H;
    chaps.forEach(function (c, i2) {
      c.style.left = (Xs[i2] - lock * vw + .08 * vw) + 'px'; c.style.top = ctop + 'px'; c.style.width = cw + 'px';
      var tmin = mob ? 112 : 150, ch = c.offsetHeight, area = baseY - (mob ? 70 : 100) - tmin;
      c.style.top = Math.max(tmin, tmin + (area - ch) * (mob ? .38 : .3)) + 'px';
    });
    /* hero letters */
    var heroChars = [];
    sec.querySelectorAll('.jr-line').forEach(function (ln) {
      if (!ln.dataset.t) ln.dataset.t = ln.textContent;
      ln.textContent = '';
      ln.dataset.t.split('').forEach(function (ch) {
        var sp2 = document.createElement('span'); sp2.className = 'jr-ch'; sp2.textContent = ch === ' ' ? ' ' : ch; ln.appendChild(sp2); heroChars.push(sp2);
      });
    });

    /* odometer */
    odo.innerHTML = '<span class="od-s">2</span><span class="od-s">0</span>';
    var rolls = [];
    for (i = 0; i < 2; i++) {
      var col = document.createElement('span'); col.className = 'od-col';
      var rl = document.createElement('span'); rl.className = 'od-roll';
      for (var dg = 0; dg < 11; dg++) { var it = document.createElement('i'); it.textContent = dg % 10; rl.appendChild(it); }
      col.appendChild(rl); odo.appendChild(col); rolls.push(rl);
    }
    function yearAt(p) {
      if (p <= pS[0]) return YEARS[0]; if (p >= pS[n - 1]) return YEARS[n - 1];
      for (var j = 1; j < n; j++) if (p <= pS[j]) return YEARS[j - 1] + (YEARS[j] - YEARS[j - 1]) * (p - pS[j - 1]) / (pS[j] - pS[j - 1]);
    }

    /* ---- render (runs on every scrub update) ---- */
    var state = { p: 0 }, curIdx = -1;
    function navOn() { if (curIdx >= 0) navPaint(rgb(T[curIdx].fg), 'rgba(' + T[curIdx].bg.join(',') + ',.82)'); }
    function navOff() { navPaint(''); }
    var lastCam = -1;
    function render() {
      var p = state.p, pt = pDraw.getPointAtLength(p * len), pt2 = pDraw.getPointAtLength(Math.min(len, p * len + 26));
      var ang = Math.atan2(pt2.y - pt.y, pt2.x - pt.x) * 180 / Math.PI;
      if (p >= .9995) ang = mob ? -12 : -52;
      var cam = clamp(pt.x - lock * vw, 0, last - lock * vw);
      track.style.transform = 'translate3d(' + (-cam) + 'px,0,0)';
      for (var a = 0; a < layers.length; a++) layers[a].e.style.transform = 'translate3d(' + (-cam * layers[a].f) + 'px,0,0)';
      plane.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
      pGlow.style.strokeDashoffset = pDraw.style.strokeDashoffset = len * (1 - p);
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      var y = yearAt(p), yi = Math.floor(y), f = y - yi, e = Math.max(0, (f - .7) / .3); e = e * e * (3 - 2 * e);
      var ones = (yi % 10) + e, tens = (Math.floor(yi / 10) % 10) + ((yi % 10 === 9) ? e : 0);
      rolls[0].style.transform = 'translate3d(0,' + (-tens / 11 * 100) + '%,0)';
      rolls[1].style.transform = 'translate3d(0,' + (-ones / 11 * 100) + '%,0)';
      var idx = 0;
      for (var j = 1; j < n; j++) if (p >= pS[j] - (pS[j] - pS[j - 1]) * .45) idx = j;
      if (idx !== curIdx) {
        curIdx = idx; navPaint(rgb(T[idx].fg), 'rgba(' + T[idx].bg.join(',') + ',.82)'); idxEl.textContent = (idx < 10 ? '0' : '') + idx;
        cityEls.forEach(function (c) { c.classList.toggle('on', c.dataset.city === CITY[idx]); });
      }
    }

    ctx = gsap.context(function () {
      var tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      tl.to(state, { p: 1, duration: 1, onUpdate: render }, 0);

      /* colours between chapters */
      for (var c = 0; c < n - 1; c++) {
        var pm = (pS[c] + pS[c + 1]) / 2, w = Math.min(.05, (pS[c + 1] - pS[c]) * .3);
        tl.fromTo(scene,
          { backgroundColor: rgb(T[c].bg), color: rgb(T[c].fg), '--jr-accent': rgb(T[c].ac), '--jr-fg': rgb(T[c].fg), '--jr-bg': rgb(T[c].bg) },
          { backgroundColor: rgb(T[c + 1].bg), color: rgb(T[c + 1].fg), '--jr-accent': rgb(T[c + 1].ac), '--jr-fg': rgb(T[c + 1].fg), '--jr-bg': rgb(T[c + 1].bg), duration: w * 2, immediateRender: c === 0 }, pm - w);
      }
      gsap.set(scene, { backgroundColor: rgb(T[0].bg), color: rgb(T[0].fg), '--jr-accent': rgb(T[0].ac), '--jr-fg': rgb(T[0].fg), '--jr-bg': rgb(T[0].bg) });

      /* stations pop as the plane arrives */
      for (i = 0; i < n; i++) {
        tl.fromTo(dots[i], { scale: 0 }, { scale: 1, duration: .02, ease: 'back.out(3)', transformOrigin: '50% 50%' }, Math.max(0, pS[i] - .01));
        tl.fromTo(labels[i], { opacity: 0 }, { opacity: .9, duration: .03 }, Math.max(0, pS[i] - .035));
      }
      gsap.fromTo(halos, { scale: 1, opacity: .45, transformOrigin: '50% 50%' }, { scale: 2.8, opacity: 0, duration: 1.9, repeat: -1, ease: 'power1.out', stagger: .3 });

      /* chapters in / out */
      chaps.forEach(function (ch, i2) {
        var revs = ch.querySelectorAll('.jr-rev'), yr = ch.querySelector('.jr-year');
        if (i2 > 0) {
          var a = pAtX(Xs[i2] - .55 * vw), b = pAtX(Xs[i2] - .18 * vw), dur = Math.max(.01, b - a);
          tl.fromTo(revs, { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: dur, stagger: dur * .12, ease: 'power3.out' }, a);
          if (yr) tl.fromTo(yr, { yPercent: 35, autoAlpha: 0, scale: 1.18 }, { yPercent: 0, autoAlpha: 1, scale: 1, duration: dur * 1.2, ease: 'power3.out' }, a);
        }
        if (i2 < n - 1) {
          var oa = pAtX(Xs[i2] + .12 * vw), ob = pAtX(Xs[i2] + .5 * vw);
          tl.fromTo(ch, { x: 0, autoAlpha: 1 }, { x: -.14 * vw, autoAlpha: 0, duration: Math.max(.01, ob - oa), ease: 'power2.in', immediateRender: false }, oa);
        }
      });

      /* Toronto stats count up */
      var stats = sec.querySelectorAll('[data-count]');
      if (stats.length) {
        var cs = { v: 0 }, fmt = {
          spend: function (v) { return '$' + Math.round(300 * v) + 'K–$' + Math.round(500 * v) + 'K'; },
          stores: function (v) { return Math.round(80 * v) + '+'; },
          channels: function (v) { return Math.round(3 * v); }
        };
        var paint = function () { stats.forEach(function (s) { s.textContent = fmt[s.dataset.count](cs.v); }); };
        paint();
        var sa = pAtX(Xs[4] - .3 * vw), sb = pAtX(Xs[4] + .05 * vw);
        tl.to(cs, { v: 1, duration: Math.max(.01, sb - sa), ease: 'power2.out', onUpdate: paint }, sa);
      }

      /* tool chips drift */
      gsap.to(sec.querySelectorAll('.jr-chips span'), { y: 'random(-4,4)', x: 'random(-3,3)', duration: 'random(2,3.4)', repeat: -1, yoyo: true, ease: 'sine.inOut' });
      /* plane hover + halo */
      gsap.to(plane.firstChild, { scale: 1.5, opacity: .05, duration: 1.1, repeat: -1, yoyo: true, ease: 'sine.inOut', transformOrigin: '50% 50%' });
      /* hint fades once travelling */
      tl.to(hint, { autoAlpha: 0, duration: .03 }, .012);

      /* hero letters rise when the section scrolls in */
      gsap.from(heroChars, { yPercent: 112, duration: 1.15, stagger: .035, ease: 'expo.out', scrollTrigger: { trigger: sec, scroller: scroller, start: 'top 78%', once: true } });
      gsap.from(chaps[0].querySelectorAll('.jr-meta, .jr-body'), { y: 40, autoAlpha: 0, duration: 1, delay: .5, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: sec, scroller: scroller, start: 'top 78%', once: true } });

      ScrollTrigger.create({
        trigger: sec, scroller: scroller, start: 'top top', end: '+=' + Math.round(H * (mob ? 6.2 : 6.8)),
        pin: true, pinSpacing: true, scrub: .7, animation: tl, anticipatePin: 1,
        onEnter: navOn, onEnterBack: navOn, onLeave: navOff, onLeaveBack: navOff
      });
    }, sec);

    render();
  }

  var started = false;
  function start() {
    if (started) return; started = true;
    build();
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
    window.addEventListener('resize', function () {
      clearTimeout(rebuildT);
      rebuildT = setTimeout(function () {
        if (Math.abs(scene.clientWidth - W0) < 4) return;
        build(); ScrollTrigger.sort(); ScrollTrigger.refresh();
      }, 280);
    });
  }
  function go() { setTimeout(start, 60); }
  if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (started) { build(); ScrollTrigger.sort(); ScrollTrigger.refresh(); } });
})();
