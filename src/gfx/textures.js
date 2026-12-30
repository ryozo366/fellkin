// Painted tiling surfaces, drawn on canvases at run time. Low contrast, tone on tone, light from the top.
//   tex('brick')            → cached CanvasTexture whose .repeat already makes 1 unit of UV equal 1 metre
//   tex('brick#C98A6A')     → same drawing recoloured so its average is that colour (matches the GLB `name#RRGGBB` material names)
//   tex('grass', { neutral: true }) → same drawing normalised round white, for multiplying by a material or vertex colour
//   texInfo(name)           → { metres, color } ; TEX_NAMES lists everything ; an unknown name gives null, so callers can use a flat colour
import * as THREE from 'three';
import { clamp, lerp, smooth, makeRng } from '../core/math.js';
const { abs, floor, max, min, sin, cos, hypot, round, PI } = Math;

// ── tileable noise ─────────────────────────────────────────────────────────────────────────────────────────────────
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Periodic gradient noise baked to a Float32Array (about −1..1) of size×size; `freq` cells across, `oct` octaves. */
export function bakeNoise(size, freq, oct = 4, seed = 1, gain = 0.5, ridge = false) {
  const out = new Float32Array(size * size); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++, freq *= 2, amp *= gain) {
    const r = makeRng(seed * 131 + o * 17), n = freq * freq, gx = new Float32Array(n), gy = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = r() * PI * 2; gx[i] = cos(a); gy[i] = sin(a); }
    const st = freq / size;
    for (let y = 0; y < size; y++) { const fy = y * st, Y = floor(fy), dy = fy - Y, v = fade(dy), y0 = (Y % freq) * freq, y1 = ((Y + 1) % freq) * freq;
      for (let x = 0; x < size; x++) { const fx = x * st, X = floor(fx), dx = fx - X, u = fade(dx), x0 = X % freq, x1 = (X + 1) % freq;
        const a = gx[y0 + x0] * dx + gy[y0 + x0] * dy, b = gx[y0 + x1] * (dx - 1) + gy[y0 + x1] * dy, c = gx[y1 + x0] * dx + gy[y1 + x0] * (dy - 1), d = gx[y1 + x1] * (dx - 1) + gy[y1 + x1] * (dy - 1);
        let k = 1.5 * (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v); if (ridge) k = abs(k) * 2 - 0.6; out[y * size + x] += k * amp; } }
    tot += amp;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}
let _n; const N = () => (_n ??= { size: 256, broad: bakeNoise(256, 3, 4, 11), mid: bakeNoise(256, 9, 3, 23), fine: bakeNoise(256, 40, 2, 37) });

// ── colour ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const LIGHT = [255, 242, 208], DARK = [74, 60, 120];
/** Shift towards warm light (t>0) or cool violet shade (t<0): every surface shares the same light. */
const tone = (c, t) => { const k = t > 0 ? LIGHT : DARK, a = abs(t); return [lerp(c[0], k[0], a), lerp(c[1], k[1], a), lerp(c[2], k[2], a)]; };
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c, a = 1) => `rgba(${round(c[0])},${round(c[1])},${round(c[2])},${a})`;

// ── painting kit ───────────────────────────────────────────────────────────────────────────────────────────────────
class Sheet {
  constructor(size, metres, base, seed) {
    this.S = size; this.M = metres; this.u = size / metres; this.base = rgb(base); this.r = makeRng(seed);
    this.cv = document.createElement('canvas'); this.cv.width = this.cv.height = size; this.c = this.cv.getContext('2d', { willReadFrequently: true });
    this.c.fillStyle = base; this.c.fillRect(0, 0, size, size); this.c.lineCap = this.c.lineJoin = 'round';
  }
  /** Runs fn(ctx) at every wrapped copy that touches the sheet; (x,y,r) in pixels. */
  at(x, y, r, fn) { const { c, S } = this; x = ((x % S) + S) % S; y = ((y % S) + S) % S;
    for (let ox = -S; ox <= S; ox += S) for (let oy = -S; oy <= S; oy += S) { const X = x + ox, Y = y + oy; if (X + r < 0 || Y + r < 0 || X - r > S || Y - r > S) continue; c.save(); c.translate(X, Y); fn(c); c.restore(); } }
  /** Scatter n dabs in loose clusters. */
  dabs(n, { len = 10, w = 3, dir = 0, spread = 0.5, t = 0.1, a = 0.5, clusters = 0, cr = 60, color = null }) {
    const { r, S } = this; const cs = clusters ? Array.from({ length: clusters }, () => [r() * S, r() * S]) : null;
    for (let i = 0; i < n; i++) { let x = r() * S, y = r() * S; if (cs) { const q = cs[i % clusters], an = r() * PI * 2, d = cr * Math.sqrt(r()); x = q[0] + cos(an) * d; y = q[1] + sin(an) * d; }
      const an = dir + (r() - 0.5) * 2 * spread, l = len * r.range(0.6, 1.25), k = w * r.range(0.7, 1.3); const col = css(tone(color ?? this.base, t * r.range(0.5, 1.2)), a);
      this.at(x, y, l + k, (c) => { c.rotate(an); c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, l / 2, k / 2, 0, 0, PI * 2); c.fill(); }); } }
  /** Large painted patches of tone from noise plus a fine dry-brush, applied over whatever is drawn. */
  wash(amp = 0.05, fineAmp = 0.03, hue = 0.02) {
    const { S, c } = this, n = N(), im = c.getImageData(0, 0, S, S), d = im.data, st = n.size / S;
    for (let y = 0, i = 0; y < S; y++) { const Y = floor(y * st) * n.size; for (let x = 0; x < S; x++, i += 4) { const X = floor(x * st); const b = n.broad[Y + X], m = n.mid[Y + X], f = n.fine[(floor(y * 0.5) & 255) * 256 + (floor(x * 0.5) & 255)];
      const k = 1 + b * amp * 1.6 + m * amp * 0.7 + f * fineAmp, h = m * hue; d[i] *= k + h; d[i + 1] *= k; d[i + 2] *= k - h * 1.4; } }
    c.putImageData(im, 0, 0); return this;
  }
  /** Per-pixel painter: fn(x, y, out[r,g,b]) */
  px(fn) { const { S, c } = this, im = c.getImageData(0, 0, S, S), d = im.data, o = [0, 0, 0]; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) { o[0] = d[i]; o[1] = d[i + 1]; o[2] = d[i + 2]; fn(x, y, o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; } c.putImageData(im, 0, 0); return this; }
  noise(k, x, y) { const n = N(), s = n.size; return n[k][(floor(y / this.S * s) & 255) * s + (floor(x / this.S * s) & 255)]; }
}
const blockPath = (c, w, h, r, j, rnd) => { // rounded block with slightly hand-cut corners, centred
  const q = () => (rnd() - 0.5) * j, x = w / 2, y = h / 2; const p = [[-x + q(), -y + q()], [x + q(), -y + q()], [x + q(), y + q()], [-x + q(), y + q()]];
  c.beginPath(); for (let i = 0; i < 4; i++) { const a = p[i], b = p[(i + 1) % 4], z = p[(i + 3) % 4]; const la = hypot(a[0] - z[0], a[1] - z[1]) || 1, lb = hypot(b[0] - a[0], b[1] - a[1]) || 1; const s = [a[0] + (z[0] - a[0]) * r / la, a[1] + (z[1] - a[1]) * r / la], e = [a[0] + (b[0] - a[0]) * r / lb, a[1] + (b[1] - a[1]) * r / lb]; if (i) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); c.quadraticCurveTo(a[0], a[1], e[0], e[1]); } c.closePath(); return p; };
/** Coursed blockwork shared by brick, ashlar, drystone, slates and paving. */
function courses(s, { rows, cols, gap, radius, jitter = 1, shift = 0.5, vary = 0.09, edge = 0.16, widthVar = 0, hues = null, accent = 0.12 }) {
  const { S, r } = s, h = S / rows;
  for (let y = 0; y < rows; y++) { const ws = []; let tot = 0; for (let i = 0; i < cols; i++) { const w = 1 + (r() - 0.5) * 2 * widthVar; ws.push(w); tot += w; } let x = (y % 2) * shift * S / cols + (widthVar ? r() * S : 0);
    for (const w0 of ws) { const w = w0 / tot * S, cx = x + w / 2, cy = (y + 0.5) * h; x += w; const strong = r() < accent; let col = tone(s.base, (r() - 0.5) * 2 * vary * (strong ? 2 : 1)); if (hues && r() < 0.4) col = mix(col, rgb(r.pick(hues)), r.range(0.15, 0.45)); const seed = r() * 1e9;
      s.at(cx, cy, max(w, h), (c) => { const q = makeRng(seed); const W = w - gap, H = h - gap; blockPath(c, W, H, radius, jitter, q); c.fillStyle = css(col); c.fill(); c.save(); c.clip();
        const g = c.createLinearGradient(0, -H / 2, 0, H / 2); g.addColorStop(0, css(tone(col, edge), 0.9)); g.addColorStop(0.22, css(tone(col, edge * 0.2), 0.2)); g.addColorStop(0.72, css(col, 0)); g.addColorStop(1, css(tone(col, -edge * 1.15), 0.75)); c.fillStyle = g; c.fillRect(-W, -H, W * 2, H * 2);
        if (q() < 0.45) { c.strokeStyle = css(tone(col, edge * 0.7 * (q() < 0.5 ? -1 : 1)), 0.35); c.lineWidth = H * 0.11; c.beginPath(); const yy = (q() - 0.5) * H * 0.5, xx = (q() - 0.5) * W * 0.5; c.moveTo(xx, yy); c.lineTo(xx + W * q.range(0.12, 0.3), yy + H * 0.04); c.stroke(); } c.restore(); }); } }
}
/** Rounded cells (cobbles, pebbles, crazed rock): fn(cellSeed, edge 0..1, dx, dy) returns a tone. */
function cells(s, n, squash, fn, gapCol) {
  const { S, r } = s, g = round(Math.sqrt(n)), cs = S / g, P = []; for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) P.push([(i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.55) * cs, (j + 0.5 + (r() - 0.5) * 0.55) * cs, r()]);
  s.px((x, y, o) => { const wx = x + s.noise('mid', x, y) * cs * 0.12, wy = y + s.noise('mid', y, x) * cs * 0.12; const I = floor(wx / cs), J = floor(wy / cs); let d1 = 1e9, d2 = 1e9, b = 0, bx = 0, by = 0;
    for (let j = J - 2; j <= J + 1; j++) for (let i = I - 2; i <= I + 1; i++) { const k = P[((j + g * 2) % g) * g + ((i + g * 2) % g)]; let dx = wx - k[0], dy = wy - k[1]; dx -= round(dx / S) * S; dy -= round(dy / S) * S; dy *= squash; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; b = k[2]; bx = dx; by = dy; } else if (d < d2) d2 = d; }
    const e = (Math.sqrt(d2) - Math.sqrt(d1)) / cs; fn(b, e, bx / cs, by / cs, o, gapCol); });
}
const strands = (s, n, { len, w, t, a = 0.6, sway = 0.08, vertical = true, color = null }) => { const { r, S } = s; for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, l = len * r.range(0.6, 1.4), k = (r() - 0.5) * 2 * sway * l, col = css(tone(color ?? s.base, (r() - 0.45) * 2 * t), a), lw = w * r.range(0.6, 1.4); s.at(x, y, l, (c) => { if (!vertical) c.rotate(-PI / 2); c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(0, -l / 2); c.quadraticCurveTo(k, 0, k * 0.4, l / 2); c.stroke(); }); } };
const boards = (s, count, { gap = 3, joint = 0.5, grain = 7, vary = 0.1 }) => { const { S, r } = s, w = S / count; for (let i = 0; i < count; i++) { const cuts = joint ? [r() * S] : [0], col = () => tone(s.base, (r() - 0.5) * 2 * vary); for (const cy of cuts) { const k = col(); const x = i * w; for (const oy of [-S, 0]) { s.c.fillStyle = css(k); s.c.fillRect(x, cy + oy, w, S); }
      for (let g = 0; g < grain; g++) { const gx = x + w * r.range(0.12, 0.9), l = S * r.range(0.12, 0.4), t = (r() - 0.6) * 0.3; s.at(gx, r() * S, l, (c) => { c.strokeStyle = css(tone(k, t), 0.5); c.lineWidth = r.range(1.2, 3); c.beginPath(); c.moveTo(0, -l / 2); c.quadraticCurveTo((r() - 0.5) * w * 0.12, 0, 0, l / 2); c.stroke(); }); }
      if (r() < 0.55) s.at(x + w * r.range(0.3, 0.7), r() * S, w, (c) => { c.fillStyle = css(tone(k, -0.2), 0.6); c.beginPath(); c.ellipse(0, 0, w * 0.07, w * 0.12, 0, 0, 7); c.fill(); c.strokeStyle = css(tone(k, -0.12), 0.5); c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, 0, w * 0.14, w * 0.24, 0, 0, 7); c.stroke(); });
      if (joint) { s.c.fillStyle = css(tone(s.base, -0.38)); s.c.fillRect(x, cy - gap / 2, w, gap); s.c.fillStyle = css(tone(s.base, 0.14), 0.7); s.c.fillRect(x, cy + gap / 2, w, 2); } } } for (let i = 0; i < count; i++) { const x = i * w; s.c.fillStyle = css(tone(s.base, -0.4)); s.c.fillRect(x - gap / 2, 0, gap, S); if (i === 0) s.c.fillRect(S - gap / 2, 0, gap, S); s.c.fillStyle = css(tone(s.base, 0.16), 0.7); s.c.fillRect(x + gap / 2, 0, 2, S); } };
const leafage = (s, layers) => { const { r, S } = s; for (const [n, size, t, a] of layers) for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, an = r() * 7, k = size * r.range(0.7, 1.3), col = tone(s.base, t + (r() - 0.5) * 0.1); s.at(x, y, k * 2, (c) => { c.rotate(an); c.fillStyle = css(col, a); c.beginPath(); c.moveTo(-k, 0); c.quadraticCurveTo(-k * 0.2, -k * 0.75, k, 0); c.quadraticCurveTo(-k * 0.2, k * 0.75, -k, 0); c.fill(); }); } };

// ── the surfaces: name → [metres, base colour, paint(sheet), canvas size?] ─────────────────────────────────────────
const D = {
  brick: [2.4, '#B4553D', (s) => { s.c.fillStyle = '#C9957B'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 16, cols: 6, gap: 4.5, radius: 4, vary: 0.1, hues: ['#C96A48', '#9E4538', '#C47E55'] }); s.wash(0.05, 0.03); }],
  brick_dark: [2.4, '#7F443C', (s) => { s.c.fillStyle = '#93685C'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 16, cols: 6, gap: 4.5, radius: 4, vary: 0.1, hues: ['#94503F', '#64394A'] }); s.wash(0.05, 0.03); }],
  brick_cream: [2.4, '#D9BE8F', (s) => { s.c.fillStyle = '#E8D9B8'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 16, cols: 6, gap: 4.5, radius: 4, vary: 0.08, hues: ['#E3C78E', '#C9A777'] }); s.wash(0.05, 0.03); }],
  stone: [3, '#B9AE9C', (s) => { s.c.fillStyle = '#8F8598'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 8, cols: 4, gap: 4, radius: 6, jitter: 3, widthVar: 0.32, vary: 0.09, hues: ['#C9BFA6', '#A7A0A2', '#C2AF92'] }); s.dabs(60, { len: 18, w: 6, t: 0.14, a: 0.25, clusters: 7, cr: 50 }); s.wash(0.06, 0.03); }],
  stone_pale: [3, '#DDD3BC', (s) => { s.c.fillStyle = '#B4A9A8'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 7, cols: 4, gap: 3.5, radius: 5, jitter: 2, widthVar: 0.28, vary: 0.07, hues: ['#E8DFC8', '#CFC3B4'] }); s.wash(0.05, 0.025); }],
  drystone: [2, '#A79F94', (s) => { s.c.fillStyle = '#5F5870'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 10, cols: 6, gap: 6, radius: 13, jitter: 13, widthVar: 0.55, vary: 0.17, edge: 0.24, hues: ['#B9AE93', '#8F8E9C', '#B09A86'], accent: 0.25 }); s.dabs(50, { len: 16, w: 8, t: 0.05, a: 0.5, clusters: 5, cr: 34, color: rgb('#8FA35E') }); s.wash(0.05, 0.03); }],
  cobble: [2, '#A99E93', (s) => { const gap = [98, 88, 110]; cells(s, 130, 1.05, (b, e, x, y, o) => { const c = tone(s.base, (b - 0.5) * 0.24 - y * 0.42 - (1 - smooth(0.06, 0.4, e)) * 0.05), k = smooth(0.05, 0.13, e); const q = mix(gap, c, k); o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; }); s.wash(0.05, 0.03); }],
  gravel: [2, '#B9AB98', (s) => { const gap = [132, 118, 126]; cells(s, 520, 1, (b, e, x, y, o) => { const c = tone(s.base, (b - 0.5) * 0.3 - y * 0.35), q = mix(gap, c, smooth(0.04, 0.2, e)); o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; }); s.wash(0.05, 0.03); }],
  paving: [3, '#BDB3A8', (s) => { s.c.fillStyle = '#8A8090'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 5, cols: 4, gap: 4, radius: 5, jitter: 3, widthVar: 0.28, vary: 0.08, edge: 0.08, hues: ['#CBBFAC', '#ABA5AC'] }); s.wash(0.06, 0.03); }],
  thatch: [2, '#C9A35A', (s) => { const { S, r } = s; strands(s, 900, { len: 90, w: 4, t: 0.22, a: 0.55 }); for (let k = 0; k < 4; k++) { const y0 = k * S / 4; for (let i = 0; i < 150; i++) { const x = r() * S, l = S / 4 * r.range(0.8, 1.12), t = r.range(-0.12, 0.26), w = r.range(3, 7); s.at(x, y0 + l / 2, l, (c) => { const g = c.createLinearGradient(0, -l / 2, 0, l / 2); const q = tone(s.base, t); g.addColorStop(0, css(tone(q, -0.32), 0.75)); g.addColorStop(0.35, css(q, 0.7)); g.addColorStop(1, css(tone(q, 0.16), 0.9)); c.strokeStyle = g; c.lineWidth = w; c.beginPath(); c.moveTo(0, -l / 2); c.lineTo((r() - 0.5) * 9, l / 2); c.stroke(); }); } } s.wash(0.06, 0.03); }],
  hay: [2, '#DDB75C', (s) => { strands(s, 700, { len: 60, w: 4, t: 0.25, a: 0.6, sway: 0.5 }); strands(s, 500, { len: 70, w: 3.4, t: 0.25, a: 0.7, sway: 0.4, vertical: false }); s.wash(0.06, 0.03); }],
  slate_roof: [2, '#5E6F85', (s) => { s.c.fillStyle = '#39425E'; s.c.fillRect(0, 0, s.S, s.S); courses(s, { rows: 9, cols: 8, gap: 3.5, radius: 5, jitter: 4, widthVar: 0.14, vary: 0.13, edge: 0.2, hues: ['#6F7F8E', '#5A6390', '#77808A', '#6B7F78'], accent: 0.2 }); s.wash(0.05, 0.03); }],
  tile_roof: [2, '#C0674A', (s) => { const { S, r } = s, rows = 8, cols = 8, h = S / rows, w = S / cols; s.c.fillStyle = '#7C3A40'; s.c.fillRect(0, 0, S, S); for (let y = rows; y >= -1; y--) for (let x = 0; x < cols; x++) { const seed = ((y + rows) % rows) * 97 + x * 13 + 5, q = makeRng(seed), col = mix(tone(s.base, (q() - 0.5) * 0.24), rgb('#D08A5E'), q() * 0.4); const X = (x + (((y % 2) + 2) % 2) * 0.5) * w, Y = y * h; for (const ox of [0, -S]) { const c = s.c; c.save(); c.translate(X + ox + w / 2, Y); c.beginPath(); c.moveTo(-w * 0.485, -h * 0.4); c.lineTo(-w * 0.485, h * 0.72); c.quadraticCurveTo(-w * 0.44, h * 1.13, 0, h * 1.14); c.quadraticCurveTo(w * 0.44, h * 1.13, w * 0.485, h * 0.72); c.lineTo(w * 0.485, -h * 0.4); c.closePath(); c.shadowColor = 'rgba(64,32,66,.55)'; c.shadowBlur = 5; c.shadowOffsetY = 4; const g = c.createLinearGradient(0, -h * 0.1, 0, h * 1.14); g.addColorStop(0, css(tone(col, -0.16))); g.addColorStop(0.45, css(col)); g.addColorStop(1, css(tone(col, 0.17))); c.fillStyle = g; c.fill(); c.restore(); } } s.wash(0.05, 0.03); }],
  timber: [1.4, '#6B4A3A', (s) => { strands(s, 170, { len: 260, w: 5, t: 0.2, a: 0.5, sway: 0.03 }); strands(s, 60, { len: 180, w: 2.2, t: 0.36, a: 0.55, sway: 0.03 }); s.wash(0.06, 0.04); }],
  planks: [2, '#B08256', (s) => { boards(s, 8, { gap: 4 }); s.wash(0.05, 0.03); }],
  planks_dark: [2, '#7A5642', (s) => { boards(s, 8, { gap: 4 }); s.wash(0.05, 0.03); }],
  planks_white: [2, '#E6DFD0', (s) => { boards(s, 10, { gap: 3, joint: 0, vary: 0.04, grain: 3 }); s.wash(0.04, 0.02); }],
  wood_floor: [2, '#C2905C', (s) => { boards(s, 12, { gap: 2.5, vary: 0.13 }); s.wash(0.05, 0.02); }],
  plaster: [3, '#F0E3C8', (s) => { s.dabs(240, { len: 70, w: 26, spread: PI, t: 0.12, a: 0.16 }); s.dabs(150, { len: 60, w: 22, spread: PI, t: -0.07, a: 0.14 }); s.wash(0.035, 0.022, 0.012); }],
  chalk: [4, '#F6F1E4', (s) => { s.dabs(200, { len: 80, w: 24, spread: 0.5, t: -0.08, a: 0.2 }); s.dabs(70, { len: 22, w: 5, spread: 0.6, t: -0.2, a: 0.25, clusters: 9, cr: 50 }); s.wash(0.03, 0.03, 0.01); }],
  grass: [6, '#7CBF45', (s) => { s.dabs(90, { len: 150, w: 84, spread: PI, t: 0.10, a: 0.09, color: rgb('#A6D65A') }); s.dabs(70, { len: 140, w: 80, spread: PI, t: 0, a: 0.08, color: rgb('#5FA848') }); s.dabs(900, { len: 15, w: 4.5, dir: -PI / 2, spread: 0.5, t: 0.14, a: 0.42, clusters: 34, cr: 44, color: rgb('#98CE55') }); s.dabs(640, { len: 14, w: 4, dir: -PI / 2, spread: 0.5, t: -0.05, a: 0.4, clusters: 28, cr: 40, color: rgb('#62A83F') }); s.wash(0.018, 0.02); }],
  meadow: [6, '#8CC552', (s) => { s.dabs(90, { len: 150, w: 84, spread: PI, t: 0.2, a: 0.10, color: rgb('#C2DB6A') }); s.dabs(900, { len: 17, w: 4.5, dir: -PI / 2, spread: 0.55, t: 0.14, a: 0.45, clusters: 32, cr: 48, color: rgb('#B4D860') }); s.dabs(500, { len: 15, w: 4, dir: -PI / 2, spread: 0.5, t: -0.05, a: 0.4, clusters: 24, cr: 40, color: rgb('#6DAE48') }); s.wash(0.02, 0.02); }],
  moss: [3, '#6F9A4A', (s) => { s.dabs(60, { len: 90, w: 60, spread: PI, t: 0, a: 0.25, color: rgb('#557F43') }); s.dabs(1500, { len: 9, w: 7, spread: PI, t: 0.16, a: 0.4, clusters: 40, cr: 40, color: rgb('#88AF52') }); s.wash(0.07, 0.04); }],
  path: [5, '#E3C08E', (s) => { s.dabs(70, { len: 170, w: 60, spread: 0.6, t: 0.2, a: 0.2 }); s.dabs(60, { len: 140, w: 46, spread: 0.6, t: -0.12, a: 0.2 }); s.dabs(90, { len: 12, w: 9, spread: PI, t: 0.34, a: 0.75, clusters: 9, cr: 46 }); s.dabs(80, { len: 10, w: 7, spread: PI, t: -0.26, a: 0.5, clusters: 9, cr: 50 }); s.dabs(120, { len: 26, w: 3, spread: 0.7, t: -0.16, a: 0.3, clusters: 12, cr: 60 }); s.wash(0.022, 0.03); }],
  dirt: [5, '#B98D62', (s) => { s.dabs(80, { len: 150, w: 60, spread: 0.7, t: 0.16, a: 0.2 }); s.dabs(70, { len: 130, w: 46, spread: 0.7, t: -0.16, a: 0.22 }); s.dabs(130, { len: 13, w: 9, spread: PI, t: 0.24, a: 0.6, clusters: 12, cr: 50 }); s.wash(0.028, 0.035); }],
  sand: [5, '#EAD5A4', (s) => { const { S } = s; s.px((x, y, o) => { const n = s.noise('broad', x, y), v = sin((y / S * 9 + n * 1.3 + sin(x / S * PI * 2) * 0.35) * PI * 2), k = smooth(0.25, 0.9, v) * 0.06 - smooth(0.3, 0.95, -v) * 0.045; const c = tone(o, k); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }); s.dabs(40, { len: 10, w: 7, spread: PI, t: 0.4, a: 0.7, clusters: 8, cr: 40 }); s.wash(0.035, 0.025); }],
  rock: [5, '#A39C95', (s) => { cells(s, 26, 1.5, (b, e, x, y, o) => { const f = ((b * 7) % 1 - 0.5) * 0.16 + (x * ((b * 13) % 1 - 0.5) - y * 0.5) * 0.28 - (1 - smooth(0, 0.05, e)) * 0.14; const c = tone(s.base, clamp(f, -0.34, 0.26)); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }); s.dabs(170, { len: 60, w: 5, dir: 0.35, spread: 0.3, t: 0.22, a: 0.28, clusters: 22, cr: 60 }); s.dabs(170, { len: 54, w: 5, dir: 0.35, spread: 0.3, t: -0.2, a: 0.28, clusters: 22, cr: 60 }); s.wash(0.03, 0.03); }],
  slate: [4, '#66748A', (s) => { s.dabs(260, { len: 170, w: 12, dir: 0.06, spread: 0.05, t: 0.18, a: 0.3 }); s.dabs(260, { len: 160, w: 9, dir: 0.06, spread: 0.05, t: -0.24, a: 0.32 }); s.dabs(60, { len: 60, w: 26, dir: 0.06, spread: 0.1, t: 0.26, a: 0.28 }); s.wash(0.06, 0.03, 0.03); }],
  snow: [6, '#F1F5FA', (s) => { s.dabs(60, { len: 190, w: 80, spread: 0.4, t: 0, a: 0.32, color: rgb('#D3E0F4') }); s.dabs(50, { len: 160, w: 60, spread: 0.4, t: 0, a: 0.4, color: rgb('#FFFFFF') }); s.dabs(60, { len: 5, w: 5, spread: PI, t: 0, a: 0.9, color: rgb('#FFFFFF') }); s.wash(0.018, 0.012, 0.004); }],
  ice: [5, '#BFE0EE', (s) => { s.dabs(80, { len: 200, w: 40, dir: 0.5, spread: 0.2, t: 0, a: 0.22, color: rgb('#E6F6FB') }); s.dabs(60, { len: 180, w: 30, dir: 0.5, spread: 0.3, t: 0, a: 0.22, color: rgb('#8FC3DE') }); s.dabs(60, { len: 110, w: 2.4, dir: 0.4, spread: 0.9, t: 0, a: 0.6, color: rgb('#F6FDFF') }); s.wash(0.03, 0.01); }],
  pitch: [10, '#5FB548', (s) => { const { S, c } = s; c.fillStyle = '#6FC153'; c.fillRect(0, 0, S / 2, S); c.fillStyle = '#54A945'; c.fillRect(S / 2, 0, S / 2, S); s.dabs(1500, { len: 10, w: 3, dir: -PI / 2, spread: 0.3, t: 0.14, a: 0.2 }); s.dabs(1200, { len: 10, w: 3, dir: -PI / 2, spread: 0.3, t: -0.12, a: 0.18 }); s.wash(0.014, 0.02); }],
  hedge: [2, '#4F8F3F', (s) => { s.c.fillStyle = '#2F5F45'; s.c.fillRect(0, 0, s.S, s.S); leafage(s, [[420, 22, -0.12, 0.9], [420, 20, 0, 0.9], [300, 18, 0.12, 0.9], [90, 15, 0.26, 0.9]]); s.wash(0.08, 0.02); }],
  leaves: [2, '#6DAA48', (s) => { s.c.fillStyle = '#3F7A47'; s.c.fillRect(0, 0, s.S, s.S); leafage(s, [[320, 30, -0.1, 0.9], [300, 28, 0, 0.9], [220, 24, 0.13, 0.9], [70, 20, 0.3, 0.9]]); s.wash(0.08, 0.02); }],
  bark: [2, '#80604A', (s) => { s.c.fillStyle = '#553F47'; s.c.fillRect(0, 0, s.S, s.S); const { r, S } = s; for (let i = 0; i < 190; i++) { const x = r() * S, y = r() * S, w = r.range(14, 32), l = r.range(70, 170), t = r.range(-0.14, 0.2); s.at(x, y, l, (c) => { c.fillStyle = css(tone(s.base, t), 0.85); c.beginPath(); c.moveTo(0, -l / 2); c.quadraticCurveTo(w * 0.7, -l * 0.2, w * 0.35, l / 2); c.quadraticCurveTo(-w * 0.8, l * 0.2, 0, -l / 2); c.fill(); }); } s.wash(0.07, 0.04); }],
  bark_pale: [2, '#D9D2C4', (s) => { const { r, S } = s; s.dabs(110, { len: 60, w: 8, spread: 0.08, t: -0.34, a: 0.4 }); for (let i = 0; i < 16; i++) s.at(r() * S, r() * S, 40, (c) => { c.fillStyle = 'rgba(80,66,84,.7)'; c.beginPath(); c.ellipse(0, 0, r.range(12, 26), r.range(4, 9), 0, 0, 7); c.fill(); }); s.wash(0.05, 0.03); }],
  metal: [2, '#8F9BA8', (s) => { s.dabs(240, { len: 240, w: 6, spread: 0.015, t: 0.2, a: 0.12 }); s.dabs(240, { len: 240, w: 6, spread: 0.015, t: -0.16, a: 0.12 }); s.wash(0.045, 0.012); }],
  iron: [2, '#4B5468', (s) => { s.dabs(150, { len: 90, w: 40, spread: PI, t: 0.12, a: 0.12 }); s.dabs(120, { len: 14, w: 9, spread: PI, t: 0, a: 0.3, clusters: 10, cr: 40, color: rgb('#8A5A48') }); s.wash(0.06, 0.03); }],
  brass: [2, '#D9A441', (s) => { s.dabs(200, { len: 160, w: 10, spread: 0.03, t: 0.3, a: 0.16 }); s.dabs(160, { len: 150, w: 9, spread: 0.03, t: -0.16, a: 0.14 }); s.wash(0.05, 0.02); }],
  copper: [2, '#C77A52', (s) => { s.dabs(160, { len: 150, w: 10, spread: 0.04, t: 0.24, a: 0.16 }); s.dabs(60, { len: 40, w: 22, spread: PI, t: 0, a: 0.22, clusters: 8, cr: 50, color: rgb('#79B8A0') }); s.wash(0.05, 0.02); }],
  corrugated: [2, '#93A3A8', (s) => { const { S } = s; s.px((x, y, o) => { const v = sin(x / S * PI * 2 * 16), c = tone(o, v > 0 ? v * 0.14 : v * 0.2); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }); s.wash(0.06, 0.02); }],
  tarmac: [4, '#6E6F80', (s) => { s.dabs(900, { len: 5, w: 4, spread: PI, t: 0.2, a: 0.28 }); s.dabs(700, { len: 5, w: 4, spread: PI, t: -0.2, a: 0.25 }); s.dabs(24, { len: 150, w: 60, spread: PI, t: -0.1, a: 0.16 }); s.wash(0.05, 0.03); }],
  concrete: [4, '#BDB8B2', (s) => { s.dabs(110, { len: 120, w: 50, spread: PI, t: 0.12, a: 0.14 }); s.dabs(90, { len: 110, w: 44, spread: PI, t: -0.1, a: 0.14 }); s.dabs(120, { len: 5, w: 5, spread: PI, t: -0.22, a: 0.35, clusters: 14, cr: 60 }); s.wash(0.04, 0.02); }],
  fabric: [1, '#E9E2D2', (s) => { s.px((x, y, o) => { const k = ((x >> 2) + (y >> 2)) & 1 ? 0.03 : -0.03, c = tone(o, k); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }); s.wash(0.04, 0.015); }],
  awning: [1.6, '#F4ECDC', (s) => { const { S, c } = s; c.fillStyle = '#B3264A'; for (let i = 0; i < 4; i++) c.fillRect(i * S / 4, 0, S / 8, S); s.wash(0.035, 0.015); }],
  carpet: [3, '#8E3A52', (s) => { const { S } = s; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s.at((i + 0.5 + (j % 2) * 0.5) * S / 4, (j + 0.5) * S / 4, 30, (c) => { c.rotate(PI / 4); c.fillStyle = 'rgba(217,164,65,.55)'; c.fillRect(-17, -17, 34, 34); c.fillStyle = '#7B2F48'; c.fillRect(-10, -10, 20, 20); }); s.px((x, y, o) => { const c = tone(o, s.noise('fine', x * 2, y * 2) * 0.05); o[0] = c[0]; o[1] = c[1]; o[2] = c[2]; }); s.wash(0.04, 0.02); }],
  hazard: [2, '#FFB627', (s) => { const { S, c } = s; c.fillStyle = '#2B3145'; for (let i = -4; i < 8; i++) { c.beginPath(); const x = i * S / 4; c.moveTo(x, 0); c.lineTo(x + S / 8, 0); c.lineTo(x + S / 8 + S, S); c.lineTo(x + S, S); c.fill(); } s.wash(0.04, 0.02); }],
  glass: [2, '#BFE3EE', (s) => { s.dabs(26, { len: 420, w: 46, dir: -0.9, spread: 0.02, t: 0, a: 0.2, color: rgb('#F2FCFF') }); s.wash(0.03, 0); }],
  water_flat: [6, '#3FA6B4', (s) => { s.dabs(160, { len: 90, w: 8, spread: 0.1, t: 0.24, a: 0.3 }); s.wash(0.05, 0.01); }],
};
/** Packed terrace of supporters: rows of simple heads, hats and scarves in club colours. */
function crowd(s, kit) {
  const { S, r, c } = s, rows = 10, cols = 14, h = S / rows, w = S / cols; const skins = ['#F2C7A0', '#D99E73', '#A96E4B', '#6F4633', '#F7D7B8'], hair = ['#3B2A33', '#6B4430', '#B9803F', '#2A2438', '#8E8A92', '#A24A32'];
  c.fillStyle = '#39345C'; c.fillRect(0, 0, S, S);
  for (let y = 0; y <= rows; y++) { const Y = (y + 0.55) * h; c.fillStyle = 'rgba(30,26,58,.45)'; c.fillRect(0, Y + h * 0.4, S, h * 0.16);
    for (let x = 0; x < cols; x++) { const q = makeRng((y % rows) * 57 + x * 7 + 3), X = (x + (y % 2) * 0.5 + (q() - 0.5) * 0.24) * w, k = q.range(0.9, 1.08), shirt = q.pick(kit), skin = q.pick(skins), hr = q.pick(hair), scarf = q.pick(kit), up = q() < 0.28, hat = q() < 0.26, dy = (q() - 0.5) * h * 0.16;
      for (const ox of [0, S, -S]) { if (X + ox < -w || X + ox > S + w) continue; c.save(); c.translate(X + ox, Y + dy); c.scale(k, k); const body = css(tone(rgb(shirt), -0.08)); c.fillStyle = body; c.beginPath(); c.moveTo(-w * 0.44, h * 0.62); c.quadraticCurveTo(-w * 0.44, h * 0.08, 0, h * 0.06); c.quadraticCurveTo(w * 0.44, h * 0.08, w * 0.44, h * 0.62); c.fill();
        if (up) { c.strokeStyle = body; c.lineWidth = w * 0.17; c.beginPath(); c.moveTo(-w * 0.32, h * 0.26); c.lineTo(-w * 0.4, -h * 0.3); c.moveTo(w * 0.32, h * 0.26); c.lineTo(w * 0.4, -h * 0.3); c.stroke(); c.strokeStyle = scarf; c.lineWidth = h * 0.13; c.beginPath(); c.moveTo(-w * 0.5, -h * 0.36); c.quadraticCurveTo(0, -h * 0.28, w * 0.5, -h * 0.36); c.stroke(); } else { c.strokeStyle = scarf; c.lineWidth = h * 0.12; c.beginPath(); c.arc(0, h * 0.02, w * 0.2, 0.3, PI - 0.3); c.stroke(); }
        c.fillStyle = skin; c.beginPath(); c.ellipse(0, -h * 0.13, w * 0.21, h * 0.2, 0, 0, 7); c.fill(); c.fillStyle = hat ? scarf : hr; c.beginPath(); c.ellipse(0, -h * 0.2, w * 0.235, h * 0.17, 0, PI, PI * 2); c.fill(); if (hat) { c.fillStyle = '#FBF8F0'; c.beginPath(); c.arc(0, -h * 0.38, w * 0.07, 0, 7); c.fill(); } c.restore(); } } }
  s.px((x, y, o) => { const t = (y % h) / h, k = tone(o, -0.1 + 0.02 * t); o[0] = k[0]; o[1] = k[1]; o[2] = k[2]; });
}
D.crowd = [8, '#7C6A78', (s) => crowd(s, ['#B3264A', '#FBF1DC', '#FFB627', '#2F6E57', '#3E5C96', '#E0861A', '#FBF1DC']), 1024];
D.crowd_mossgate = [8, '#6E8268', (s) => crowd(s, ['#2F7A4D', '#FBF1DC', '#5FAE6E', '#2F7A4D', '#F4E6C2', '#FFB627']), 1024];
D.crowd_gullhaven = [8, '#8A7D62', (s) => crowd(s, ['#FFC933', '#22335F', '#FBF1DC', '#FFC933', '#2F8FE0', '#22335F']), 1024];
const ALIAS = { bricks: 'brick', wall: 'plaster', roof: 'slate_roof', wood: 'planks', plank: 'planks', cobbles: 'cobble', grass_tall: 'meadow', dry_stone: 'drystone', ground: 'dirt', floor: 'wood_floor', steel: 'metal', gold: 'brass', cloth: 'fabric', canvas: 'fabric', foliage: 'leaves', leaf: 'leaves', road: 'tarmac', pavement: 'paving', flagstone: 'paving', whitewash: 'plaster', render: 'plaster', straw: 'hay', mud: 'dirt', slates: 'slate_roof', tiles: 'tile_roof', stage: 'planks_dark', trunk: 'bark', birch: 'bark_pale', rope: 'thatch', stripes: 'awning' };
export const TEX_NAMES = Object.keys(D);
const cache = new Map(), sheets = new Map();
const key = (n) => (D[n] ? n : ALIAS[n] ?? null);
function sheet(k) { if (sheets.has(k)) return sheets.get(k); const [m, base, paint, size = 512] = D[k]; const s = new Sheet(size, m, base, [...k].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 7)); paint(s);
  const d = s.c.getImageData(0, 0, size, size).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 64) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } s.avg = [r / n, g / n, b / n]; sheets.set(k, s); return s; }
export function texInfo(name) { const k = key(name.split('#')[0]); if (!k) return null; const s = sheet(k); return { name: k, metres: s.M, color: new THREE.Color(`rgb(${round(s.avg[0])},${round(s.avg[1])},${round(s.avg[2])})`) }; }
export function tex(name, { neutral = false } = {}) {
  const [raw, tint] = String(name).split('#'), k = key(raw); if (!k) return null; const id = k + (tint ? '#' + tint.toUpperCase() : '') + (neutral ? '|n' : ''); if (cache.has(id)) return cache.get(id);
  const s = sheet(k); let cv = s.cv;
  if (tint || neutral) { cv = document.createElement('canvas'); cv.width = cv.height = s.S; const c = cv.getContext('2d'), im = s.c.getImageData(0, 0, s.S, s.S), d = im.data; const to = neutral ? [236, 236, 236] : rgb('#' + tint.slice(0, 6).padEnd(6, '0')), a = s.avg, k0 = to[0] / a[0], k1 = to[1] / a[1], k2 = to[2] / a[2]; for (let i = 0; i < d.length; i += 4) { d[i] *= k0; d[i + 1] *= k1; d[i + 2] *= k2; } c.putImageData(im, 0, 0); }
  const t = new THREE.CanvasTexture(cv); t.name = 'tex:' + id; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.setScalar(1 / s.M); t.userData.metres = s.M; cache.set(id, t); return t;
}

// ── data textures for sky, water and post ──────────────────────────────────────────────────────────────────────────
const dataTex = (data, size) => { const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
let _noise, _wave;
/** Tiling 256² noise: R soft fbm, G billow, B fine fbm, A large blobs. */
export function noiseTexture() {
  if (_noise) return _noise; const s = 256, a = bakeNoise(s, 4, 5, 3), b = bakeNoise(s, 5, 5, 5, 0.52, true), c = bakeNoise(s, 16, 4, 7), e = bakeNoise(s, 3, 2, 9), d = new Uint8Array(s * s * 4);
  for (let i = 0; i < s * s; i++) { d[i * 4] = clamp(a[i] * 0.85 + 0.5) * 255; d[i * 4 + 1] = clamp(0.62 - b[i] * 0.72) * 255; d[i * 4 + 2] = clamp(c[i] * 0.85 + 0.5) * 255; d[i * 4 + 3] = clamp(e[i] * 0.85 + 0.5) * 255; }
  return (_noise = dataTex(d, s));
}
/** Tiling water normals: RG slope, B height, A crest mask. Broad, rounded, stylised ripples. */
export function waveTexture() {
  if (_wave) return _wave; const s = 256, r = makeRng(41), h = new Float32Array(s * s), n = bakeNoise(s, 6, 3, 51);
  const W = Array.from({ length: 14 }, () => { const kx = r.int(-6, 6), ky = r.int(1, 7); return [kx, ky, r() * 7, 1 / (1.2 + hypot(kx, ky) * 0.55)]; }); let tot = 0; for (const w of W) tot += w[3];
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { let v = 0; const q = n[y * s + x] * 1.5; for (const w of W) { const p = sin((x * w[0] + y * w[1]) / s * PI * 2 + w[2] + q); v += (1 - abs(p)) * w[3]; } h[y * s + x] = v / tot; }
  const d = new Uint8Array(s * s * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const i = (y * s + x) * 4, H = (a, b) => h[((b + s) % s) * s + ((a + s) % s)]; const dx = (H(x + 1, y) - H(x - 1, y)) * 9, dy = (H(x, y + 1) - H(x, y - 1)) * 9; d[i] = clamp(0.5 - dx) * 255; d[i + 1] = clamp(0.5 - dy) * 255; d[i + 2] = clamp(H(x, y)) * 255; d[i + 3] = clamp(smooth(0.42, 0.62, H(x, y))) * 255; }
  return (_wave = dataTex(d, s));
}
