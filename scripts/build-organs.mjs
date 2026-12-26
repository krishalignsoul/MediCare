/**
 * Sculpts the landing page organs and saves them in public/LandingPanel/models.
 * Each organ is a distance field turned into a mesh, so no outside 3D file is used.
 *
 * Run: node scripts/build-organs.mjs [name ...]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const OUT = new URL("../public/LandingPanel/models/", import.meta.url);

/* ---------- Small maths helpers ---------- */

const { abs, max, min, sqrt, sin, cos, exp, PI, hypot } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);
const groove = (d, width) => exp(-(d * d) / (width * width));

function random(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Waves of one length pointing in many directions. Their zero lines wander like brain folds. */
function waves(seed, count, length, stretch = [1, 1, 1]) {
  const rnd = random(seed);
  const list = [];
  for (let i = 0; i < count; i++) {
    const z = rnd() * 2 - 1;
    const a = rnd() * PI * 2;
    const r = sqrt(1 - z * z);
    const k = (2 * PI) / (length * mix(0.86, 1.16, rnd()));
    list.push([r * cos(a) * k * stretch[0], r * sin(a) * k * stretch[1], z * k * stretch[2], rnd() * PI * 2]);
  }
  const gain = sqrt(2 / count);
  return (x, y, z) => {
    let sum = 0;
    for (const w of list) sum += sin(w[0] * x + w[1] * y + w[2] * z + w[3]);
    return sum * gain;
  };
}

/** Same waves, but returns how far the nearest zero line is, so every fold gets an even width. */
function foldLines(seed, count, length, stretch) {
  const rnd = random(seed);
  const list = [];
  for (let i = 0; i < count; i++) {
    const z = rnd() * 2 - 1;
    const a = rnd() * PI * 2;
    const r = sqrt(1 - z * z);
    const k = (2 * PI) / (length * mix(0.86, 1.16, rnd()));
    list.push([r * cos(a) * k * stretch[0], r * sin(a) * k * stretch[1], z * k * stretch[2], rnd() * PI * 2]);
  }
  return (x, y, z) => {
    let sum = 0;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    for (const w of list) {
      const p = w[0] * x + w[1] * y + w[2] * z + w[3];
      const c = cos(p);
      sum += sin(p);
      gx += c * w[0];
      gy += c * w[1];
      gz += c * w[2];
    }
    return abs(sum) / (hypot(gx, gy, gz) + 18);
  };
}

/* ---------- Shapes ---------- */

const ellipsoid = (x, y, z, c, r) => {
  const px = (x - c[0]) / r[0];
  const py = (y - c[1]) / r[1];
  const pz = (z - c[2]) / r[2];
  const k0 = hypot(px, py, pz);
  const k1 = hypot(px / r[0], py / r[1], pz / r[2]);
  return k1 < 1e-6 ? -min(...r) : (k0 * (k0 - 1)) / k1;
};

/** Capsule whose radius changes from one end to the other. */
const limb = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz));
  return hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - mix(ra, rb, t);
};

/** Smooth path through the given points. Each point is [x, y, z, radius]. */
function curve(points, steps = 10) {
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p = [points[max(0, i - 1)], points[i], points[i + 1], points[min(points.length - 1, i + 2)]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push(
        p[0].map((_, n) => {
          const [a, b, c, d] = p.map((q) => q[n]);
          return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
        }),
      );
    }
  }
  out.push([...points.at(-1)]);
  return out;
}

/** Tube along a path, with a box test so far away points stay cheap. */
function tube(path, { open = false, ring = null } = {}) {
  const lo = [1e9, 1e9, 1e9];
  const hi = [-1e9, -1e9, -1e9];
  for (const p of path) for (let n = 0; n < 3; n++) {
    lo[n] = min(lo[n], p[n] - p[3]);
    hi[n] = max(hi[n], p[n] + p[3]);
  }
  const end = path.at(-1);
  const before = path.at(-3) ?? path[0];
  const len = hypot(end[0] - before[0], end[1] - before[1], end[2] - before[2]);
  const dir = [0, 1, 2].map((n) => (end[n] - before[n]) / len);
  const inA = [0, 1, 2].map((n) => end[n] - dir[n] * end[3] * 1.3);
  const inB = [0, 1, 2].map((n) => end[n] + dir[n] * end[3] * 1.2);
  return (x, y, z) => {
    const box = hypot(max(lo[0] - x, 0, x - hi[0]), max(lo[1] - y, 0, y - hi[1]), max(lo[2] - z, 0, z - hi[2]));
    if (box > 0.12) return box;
    let d = 1e9;
    for (let i = 0; i < path.length - 1; i++) {
      const a = path[i];
      const b = path[i + 1];
      d = min(d, limb(x, y, z, a, b, a[3], b[3]));
    }
    if (ring) d += ring(x, y, z);
    if (open) {
      const cut = (x - end[0]) * dir[0] + (y - end[1]) * dir[1] + (z - end[2]) * dir[2];
      d = smax(d, cut, 0.035);
      d = smax(d, -limb(x, y, z, inA, inB, end[3] * 0.3, end[3] * 0.74), 0.03);
    }
    return d;
  };
}

/** Lays a flat drawing [x, y, radius] on the front (or back) of a body. */
function drape(body, points, { from = 1.6, side = 1, sink = 0.25, steps = 9 } = {}) {
  const path = [];
  for (const [x, y, r] of curve(points.map(([px, py, pr]) => [px, py, pr]), steps)) {
    let z = from * side;
    let hit = false;
    for (let i = 0; i < 90; i++) {
      const d = body(x, y, z);
      if (d < 0.002) { hit = true; break; }
      z -= side * d * 0.7;
      if (z * side < -1.5) break;
    }
    if (hit) path.push([x, y, z - side * r * sink, r]);
  }
  return path;
}

const nearest = (tubes) => (x, y, z) => {
  let d = 1e9;
  for (const t of tubes) d = min(d, t(x, y, z));
  return d;
};

/* ---------- Organs. Each returns the distance and a mask for its second material ---------- */

function heart() {
  const bump = waves(4, 26, 0.5);
  const fine = waves(9, 26, 0.16);
  const chambers = (x, y, z) => {
    let d = limb(x, y, z * 1.06, [0.06, 0.12, -0.04], [0.36, -0.72, 0.08], 0.66, 0.3);
    const rv = limb(x, y, z, [-0.24, 0.06, 0.22], [0.2, -0.6, 0.24], 0.48, 0.22);
    d = smin(d, rv, 0.14);
    d = smin(d, ellipsoid(x, y, z, [-0.58, 0.3, 0.02], [0.33, 0.43, 0.4]), 0.09);
    d = smin(d, ellipsoid(x, y, z, [0.2, 0.46, -0.28], [0.46, 0.3, 0.34]), 0.12);
    d = smin(d, limb(x, y, z, [0.5, 0.34, 0.06], [0.34, 0.52, 0.3], 0.15, 0.09), 0.06);
    d = smin(d, limb(x, y, z, [-0.46, 0.5, 0.2], [-0.2, 0.52, 0.36], 0.14, 0.08), 0.06);
    return d + bump(x, y, z) * 0.012 + fine(x, y, z) * 0.0016;
  };
  const vessel = (pts, open = true) => tube(curve(pts), { open });
  const great = [
    vessel([[-0.02, 0.3, 0.06, 0.2], [-0.14, 0.74, 0.1, 0.2], [-0.1, 1.06, 0.03, 0.195], [0.12, 1.22, -0.08, 0.185], [0.36, 1.08, -0.24, 0.17], [0.42, 0.7, -0.4, 0.15], [0.42, 0.3, -0.5, 0.14]], false),
    vessel([[-0.12, 1.14, 0, 0.085], [-0.2, 1.4, 0.0, 0.08], [-0.32, 1.66, 0.02, 0.076]]),
    vessel([[0.08, 1.26, -0.06, 0.066], [0.07, 1.5, -0.06, 0.062], [0.03, 1.74, -0.06, 0.06]]),
    vessel([[0.26, 1.2, -0.15, 0.076], [0.33, 1.42, -0.16, 0.07], [0.44, 1.64, -0.16, 0.068]]),
    vessel([[0.1, 0.22, 0.36, 0.19], [0.17, 0.56, 0.36, 0.185], [0.26, 0.82, 0.2, 0.175], [0.38, 0.92, 0.02, 0.15], [0.66, 0.96, -0.08, 0.12], [0.92, 1.04, -0.12, 0.1]]),
    vessel([[0.6, 0.94, -0.06, 0.1], [0.78, 0.84, -0.1, 0.085], [0.98, 0.76, -0.12, 0.078]]),
    vessel([[0.26, 0.86, 0.06, 0.13], [-0.1, 0.84, -0.18, 0.13], [-0.56, 0.86, -0.22, 0.115], [-0.92, 0.94, -0.2, 0.095]]),
    vessel([[-0.6, 0.86, -0.21, 0.09], [-0.8, 0.74, -0.2, 0.08], [-0.98, 0.66, -0.18, 0.072]]),
    vessel([[-0.54, 0.4, -0.02, 0.17], [-0.52, 0.8, -0.02, 0.15], [-0.5, 1.12, 0, 0.145], [-0.52, 1.42, 0.02, 0.14]]),
    vessel([[-0.54, 0.1, -0.12, 0.16], [-0.54, -0.24, -0.16, 0.14], [-0.56, -0.54, -0.16, 0.135]]),
    vessel([[0.4, 0.44, -0.36, 0.1], [0.74, 0.5, -0.36, 0.08], [0.96, 0.52, -0.34, 0.07]]),
    vessel([[0.4, 0.36, -0.38, 0.1], [0.74, 0.28, -0.4, 0.08], [0.94, 0.24, -0.4, 0.07]]),
  ];
  const trunk = (x, y, z) => {
    let d = 1e9;
    for (const v of great) d = smin(d, v(x, y, z), 0.045);
    return d;
  };
  const body = (x, y, z) => smin(chambers(x, y, z), trunk(x, y, z), 0.055);
  const lay = (pts, o) => tube(drape(chambers, pts, o));
  const coronary = nearest([
    lay([[0.3, 0.3, 0.034], [0.33, 0.1, 0.036], [0.29, -0.12, 0.032], [0.34, -0.36, 0.028], [0.36, -0.62, 0.023], [0.42, -0.86, 0.016], [0.38, -0.98, 0.01]]),
    lay([[0.33, 0.08, 0.026], [0.46, -0.06, 0.024], [0.55, -0.24, 0.019], [0.58, -0.44, 0.013], [0.57, -0.56, 0.008]]),
    lay([[0.3, -0.18, 0.022], [0.42, -0.32, 0.02], [0.49, -0.52, 0.015], [0.51, -0.68, 0.008]]),
    lay([[0.3, -0.1, 0.02], [0.16, -0.2, 0.017], [0.1, -0.34, 0.013], [0.12, -0.46, 0.008]]),
    lay([[0.34, -0.38, 0.018], [0.22, -0.5, 0.015], [0.2, -0.62, 0.011], [0.24, -0.72, 0.007]]),
    lay([[0.32, 0.26, 0.026], [0.46, 0.2, 0.026], [0.6, 0.08, 0.02], [0.66, -0.08, 0.012]]),
    lay([[-0.08, 0.36, 0.03], [-0.24, 0.28, 0.034], [-0.34, 0.08, 0.034], [-0.38, -0.14, 0.03], [-0.32, -0.34, 0.026], [-0.14, -0.54, 0.02], [0.06, -0.72, 0.013], [0.2, -0.8, 0.008]]),
    lay([[-0.34, 0.06, 0.022], [-0.2, -0.02, 0.02], [-0.1, -0.14, 0.015], [-0.06, -0.26, 0.009]]),
    lay([[-0.37, -0.18, 0.02], [-0.22, -0.26, 0.018], [-0.1, -0.4, 0.013], [-0.04, -0.52, 0.008]]),
    lay([[-0.34, 0.12, 0.016], [-0.5, 0.18, 0.015], [-0.64, 0.3, 0.01], [-0.68, 0.42, 0.007]]),
    lay([[0.1, 0.3, 0.026], [0.2, 0.0, 0.026], [0.3, -0.3, 0.022], [0.36, -0.6, 0.015], [0.4, -0.82, 0.009]], { side: -1 }),
    lay([[-0.3, 0.06, 0.026], [0.0, -0.04, 0.026], [0.3, 0.04, 0.022], [0.5, 0.16, 0.014]], { side: -1 }),
  ]);
  return {
    box: [[-1.08, -1.16, -0.82], [1.08, 1.8, 0.82]],
    cell: 0.0172,
    smooth: 1,
    field: (x, y, z) => smin(body(x, y, z), coronary(x, y, z), 0.016),
    mask: (x, y, z) => clamp(1 - (coronary(x, y, z) - 0.002) / 0.022),
  };
}

function lungs() {
  const fine = waves(21, 34, 0.085);
  const soft = waves(5, 24, 0.5);
  const lobe = (x, y, z, s) => {
    const px = x * s;
    let d = limb(px, y, z * 1.18, [0.42, 0.66, -0.04], [0.56, -0.42, -0.02], 0.27, 0.5);
    d = smin(d, ellipsoid(px, y, z, [0.62, -0.4, -0.02], [0.44, 0.72, 0.46]), 0.2);
    d = smax(d, -(hypot(px - 0.6, y + 1.52, z - 0.06) - 0.7), 0.1);
    d = smax(d, -ellipsoid(px, y, z, [s > 0 ? 0.08 : 0.02, -0.34, 0.26], s > 0 ? [0.36, 0.5, 0.44] : [0.22, 0.6, 0.4]), 0.12);
    d = smax(d, 0.11 - px, 0.1);
    d += soft(x, y, z) * 0.01;
    d += groove(y + 0.02 + (px - 0.6) * 0.75 + z * 0.35, 0.022) * 0.034;
    if (s < 0) d += groove(y - 0.16 + (px - 0.6) * 0.1, 0.02) * 0.03 * clamp((z + 0.05) * 6);
    return d + fine(x, y, z) * 0.0032;
  };
  const pair = (x, y, z) => min(lobe(x, y, z, 1), lobe(x, y, z, -1));
  const airway = nearest([
    tube(curve([[0, 0.42, 0, 0.115], [0, 0.8, 0.02, 0.118], [0, 1.2, 0.04, 0.12], [0, 1.52, 0.05, 0.124]]), {
      open: true,
      ring: (x, y) => -0.012 * sin(y * 62) * clamp((y - 0.5) * 6),
    }),
    tube(curve([[0, 0.46, 0, 0.105], [0.14, 0.26, 0.02, 0.09], [0.26, 0.12, 0.04, 0.078], [0.4, 0.02, 0.04, 0.06]])),
    tube(curve([[0, 0.46, 0, 0.105], [-0.12, 0.28, 0.02, 0.094], [-0.24, 0.16, 0.04, 0.084], [-0.38, 0.05, 0.04, 0.064]])),
  ]);
  /* The bronchial tree, drawn on the front of each lung. */
  const rnd = random(77);
  const twigs = [];
  const grow = (x, y, a, len, r, s, depth) => {
    const bend = (rnd() - 0.5) * 0.5;
    const x1 = x + cos(a + bend * 0.5) * len * 0.5;
    const y1 = y + sin(a + bend * 0.5) * len * 0.5;
    const x2 = x1 + cos(a + bend) * len * 0.5;
    const y2 = y1 + sin(a + bend) * len * 0.5;
    const path = drape((px, py, pz) => lobe(px, py, pz, s), [[x * s, y, r], [x1 * s, y1, r * 0.86], [x2 * s, y2, r * 0.7]], { steps: 5, sink: 0.35 });
    if (path.length > 2) twigs.push(tube(path));
    if (depth === 0 || path.length < 6) return;
    const fork = 0.42 + rnd() * 0.22;
    grow(x2, y2, a + bend + fork, len * mix(0.68, 0.84, rnd()), r * 0.7, s, depth - 1);
    grow(x2, y2, a + bend - fork, len * mix(0.68, 0.84, rnd()), r * 0.7, s, depth - 1);
    if (depth > 2) grow(x1, y1, a + bend + (rnd() > 0.5 ? 0.9 : -0.9), len * 0.62, r * 0.55, s, depth - 2);
  };
  for (const s of [1, -1]) {
    grow(0.34, 0.1, 1.35, 0.3, 0.032, s, 4);
    grow(0.36, 0.05, 0.2, 0.26, 0.028, s, 4);
    grow(0.36, 0.0, -1.0, 0.36, 0.034, s, 5);
  }
  const tree = nearest(twigs);
  return {
    box: [[-1.24, -1.12, -0.62], [1.24, 1.58, 0.62]],
    cell: 0.0182,
    smooth: 1,
    field: (x, y, z) => smin(smin(pair(x, y, z), airway(x, y, z), 0.05), tree(x, y, z), 0.014),
    mask: (x, y, z) => clamp(1 - (tree(x, y, z) - 0.002) / 0.02),
  };
}

function eye() {
  const soft = waves(8, 24, 0.7);
  const ball = (x, y, z) => {
    const globe = hypot(x, y, z) - 1;
    const cornea = hypot(x, y, z - 0.42) - 0.685;
    return smin(globe, cornea, 0.05) + soft(x, y, z) * 0.0018 * clamp(1 - z);
  };

  const nerve = tube(curve([[0.04, 0, -0.9, 0.2], [0.08, 0.02, -1.15, 0.17], [0.16, 0.05, -1.5, 0.165], [0.3, 0.08, -1.8, 0.16]]), { open: true });
  /* Fine vessels that branch from the back of the eye towards the iris. */
  const rnd = random(31);
  const veins = [];
  const crawl = (theta, phi, turn, r, steps) => {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const R = 1.0;
      pts.push([R * sin(phi) * cos(theta), R * sin(phi) * sin(theta), R * cos(phi), r * (1 - (i / steps) * 0.7)]);
      if (i > 2 && i < steps - 2 && rnd() > 0.8 && r > 0.008) crawl(theta, phi, turn + (rnd() > 0.5 ? 1 : -1) * 0.7, r * 0.66, steps - i);
      phi -= 0.06;
      theta += (turn * 0.05 + (rnd() - 0.5) * 0.05) / max(0.4, sin(phi));
      if (phi < 0.72) break;
    }
    if (pts.length > 2) veins.push(tube(curve(pts, 3)));
  };
  for (let i = 0; i < 13; i++) crawl((i / 13) * PI * 2 + rnd() * 0.2, 1.9 + rnd() * 0.2, rnd() - 0.5, 0.0115, 15 + Math.floor(rnd() * 5));
  const web = nearest(veins);
  return {
    box: [[-1.12, -1.12, -1.86], [1.12, 1.12, 1.16]],
    cell: 0.021,
    smooth: 1,
    field: (x, y, z) => smin(smin(ball(x, y, z), nerve(x, y, z), 0.09), web(x, y, z), 0.012),
    mask: (x, y, z) => clamp(1 - (web(x, y, z) - 0.002) / 0.012),
  };
}

function brain() {
  const folds = foldLines(12, 60, 0.27, [0.92, 1.05, 1]);
  const small = waves(40, 40, 0.17);
  const warp = waves(3, 14, 0.9);
  const sylvian = curve([[-0.62, -0.24, 0, 0], [-0.3, -0.1, 0, 0], [0.06, 0.02, 0, 0], [0.36, 0.14, 0, 0]], 6);
  const cerebrum = (x, y, z) => {
    let d = ellipsoid(x, y, z, [-0.02, 0.2, 0], [1.08, 0.76, 0.74]);
    d = smin(d, ellipsoid(x, y, z, [-0.62, 0.08, 0], [0.46, 0.5, 0.52]), 0.2);
    d = smin(d, ellipsoid(x, y, z, [0.72, 0.06, 0], [0.4, 0.46, 0.5]), 0.18);
    d = smax(d, -0.3 - y + x * 0.08, 0.16);
    const az = abs(z);
    let temporal = limb(x, y, az, [-0.44, -0.36, 0.36], [0.44, -0.2, 0.42], 0.23, 0.22);
    d = smin(d, temporal, 0.05);
    let s = 1e9;
    for (let i = 0; i < sylvian.length - 1; i++) {
      const a = sylvian[i];
      const b = sylvian[i + 1];
      const t = clamp(((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2));
      s = min(s, hypot(x - mix(a[0], b[0], t), y - mix(a[1], b[1], t)));
    }
    const w = warp(x, y, z) * 0.09;
    const n = folds(x + w, y - w, az + w);
    d += groove(n, 0.034) * 0.05 + small(x, y, az) * 0.003;
    d -= 0.026 * (1 - groove(n, 0.075));
    d += groove(s, 0.045) * 0.1 * clamp(az * 4);
    d += groove(z, 0.045) * 0.16;
    return d;
  };
  const cerebellum = (x, y, z) => {
    const d = smin(ellipsoid(x, y, abs(z), [0.62, -0.5, 0.26], [0.4, 0.27, 0.32]), ellipsoid(x, y, z, [0.62, -0.48, 0], [0.32, 0.24, 0.2]), 0.08);
    const a = (y + 0.5) * 1.0 + (x - 0.62) * 0.35 + (x - 0.62) ** 2 * 0.4;
    return d + 0.013 * cos(a * 66) + 0.004;
  };
  const stem = tube(curve([[0.14, -0.2, 0, 0.2], [0.16, -0.46, 0, 0.225], [0.24, -0.68, 0, 0.17], [0.32, -0.9, 0, 0.135], [0.38, -1.12, 0, 0.12]]), { open: true });
  return {
    box: [[-1.2, -1.46, -0.86], [1.24, 1.06, 0.86]],
    cell: 0.0192,
    smooth: 4,
    field: (x, y, z) => min(smin(cerebrum(x, y, z), stem(x, y, z), 0.06), cerebellum(x, y, z)),
    mask: (x, y, z) => {
      const w = warp(x, y, z) * 0.09;
      return cerebellum(x, y, z) < 0.01 ? 0.35 : groove(folds(x + w, y - w, abs(z) + w), 0.022) * (cerebrum(x, y, z) < 0.02 ? 1 : 0);
    },
  };
}

function tooth() {
  const soft = waves(14, 24, 0.6);
  const root = (pts) => tube(curve(pts, 22));
  const roots = [
    root([[-0.32, 0.0, 0.2, 0.32], [-0.42, -0.5, 0.22, 0.24], [-0.46, -0.95, 0.18, 0.16], [-0.36, -1.32, 0.12, 0.06]]),
    root([[0.32, 0.0, 0.2, 0.32], [0.44, -0.5, 0.22, 0.23], [0.5, -0.92, 0.18, 0.15], [0.44, -1.24, 0.1, 0.06]]),
    root([[0.0, 0.0, -0.24, 0.32], [0.0, -0.5, -0.34, 0.24], [0.02, -0.96, -0.38, 0.15], [0.06, -1.26, -0.34, 0.06]]),
  ];
  return {
    box: [[-0.98, -1.44, -0.9], [0.98, 1.06, 0.9]],
    cell: 0.022,
    field: (x, y, z) => {
      const q = [abs(x) / 0.76, abs(y - 0.36) / 0.52, abs(z) / 0.68];
      let d = ((q[0] ** 3 + q[1] ** 3 + q[2] ** 3) ** (1 / 3) - 1) * 0.55;
      for (const [cx, cz, h] of [[-0.38, 0.32, 0.72], [0.38, 0.32, 0.7], [-0.36, -0.32, 0.68], [0.36, -0.32, 0.7]]) d = smin(d, ellipsoid(x, y, z, [cx, h, cz], [0.3, 0.27, 0.27]), 0.12);
      d = smax(d, -ellipsoid(x, y, z, [0, 1.0, 0], [0.3, 0.26, 0.24]), 0.16);
      d += groove(z + sin(x * 5) * 0.04, 0.03) * 0.035 * clamp((y - 0.5) * 5) + groove(x - sin(z * 6) * 0.03, 0.03) * 0.035 * clamp((y - 0.5) * 5);
      let r = 1e9;
      for (const t of roots) r = smin(r, t(x, y, z), 0.12);
      return smin(d, r, 0.09) + soft(x, y, z) * 0.006;
    },
    mask: (x, y) => clamp((-0.02 - y) * 7),
  };
}

function knee() {
  const soft = waves(6, 24, 0.55);
  const pore = waves(18, 30, 0.12);
  const field = (x, y, z) => {
    let femur = limb(x, y, z, [0.1, 1.55, -0.04], [0.02, 0.6, 0], 0.2, 0.26);
    femur = smin(femur, ellipsoid(x, y, z, [-0.32, 0.32, -0.04], [0.32, 0.34, 0.44]), 0.2);
    femur = smin(femur, ellipsoid(x, y, z, [0.32, 0.32, -0.04], [0.32, 0.33, 0.44]), 0.2);
    femur = smax(femur, -limb(x, y, z, [0, -0.02, -0.5], [0, 0.0, 0.2], 0.17, 0.12), 0.1);
    femur = smax(femur, -limb(x, y, z, [0, 0.2, 0.52], [0, 0.6, 0.44], 0.1, 0.1), 0.14);
    let tibia = limb(x, y, z, [0, -0.46, -0.02], [-0.04, -1.5, -0.04], 0.27, 0.175);
    tibia = smin(tibia, ellipsoid(x, y, z, [-0.3, -0.27, -0.02], [0.36, 0.17, 0.4]), 0.16);
    tibia = smin(tibia, ellipsoid(x, y, z, [0.3, -0.27, -0.02], [0.36, 0.17, 0.4]), 0.16);
    tibia = smin(tibia, limb(x, y, z, [0, -0.62, 0.22], [0, -0.9, 0.12], 0.1, 0.06), 0.16);
    let fibula = limb(x, y, z, [0.52, -0.56, -0.16], [0.42, -1.5, -0.14], 0.12, 0.075);
    fibula = smin(fibula, ellipsoid(x, y, z, [0.54, -0.52, -0.16], [0.15, 0.16, 0.15]), 0.08);
    const patella = ellipsoid(x, y, z, [0, 0.4, 0.62], [0.27, 0.3, 0.13]);
    return min(femur, tibia, fibula, patella) + soft(x, y, z) * 0.01 + pore(x, y, z) * 0.0022;
  };
  const pads = (x, y, z) => min(ellipsoid(x, y, z, [-0.32, -0.055, -0.02], [0.34, 0.062, 0.38]), ellipsoid(x, y, z, [0.32, -0.055, -0.02], [0.34, 0.062, 0.38]));
  return {
    box: [[-0.84, -1.74, -0.66], [0.84, 1.8, 0.86]],
    cell: 0.022,
    smooth: 4,
    field: (x, y, z) => min(field(x, y, z), pads(x, y, z)),
    mask: (x, y, z) => (pads(x, y, z) < 0.006 ? 1 : 0),
  };
}

/* ---------- Distance field to mesh (surface nets) ---------- */

/** Rounds sharp edges by moving every point towards the middle of its neighbours. */
function relax(values, faces, rounds, amount) {
  const size = values[0].length;
  for (let round = 0; round < rounds; round++) {
    const sum = values.map(() => new Float64Array(size + 1));
    for (let f = 0; f < faces.length; f += 3) for (let e = 0; e < 3; e++) {
      const a = faces[f + e];
      const b = faces[f + ((e + 1) % 3)];
      for (let c = 0; c < size; c++) {
        sum[a][c] += values[b][c];
        sum[b][c] += values[a][c];
      }
      sum[a][size]++;
      sum[b][size]++;
    }
    values = values.map((v, i) => v.map((x, c) => mix(x, sum[i][c] / max(1, sum[i][size]), amount)));
  }
  return values;
}

function faceNormals(points, faces) {
  const out = points.map(() => [0, 0, 0]);
  for (let f = 0; f < faces.length; f += 3) {
    const [a, b, c] = [points[faces[f]], points[faces[f + 1]], points[faces[f + 2]]];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (let e = 0; e < 3; e++) for (let k = 0; k < 3; k++) out[faces[f + e]][k] += n[k];
  }
  return out.map((n) => {
    const l = hypot(...n) || 1;
    return n.map((x) => x / l);
  });
}

function mesh({ box, cell, field, mask, smooth = 0 }) {
  const n = [0, 1, 2].map((a) => Math.ceil((box[1][a] - box[0][a]) / cell) + 1);
  const at = (i, j, k) => i + n[0] * (j + n[1] * k);
  const grid = new Float32Array(n[0] * n[1] * n[2]).fill(1);
  const pos = (a, i) => box[0][a] + i * cell;

  /* Look at a coarse grid first, then only fill in the cells near the surface. */
  const step = 4;
  for (let k = 0; k < n[2]; k += step) for (let j = 0; j < n[1]; j += step) for (let i = 0; i < n[0]; i += step) {
    const half = step / 2;
    const d = field(pos(0, i + half), pos(1, j + half), pos(2, k + half));
    const near = abs(d) < cell * step * 1.7;
    for (let c = k; c < min(n[2], k + step); c++) for (let b = j; b < min(n[1], j + step); b++) for (let a = i; a < min(n[0], i + step); a++) {
      grid[at(a, b, c)] = near ? field(pos(0, a), pos(1, b), pos(2, c)) : d;
    }
  }

  const e = cell * 0.4;
  const slope = (p, h = e) => {
    const g = [
      field(p[0] + h, p[1], p[2]) - field(p[0] - h, p[1], p[2]),
      field(p[0], p[1] + h, p[2]) - field(p[0], p[1] - h, p[2]),
      field(p[0], p[1], p[2] + h) - field(p[0], p[1], p[2] - h),
    ];
    const l = hypot(...g) || 1;
    return [g[0] / l, g[1] / l, g[2] / l, l / (2 * h)];
  };

  const ids = new Int32Array(grid.length).fill(-1);
  const points = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let inside = 0;
    const v = [];
    for (let c = 0; c < 8; c++) {
      const g = grid[at(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
      v.push(g);
      if (g < 0) inside++;
    }
    if (inside === 0 || inside === 8) continue;
    const p = [0, 0, 0];
    let hits = 0;
    for (const axis of [1, 2, 4]) for (let c = 0; c < 8; c++) {
      if (c & axis || v[c] < 0 === v[c | axis] < 0) continue;
      const t = v[c] / (v[c] - v[c | axis]);
      p[0] += (c & 1) + (axis === 1 ? t : 0);
      p[1] += ((c >> 1) & 1) + (axis === 2 ? t : 0);
      p[2] += (c >> 2) + (axis === 4 ? t : 0);
      hits++;
    }
    const q = [pos(0, i + p[0] / hits), pos(1, j + p[1] / hits), pos(2, k + p[2] / hits)];
    const g = slope(q);
    const d = clamp(field(...q) / max(g[3], 0.5), -cell * 0.5, cell * 0.5);
    ids[at(i, j, k)] = points.length;
    points.push([q[0] - g[0] * d, q[1] - g[1] * d, q[2] - g[2] * d]);
  }

  const faces = [];
  const quad = (a, b, c, d, flip) => {
    if (min(a, b, c, d) < 0) return;
    if (flip) faces.push(a, c, b, a, d, c);
    else faces.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const s = grid[at(i, j, k)] < 0;
    if (s !== grid[at(i + 1, j, k)] < 0) quad(ids[at(i, j - 1, k - 1)], ids[at(i, j, k - 1)], ids[at(i, j, k)], ids[at(i, j - 1, k)], !s);
    if (s !== grid[at(i, j + 1, k)] < 0) quad(ids[at(i - 1, j, k - 1)], ids[at(i - 1, j, k)], ids[at(i, j, k)], ids[at(i, j, k - 1)], !s);
    if (s !== grid[at(i, j, k + 1)] < 0) quad(ids[at(i - 1, j - 1, k)], ids[at(i, j - 1, k)], ids[at(i, j, k)], ids[at(i - 1, j, k)], !s);
  }

  const normals = points.map((p) => slope(p, cell * 0.55));
  /* Soft shade in folds and under vessels. */
  const shade = points.map((p, i) => {
    let dark = 0;
    let weight = 1;
    for (const h of [0.025, 0.06, 0.12, 0.22]) {
      const m = normals[i];
      dark += weight * max(0, h - field(p[0] + m[0] * h, p[1] + m[1] * h, p[2] + m[2] * h)) / h;
      weight *= 0.75;
    }
    return clamp(1 - dark * 0.42);
  });
  const masks = points.map((p) => clamp(mask(...p)));
  if (!smooth) return { points, normals, shade, masks, faces };
  const soft = relax(points, faces, smooth, 0.5);
  return {
    points: soft,
    normals: faceNormals(soft, faces),
    shade: relax(shade.map((v) => [v]), faces, smooth, 0.5).flat(),
    masks: relax(masks.map((v) => [v]), faces, 1, 0.5).flat(),
    faces,
  };
}

/* ---------- Save ---------- */

/** Stores each column as the change from the row before it, which packs far smaller. */
function deltas(values, Type) {
  const out = new Type(values.length);
  for (let i = 0, last = 0; i < values.length; i++) {
    out[i] = values[i] - last;
    last = values[i];
  }
  return Buffer.from(out.buffer);
}

function save(name, m) {
  const count = m.points.length;
  const reach = max(...m.points.map((p) => max(abs(p[0]), abs(p[1]), abs(p[2]))));
  const parts = [Buffer.from(new Float32Array([count, m.faces.length, reach]).buffer)];
  for (let a = 0; a < 3; a++) parts.push(deltas(m.points.map((p) => Math.round((p[a] / reach) * 32767)), Int16Array));
  parts.push(Buffer.alloc((4 - ((count * 6) % 4)) % 4));
  parts.push(deltas(m.faces, Int32Array));
  for (let a = 0; a < 3; a++) parts.push(Buffer.from(Int8Array.from(m.normals, (v) => Math.round(v[a] * 127)).buffer));
  parts.push(Buffer.from(Uint8Array.from(m.shade, (v) => v * 255).buffer), Buffer.from(Uint8Array.from(m.masks, (v) => v * 255).buffer));
  const file = gzipSync(Buffer.concat(parts), { level: 9 });
  writeFileSync(new URL(`${name}.bin`, OUT), file);
  console.log(`${name}: ${count} points, ${m.faces.length / 3} faces, ${Math.round(file.length / 1024)} KB`);
}

mkdirSync(OUT, { recursive: true });
const organs = { heart, lungs, eye, brain, tooth, knee };
for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(organs)) save(name, mesh(organs[name]()));
