// The ground: a baked height field sculpted from layout.js, one cel material that paints it, and chunked meshes with two levels of detail.
// Everything that needs the land (grass, collision, scatter, map) reads the same baked fields, so nothing floats or sinks.
import * as THREE from 'three';
import { clamp, lerp, smooth, makeRng } from '../core/math.js';
import { toon, toonGlobals } from '../gfx/toon.js';
import { GRID, PADS, LAKE, RIVERS, COAST, CLIFFS, PATHS, PLAZAS, LEDGES, PLAY, EDGES, HARE, RIMEFELL, QUARRY, TALL, WOODS, WORN, DENS, BRIDGES } from './layout.js';

const { x0: X0, z0: Z0, w: W, h: H } = GRID, N = W * H;
const N1 = fastNoise(41), N2 = fastNoise(97);
const STEEP = Math.tan(48 * Math.PI / 180);
const hyp = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);        // several times faster than Math.hypot, and this file lives on it

/** Gradient noise with tabled gradients: millions of samples go into the bake, so no trigonometry per corner. */
export function fastNoise(seed) {
  const r = makeRng(seed), p = new Uint8Array(512), q = Uint8Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = q[i]; q[i] = q[j]; q[j] = t; } for (let i = 0; i < 512; i++) p[i] = q[i & 255];
  const GX = Float64Array.from({ length: 16 }, (_, i) => Math.cos(i / 8 * Math.PI)), GY = Float64Array.from({ length: 16 }, (_, i) => Math.sin(i / 8 * Math.PI));
  const n2 = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), i = X & 255, j = Y & 255; x -= X; y -= Y; const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), a = p[i] + j, b = p[i + 1] + j, h0 = p[a] & 15, h1 = p[b] & 15, h2 = p[a + 1] & 15, h3 = p[b + 1] & 15;
    const k0 = GX[h0] * x + GY[h0] * y, k1 = GX[h1] * (x - 1) + GY[h1] * y, k2 = GX[h2] * x + GY[h2] * (y - 1), k3 = GX[h3] * (x - 1) + GY[h3] * (y - 1), m0 = k0 + (k1 - k0) * u, m1 = k2 + (k3 - k2) * u; return 1.5 * (m0 + (m1 - m0) * v); };
  const fbm = (x, y, o = 3) => { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); n += a; x *= 2; y *= 2; a *= 0.5; } return s / n; }; return { n2, fbm };
}
// ───────── shapes ─────────
/** Catmull-Rom through [[x,z,(y)]…] every `step` metres → [[x,z,y|NaN]…] */
export function spline(pts, closed = false, step = 1.5) {
  const n = pts.length, out = [], at = (i) => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = Math.max(1, Math.ceil(hyp(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t, f = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3); out.push([f(0), f(1), j === 0 && b[2] != null ? b[2] : NaN]); }
  }
  const l = at(closed ? 0 : n - 1); out.push([l[0], l[1], l[2] ?? NaN]); return out;
}
const segDist = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)); return hyp(x - ax - dx * t, z - az - dz * t); };
function polySD(pts, x, z) { let d = 1e9, inside = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, zi] = pts[i], [xj, zj] = pts[j]; d = Math.min(d, segDist(x, z, xi, zi, xj, zj)); if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside; } return inside ? -d : d; }
/** Signed distance to open country: negative where you may walk. */
function playSD(x, z) {
  let d = 1e9;
  for (const s of PLAY) { let k;
    if (s.t === 'c') k = hyp(x - s.x, z - s.z) - s.r;
    else if (s.t === 'cap') { const [ax, az, ra] = s.a, [bx, bz, rb] = s.b, dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); k = hyp(x - ax - dx * t, z - az - dz * t) - lerp(ra, rb, t); }
    else if (s.t === 'box') { const qx = Math.max(s.x0 - x, x - s.x1), qz = Math.max(s.z0 - z, z - s.z1); k = qx > 0 && qz > 0 ? hyp(qx, qz) : Math.max(qx, qz); }
    else k = polySD(s.pts, x, z);
    const m = 7, h = clamp(0.5 + 0.5 * (d - k) / m); d = d > 900 ? k : lerp(d, k, h) - m * h * (1 - h); }
  return d;
}
const COAST_PTS = spline(COAST, false, 11);
/** Signed distance to the shore: positive on land. */
export function coastSD(x, z) { let d = 1e9, e = 0; for (let i = 1; i < COAST_PTS.length; i++) { const a = COAST_PTS[i - 1], b = COAST_PTS[i]; d = Math.min(d, segDist(x, z, a[0], a[1], b[0], b[1])); if ((a[1] <= z) !== (b[1] <= z)) e = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) - x; } return e === 0 && (z < -470 || z > 470) ? 264 - x : e > 0 ? d : -d; }
export function lakeSD(x, z) {
  const dx = x - LAKE.x, dz = z - LAKE.z, a = Math.atan2(dz, dx), wob = 0.075 * Math.sin(a * 3 + 0.8) + 0.05 * Math.sin(a * 5 - 1.1) + 0.03 * Math.sin(a * 9 + 2.1), q = hyp(dx / LAKE.rx, dz / LAKE.rz);
  const g = hyp(dx / (LAKE.rx * LAKE.rx), dz / (LAKE.rz * LAKE.rz)) / Math.max(q, 0.05); let d = (q - 1 - wob) / Math.max(g, 1 / 80);
  const i = LAKE.island, di = i.r - hyp(x - i.x, z - i.z) + 1.6 * Math.sin(a * 11); const { a: A, b: B } = LAKE.spit, sx = B[0] - A[0], sz = B[1] - A[1], st = clamp(((x - A[0]) * sx + (z - A[1]) * sz) / (sx * sx + sz * sz)), ds = lerp(A[2], B[2], st) - hyp(x - A[0] - sx * st, z - A[1] - sz * st); return Math.max(d, di, ds);
}
const table = (t, v) => { if (v <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (v <= t[i][0]) { const k = (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return lerp(t[i - 1][1], t[i][1], k * k * (3 - 2 * k)); } return t[t.length - 1][1]; };
const linear = (t, v) => { if (v <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (v <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
const smax = (a, b, k) => { const h = clamp(0.5 + 0.5 * (a - b) / k); return lerp(b, a, h) + k * h * (1 - h); }, smin = (a, b, k) => -smax(-a, -b, k);

/** North-south lie of the land through x = 0. */
const PROFILE = [[-480, 20], [-412, 10], [-385, 1.7], [-150, 1.7], [-128, 3.2], [-95, 4.6], [-55, 4.4], [-10, 3.4], [40, 3.8], [62, 4.6], [85, 6.6], [110, 10], [132, 13.6], [150, 15.6], [168, 14.6], [190, 12.4], [214, 8.6], [232, 6.6], [252, 4.4], [272, 2.3], [300, 1.7], [385, 1.8], [412, 6], [480, 14]];
const profile = (() => { let z0 = NaN, y = 0; return (z) => (z === z0 ? y : (y = table(PROFILE, (z0 = z)))); })();
const fbm01 = (x, z, o = 3) => clamp(N1.fbm(x, z, o) * 0.72 + 0.5);

const padClear = (x, z) => { let k = 1; for (const p of PADS) { const dx = x - p.x, dz = z - p.z, R = p.r + 12; if (dx * dx + dz * dz < R * R) k = Math.min(k, smooth(-2, 12, hyp(dx, dz) - p.r)); } return k; };
/** Broad noises used by land(); the bake swaps in lattice copies. */
const BROAD = { roll: (x, z) => N1.fbm(x / 118, z / 118, 3), bump: (x, z) => N2.n2(x / 34, z / 34), hill: (x, z) => fbm01(x / 165, z / 165), far: (x, z) => fbm01(x / 330 + 7, z / 330 + 3) };
/** Land before paths and streams are cut: valid anywhere, also for the far hills. ms = distance to open country, sc = distance to the shore. */
function land(x, z, ms, sc, B = BROAD) {
  const wold = smooth(-134, -108, z) * (1 - smooth(120, 152, z)), out = smooth(-6, 30, ms); let h = profile(z);
  h = lerp(h, 6.2, smooth(70, 180, Math.abs(x)) * smooth(80, 120, z) * (1 - smooth(180, 240, z)) * 0.72);
  h += wold * (smooth(-80, -270, x) * 5.6 - smooth(110, 230, x) * 0.8) + (wold * 0.9 + 0.1 + out * 0.6) * (B.roll(x, z) * 4.0) + (wold * 0.65 + 0.12 + out * 0.5) * B.bump(x, z) * 0.75;
  // Rimefell: a broad shelf, then a steep crown
  { const R = RIMEFELL, dx = (x - R.x) / R.rx, dz = (z - R.z) / R.rz; if (dx * dx + dz * dz < 5) { const l = hyp(dx, dz), a = N2.n2(x / 31, z / 31) * 0.17, b = N1.n2(x / 21, z / 21) * 0.15, c = N2.n2(x / 9, z / 9) * 0.045, lump = N1.n2(x / 27, z / 27);
    h = Math.max(h, lerp(h, R.shelf - 1 + lump * 2.2, 1 - smooth(1.16, 1.52, l + a * 0.8 + c))); h = Math.max(h, lerp(h, R.shelf + 9.5 + lump * 1.6, 1 - smooth(1.03, 1.17, l + b + c))); const drift = 1 - Math.abs(N2.n2(x / 19 + z / 46, z / 13 - x / 60)) * 2.4; // wind-laid ridges with a long back and a short lee
    h = Math.max(h, lerp(h, R.y + N1.fbm(x / 34, z / 34, 2) * 2.2 + Math.max(0, drift) ** 1.6 * 0.95 * (1 - smooth(0.62, 0.8, l)), 1 - smooth(0.80, 0.93, l + a * 0.7 + c)));
    const p = R.peak, k = hyp(x - p.x, z - p.z) / p.r; h += p.y * Math.exp(-k * k * 1.6) * (1 - smooth(0.75, 0.95, l + a * 0.7)); } }
  // Quarry hill and the Long Hare's hill
  { const qx = (x - 226) / 47, qz = (z + 114) / 36, q = qx * qx + qz * qz; if (q < 6) h = smax(h, 23.5 * Math.exp(-q * q * 0.55), 3); }
  if (z < -100 && z > -262 && x > 40 && x < 300) { const k = 1 - smooth(82, 100, x), top = linear(HARE.crest, x + k * (N2.n2(z / 11, 3) * 5.5 + N2.n2(z / 4.5, 9) * 1.6 - 1)), f = HARE.foot.y + HARE.grade * (HARE.foot.z - z), back = top - 1.9 * Math.max(0, -201 - z); h = smax(h, smin(smin(top, f, 5), back, 4), 2.5); }
  { const Q = QUARRY, dx = x - Q.x, dz = z - Q.z; if (Math.abs(dx) < 80 && Math.abs(dz) < 70) { // stepped benches cut into the hill, open to the west
    // cut square, like real quarry faces: every riser runs along a grid axis with right-angled jogs
    const ex = Math.abs(dx) - Q.rx + 2.6 * Math.round(N2.n2(Math.round(z / 9) * 0.7, dx > 0 ? 3 : 8) * 1.6), ez = Math.abs(dz) - Q.rz + 2.6 * Math.round(N2.n2(Math.round(x / 11) * 0.7, dz > 0 ? 13 : 18) * 1.6), e = Math.max(ex, ez), o = smooth(0.35, 0.9, Math.cos(Math.atan2(dx, dz) - Q.open)), k = Math.max(0, e) / Q.tread, st = Math.floor(k) + smooth(0.62, 1, k % 1);
    const bowl = e < 0 ? Q.y : Q.y + Q.step * st; h = lerp(h, lerp(Math.min(h, bowl), lerp(Q.y, h, smooth(0, 16, (hyp(dx / Q.rx, dz / Q.rz) - 1) * 24)), o), Math.max(o, smooth(-40, -28, dx))); } }
  // the edge of open country: a scarp or bank, then rolling downs, then the far hills
  if (ms > -1) { let rise = 7.5, hills = 30, w = 1; for (const e of EDGES) { const k = 1 - smooth(e.r, e.r + 45, hyp(x - e.x, z - e.z)); if (k > 0) { rise = lerp(rise, e.rise, k); hills = lerp(hills, e.hills, k); } }
    w = smooth(6, 60, sc) * 0.85 + 0.15; rise *= 0.75 + 0.5 * fbm01(x / 40, z / 40, 2); h += rise * smooth(0.2, 5.4, ms + N2.n2(x / 7, z / 7) * 0.9) * w; h += w * smooth(8, 150, ms) * hills * (0.45 + B.hill(x, z)); if (ms > 140) h += w * smooth(140, 620, ms) * 62 * B.far(x, z) ** 1.3; }
  for (const p of PADS) { const dx = x - p.x, dz = z - p.z, R = p.r + p.fall; if (dx * dx + dz * dz < R * R) h = lerp(p.y, h, smooth(0, p.fall, hyp(dx, dz) - p.r)); }
  // the shore
  if (sc < 46) { const c = linear(CLIFFS, z), k = padClear(x, z); h = Math.max(0.7, h); if (sc > 0) h += c * k * smooth(0, 16, sc) * 6.5 * Math.exp(-sc / 40);
    const quay = smooth(77, 81, z) * (1 - smooth(103, 109, z)), deep = -Math.min(7, 0.2 + Math.max(0, -sc) * 0.27), cliff = sc > 0 ? lerp(-0.7, h, smooth(-0.4, 3.4, sc + N2.n2(x / 6, z / 6) * 1.1)) : deep, beach = sc > 0 ? lerp(Math.min(h, 0.13 * sc), h, smooth(5, 26, sc)) : Math.max(-7, sc * lerp(0.13, 0.24, smooth(0, 4, -sc)));
    const open = lerp(beach, cliff, smooth(0.1, 0.7, c)); h = quay > 0 ? lerp(open, lerp(-2.4 + Math.max(-20, sc) * 0.12, h, smooth(-0.6, 0.6, sc)), quay) : open; } else h = Math.max(0.7, h);
  return h;
}

// ───────── fields ─────────
/** Exact Euclidean distance (in cells) to the nearest marked cell. */
function edt(mark) {
  const INF = 1e8, f = new Float32Array(N), m = Math.max(W, H), v = new Int32Array(m), z = new Float32Array(m + 1), g = new Float32Array(m); for (let i = 0; i < N; i++) f[i] = mark[i] ? 0 : INF;
  const pass = (o, s, n) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 0; q < n; q++) g[q] = f[o + q * s];
    for (let q = 1; q < n; q++) { let r = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); while (r <= z[k]) { k--; r = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k]); } v[++k] = q; z[k] = r; z[k + 1] = INF; }
    k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const d = q - v[k]; f[o + q * s] = d * d + g[v[k]]; } };
  for (let i = 0; i < W; i++) pass(i, W, H); for (let j = 0; j < H; j++) pass(j * W, 1, W); for (let i = 0; i < N; i++) f[i] = Math.sqrt(f[i]); return f;
}
function signed(mark) { const a = edt(mark), inv = new Uint8Array(N); for (let i = 0; i < N; i++) inv[i] = mark[i] ? 0 : 1; const b = edt(inv); for (let i = 0; i < N; i++) a[i] = a[i] > 0 ? a[i] - 0.5 : 0.5 - b[i]; return blur(a, 1); }
function blur(src, r) { const t = new Float32Array(N), out = new Float32Array(N), k = 1 / (2 * r + 1);
  for (let j = 0; j < H; j++) { let s = 0; const o = j * W; for (let i = -r; i <= r; i++) s += src[o + clamp(i, 0, W - 1)]; for (let i = 0; i < W; i++) { t[o + i] = s * k; s += src[o + Math.min(W - 1, i + r + 1)] - src[o + Math.max(0, i - r)]; } }
  for (let i = 0; i < W; i++) { let s = 0; for (let j = -r; j <= r; j++) s += t[clamp(j, 0, H - 1) * W + i]; for (let j = 0; j < H; j++) { out[j * W + i] = s * k; s += t[Math.min(H - 1, j + r + 1) * W + i] - t[Math.max(0, j - r) * W + i]; } } return out; }
/** Coarse lattice of an expensive smooth function, read back bilinearly. */
function lattice(fn, s = 4) { const w = Math.ceil((W - 1) / s) + 1, h = Math.ceil((H - 1) / s) + 1, a = new Float32Array(w * h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a[j * w + i] = fn(X0 + i * s, Z0 + j * s);
  return (gi, gj) => { const x = Math.min(gi / s, w - 1.001), z = Math.min(gj / s, h - 1.001), i = x | 0, j = z | 0, u = x - i, v = z - j, o = j * w + i; return (a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + w] * (1 - u) + a[o + w + 1] * u) * v; }; }
/** Visit cells near a polyline: cb(index, distance, along 0..1 in segment, segment). */
function along(pts, R, cb) { for (let s = 1; s < pts.length; s++) { const [ax, az] = pts[s - 1], [bx, bz] = pts[s], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-6;
  const i0 = Math.max(0, Math.floor(Math.min(ax, bx) - R - X0)), i1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + R - X0)), j0 = Math.max(0, Math.floor(Math.min(az, bz) - R - Z0)), j1 = Math.min(H - 1, Math.ceil(Math.max(az, bz) + R - Z0));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + i - ax, z = Z0 + j - az, t = clamp((x * dx + z * dz) / L), d = hyp(x - dx * t, z - dz * t); if (d <= R) cb(j * W + i, d, t, s, X0 + i, Z0 + j); } } }

export const BIOMES = ['meadow', 'lakeshore', 'wood', 'ruins', 'snow', 'quarry', 'coast', 'lane', 'village', 'city', 'water'];
const tick = () => new Promise((r) => setTimeout(r, 0));

export class Terrain {
  constructor() { this.group = new THREE.Group(); this.group.name = 'terrain'; this.uniforms = null; this.ledges = []; this.decks = []; }
  async build(progress = () => {}) {
    this.bakeLand(); this.easeCliffs(); progress(0.18); await tick(); this.bakeWays(); progress(0.3); await tick(); this.bakeMasks(); this.bakeWear(); progress(0.42); await tick(); this.bakeCollision(); progress(0.55); await tick();
    this.bakeTextures(); progress(0.68); await tick(); this.buildMeshes(); progress(0.9); await tick(); this.buildBackdrop(); progress(1);
  }
  // ───────── sculpting ─────────
  bakeLand() {
    const h = this.h = new Float32Array(N); const ms = lattice((x, z) => playSD(x, z)), sc = lattice((x, z) => coastSD(x, z), 3); this.ms = new Float32Array(N); this.sc = new Float32Array(N);
    const L = Object.fromEntries(Object.entries(BROAD).map(([k, f]) => { const g = lattice(f, 5); return [k, (x, z) => g(x - X0, z - Z0)]; }));
    const wob = (x, z) => (z > 160 || z < -124 ? 0 : N2.n2(x / 17, z / 17) * 1.6);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = j * W + i; this.ms[o] = ms(i, j) + wob(X0 + i, Z0 + j); this.sc[o] = sc(i, j); }
    const B = 5; for (let bj = 0; bj < H - 1; bj += B) for (let bi = 0; bi < W - 1; bi += B) { // the hills beyond are smooth: sample their corners only
      const at = (i, j) => { const o = j * W + i; return land(X0 + i, Z0 + j, this.ms[o], this.sc[o], L); }, o0 = bj * W + bi, far = this.ms[o0] > 24 && this.sc[o0] > 60, ie = Math.min(B, W - 1 - bi), je = Math.min(B, H - 1 - bj);
      if (!far || ie < B || je < B) { for (let j = 0; j <= je; j++) for (let i = 0; i <= ie; i++) if (i < ie || j < je || bi + ie === W - 1 || bj + je === H - 1) h[(bj + j) * W + bi + i] = at(bi + i, bj + j); continue; }
      const a = at(bi, bj), b = at(bi + B, bj), c = at(bi, bj + B), d = at(bi + B, bj + B); for (let j = 0; j <= B; j++) for (let i = 0; i <= B; i++) { const u = i / B, v = j / B; h[(bj + j) * W + bi + i] = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; } }
  }
  /** Ease the foot and lip of natural cliffs so a diagonal face never turns into saw teeth; cut stone keeps its edge. */
  easeCliffs() {
    const { h } = this; for (let pass = 0; pass < 2; pass++) { const soft = blur(h, 1); for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i, x = X0 + i, z = Z0 + j, d = Math.abs(h[o] - soft[o]); if (d < 0.12 || (Math.abs(x - QUARRY.x) < 62 && Math.abs(z - QUARRY.z) < 52) || (x > 244 && z > 74 && z < 112)) continue; h[o] = lerp(h[o], soft[o], smooth(0.12, 0.45, d)); } }
  }
  bakeWays() {
    const { h } = this; const path = this.sdPath = new Float32Array(N).fill(99), cob = this.sdCob = new Float32Array(N).fill(99), near = new Float32Array(N).fill(99), lvl = new Float32Array(N), sum = new Float32Array(N);
    const laid = []; this.paths = PATHS.map((p) => { const pts = spline(p.pts, p.closed); if (!p.closed) for (const e of [pts[0], pts[pts.length - 1]]) { if (Number.isFinite(e[2])) continue; let best = 6; for (const o of laid) for (const q of o) { const d = hyp(q[0] - e[0], q[1] - e[1]); if (d < best) { best = d; e[2] = q[2]; } } }      // a branch starts level with the road it leaves
      // heights: the lie of the land, smoothed, then pulled through the pinned points
      let ys = pts.map((q) => this.sample(h, q[0], q[1])); for (let k = 0; k < 3; k++) ys = ys.map((_, i) => { let s = 0, n = 0; for (let j = -4; j <= 4; j++) { const v = ys[clamp(i + j, 0, ys.length - 1)]; s += v; n++; } return s / n; });
      const pins = pts.map((q, i) => (Number.isFinite(q[2]) ? [i, q[2] - ys[i]] : null)).filter(Boolean); if (pins.length) ys = ys.map((y, i) => { let a = null, b = null; for (const q of pins) { if (q[0] <= i) a = q; if (q[0] >= i && !b) b = q; } if (a && b) { const t = a === b ? 0 : (i - a[0]) / (b[0] - a[0]); return y + lerp(a[1], b[1], t); } const e = a ?? b, f = Math.max(0, 1 - Math.abs(i - e[0]) / 16); return y + e[1] * f; });
      pts.forEach((q, i) => { q[2] = ys[i]; }); laid.push(pts); return { ...p, pts }; });
    for (const p of this.paths) { const field = p.kind === 'cobble' ? cob : path, sh = p.id === 'rime_climb' ? 2.6 : 5.5, w = p.w;
      along(p.pts, w + sh + 4, (o, d, t, s, x, z) => { const e = d - w + (p.kind === 'cobble' ? 0 : N2.n2(x / 6.5, z / 6.5) * 0.45); if (e < field[o]) field[o] = e; if (d - w < near[o]) near[o] = d - w; const k = 1 / (0.6 + d * d) ** 2; sum[o] += k; lvl[o] += k * lerp(p.pts[s - 1][2], p.pts[s][2], t); }); }      // every stretch near by has a say in the height: no step where two roads meet or one bends back
    for (let o = 0; o < N; o++) if (sum[o]) lvl[o] /= sum[o];
    for (const c of PLAZAS) for (let j = Math.max(0, c.z - c.r - 6 - Z0 | 0); j <= c.z + c.r + 6 - Z0; j++) for (let i = Math.max(0, c.x - c.r - 6 - X0 | 0); i <= c.x + c.r + 6 - X0; i++) { const o = j * W + i; cob[o] = Math.min(cob[o], hyp(X0 + i - c.x, Z0 + j - c.z) - c.r); }
    for (let o = 0; o < N; o++) if (near[o] < 5.5) h[o] = lerp(lvl[o], h[o], smooth(0.2, 5.5, near[o]));
    for (const d of DENS) { const y = this.sample(h, d.x, d.z); d.y = y; along([[d.x, d.z], [d.x + 0.01, d.z]], 15, (o, r) => { h[o] = lerp(y, h[o], smooth(8.5, 15, r)); }); }
    for (const l of LEDGES) { const pts = spline(l.pts, false, 1); const best = new Map();
      along(pts, 15, (o, d, t, s, x, z) => { const b = best.get(o); if (b && b[0] <= d) return; const a = pts[s - 1], c = pts[s], side = (c[0] - a[0]) * (z - a[1]) - (c[1] - a[1]) * (x - a[0]); best.set(o, [d, side > 0 ? 1 : -1, (s - 1 + t) / (pts.length - 1)]); });
      for (const [o, [d, side, k]] of best) { const e = smooth(0, 0.07, k) * smooth(0, 0.07, 1 - k), f = smooth(0.4, 3.6, path[o]) * e; h[o] += side * l.h * 0.5 * f * Math.min(1, d / 0.55) * (1 - smooth(1.5, 15, d)); } this.ledges.push({ ...l, pts }); }
    // water last, so every channel really holds water
    this.sdWater = new Float32Array(N).fill(99); this.sdRiver = new Float32Array(N).fill(99); this.sdWall = new Float32Array(N).fill(99); this.rivers = RIVERS.map((r) => ({ ...r, pts: spline(r.pts, false, 2) }));
    for (const r of this.rivers) { const d0 = new Map(); along(r.pts, r.w + 15, (o, d) => { const v = d - r.w; if (!(d0.get(o) <= v)) d0.set(o, v); });
      for (const [o, v] of d0) { const x = X0 + o % W, z = Z0 + (o / W | 0), e = r.wall ? v : v + N2.n2(x / 8, z / 8) * 0.7; if (e < this.sdRiver[o]) this.sdRiver[o] = e; if (r.wall && e < this.sdWall[o]) this.sdWall[o] = e; const inTown = hyp(x, z - 330) < 70;
        if (r.wall) h[o] = v < 0.5 ? lerp(-r.deep, h[o], smooth(-0.5, 0.5, v)) : this.ms[o] > 0 ? Math.min(h[o], 1.7 + Math.max(0, v - 3) * 0.75) : h[o];
        else if (e < 0) h[o] = Math.min(h[o], Math.max(-0.12, e * 0.26) - (r.deep - 0.1) * smooth(-0.3, -r.w * 0.75, e)); else h[o] = Math.min(h[o], lerp(e * (inTown ? 0.5 : 0.26), h[o], smooth(inTown ? 0.6 : 2.5, inTown ? 3.4 : this.ms[o] > 3 ? 15 : 14, e))); } }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i, z = Z0 + j; if (x < 18 || x > 204 || z < -62 || z > 82) continue; const o = j * W + i, d = lakeSD(x, z) + N2.n2(x / 9, z / 9) * 0.8; this.sdWater[o] = d; if (d < 0) h[o] = Math.min(h[o], -Math.min(LAKE.deep, -d * (0.11 + 0.09 * smooth(0, 3, -d)))); else { const isle = hyp(x - LAKE.island.x, z - LAKE.island.z) < 14; h[o] = isle ? Math.min(LAKE.island.y, d * 0.26) + N2.n2(x / 5, z / 5) * 0.12 * smooth(0.6, 2, d) : lerp(Math.min(h[o], d * lerp(0.11, 0.085, smooth(0, 3, d))), h[o], smooth(4, 24, d)); } }
    this.near = near;
  }
  bakeMasks() {
    const { h, sdPath, sdCob, sc, ms } = this; this.hareTex = bakeHare(); const tall = this.sdTall = new Float32Array(N).fill(99); this.tallKind = new Uint8Array(N); const KIND = { meadow: 0, wood: 60, reed: 110, heath: 170, frost: 240 };
    for (const t of TALL) { const [cx, cz, rx, rz, a] = t.e, c = Math.cos(a), s = Math.sin(a), R = Math.max(rx, rz) + 7; for (let j = Math.floor(cz - R - Z0); j <= cz + R - Z0; j++) for (let i = Math.floor(cx - R - X0); i <= cx + R - X0; i++) { const o = j * W + i, x = X0 + i - cx, z = Z0 + j - cz, u = (x * c + z * s) / rx, v = (-x * s + z * c) / rz, q = hyp(u, v), d = (q - 1) * Math.min(rx, rz) * (0.75 + 0.25 * q) + N1.n2(x / 5 + cx, z / 5 + cz) * 1.5 + N2.n2((x + cx) / 12, (z + cz) / 12) * 3.4 * smooth(0.45, 1, q); if (d < tall[o]) { tall[o] = d; this.tallKind[o] = KIND[t.kind]; } } }
    this.snow = new Float32Array(N); this.rockKind = new Float32Array(N); this.woodf = new Float32Array(N); this.sand = new Float32Array(N).fill(99); this.dens = new Float32Array(N); this.heath = new Float32Array(N); this.stony = new Uint8Array(N); this.biome = new Uint8Array(N); const B = Object.fromEntries(BIOMES.map((b, i) => [b, i]));
    const woodAt = lattice((x, z) => { let k = 0; for (const w of WOODS) { const q = hyp((x - w.x) / (w.rx + 5), (z - w.z) / (w.rz + 5)); if (q < 1.3) k = Math.max(k, 1 - smooth(0.7, 1.25, q)); } return k; }, 3);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i, x = X0 + i, z = Z0 + j; if (ms[o] > 30 && sc[o] > 60 && x > -130) { this.dens[o] = 0.8; this.woodf[o] = 0.12; continue; } const y = h[o], gx = h[j * W + Math.min(W - 1, i + 1)] - h[j * W + Math.max(0, i - 1)], gz = h[Math.min(H - 1, j + 1) * W + i] - h[Math.max(0, j - 1) * W + i], slope = hyp(gx, gz) * 0.5;
      const rd = hyp((x + 215) / 74, (z + 85) / 62), n = N2.n2(x / 12, z / 12), snow = this.snow[o] = x < -110 && z < 0 ? smooth(21.5, 27.5, y + n * 2.4 - Math.max(0, slope - 0.7) * 5) * (1 - smooth(1.0, 1.35, rd)) : 0;
      const qd = hyp((x - 216) / 58, (z + 98) / 46); this.rockKind[o] = Math.max(1 - smooth(0.85, 1.15, qd), 0) * 1.0 + (rd < 1.35 && x < -120 ? 0.5 * (1 - smooth(1.1, 1.35, rd)) : 0);
      const quarryFloor = hyp((x - 216) / 31, (z + 94) / 24); const wood = this.woodf[o] = woodAt(i, j);
      const heath = this.heath[o] = clamp(smooth(-150, -225, x) * smooth(100, 40, z) * smooth(-140, -90, z) * 0.75 + smooth(150, 205, x) * smooth(60, -30, z) * smooth(-230, -150, z) * 0.7 + smooth(60, 10, sc[o]) * 0.55 * (z < 60 || z > 170 ? 1 : 0.3));
      const seaSand = sc[o] - (linear(CLIFFS, z) < 0.3 ? 9 : 1.5) + n * 2, lakeSand = this.sdWater[o] - 2.6 - n * 1.8, rivSand = this.sdWall[o] < 90 ? 99 : this.sdRiver[o] - 0.7 - n * 0.6; let sand = Math.min(seaSand, lakeSand, rivSand); if (y > 2.4) sand = Math.max(sand, (y - 2.4) * 2); if (sc[o] < 20 && z > 78 && z < 108) sand = Math.max(sand, 1); this.sand[o] = sand;
      const qFloor = smooth(1.0, 0.8, quarryFloor + n * 0.12), path = Math.min(sdPath[o], sdCob[o]);
      this.stony[o] = qFloor > 0.5 || slope > 0.95 ? 1 : 0; let d = smooth(0.0, 0.45, path) * smooth(-0.1, 0.6, sand) * smooth(0.98, 0.72, slope) * (1 - qFloor) * (1 - snow * 0.93) * lerp(1, 0.62, wood); if (y < 0.12) d = 0; const dc = hyp(x, z + 250), ds = hyp(x, z + 330); if (dc < 103) d *= 0.8; if (ds < 49) d = 0;
      if (x > 74 && x < 172 && z < -117 && z > -199) d *= smooth(-0.1, 0.5, hareAt(this.hareTex, x, y)); this.dens[o] = d; if (y < 0.08 || path < 0.35 || slope > 0.9) tall[o] = Math.max(tall[o], 0.6);
      let b = B.meadow; const dv = hyp(x, z - 330); if (y < -0.05) b = B.water; else if (dc < 112 || ds < 62) b = B.city; else if (dv < 72) b = B.village; else if (z > 154) b = B.lane; else if (hyp(x + 205, z - 85) < 34) b = B.ruins; else if (snow > 0.45) b = B.snow; else if (qd < 0.92) b = B.quarry; else if (sc[o] < 34 || hyp(x - 230, z - 105) < 58) b = B.coast; else if (wood > 0.3) b = B.wood; else if (this.sdWater[o] < 17 || this.sdRiver[o] < 8) b = B.lakeshore; this.biome[o] = b;
    }
  }
  /** Turf worn thin by feet, 0..1, patchy like the real thing. */
  bakeWear() {
    const wear = this.worn = new Float32Array(N); for (const t of WORN) { const pts = t.ring ? Array.from({ length: 33 }, (_, i) => { const a = i / 32 * Math.PI * 2; return [t.ring[0] + Math.sin(a) * t.ring[2], t.ring[1] + Math.cos(a) * t.ring[2]]; }) : spline(t.pts, false, 2);
      along(pts, t.w + 1.6, (o, d, u, s, x, z) => { const n = N1.n2(x / 3.1, z / 3.1) * 0.5 + N2.n2(x / 9, z / 9) * 0.5, v = t.k * smooth(t.w + 0.7, t.w - 0.5, d + n * 0.5) * smooth(-0.75, -0.1, n + t.k * 0.5); if (v > wear[o]) wear[o] = v; }); }
    for (let o = 0; o < N; o++) if (wear[o] > 0) this.dens[o] *= 1 - 0.55 * wear[o];
  }
  bakeCollision() {
    const { h, near } = this, steep = new Uint8Array(N), wet = new Uint8Array(N); this.nearLedge = new Float32Array(N).fill(99); for (const l of this.ledges) along(l.pts, 4, (o, d) => { if (d < this.nearLedge[o]) this.nearLedge[o] = d; });
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i, a = h[o], s = hyp(Math.max(Math.abs(h[o + 1] - a), Math.abs(a - h[o - 1])), Math.max(Math.abs(h[o + W] - a), Math.abs(a - h[o - W])));
      const x = X0 + i, z = Z0 + j; if (x > 240 && a > 0.15 && (z > 176 || z < -136)) { steep[o] = 1; continue; }      // rafts may pass under these cliffs, not land on them
      if (this.ms[o] > 0.4 || (s > STEEP && near[o] > 0.3 && this.nearLedge[o] > 2 && a > -0.3)) steep[o] = 1; if (a < -0.32) wet[o] = 1; }
    for (let i = 0; i < W; i++) steep[i] = steep[N - 1 - i] = 1; for (let j = 0; j < H; j++) steep[j * W] = steep[j * W + W - 1] = 1;
    this.sdBlock = signed(steep); this.sdWet = signed(wet);
  }
  // ───────── reading ─────────
  sample(f, x, z) { const u = clamp(x - X0, 0, W - 1.001), v = clamp(z - Z0, 0, H - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i; return (f[o] * (1 - a) + f[o + 1] * a) * (1 - b) + (f[o + W] * (1 - a) + f[o + W + 1] * a) * b; }
  cell(x, z) { return clamp(Math.round(z - Z0), 0, H - 1) * W + clamp(Math.round(x - X0), 0, W - 1); }
  inside(x, z) { return x >= X0 && x < X0 + W - 1 && z >= Z0 && z < Z0 + H - 1; }
  /** Metres beyond open country, also off the baked grid. */
  edgeDistance(x, z) { return playSD(x, z); }
  /** Height of the bare ground; same triangles as the near mesh. */
  ground(x, z) {
    if (!this.inside(x, z)) return land(x, z, playSD(x, z), coastSD(x, z)); const u = x - X0, v = z - Z0, i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * W + i, f = this.h;
    return a + b < 1 ? f[o] + a * (f[o + 1] - f[o]) + b * (f[o + W] - f[o]) : f[o + W + 1] + (1 - a) * (f[o + W] - f[o + W + 1]) + (1 - b) * (f[o + 1] - f[o + W + 1]);
  }
  // ───────── painting ─────────
  bakeTextures() {
    const { h } = this, soft = blur(h, 6), hf = new Uint16Array(N * 4), a = new Uint8Array(N * 4), b = new Uint8Array(N * 4), c = new Uint8Array(N * 4), half = THREE.DataUtils.toHalfFloat, sd = (v) => clamp(v / 8 + 0.5) * 255;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const o = j * W + i, k = o * 4, gx = h[j * W + Math.min(W - 1, i + 1)] - h[j * W + Math.max(0, i - 1)], gz = h[Math.min(H - 1, j + 1) * W + i] - h[Math.max(0, j - 1) * W + i], l = 1 / hyp(gx, 2, gz);
      hf[k] = half(h[o]); hf[k + 1] = half(-gx * l); hf[k + 2] = half(-gz * l); hf[k + 3] = half(clamp((h[o] - soft[o]) * 0.6, -1, 1));
      a[k] = sd(this.sdPath[o]); a[k + 1] = sd(this.sdCob[o]); a[k + 2] = sd(this.sdTall[o]); a[k + 3] = sd(this.sand[o]);
      b[k] = this.snow[o] * 255; b[k + 1] = clamp(this.rockKind[o]) * 255; b[k + 2] = this.woodf[o] * 255; b[k + 3] = this.dens[o] * 255;
      c[k] = this.tallKind[o]; c[k + 1] = this.heath[o] * 255; c[k + 2] = clamp(1 - Math.max(0, this.ms[o]) / 60) * 255; c[k + 3] = this.worn[o] * 255; }
    const mk = (d, t, mip) => { const x = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, t); x.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; x.magFilter = THREE.LinearFilter; x.generateMipmaps = mip; x.anisotropy = mip ? 8 : 1; x.needsUpdate = true; return x; };
    this.tex = { hn: mk(hf, THREE.HalfFloatType, false), a: mk(a, THREE.UnsignedByteType, true), b: mk(b, THREE.UnsignedByteType, true), c: mk(c, THREE.UnsignedByteType, false), noise: paintNoise(), hare: this.hareTex ?? bakeHare() };
    this.uniforms = { uHN: { value: this.tex.hn }, uMA: { value: this.tex.a }, uMB: { value: this.tex.b }, uMC: { value: this.tex.c }, uNoise: { value: this.tex.noise }, uHare: { value: this.tex.hare }, uGrid: { value: new THREE.Vector4(X0 - 0.5, Z0 - 0.5, 1 / W, 1 / H) }, uGrassR: { value: 70 }, uTallR: { value: 170 }, uClear: { value: new THREE.Vector4(0, 0, 0, 0) } };
  }
  /** Remove grass blades from a footprint (buildings, stalls): call before flushDensity(). */
  bare(x, z, hx, hz, yaw = 0) { const c = Math.cos(yaw), s = Math.sin(yaw), R = hyp(hx, hz) + 1; for (let j = Math.max(0, Math.floor(z - R - Z0)); j <= Math.min(H - 1, z + R - Z0); j++) for (let i = Math.max(0, Math.floor(x - R - X0)); i <= Math.min(W - 1, x + R - X0); i++) { const dx = X0 + i - x, dz = Z0 + j - z; if (Math.abs(dx * c - dz * s) < hx + 0.25 && Math.abs(dx * s + dz * c) < hz + 0.25) { const o = j * W + i; this.dens[o] = 0; this.sdTall[o] = Math.max(this.sdTall[o], 1); this.tex.b.image.data[o * 4 + 3] = 0; this.tex.a.image.data[o * 4 + 2] = Math.max(this.tex.a.image.data[o * 4 + 2], 160); } } }
  flushDensity() { this.tex.a.needsUpdate = true; this.tex.b.needsUpdate = true; }

  // ───────── meshes ─────────
  buildMeshes() {
    this.material = groundMaterial(this.uniforms); const T = 100, C = 50; this.tiles = []; const cols = (W - 1) / T, rows = (H - 1) / T; const near = gridIndex(C + 1), far = gridIndex(26);
    for (let tj = 0; tj < rows; tj++) for (let ti = 0; ti < cols; ti++) {
      const t = { x: X0 + ti * T + T / 2, z: Z0 + tj * T + T / 2, near: [], far: null, lod: -1 }; t.far = this.chunk(ti * T, tj * T, T, 4, far); if (!t.far) continue; this.group.add(t.far);
      for (let q = 0; q < 4; q++) { const m = this.chunk(ti * T + (q & 1) * C, tj * T + (q >> 1) * C, C, 1, near); if (m) { m.visible = false; t.near.push(m); this.group.add(m); } } this.tiles.push(t);
    }
  }
  chunk(gi, gj, size, step, index) {
    const n = size / step + 1, S = 4 * n, P = new Float32Array((n * n + S) * 3), Q = new Int8Array((n * n + S) * 4), { h } = this; let hi = -1e9, lo = 1e9, rug = 0, v = 0;
    const put = (i, j, drop) => { const a = Math.min(W - 1, gi + i * step), b = Math.min(H - 1, gj + j * step), o = b * W + a, y = h[o], gx = h[b * W + Math.min(W - 1, a + 1)] - h[b * W + Math.max(0, a - 1)], gz = h[Math.min(H - 1, b + 1) * W + a] - h[Math.max(0, b - 1) * W + a], l = 127 / hyp(gx, 2, gz); P[v * 3] = X0 + a; P[v * 3 + 1] = y - drop; P[v * 3 + 2] = Z0 + b; Q[v * 4] = -gx * l; Q[v * 4 + 1] = 2 * l; Q[v * 4 + 2] = -gz * l; v++; if (y > hi) hi = y; if (y < lo) lo = y; const s = Math.abs(gx) + Math.abs(gz); if (s > rug) rug = s; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) put(i, j, 0); if (hi < -5.5) return null; const d = step > 1 ? 3 : 1.2; for (let i = 0; i < n; i++) put(i, 0, d); for (let i = 0; i < n; i++) put(i, n - 1, d); for (let i = 0; i < n; i++) put(0, i, d); for (let i = 0; i < n; i++) put(n - 1, i, d);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setIndex(index);
    const cx = X0 + gi + size / 2, cz = Z0 + gj + size / 2; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, (hi + lo) / 2, cz), hyp(size * 0.7072, (hi - lo) / 2 + 1)); g.boundingBox = new THREE.Box3(new THREE.Vector3(cx - size / 2, lo - 3, cz - size / 2), new THREE.Vector3(cx + size / 2, hi, cz + size / 2));
    const m = new THREE.Mesh(g, this.material); m.receiveShadow = true; m.castShadow = step === 1 && rug > 1.2; m.matrixAutoUpdate = false; m.name = step === 1 ? 'ground' : 'ground_far'; return m;
  }
  buildBackdrop() {
    const S = 25, R = 1150, n = Math.round(2 * R / S) + 1, hx = new Float32Array(n * n), P = [], Q = [], I = [], id = new Int32Array(n * n).fill(-1), at = (i) => -R + i * S;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = at(i), z = at(j), inn = x > X0 + 30 && x < X0 + W - 31 && z > Z0 + 30 && z < Z0 + H - 31; hx[j * n + i] = inn ? -99 : x > 300 ? -9 : land(x, z, playSD(x, z), coastSD(x, z)) - (this.inside(x, z) ? 2.5 : 0); }
    const vert = (i, j) => { const o = j * n + i; if (id[o] < 0) { id[o] = P.length / 3; const y = hx[o], e = (a, b) => { const v = hx[clamp(b, 0, n - 1) * n + clamp(a, 0, n - 1)]; return v < -50 ? y : v; }, gx = e(i + 1, j) - e(i - 1, j), gz = e(i, j + 1) - e(i, j - 1), l = 1 / hyp(gx, 2 * S, gz); P.push(at(i), y, at(j)); Q.push(-gx * l, 2 * S * l, -gz * l); } return id[o]; };
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const q = [hx[j * n + i], hx[j * n + i + 1], hx[(j + 1) * n + i], hx[(j + 1) * n + i + 1]]; if (Math.max(...q) < -2 || q.every((y) => y < -50)) continue; if (q.some((y) => y < -50)) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Q, 3)); g.setIndex(I); g.computeBoundingSphere(); this.farMaterial = groundMaterial(this.uniforms, true);
    const m = new THREE.Mesh(g, this.farMaterial); m.name = 'backdrop'; m.matrixAutoUpdate = false; this.group.add(m); this.backdrop = m;
  }
  /** Near tiles swap to the 1 m mesh. */
  update(cam, near = 125) { for (const t of this.tiles) { const d = Math.max(Math.abs(cam.x - t.x), Math.abs(cam.z - t.z)) - 50, k = t.lod === 0 ? d < near + 8 : d < near; const l = k ? 0 : 1; if (l === t.lod) continue; t.lod = l; t.far.visible = l === 1; for (const m of t.near) m.visible = l === 0; } }
  dispose() { this.group.traverse((o) => o.geometry?.dispose()); this.material?.dispose(); this.farMaterial?.dispose(); for (const t of Object.values(this.tex ?? {})) t.dispose(); }
}
/** Shared index: n × n grid plus a skirt that hides the seam between detail levels. */
function gridIndex(n) { const I = []; for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const e = n * n, top = [(i) => i, (i) => (n - 1) * n + i, (i) => i * n, (i) => i * n + n - 1]; for (let s = 0; s < 4; s++) for (let i = 0; i < n - 1; i++) { const a = top[s](i), b = top[s](i + 1), c = e + s * n + i, d = c + 1; if (s === 0 || s === 3) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d); }
  return new THREE.BufferAttribute(new Uint16Array(I), 1); }

// ───────── the Long Hare ─────────
export const HARE_BOX = { w: 100, h: 52, range: 2.5 };
/** Signed distance (metres, negative = chalk) to our hare: one running line from nose to heel, with the giant's own spiral-and-cord line left in turf. */
function bakeHare() {
  const strokes = [
    [[-17, 3, 6.0], [-8, 5.4, 5.4], [2, 6.0, 4.7], [11, 4.8, 6.0], [18, 2.4, 7.5]], [[-17, 4, 4.9], [-23, 8.2, 3.6], [-28, 10.4, 3.4], [-33, 9.3, 2.5], [-37.6, 7.4, 1.3]],
    [[-26.5, 12.4, 1.2], [-20, 16.8, 1.9], [-12, 19.6, 1.6], [-3.5, 20.4, 0.3]], [[-28.8, 12.6, 1.0], [-24.5, 17.8, 1.5], [-18, 21.8, 1.25], [-10, 24, 0.2]],
    [[-18, -0.5, 3.2], [-26, -5, 2.0], [-35, -7.4, 1.4], [-43.5, -6.0, 0.9]], [[-15, -2, 3.0], [-21, -8.4, 1.9], [-28.5, -13, 1.35], [-36.5, -14, 0.8]],
    [[19, 0, 4.6], [27, -4.6, 2.6], [35, -5.2, 1.7], [44.5, -1.4, 0.9]], [[16, -3, 4.8], [23, -9.8, 2.6], [31, -13.6, 1.6], [41, -12.2, 0.8]], [[24, 7.4, 1.5], [28, 10.4, 1.9], [31.4, 13.6, 0.3]],
  ];
  const spiral = (x, y, r, turns, a0, dir) => { const o = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = a0 + dir * t * turns * Math.PI * 2; o.push([x + Math.cos(a) * r * (0.12 + 0.88 * t), y + Math.sin(a) * r * (0.12 + 0.88 * t), 0.44]); } return o; };
  const cords = [[...spiral(17.4, 2.2, 5.2, 1.75, 1.2, 1).reverse(), ].reverse(), spiral(-16, 3.2, 3.9, 1.6, 2.2, -1), [[12.6, 5.0, 0.44], [6, 6.6, 0.42], [-1, 6.2, 0.42], [-8, 5.6, 0.42], [-12.6, 4.6, 0.44]], [[-24.6, 10.6, 0.3], [-19.5, 9.2, 0.42], [-14.5, 8.4, 0.3]]];
  const fine = (pts, k = 5) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]; for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t2 + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t3))); } } o.push(pts[pts.length - 1]); return o; };
  const w = 640, h = 333, out = new Uint8Array(w * h).fill(255), R = HARE_BOX.range, pos = new Float32Array(w * h).fill(99), neg = new Float32Array(w * h).fill(99);
  const stamp = (f, pts, blend) => { for (let s = 1; s < pts.length; s++) { const [ax, ay, ar] = pts[s - 1], [bx, by, br] = pts[s], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1e-6, m = Math.max(ar, br) + R + 1, px = (x) => (x / HARE_BOX.w + 0.5) * w, py = (y) => (y / HARE_BOX.h + 0.5) * h;
    for (let j = Math.max(0, py(Math.min(ay, by) - m) | 0); j <= Math.min(h - 1, py(Math.max(ay, by) + m)); j++) for (let i = Math.max(0, px(Math.min(ax, bx) - m) | 0); i <= Math.min(w - 1, px(Math.max(ax, bx) + m)); i++) { const x = ((i + 0.5) / w - 0.5) * HARE_BOX.w - ax, y = ((j + 0.5) / h - 0.5) * HARE_BOX.h - ay, t = clamp((x * dx + y * dy) / L), d = hyp(x - dx * t, y - dy * t) - lerp(ar, br, t), o = j * w + i; f[o] = blend ? smin(f[o], d, 0.9) : Math.min(f[o], d); } } };
  for (const s of strokes) { const one = new Float32Array(w * h).fill(99); stamp(one, fine(s), false); for (let i = 0; i < one.length; i++) if (one[i] < 90) pos[i] = pos[i] > 90 ? one[i] : smin(pos[i], one[i], 1.1); } for (const c of cords) stamp(neg, c.length > 20 ? c : fine(c), false); stamp(neg, [[-30.6, 11, 0.62], [-30.5, 11, 0.62]], false);
  for (let i = 0; i < out.length; i++) out[i] = clamp(Math.max(pos[i], -neg[i]) / (2 * R) + 0.5) * 255;
  const t = new THREE.DataTexture(out, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

const hareAt = (t, x, y) => { const { data, width: w, height: h } = t.image, i = Math.floor(((x - HARE.x) / HARE_BOX.w + 0.5) * w), j = Math.floor(((y - HARE.y) / HARE_BOX.h + 0.5) * h); return i < 0 || j < 0 || i >= w || j >= h ? 9 : (data[j * w + i] / 255 - 0.5) * 2 * HARE_BOX.range; };
/** Tiling painter's noise: R soft clouds, G broad brush dabs, B short upright strokes, A fine clouds. */
function paintNoise() {
  const S = 256, r = makeRng(5), cloud = (cells, oct, seed) => { const out = new Float32Array(S * S); let amp = 1, tot = 0; for (let o = 0; o < oct; o++) { const n = cells << o, g = makeRng(seed + o), L = Float32Array.from({ length: n * n }, () => g()); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * n, v = y / S * n, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), q = (p, k) => L[(k % n) * n + p % n]; out[y * S + x] += amp * lerp(lerp(q(i, j), q(i + 1, j), s), lerp(q(i, j + 1), q(i + 1, j + 1), s), t); } tot += amp; amp *= 0.5; } let lo = 9, hi = -9; for (let i = 0; i < out.length; i++) { out[i] /= tot; lo = Math.min(lo, out[i]); hi = Math.max(hi, out[i]); } for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo); return out; };
  const strokes = (n, len, wid, turn, alpha) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, a = turn(r()), v = Math.round(255 * r()), l = len * (0.6 + 0.8 * r()), w = wid * (0.6 + 0.8 * r()); g.fillStyle = `rgba(${v},${v},${v},${alpha})`; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (x + ox < -l || x + ox > S + l || y + oy < -l || y + oy > S + l) continue; g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, 7); g.fill(); g.restore(); } } return g.getImageData(0, 0, S, S).data; };
  const A = cloud(4, 4, 11), D = cloud(16, 3, 77), B = strokes(900, 17, 7, (k) => k * 1.1 - 0.55, 0.42), C = strokes(2600, 6, 1.3, (k) => Math.PI / 2 + (k - 0.5) * 0.9, 0.5), out = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) { out[i * 4] = A[i] * 255; out[i * 4 + 1] = B[i * 4]; out[i * 4 + 2] = C[i * 4]; out[i * 4 + 3] = D[i] * 255; }
  const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

const col = new THREE.Color();
/** sRGB hex → linear GLSL literal. */
export const glsl = (hex) => { col.set(hex); return `vec3(${col.r.toFixed(4)},${col.g.toFixed(4)},${col.b.toFixed(4)})`; };
/** Colour of the turf; the blades call the same function at their roots so ground and grass always agree. n = painter's noise at two scales. */
export const TURF_PARS = /* glsl */`
uniform sampler2D uHN; uniform sampler2D uMA; uniform sampler2D uMB; uniform sampler2D uMC; uniform sampler2D uNoise; uniform vec4 uGrid; uniform float uGrassR; uniform float uTallR; uniform vec4 uClear; uniform float uSnow; uniform float uWet;
vec2 fkGridUV(vec2 p){ return (p - uGrid.xy) * uGrid.zw; }
/** wide = noise tens of metres across: dry sunny sweeps against lush hollows. clover = its cushions, wear = trodden thin. */
vec3 fkTurf(float big, float dab, float heath, float wood, float wide, float clover, float wear){
  float n = big * 0.62 + dab * 0.38;
  vec3 c = mix(${glsl('#5C9640')}, ${glsl('#77AC48')}, smoothstep(0.34, 0.44, n)); c = mix(c, ${glsl('#94BE58')}, smoothstep(0.56, 0.66, n));
  c = mix(c, ${glsl('#AEB45E')} * (0.90 + 0.2 * dab), smoothstep(0.58, 0.80, wide) * 0.42); c = mix(c, ${glsl('#4E9455')} * (0.90 + 0.2 * dab), smoothstep(0.46, 0.28, wide) * 0.42);
  c = mix(c, ${glsl('#4F8E50')} * (0.86 + 0.3 * dab), clover * 0.62); c = mix(c, ${glsl('#B5AE6A')} * (0.88 + 0.24 * dab), smoothstep(0.05, 0.75, wear) * 0.75);
  vec3 d = mix(${glsl('#8FA94A')}, ${glsl('#B4BD5E')}, smoothstep(0.36, 0.60, n)); c = mix(c, d, heath * (0.55 + 0.45 * smoothstep(0.35, 0.65, big)));
  return mix(c, mix(${glsl('#4F8A3C')}, ${glsl('#6B9A41')}, smoothstep(0.4, 0.6, n)), wood * 0.75);
}
float fkClover(vec4 n1, vec4 n2){ return smoothstep(0.60, 0.68, n2.r * 0.62 + n1.a * 0.38) * smoothstep(0.62, 0.50, n1.r); }
/** How much snow has settled at a place, 0..1: first in the hollows and in drifts, at last nearly everywhere. */
float fkSettle(float a, float r, float f, float hollow){ float n = a * 0.42 + r * 0.38 + f * 0.20 + clamp(-hollow, -0.5, 0.5) * 0.25, t = 0.92 - 0.80 * uSnow; return smoothstep(t, t + 0.17, n) * smoothstep(0.0, 0.10, uSnow); }
vec3 fkTallTone(float kind){ // root tone per kind of long grass
  vec3 c = ${glsl('#2F8246')}; c = mix(c, ${glsl('#2C7048')}, step(0.15, kind)); c = mix(c, ${glsl('#3F8757')}, step(0.35, kind)); c = mix(c, ${glsl('#6F7E45')}, step(0.58, kind)); return mix(c, ${glsl('#7FA9B4')}, step(0.85, kind));
}
vec3 fkTallTip(float kind){
  vec3 c = ${glsl('#64BE5C')}; c = mix(c, ${glsl('#57A862')}, step(0.15, kind)); c = mix(c, ${glsl('#93C77C')}, step(0.35, kind)); c = mix(c, ${glsl('#B9BC72')}, step(0.58, kind)); return mix(c, ${glsl('#EAF4F6')}, step(0.85, kind));
}
`;
/** The one ground material (far = the backdrop hills, painted with a patchwork of fields instead of the baked masks). */
function groundMaterial(uniforms, far = false) {
  return toon({ color: '#ffffff', rim: 0, bands: 0.82, key: far ? 'ground-far' : 'ground', patch: (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (far ? '#define FK_FAR\n' : '') + 'varying vec3 vWP; varying vec3 vWN; vec3 fkWN; float fkGloss = 0.0; uniform sampler2D uHare;\n' + TURF_PARS + GROUND_PARS)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = fkGround(vWP);')
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize((viewMatrix * vec4(fkWN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;')
      // rain on trodden ground: a slight sheen that grows towards grazing, and the sky lying in the puddles
      .replace('#include <opaque_fragment>', 'if (fkGloss > 0.004) outgoingLight = mix(outgoingLight, uSkyWet * (0.55 + 0.45 * fkF), clamp(fkGloss * (0.07 + 0.75 * fkF * fkF * fkF), 0.0, 0.8));\n#include <opaque_fragment>');
  } });
}
const GROUND_PARS = /* glsl */`
float fkH1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 fkSetts(vec2 p, float px, float n){ // hand-laid setts, dissolving to their mean colour with distance
  vec2 g = p / vec2(0.46, 0.30); float row = floor(g.y); g.x += 0.5 * mod(row, 2.0) + 0.13 * sin(row * 7.3); vec2 id = floor(g), f = fract(g) - 0.5; float r = fkH1(id + 3.1);
  vec3 stone = mix(${glsl('#BDB2A6')}, ${glsl('#D6CCBD')}, r); stone = mix(stone, ${glsl('#ABA8B2')}, step(0.82, fkH1(id + 9.7)) * 0.7);
  vec2 q = abs(f) - vec2(0.43, 0.40); float e = length(max(q, 0.0)) - 0.03; float k = smoothstep(0.02 + px, -0.02 - px, e); vec3 c = mix(${glsl('#978C86')}, stone * (0.95 + 0.10 * smoothstep(0.3, -0.4, f.y)), k);
  return mix(c, ${glsl('#C2B8AB')} * (0.94 + 0.12 * n), smoothstep(0.05, 0.22, px));
}
vec3 fkRock(vec3 w, float kind, float dab, float big, float fine){ // beds of stone: chalk, fell grit, slate
  float y = w.y + big * 1.7 + fine * 0.12; float bed = fract(y * 0.42), thin = fract(y * 1.31 + big);
  vec3 ch = mix(${glsl('#DDD3C2')}, ${glsl('#F5F0E4')}, smoothstep(0.24, 0.62, dab * 0.5 + bed * 0.55)); ch = mix(ch, ${glsl('#C4B9A8')}, smoothstep(0.66, 0.90, bed) * (1.0 - smoothstep(0.90, 0.95, bed)) * 0.55); ch = mix(ch, ${glsl('#B3A99B')}, smoothstep(0.93, 0.985, bed + (dab - 0.5) * 0.10) * 0.55);
  vec3 gr = mix(${glsl('#A29A9A')}, ${glsl('#C8BDB3')}, smoothstep(0.33, 0.62, dab + bed * 0.2)); gr = mix(gr, ${glsl('#878090')}, smoothstep(0.88, 0.96, bed) * smoothstep(0.30, 0.55, dab) * 0.6);
  vec3 sl = mix(${glsl('#55647A')}, ${glsl('#74859A')}, smoothstep(0.38, 0.58, dab * 0.7 + thin * 0.3)); sl = mix(sl, ${glsl('#434F66')}, smoothstep(0.84, 0.93, thin) * 0.75); sl = mix(sl, ${glsl('#8A7C78')}, smoothstep(0.72, 0.8, big) * 0.35);
  return kind < 0.5 ? mix(ch, gr, smoothstep(0.15, 0.4, kind)) : mix(gr, sl, smoothstep(0.6, 0.85, kind));
}
vec3 fkGround(vec3 w){
  vec2 p = w.xz; float dist = distance(cameraPosition, w), px = length(fwidth(p)) * 0.7;
  vec4 n1 = texture2D(uNoise, p * 0.0125), n2 = texture2D(uNoise, p * 0.055), n3 = texture2D(uNoise, vec2(p.x - p.y, p.x + p.y) * 0.21); float big = n1.r * 0.6 + n1.g * 0.4, dab = n2.g, fine = n3.b;
  #ifdef FK_FAR
    fkWN = normalize(vWN); vec4 n0 = texture2D(uNoise, p * 0.0026); vec2 q = p / 118.0 + vec2(n0.r, n0.a) * 0.55; vec2 id = floor(q), f = fract(q); float best = 9.0, sec = 9.0; vec2 cell = id;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 o = vec2(float(i), float(j)), c = o + 0.5 + 0.42 * (vec2(fkH1(id + o), fkH1(id + o + 17.0)) - 0.5) * 2.0 - f; float d = dot(c, c); if (d < best) { sec = best; best = d; cell = id + o; } else if (d < sec) sec = d; }
    float r = fkH1(cell + 5.0), edge = sqrt(sec) - sqrt(best); vec3 c = fkTurf(big, dab, 0.0, 0.0, n0.g, 0.0, 0.0); c = mix(c, ${glsl('#B7C661')}, step(0.42, r) * 0.55); c = mix(c, ${glsl('#D6C878')}, step(0.68, r) * 0.60); c = mix(c, ${glsl('#6FA04A')}, step(0.86, r) * 0.7);
    c = mix(c, ${glsl('#3F7446')}, smoothstep(0.052 + px * 0.004, 0.026, edge + (n2.a - 0.5) * 0.03) * 0.8); c = mix(c, mix(${glsl('#C8DCF5')}, ${glsl('#EFF6FF')}, dab), fkSettle(n1.a, n2.r, n2.a, 0.0) * 0.82 * smoothstep(0.62, 0.8, fkWN.y)); return c * (0.96 + 0.08 * fine) * (1.0 - 0.16 * uWet);
  #else
    vec2 uv = fkGridUV(p); vec4 hn = texture2D(uHN, uv), a = texture2D(uMA, uv), b = texture2D(uMB, uv), m = texture2D(uMC, uv);
    fkWN = vec3(hn.y, sqrt(max(0.0, 1.0 - hn.y * hn.y - hn.z * hn.z)), hn.z); float aa = px * 0.7 + 0.03;
    float wob = (n2.a - 0.5) * 0.9 + (n3.a - 0.5) * 0.32, wide = texture2D(uNoise, p * 0.0037).a, wear = m.a * smoothstep(0.1, 0.5, m.a + (n2.a - 0.5) * 0.5); vec3 turf = fkTurf(big, dab, m.g, b.b, wide, fkClover(n1, n2), wear);
    turf *= 1.0 + 0.10 * (fine - 0.5) * smoothstep(60.0, 10.0, dist); turf = mix(turf, turf * vec3(1.13, 1.10, 1.02), smoothstep(uGrassR * 0.55, uGrassR, dist) * 0.8); // stands in for sunlit blade tips past the grass
    turf *= 1.0 + clamp(hn.w, -0.6, 0.6) * 0.26;
    vec3 c = turf; float up = fkWN.y;
    // woodland floor and long grass
    c = mix(c, mix(${glsl('#8A7A48')}, ${glsl('#6F7F42')}, smoothstep(0.35, 0.6, dab)), b.b * smoothstep(0.46, 0.62, n2.r + b.b * 0.18) * 0.62);
    float tall = (a.b - 0.5) * 8.0; vec3 sward = mix(fkTallTone(m.r) * (0.86 + 0.3 * dab), fkTallTip(m.r) * (0.80 + 0.16 * dab), smoothstep(uTallR * 0.45, uTallR * 0.95, dist) * 0.72); c = mix(c, mix(sward, turf, 0.25 * smoothstep(60.0, 140.0, dist)), smoothstep(0.9, -1.5, tall + wob * 0.9) * 0.92);
    // earth shows where feet go
    c = mix(c, mix(${glsl('#B29465')}, ${glsl('#CDB382')}, smoothstep(0.3, 0.6, dab * 0.6 + n3.a * 0.4)), smoothstep(0.62, 0.86, wear + (n2.a - 0.5) * 0.35 + (n3.a - 0.5) * 0.2) * 0.85);
    // heather on the high ground
    c = mix(c, mix(${glsl('#8E6A96')}, ${glsl('#A9879F')}, dab), m.g * smoothstep(0.60, 0.72, n1.a * 0.55 + n2.r * 0.45) * 0.55);
    // bare rock where it is steep, with a crisp broken edge and a lip of dark turf
    float hill = step(78.0, p.x) * step(p.x, 176.0) * step(-200.0, p.y) * step(p.y, -117.0) * smoothstep(0.20, 0.42, hn.z); float st = up + (n2.a - 0.5) * 0.11 + (dab - 0.5) * 0.07 + hill * 0.2, rk = 1.0 - smoothstep(0.700 - aa * 0.12, 0.718 + aa * 0.12, st); float kind = b.g; vec2 rp = abs(fkWN.x) > abs(fkWN.z) ? w.zy : w.xy; vec4 rn = texture2D(uNoise, rp * vec2(0.09, 0.15)), rj = texture2D(uNoise, rp * vec2(0.115, 0.017) + 0.31);
    vec3 rock = fkRock(w, kind, rn.g, n1.r, rn.b); rock *= 1.0 - 0.30 * smoothstep(0.64, 0.74, rj.a) * smoothstep(0.35, 0.55, rn.r + rj.r * 0.3) * (1.0 - kind); // upright joints, shaded
    { float bed = fract((w.y + (n1.r * 0.6 + n1.g * 0.4) * 1.7) * 0.42), sill = smoothstep(0.10, 0.02, bed) * smoothstep(0.50, 0.62, rn.a + rj.a * 0.35) * step(kind, 0.75) * smoothstep(0.30, 0.45, up); rock = mix(rock, turf * vec3(0.86, 0.92, 0.80), sill); }      // grass on the ledges float bench = smoothstep(0.72, 0.9, kind) * (1.0 - b.a) * smoothstep(0.5, 0.3, b.b); c = mix(c, mix(${glsl('#8C8B95')}, ${glsl('#A6A3A8')}, smoothstep(0.35, 0.62, dab)) * (0.94 + 0.12 * fine), smoothstep(0.35, 0.65, bench + (n2.a - 0.5) * 0.3));
    c = mix(c, c * vec3(0.66, 0.74, 0.74), (1.0 - smoothstep(0.718, 0.775, st)) * 0.8); c = mix(c, rock, rk);
    fkWN = normalize(fkWN + rk * vec3(rn.r - 0.5, (rn.g - 0.5) * 0.7, rn.a - 0.5) * 0.6);      // broad chiselled planes for the cel light to catch
    // snow lies on anything not too steep
    float sn = smoothstep(0.42, 0.50, b.r + (n2.a - 0.5) * 0.36 - max(0.0, 0.76 - up) * 1.5), fresh = fkSettle(n1.a, n2.r, n2.a, hn.w) * smoothstep(0.66, 0.82, up) * (1.0 - 0.45 * b.b) * (1.0 - 0.5 * wear); vec3 snow = mix(${glsl('#D3E1F4')}, ${glsl('#F0F5FC')}, smoothstep(0.26, 0.60, dab * 0.45 + big * 0.3 + n1.a * 0.25)); snow = mix(snow, ${glsl('#B4C8E4')}, smoothstep(0.35, 0.8, wear + (n3.a - 0.5) * 0.5) * 0.75); snow = mix(snow, ${glsl('#C2D3EA')}, smoothstep(0.05, 0.5, -hn.w) * 0.5); c = mix(c, c * vec3(0.72, 0.80, 0.90), smoothstep(0.28, 0.42, b.r + (n2.a - 0.5) * 0.36) * (1.0 - sn) * 0.6); c = mix(c, snow, max(sn, fresh * 0.88));
    // sand and shingle by the water; wet and darker at the brink
    float sd = (a.a - 0.5) * 8.0 + wob * 1.1, sa = smoothstep(aa, -aa, sd) * smoothstep(0.62, 0.74, up); vec3 sand = mix(${glsl('#DCC48C')}, ${glsl('#F0DEAE')}, smoothstep(0.35, 0.6, dab * 0.7 + n3.a * 0.3)); sand = mix(sand, ${glsl('#B7A588')}, step(0.80, n3.g) * 0.5); sand *= mix(vec3(1.0), vec3(0.66, 0.70, 0.74), smoothstep(0.34, 0.10, w.y + (n2.a - 0.5) * 0.12)); c = mix(c, c * vec3(0.72, 0.78, 0.70), smoothstep(0.45, 0.0, sd) * (1.0 - sa) * 0.55); c = mix(c, sand, sa);
    c = mix(c, mix(${glsl('#3E7F86')}, ${glsl('#57A39B')}, dab), smoothstep(-0.25, -1.6, w.y));
    // paths: a clean painted edge, a trodden rim, a paler worn middle
    float pd = (a.r - 0.5) * 8.0 + wob * 0.75, pa = smoothstep(aa, -aa, pd) * (1.0 - rk * 0.8) * step(-0.05, w.y); vec3 path = mix(${glsl('#D6B586')}, ${glsl('#E8CFA4')}, smoothstep(0.30, 0.56, dab * 0.55 + n1.a * 0.2 + n3.a * 0.25)); path = mix(path, ${glsl('#C09C72')}, smoothstep(-0.42, -0.10, pd) * 0.75); path = mix(path, ${glsl('#F3DCB2')}, smoothstep(-0.9, -1.9, pd) * smoothstep(0.42, 0.62, n2.r) * 0.55); path = mix(path, ${glsl('#B79A7C')}, step(0.86, n3.g) * smoothstep(0.35, 0.05, px) * 0.6);
    float rut = smoothstep(0.34, 0.12, abs(pd + 1.22 + (n2.r - 0.5) * 0.5)) * smoothstep(0.30, 0.52, n1.a * 0.5 + n2.a * 0.5), crown = smoothstep(-1.72, -2.05, pd + (n3.a - 0.5) * 0.5) * smoothstep(0.52, 0.66, n2.a * 0.6 + n1.r * 0.4); path = mix(path, ${glsl('#BE9A6E')}, rut * 0.60); path = mix(path, turf * vec3(1.02, 1.0, 0.86), crown * 0.70);
    { vec2 g = p * 1.9, id = floor(g), f = fract(g) - 0.5; float h = fkH1(id + 2.0), r = 0.09 + 0.13 * fkH1(id + 7.0), d = length(f - (vec2(fkH1(id + 4.0), fkH1(id + 9.0)) - 0.5) * 0.5) - r * (0.85 + 0.3 * n3.a), k = step(0.80, h) * smoothstep(0.02 + px * 2.0, -0.02 - px, d) * smoothstep(0.22, 0.06, px); path = mix(path, mix(${glsl('#9C8468')}, ${glsl('#EADCC2')}, smoothstep(0.0, -0.10, d + (f.y + f.x) * 0.25)), k * 0.85); }
    path = mix(path, path * vec3(0.80, 0.86, 0.98) + 0.10, b.r * 0.8); path = mix(path, snow * vec3(0.90, 0.93, 0.97), fresh * mix(0.42, 0.85, max(crown, smoothstep(-0.5, 0.0, pd))) * (1.0 - rut * 0.7));
    float dip = smoothstep(0.50, 0.38, n2.r * 0.55 + n1.a * 0.45 + (n3.a - 0.5) * 0.10 - rut * 0.08) * smoothstep(-0.25, -0.7, pd), soak = uWet * (1.0 - 0.7 * fresh); path *= mix(vec3(1.0), vec3(0.66, 0.63, 0.64), soak * (0.80 + 0.35 * dip)); fkGloss = pa * soak * (0.35 + 1.5 * dip); c = mix(c, c * vec3(0.70, 0.76, 0.62), smoothstep(0.42 + aa, 0.0, pd) * (1.0 - pa) * 0.62 * (1.0 - sn)); c = mix(c, path, pa);
    float cd = (a.g - 0.5) * 8.0, ca = smoothstep(aa, -aa, cd); if (ca > 0.001) { vec3 setts = fkSetts(p, px, dab); setts = mix(setts, ${glsl('#E2D8C8')}, smoothstep(-0.30, -0.22, cd) * smoothstep(0.3, 0.05, px)); setts = mix(setts, snow, fresh * 0.72); float pool = smoothstep(0.47, 0.36, n2.r * 0.6 + n1.a * 0.4), soak = uWet * (1.0 - 0.7 * fresh) * ca; setts *= 1.0 - soak * (0.26 + 0.12 * pool); fkGloss = max(fkGloss * (1.0 - ca), soak * (0.55 + 1.2 * pool)); c = mix(c, setts * (0.95 + 0.08 * dab), ca); } else c = mix(c, c * vec3(0.72, 0.76, 0.68), smoothstep(0.35 + aa, 0.0, cd) * 0.5);
    // the Long Hare: turf cut back to bright chalk
    vec2 hu = vec2((w.x - ${HARE.x.toFixed(1)}) / ${HARE_BOX.w.toFixed(1)} + 0.5, (w.y - ${HARE.y.toFixed(1)}) / ${HARE_BOX.h.toFixed(1)} + 0.5);
    if (p.y < ${(HARE.foot.z + 2).toFixed(1)} && p.y > -199.0 && hu.x > 0.0 && hu.x < 1.0 && hu.y > 0.0 && hu.y < 1.0) { float d = (textureLod(uHare, hu, 0.0).r - 0.5) * ${(HARE_BOX.range * 2).toFixed(1)} + (n2.a - 0.5) * 0.22; float k = smoothstep(aa * 0.8, -aa * 0.8, d) * hill; c = mix(c, c * vec3(0.52, 0.66, 0.55), smoothstep(0.75 + aa, 0.0, d) * (1.0 - k) * 0.75 * hill); c = mix(c, mix(${glsl('#EFE8D8')}, ${glsl('#FFFCF4')}, smoothstep(0.3, 0.55, dab)) * (1.0 - 0.10 * smoothstep(-0.55, 0.0, d)), k); }
    c *= 1.0 - 0.15 * uWet * (1.0 - max(sn, fresh)) * (1.0 - max(pa, ca)); return c;
  #endif
}
`;
