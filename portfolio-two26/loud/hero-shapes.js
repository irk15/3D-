// Four point-cloud shapes for the mobile hero stage, each a motif for one discipline.
// Same technique as journey-shapes.js: a flat array of points (x,y,z) plus a tone per point
// (0 quiet, 1 bright, 2 accent). Kept intentionally small and self-contained.

function filler(N) {
  const pos = new Float32Array(N * 3), tone = new Float32Array(N);
  let n = 0;
  return {
    pos, tone,
    add(p, t) { if (n < N) { pos.set(p, n * 3); tone[n] = t; n++; } },
    left: () => N - n,
    dust(spread = 3.2) {
      while (n < N) this.add([(Math.random() - .5) * spread, (Math.random() - .5) * spread * .78, (Math.random() - .5) * spread * .4 - .3], 0);
      return {pos, tone};
    }
  };
}
const jit = s => (Math.random() - .5) * s;

function ink(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', {willReadFrequently: true});
  paint(g);
  const d = g.getImageData(0, 0, w, h).data, out = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (d[i + 3] > 128) out.push([x, y, d[i] > 200 && d[i + 1] < 120 ? 2 : 1]);
  }
  return out;
}
function scatter(f, pts, count, place) {
  for (let i = 0; i < count && pts.length; i++) { const [x, y, t] = pts[(Math.random() * pts.length) | 0]; f.add(place(x + jit(.9), y + jit(.9)), t); }
}

// Design: a pen tool drawing a bezier curve, anchors at each end, handles trailing off
function penCurve(N) {
  const f = filler(N);
  const A = [-1.3, -.5], C1 = [-.3, 1.0], C2 = [.3, -1.0], B = [1.3, .5];
  const bez = t => { const u = 1 - t; return [
    u * u * u * A[0] + 3 * u * u * t * C1[0] + 3 * u * t * t * C2[0] + t * t * t * B[0],
    u * u * u * A[1] + 3 * u * u * t * C1[1] + 3 * u * t * t * C2[1] + t * t * t * B[1]
  ]; };
  for (let i = 0; i < N * .42 | 0; i++) { const [x, y] = bez(Math.random()); f.add([x + jit(.015), y + jit(.015), jit(.07)], 1); }
  for (let i = 0; i < N * .14 | 0; i++) {
    const toC1 = i % 2 === 0, p0 = toC1 ? A : B, p1 = toC1 ? C1 : C2, t = Math.random();
    f.add([p0[0] + (p1[0] - p0[0]) * t + jit(.012), p0[1] + (p1[1] - p0[1]) * t + jit(.012), jit(.05)], 0);
  }
  for (let i = 0; i < N * .05 | 0; i++) f.add([A[0] + jit(.1), A[1] + jit(.1), jit(.05)], 2);
  for (let i = 0; i < N * .05 | 0; i++) f.add([B[0] + jit(.1), B[1] + jit(.1), jit(.05)], 2);
  for (let i = 0; i < N * .03 | 0; i++) f.add([C1[0] + jit(.055), C1[1] + jit(.055), jit(.05)], 0);
  for (let i = 0; i < N * .03 | 0; i++) f.add([C2[0] + jit(.055), C2[1] + jit(.055), jit(.05)], 0);
  return f.dust(3.4);
}

// Code: the </> tag, slashes in accent
function codeTag(N) {
  const f = filler(N);
  const W = 280, H = 170;
  const pts = ink(W, H, g => {
    g.font = '900 128px Menlo, Consolas, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; g.fillText('<', 66, 90);
    g.fillStyle = '#f40'; g.fillText('/', 148, 90);
    g.fillStyle = '#fff'; g.fillText('>', 222, 90);
  });
  const s = .0105, place = (x, y) => [(x - W / 2) * s, -(y - H / 2) * s, jit(.06)];
  scatter(f, pts, N * .62 | 0, place);
  return f.dust(3.4);
}

// Build in 3D: a wireframe cube, corners lit
function cubeWire(N) {
  const f = filler(N), s = .8;
  const corners = [];
  for (const xi of [-1, 1]) for (const yi of [-1, 1]) for (const zi of [-1, 1]) corners.push([xi * s, yi * s, zi * s]);
  const edges = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
    const a = corners[i], b = corners[j], diff = a.map((v, k) => Math.abs(v - b[k]));
    if (Math.abs(diff[0] + diff[1] + diff[2] - 2 * s) < 1e-6) edges.push([a, b]);
  }
  const perEdge = Math.max(1, (N * .6 | 0) / edges.length | 0);
  edges.forEach(([a, b]) => { for (let i = 0; i < perEdge; i++) { const t = Math.random();
    f.add([a[0] + (b[0] - a[0]) * t + jit(.012), a[1] + (b[1] - a[1]) * t + jit(.012), a[2] + (b[2] - a[2]) * t + jit(.012)], 1);
  } });
  corners.forEach(c => { for (let i = 0; i < N * .012 | 0; i++) f.add([c[0] + jit(.06), c[1] + jit(.06), c[2] + jit(.06)], 2); });
  return f.dust(3.4);
}

// Animate: a play triangle with motion-trail arcs sweeping off to one side
function playMotion(N) {
  const f = filler(N), cx = -.05, r = .95;
  const T = [[cx - r * .62, r * .72], [cx - r * .62, -r * .72], [cx + r * .82, 0]];
  const side = (p0, p1, count) => { for (let i = 0; i < count; i++) { const t = Math.random();
    f.add([p0[0] + (p1[0] - p0[0]) * t + jit(.014), p0[1] + (p1[1] - p0[1]) * t + jit(.014), jit(.06)], 1);
  } };
  side(T[0], T[1], N * .13 | 0); side(T[1], T[2], N * .13 | 0); side(T[2], T[0], N * .13 | 0);
  for (let ring = 0; ring < 3; ring++) {
    const rr = 1.12 + ring * .26, count = N * .065 | 0;
    for (let i = 0; i < count; i++) {
      const a = Math.PI * .62 + Math.random() * Math.PI * .86;
      f.add([cx - Math.cos(a) * rr, Math.sin(a) * rr, jit(.06)], 2);
    }
  }
  return f.dust(3.4);
}

export function build(N) {
  return [penCurve(N), codeTag(N), cubeWire(N), playMotion(N)];
}
export const labels = ['Design', 'Code', 'Build in 3D', 'Animate'];
