// Brand Brain World: the brand as a walkable space. Rooms are read from brand.json.
import * as THREE from 'three';
import { loadBrand, applyTheme, loadFonts, fontStack, draftCopy, heuristicCopy, validateCopy, mountKeyControl } from './brand.js';
import { renderTemplate } from './studio.js';

const $ = s => document.querySelector(s);

async function main() {
  const brand = await loadBrand();
  applyTheme(brand);
  await loadFonts(brand);
  mountKeyControl($('#keyctl'));

  const col = n => new THREE.Color(brand.colors[n]);
  const hS = fontStack(brand.fonts.heading), bS = fontStack(brand.fonts.body);
  const hw = brand.fonts.heading.weight, bw = brand.fonts.body.weight;

  // ---------- renderer / scene ----------
  const canvas = $('#c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.background = col('ink');
  const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 120);
  camera.rotation.order = 'YXZ';
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; return t; };
  const mk = (w, h, bg, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } draw && draw(x, w, h); return c; };
  const wrapLines = (x, text, maxW) => { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width <= maxW || !line) line = t; else { out.push(line); line = w; } } if (line) out.push(line); return out; };

  const ROOM_W = 12, ROOM_H = 5, HALF = ROOM_W / 2;
  const rooms = [
    { name: 'Logo Hall', z0: 0, z1: -14, floor: 'ink', wall: 'forest' },
    { name: 'Colour Room', z0: -14, z1: -28, floor: 'cream', wall: 'cream' },
    { name: 'Studio Gallery', z0: -28, z1: -48, floor: 'ink', wall: 'cream' },
    { name: 'The Rulebook', z0: -48, z1: -62, floor: 'forest', wall: 'forest' }
  ];
  const dividers = [-14, -28, -48];
  const END_Z = -62;

  const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
  const add = (m) => { scene.add(m); return m; };
  const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);

  rooms.forEach(r => {
    const len = Math.abs(r.z1 - r.z0), cz = (r.z0 + r.z1) / 2;
    const floor = plane(ROOM_W, len, std(col(r.floor), 0.55)); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, cz); add(floor);
    const ceil = plane(ROOM_W, len, std(col('ink'), 1)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, ROOM_H, cz); add(ceil);
    const wallMat = std(col(r.wall), 1);
    const L = plane(len, ROOM_H, wallMat); L.rotation.y = Math.PI / 2; L.position.set(-HALF, ROOM_H / 2, cz); add(L);
    const R = plane(len, ROOM_H, wallMat); R.rotation.y = -Math.PI / 2; R.position.set(HALF, ROOM_H / 2, cz); add(R);
    // brass skirting
    const skirt = new THREE.MeshStandardMaterial({ color: col('brass'), roughness: 0.4, metalness: 0.3 });
    [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, len), skirt); b.position.set(s * (HALF - 0.03), 0.06, cz); add(b); });
    const light = new THREE.PointLight(0xfff1d6, 38, 22, 1.6); light.position.set(0, ROOM_H - 0.4, cz); add(light);
    // ceiling lamp disc
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 32), new THREE.MeshBasicMaterial({ color: 0xfff1d6 }));
    lamp.position.set(0, ROOM_H - 0.04, cz); add(lamp);
  });
  add(new THREE.HemisphereLight(0xffffff, 0x445544, 0.55));

  // end walls + dividers with a 4m doorway
  const endWallMat = std(col('forest'), 1);
  const startWall = plane(ROOM_W, ROOM_H, endWallMat); startWall.rotation.y = 0; startWall.position.set(0, ROOM_H / 2, 0); startWall.rotation.y = Math.PI; add(startWall);
  const endWall = plane(ROOM_W, ROOM_H, endWallMat); endWall.position.set(0, ROOM_H / 2, END_Z + 0.001); add(endWall);
  const DOOR = 4, DOOR_H = 3.4;
  dividers.forEach(z => {
    const segW = (ROOM_W - DOOR) / 2, m = std(col('forest'), 1);
    [-1, 1].forEach(s => {
      [0.01, -0.01].forEach((off, k) => { // two faces so it reads from both sides
        const p = plane(segW, ROOM_H, m); p.position.set(s * (DOOR / 2 + segW / 2), ROOM_H / 2, z + off); if (k) p.rotation.y = Math.PI; add(p);
      });
    });
    [0.01, -0.01].forEach((off, k) => { const p = plane(DOOR, ROOM_H - DOOR_H, m); p.position.set(0, DOOR_H + (ROOM_H - DOOR_H) / 2, z + off); if (k) p.rotation.y = Math.PI; add(p); });
    const trim = new THREE.Mesh(new THREE.BoxGeometry(DOOR + 0.2, 0.1, 0.3), new THREE.MeshStandardMaterial({ color: col('brass'), metalness: 0.4, roughness: 0.4 }));
    trim.position.set(0, DOOR_H, z); add(trim);
  });

  // ---------- Logo Hall ----------
  const L = brand.logo, P0 = brand.approvedPairs[0];
  const wm = mk(2048, 512, brand.colors[P0.bg], (x, w, h) => {
    x.textBaseline = 'middle';
    x.font = `${hw} 230px ${hS}`;
    const parts = [L.wordmark, ' ' + L.ampersand + ' ', L.suffix];
    const total = parts.reduce((s, p) => s + x.measureText(p).width, 0);
    let cx = (w - total) / 2;
    parts.forEach((p, i) => { x.fillStyle = i === 1 ? brand.colors[P0.accent] : brand.colors[P0.fg]; x.fillText(p, cx, h / 2 + 8); cx += x.measureText(p).width; });
  });
  const wmMesh = plane(9, 2.25, new THREE.MeshBasicMaterial({ map: tex(wm) })); wmMesh.rotation.y = -Math.PI / 2; wmMesh.position.set(HALF - 0.02, 2.4, -7); add(wmMesh);
  const tag = mk(1536, 512, brand.colors.cream, (x, w, h) => {
    x.fillStyle = brand.colors.forest; x.font = `${hw} 96px ${hS}`; x.textBaseline = 'top';
    const lines = wrapLines(x, brand.tagline, w - 160);
    lines.forEach((l, i) => x.fillText(l, 80, 90 + i * 112));
    x.fillStyle = brand.colors.clay; x.font = `${bw} 34px ${bS}`; x.fillText(brand.voice.tone, 80, h - 90);
  });
  const tagMesh = plane(6, 2, new THREE.MeshBasicMaterial({ map: tex(tag) })); tagMesh.rotation.y = Math.PI / 2; tagMesh.position.set(-HALF + 0.02, 2.4, -7); add(tagMesh);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.035, 16, 64), new THREE.MeshStandardMaterial({ color: col('brass'), metalness: 0.6, roughness: 0.3 }));
  ring.position.set(3.4, 1.5, -9); add(ring);
  // hero sign above the first doorway, so the opening view is the brand
  const heroSign = plane(6.2, 1.55, new THREE.MeshBasicMaterial({ map: tex(wm) })); heroSign.position.set(0, DOOR_H + 0.8, -14 + 0.03); add(heroSign);
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 24), new THREE.MeshStandardMaterial({ color: col('brass'), metalness: 0.5, roughness: 0.25, emissive: col('brass'), emissiveIntensity: 0.25 }));
  orb.position.copy(ring.position); add(orb);

  // ---------- Colour Room ----------
  const obstacles = [];
  Object.entries(brand.colors).forEach(([name, hex], i) => {
    const left = i % 2 === 0, x = left ? -3.4 : 3.4, z = -16.2 - i * 2.35;
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.4), std(new THREE.Color(hex), 0.7));
    box.position.set(x, 1.6, z); add(box);
    obstacles.push({ x, z, r: 1.15 });
    const lab = mk(512, 256, null, (c, w, h) => {
      c.fillStyle = hex; c.fillRect(0, 0, w, h);
      const tc = [brand.colors.cream, brand.colors.ink].sort((a, b) => lum(b, hex) - lum(a, hex))[0];
      c.fillStyle = tc; c.textBaseline = 'middle'; c.font = `${hw} 64px ${hS}`; c.fillText(name, 36, h / 2 - 28);
      c.font = `${bw} 34px ${bS}`; c.fillText(hex.toUpperCase(), 36, h / 2 + 36);
    });
    const lm = plane(1.3, 0.65, new THREE.MeshBasicMaterial({ map: tex(lab) }));
    lm.position.set(x + (left ? 0.71 : -0.71), 1.2, z); lm.rotation.y = left ? Math.PI / 2 : -Math.PI / 2; add(lm);
  });
  function lum(a, b) { // contrast helper without importing: relative luminance diff
    const f = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); };
    const y = h => { const [r, g, bb] = f(h); return .2126 * r + .7152 * g + .0722 * bb; };
    const la = y(a), lb = y(b); return (Math.max(la, lb) + .05) / (Math.min(la, lb) + .05);
  }
  brand.approvedPairs.forEach((p, i) => {
    const c = mk(768, 512, brand.colors[p.bg], (x, w, h) => {
      x.fillStyle = brand.colors[p.fg]; x.font = `${hw} 84px ${hS}`; x.textBaseline = 'alphabetic'; x.fillText(p.name, 48, 170);
      x.font = `${bw} 34px ${bS}`; x.globalAlpha = .85; x.fillText('Approved pair: use these together.', 48, 230); x.globalAlpha = 1;
      x.fillStyle = brand.colors[p.accent]; x.fillRect(48, 300, 140, 12);
      x.font = `${bw} 30px ${bS}`; x.fillStyle = brand.colors[p.fg]; x.fillText(`bg ${brand.colors[p.bg]}   text ${brand.colors[p.fg]}   accent ${brand.colors[p.accent]}`, 48, 400);
    });
    const m = plane(2.4, 1.6, new THREE.MeshBasicMaterial({ map: tex(c) })); m.rotation.y = Math.PI / 2; m.position.set(-HALF + 0.02, 2.2, -17.5 - i * 3.4); add(m);
  });

  // ---------- Studio Gallery ----------
  const slots = [];
  for (let k = 0; k < 5; k++) { const z = -31 - k * 3.7; slots.push({ side: 'L', z, frame: null }, { side: 'R', z, frame: null }); }
  const frameTargets = [];
  let ringPtr = 0, pairPtr = 0;

  function plaqueCanvas(approved) {
    return mk(512, 128, approved ? brand.colors.forest : brand.colors.clay, (x, w, h) => {
      x.fillStyle = approved ? brand.colors.brass : brand.colors.cream; x.font = `600 34px ${bS}`; x.textBaseline = 'middle'; x.textAlign = 'center';
      x.fillText(approved ? 'APPROVED' : 'PENDING: click to approve', w / 2, h / 2);
    });
  }
  function placeFrame(slot, pieceCanvas, approved) {
    if (slot.frame) disposeFrame(slot.frame);
    const aspect = pieceCanvas.width / pieceCanvas.height;
    let fh = 2.7, fw = fh * aspect; if (fw > 3.2) { fw = 3.2; fh = fw / aspect; }
    const g = new THREE.Group();
    const back = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.18, fh + 0.18, 0.08), new THREE.MeshStandardMaterial({ color: col('brass'), metalness: 0.45, roughness: 0.35 }));
    back.position.z = 0.04; g.add(back);
    const artTex = tex(pieceCanvas);
    const art = plane(fw, fh, new THREE.MeshBasicMaterial({ map: artTex })); art.position.z = 0.085; g.add(art);
    const pTex = tex(plaqueCanvas(approved));
    const plaque = plane(1.2, 0.3, new THREE.MeshBasicMaterial({ map: pTex })); plaque.position.set(0, -fh / 2 - 0.28, 0.06); g.add(plaque);
    const wallX = slot.side === 'L' ? -HALF + 0.02 : HALF - 0.02;
    g.position.set(wallX, 0.95 + fh / 2 + 0.25, slot.z);
    g.rotation.y = slot.side === 'L' ? Math.PI / 2 : -Math.PI / 2;
    scene.add(g);
    const f = { group: g, art, plaque, artTex, pTex, approved, slot, mats: [back.material, art.material, plaque.material], geoms: [back.geometry, art.geometry, plaque.geometry] };
    art.userData.frame = f; plaque.userData.frame = f; back.userData.frame = f;
    frameTargets.push(art, plaque, back);
    slot.frame = f;
    return f;
  }
  function disposeFrame(f) {
    scene.remove(f.group);
    [f.art, f.plaque, f.group.children[0]].forEach(o => { const i = frameTargets.indexOf(o); if (i >= 0) frameTargets.splice(i, 1); });
    f.artTex.dispose(); f.pTex.dispose(); f.mats.forEach(m => m.dispose()); f.geoms.forEach(g => g.dispose());
  }
  function toggleApproval(f) {
    f.approved = !f.approved;
    const c = plaqueCanvas(f.approved);
    f.pTex.image = c; f.pTex.needsUpdate = true;
    toast(f.approved ? 'Approved. This piece is cleared to publish.' : 'Moved back to pending.');
  }

  const seedPieces = [
    { format: 'post', pair: 0, art: 1, headline: 'Slow evenings start at home', subline: 'Sofas, lamps and tables made to last.', cta: 'Shop the range' },
    { format: 'story', pair: 1, art: 2, headline: 'Made to last, made for you', subline: 'Solid oak, built to be handed down.', cta: 'See the oak' },
    { format: 'banner', pair: 2, art: 3, headline: 'A lamp for the quiet hour', subline: 'Warm light, low glare.', cta: 'Shop lamps' },
    { format: 'post', pair: 1, art: 4, headline: 'Home is a slow word', subline: 'Take your time choosing.', cta: 'Browse' },
    { format: 'banner', pair: 0, art: 5, headline: 'Winter, softly', subline: 'Throws and textiles are in.', cta: 'Browse' },
    { format: 'story', pair: 2, art: 6, headline: 'Sit down. Stay a while.', subline: 'Find the sofa that feels like yours.', cta: 'Find a sofa' }
  ];
  seedPieces.forEach((s, i) => placeFrame(slots[i], renderTemplate(brand, s).canvas, true));
  pairPtr = seedPieces.length;

  // ---------- Rulebook ----------
  const V = brand.voice;
  const panel = (title, lines, pair) => mk(1024, 1280, brand.colors[pair.bg], (x, w, h) => {
    x.textBaseline = 'alphabetic';
    x.fillStyle = brand.colors[pair.accent]; x.fillRect(70, 90, 120, 10);
    x.fillStyle = brand.colors[pair.fg]; x.font = `${hw} 92px ${hS}`; x.fillText(title, 70, 220);
    x.font = `${bw} 42px ${bS}`;
    let y = 320;
    lines.forEach(t => { wrapLines(x, t, w - 190).forEach((l, i) => { x.fillStyle = brand.colors[pair.fg]; if (i === 0) { x.fillStyle = brand.colors[pair.accent]; x.fillText('•', 70, y); x.fillStyle = brand.colors[pair.fg]; } x.fillText(l, 120, y); y += 60; }); y += 22; });
  });
  const voiceLines = [`Tone: ${V.tone}.`, `Headlines: ${V.maxHeadlineWords} words or fewer.`, 'No exclamation marks. No ALL CAPS.', `Buttons: ${V.maxCtaWords} words or fewer.`, `Reach for: ${V.preferred.join(', ')}.`, `Margins are ${Math.round(brand.layout.marginRatio * 100)}% of the width.`];
  const dontLines = [`Never say: ${V.bannedWords.join(', ')}.`, ...L.forbidden, 'Text never sits on a photo.'];
  const vm = plane(2.8, 3.5, new THREE.MeshBasicMaterial({ map: tex(panel('Voice', voiceLines, brand.approvedPairs[1])) })); vm.rotation.y = Math.PI / 2; vm.position.set(-HALF + 0.02, 2.4, -55); add(vm);
  const dm = plane(2.8, 3.5, new THREE.MeshBasicMaterial({ map: tex(panel('Never', dontLines, brand.approvedPairs[0])) })); dm.rotation.y = -Math.PI / 2; dm.position.set(HALF - 0.02, 2.4, -55); add(dm);
  const askTex = mk(2048, 700, brand.colors.forest, (x, w, h) => {
    x.fillStyle = brand.colors.cream; x.font = `${hw} 200px ${hS}`; x.textBaseline = 'middle'; x.fillText('Ask the brand.', 120, h / 2 - 50);
    x.fillStyle = brand.colors.brass; x.font = `${bw} 56px ${bS}`; x.fillText('Describe a post below. It is written, laid out and hung in the gallery for approval.', 120, h / 2 + 130);
  });
  const am = plane(9, 9 * 700 / 2048, new THREE.MeshBasicMaterial({ map: tex(askTex) })); am.position.set(0, 2.6, END_Z + 0.03); add(am);

  // ---------- controls ----------
  const pos = new THREE.Vector3(0, 1.6, -2.2);
  let yaw = 0, pitch = 0;
  const keys = {}, pad = { f: 0, b: 0 };
  addEventListener('keydown', e => { if (e.target.matches('input,select,textarea')) return; keys[e.code] = true; });
  addEventListener('keyup', e => { keys[e.code] = false; });
  let drag = null;
  canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!drag || tween) return;
    yaw -= (e.clientX - drag.x) * 0.004; pitch -= (e.clientY - drag.y) * 0.004; pitch = Math.max(-1.2, Math.min(1.2, pitch));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointerup', e => {
    if (!drag) return;
    const moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy), quick = performance.now() - drag.t < 450;
    drag = null;
    if (moved < 6 && quick) {
      ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(frameTargets, false)[0];
      if (hit && hit.object.userData.frame) toggleApproval(hit.object.userData.frame);
    }
  });
  const hold = (id, k, v) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); pad[k] = v; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { pad[k] = 0; })); };
  hold('#pf', 'f', 1); hold('#pb', 'b', 1);

  let tween = null;
  const glideTo = (x, z, ty, tp = 0) => { tween = { t: 0, dur: 1.5, from: { x: pos.x, z: pos.z, yaw, pitch }, to: { x, z, yaw: ty, pitch: tp } }; };

  // ---------- Ask the brand ----------
  const fmtSel = $('#fmt');
  Object.keys(brand.layout.formats).forEach(f => fmtSel.insertAdjacentHTML('beforeend', `<option value="${f}">${f}</option>`));
  let toastT = 0;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 4200); }

  $('#ask').addEventListener('submit', async e => {
    e.preventDefault();
    const brief = $('#brief').value.trim();
    if (!brief) { toast('Type what you need first.'); return; }
    const go = $('#go'); go.disabled = true; go.textContent = 'Working…';
    try {
      const r = await draftCopy(brand, brief);
      let copy = r.copy, note = '';
      if (validateCopy(brand, copy).some(i => i.sev === 'high')) { copy = heuristicCopy(brand, brief); note = ' The AI copy broke a rule, so safe copy was used.'; }
      const format = fmtSel.value;
      const piece = renderTemplate(brand, { format, pair: pairPtr++, art: 7 + Math.floor(Math.random() * 90), ...copy });
      let slot = slots.find(s => !s.frame);
      if (!slot) { slot = slots[ringPtr++ % slots.length]; }
      placeFrame(slot, piece.canvas, false);
      const sx = slot.side === 'L' ? -HALF + 3.6 : HALF - 3.6;
      glideTo(sx, slot.z, slot.side === 'L' ? Math.PI / 2 : -Math.PI / 2);
      toast(`Hung "${copy.headline}" in the gallery. Click it to approve.${note}`);
      $('#brief').value = '';
    } catch (err) { toast('Something went wrong: ' + err.message); }
    go.disabled = false; go.textContent = 'Make it';
  });

  // ---------- loop ----------
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const roomEl = $('#room'); let lastRoom = '';
  const clock = new THREE.Clock();
  const norm = a => Math.atan2(Math.sin(a), Math.cos(a));

  function tick() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
    ring.rotation.y = t * 0.6; ring.rotation.x = Math.sin(t * 0.4) * 0.3; orb.position.y = 1.5 + Math.sin(t * 1.2) * 0.06;

    if (tween) {
      tween.t += dt / tween.dur; const k = Math.min(1, tween.t), e = k * k * (3 - 2 * k);
      pos.x = tween.from.x + (tween.to.x - tween.from.x) * e; pos.z = tween.from.z + (tween.to.z - tween.from.z) * e;
      yaw = tween.from.yaw + norm(tween.to.yaw - tween.from.yaw) * e; pitch = tween.from.pitch + (tween.to.pitch - tween.from.pitch) * e;
      if (k >= 1) tween = null;
    } else {
      const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + pad.f - pad.b;
      const str = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      if (keys.ArrowLeft) yaw += 1.8 * dt; if (keys.ArrowRight) yaw -= 1.8 * dt;
      const sp = (keys.ShiftLeft || keys.ShiftRight ? 5.5 : 3.2) * dt;
      const ox = pos.x, oz = pos.z;
      pos.x += (-Math.sin(yaw) * fwd + Math.cos(yaw) * str) * sp;
      pos.z += (-Math.cos(yaw) * fwd - Math.sin(yaw) * str) * sp;
      pos.x = Math.max(-HALF + 0.6, Math.min(HALF - 0.6, pos.x)); pos.z = Math.max(END_Z + 0.8, Math.min(-0.6, pos.z));
      dividers.forEach(z => { if (Math.abs(pos.z - z) < 0.35 && Math.abs(pos.x) > DOOR / 2 - 0.25) pos.z = oz; });
      obstacles.forEach(o => { const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz); if (d < o.r) { pos.x = o.x + dx / d * o.r; pos.z = o.z + dz / d * o.r; } });
      if (!isFinite(pos.x)) pos.x = ox;
    }
    camera.position.set(pos.x, pos.y, pos.z);
    camera.rotation.set(pitch, yaw, 0, 'YXZ');

    const r = rooms.find(r => pos.z <= r.z0 && pos.z > r.z1) || rooms[rooms.length - 1];
    if (r.name !== lastRoom) { lastRoom = r.name; roomEl.textContent = r.name; }
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  $('#loading').remove();
  tick();
  window.__world = { scene, camera, slots, placeFrame, toggleApproval };
}

main().catch(e => { document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;inset:0;display:grid;place-items:center;background:#14231f;color:#f6f1e7;z-index:20;padding:24px;text-align:center">Could not open the brand world: ${e.message}</div>`); console.error(e); });
