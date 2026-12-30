// Pure sample synthesis (no WebAudio, runs in Node): plucked strings, bells, drums, crowds, reverb impulse.
// Everything returns Float32Array at SR (or CROWD_SR) and is deterministic for a given seed.
import { makeRng, clamp } from '../core/math.js';
export const SR = 44100, CROWD_SR = 22050;
const TAU = Math.PI * 2;
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
export const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

/** Direct-form-II-transposed biquad. type: lp hp bp (constant peak) */
export class BQ {
  constructor(type, f, q = 0.707, sr = SR) { this.z1 = this.z2 = 0; this.set(type, f, q, sr); }
  set(type, f, q, sr) {
    const w = TAU * clamp(f, 10, sr * 0.47) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q), n = 1 / (1 + a); this.a1 = -2 * c * n; this.a2 = (1 - a) * n;
    if (type === 'lp') { this.b0 = this.b2 = (1 - c) / 2 * n; this.b1 = (1 - c) * n; }
    else if (type === 'hp') { this.b0 = this.b2 = (1 + c) / 2 * n; this.b1 = -(1 + c) * n; }
    else { this.b0 = a * n; this.b1 = 0; this.b2 = -a * n; }
  }
  run(x) { const y = this.b0 * x + this.z1; this.z1 = this.b1 * x - this.a1 * y + this.z2; this.z2 = this.b2 * x - this.a2 * y; return y; }
}
/** Peak-normalises and fades the last part so no sample can click. */
export function finish(y, peak = 0.9, fade = 0.03, sr = SR) {
  let m = 0; for (let i = 0; i < y.length; i++) { const a = Math.abs(y[i]); if (a > m) m = a; }
  const k = m > 0 ? peak / m : 0, n = Math.min(y.length, Math.round(fade * sr)), s = y.length - n;
  for (let i = 0; i < y.length; i++) y[i] *= i < s ? k : k * (y.length - 1 - i) / n;
  return y;
}
const nz = (r) => r() * 2 - 1;

/** Karplus-Strong string: shaped one-period excitation, two-point damping, allpass tuning, optional wooden body. */
export function pluck(f, { dur = 2.4, t60 = 3, damp = 0.4, hard = 0.5, pos = 0.22, noise = 0.3, body = [], thump = 0, seed = 1 } = {}) {
  const n = Math.round(dur * SR), y = new Float32Array(n), P = SR / f, r = makeRng(seed), L = Math.max(8, Math.round(P)), pk = Math.max(2, Math.round(L * pos));
  let ex = new Float32Array(L), mean = 0;
  for (let i = 0; i < L; i++) { const tri = i < pk ? i / pk : 1 - (i - pk) / (L - pk), vel = i < pk ? 1 : -pk / (L - pk); ex[i] = ((tri * 2 - 1) * (1 - hard) + vel * hard) * (1 - noise) + nz(r) * noise; }
  const k = 0.15 + hard * 0.7; for (let pass = 0, s = 0; pass < 3; pass++) for (let i = 0; i < L; i++) { s += k * (ex[i] - s); if (pass) ex[i] = s; }
  for (const v of ex) mean += v / L;
  const D = P - damp, M = Math.max(2, Math.floor(D - 0.1)), fr = D - M, C = (1 - fr) / (1 + fr), g = 10 ** (-3 / (f * t60)), dl = new Float32Array(M);
  for (let i = 0; i < M; i++) dl[i] = ex[i % L] - mean;
  let ix = 0, prev = 0, ax = 0, ay = 0;
  for (let i = 0; i < n; i++) { const x = dl[ix]; y[i] = x; const lp = (1 - damp) * x + damp * prev; prev = x; const o = C * lp + ax - C * ay; ax = lp; ay = o; dl[ix] = o * g; if (++ix === M) ix = 0; }
  if (body.length) { const bs = body.map(([bf, q, bg]) => [new BQ('bp', bf, q), bg]); for (let i = 0; i < n; i++) { const x = y[i]; let s = x; for (const [b, bg] of bs) s += b.run(x) * bg; y[i] = s; } }
  if (thump) { const b = new BQ('lp', 700, 0.8); for (let i = 0; i < 0.05 * SR; i++) y[i] += b.run(nz(r)) * thump * Math.exp(-i / (0.009 * SR)); }
  const a = Math.round(0.0012 * SR); for (let i = 0; i < a; i++) y[i] *= i / a;
  return finish(y, 0.9, Math.min(0.4, dur * 0.25));
}
/** Struck bar/bell from decaying partials [ratio, amp, t60]. */
export function modal(f, partials, { dur = 2, click = 0.1, seed = 3, drop = 0 } = {}) {
  const n = Math.round(dur * SR), y = new Float32Array(n), r = makeRng(seed);
  for (const [ratio, amp, t60] of partials) {
    const fr = f * ratio; if (fr > SR * 0.45) continue; const k = 10 ** (-3 / (t60 * SR)); let ph = r() * 0.4, a = amp;
    for (let i = 0; i < n && a > 1e-5; i++) { y[i] += Math.sin(ph) * a; ph += TAU * fr * (1 + drop * Math.exp(-i / (0.018 * SR))) / SR; a *= k; }
  }
  const h = new BQ('hp', 2500); for (let i = 0; i < 0.012 * SR; i++) y[i] += h.run(nz(r)) * click * Math.exp(-i / (0.0025 * SR));
  const a = Math.round(0.0008 * SR); for (let i = 0; i < a; i++) y[i] *= i / a;
  return finish(y, 0.9, dur * 0.2);
}
export const GLOCK = [[1, 1, 1.9], [2.756, 0.42, 0.8], [5.404, 0.2, 0.32], [8.93, 0.07, 0.12]];
export const CLANG = [[1, 0.8, 0.9], [1.51, 0.7, 0.7], [2.31, 0.6, 0.55], [2.94, 0.5, 0.5], [4.17, 0.35, 0.3], [5.62, 0.25, 0.2]];
/** Filtered noise burst. bands: [[type, f, q, gain]] summed. */
export function burst({ dur = 0.2, a = 0.001, d = 0.05, bands = [['bp', 2000, 1, 1]], seed = 5, grain = 0 }) {
  const n = Math.round(dur * SR), y = new Float32Array(n), r = makeRng(seed), bs = bands.map(([t, f, q, g]) => [new BQ(t, f, q), g]); let gate = 1;
  for (let i = 0; i < n; i++) { const t = i / SR; if (grain && r() < grain) gate = r(); const x = nz(r) * gate; let s = 0; for (const [b, g] of bs) s += b.run(x) * g; y[i] = s * (t < a ? t / a : Math.exp(-(t - a) / d)); }
  return y;
}
/** Tuned skin with a pitch drop and membrane modes, plus stick noise. */
export function skin({ f0, f1, dur = 0.5, t60 = 0.35, sweep = 0.03, modes = [[1, 1], [1.59, 0.35], [2.14, 0.2]], tap = 0.3, tapF = 900, tapD = 0.012, seed = 9 }) {
  const n = Math.round(dur * SR), y = new Float32Array(n), r = makeRng(seed);
  modes.forEach(([ratio, amp], mi) => { let ph = 0; const k = 10 ** (-3 / (t60 / (1 + mi * 0.8) * SR)); let a = amp; for (let i = 0; i < n; i++) { ph += TAU * ratio * (f1 + (f0 - f1) * Math.exp(-i / (sweep * SR))) / SR; y[i] += Math.sin(ph) * a; a *= k; } });
  const b = new BQ('bp', tapF, 0.8); for (let i = 0; i < n; i++) y[i] += b.run(nz(r)) * tap * 2.5 * Math.exp(-i / (tapD * SR));
  const a = Math.round(0.001 * SR); for (let i = 0; i < a; i++) y[i] *= i / a;
  return y;
}
const mixInto = (y, x, at = 0, g = 1) => { const o = Math.round(at * SR); for (let i = 0; i < x.length && o + i < y.length; i++) if (o + i >= 0) y[o + i] += x[i] * g; return y; };

/** Drum kit: name → (variant seed) → samples. */
export const DRUMS = {
  bod: (s) => finish(skin({ f0: 128, f1: 74, dur: 0.6, t60: 0.5, sweep: 0.035, tap: 0.22, tapF: 620, seed: s }), 0.9, 0.1),
  bodh: (s) => finish(skin({ f0: 205, f1: 152, dur: 0.3, t60: 0.2, sweep: 0.02, tap: 0.4, tapF: 1100, seed: s + 1 }), 0.8, 0.08),
  rim: (s) => finish(mixInto(skin({ f0: 900, f1: 820, dur: 0.12, t60: 0.05, tap: 0.6, tapF: 2400, tapD: 0.004, seed: s + 2 }), burst({ dur: 0.06, d: 0.006, bands: [['bp', 3200, 2, 1]], seed: s }), 0, 0.6), 0.7),
  kick: (s) => finish(skin({ f0: 150, f1: 47, dur: 0.45, t60: 0.38, sweep: 0.028, modes: [[1, 1]], tap: 0.14, tapF: 1500, tapD: 0.004, seed: s + 3 }), 0.9, 0.1),
  brush: (s) => finish(mixInto(burst({ dur: 0.24, a: 0.002, d: 0.055, bands: [['bp', 2600, 0.6, 1], ['hp', 6000, 0.7, 0.35]], seed: s + 4 }), skin({ f0: 230, f1: 188, dur: 0.12, t60: 0.1, tap: 0, seed: s }), 0, 0.22), 0.7),
  swish: (s) => finish(burst({ dur: 0.34, a: 0.09, d: 0.07, bands: [['bp', 4200, 0.7, 1]], seed: s + 5 }), 0.5),
  hat: (s) => finish(burst({ dur: 0.09, a: 0.0008, d: 0.018, bands: [['hp', 7200, 0.8, 1]], seed: s + 6 }), 0.5),
  tamb: (s) => { const y = new Float32Array(0.26 * SR | 0); [0, 0.011, 0.024, 0.05].forEach((t, i) => mixInto(y, burst({ dur: 0.18, a: 0.001, d: 0.028, bands: [['hp', 6500, 0.9, 1], ['bp', 9100, 9, 1.4]], seed: s + i * 17 }), t, [0.7, 0.9, 0.6, 0.35][i])); return finish(y, 0.55); },
  snare: (s) => finish(mixInto(burst({ dur: 0.26, a: 0.001, d: 0.05, bands: [['bp', 1900, 0.6, 0.8], ['hp', 4200, 0.7, 0.6]], seed: s + 7 }), skin({ f0: 260, f1: 196, dur: 0.16, t60: 0.12, tap: 0.1, seed: s }), 0, 0.45), 0.8),
  tom: (s) => finish(skin({ f0: 168, f1: 98, dur: 0.6, t60: 0.5, sweep: 0.05, tap: 0.2, tapF: 800, seed: s + 8 }), 0.9, 0.1),
  big: (s) => finish(skin({ f0: 104, f1: 41, dur: 1.5, t60: 1.25, sweep: 0.055, modes: [[1, 1], [1.5, 0.32], [2.02, 0.2], [2.6, 0.1]], tap: 0.3, tapF: 420, tapD: 0.03, seed: s + 9 }).map((v) => Math.tanh(v * 1.7)), 0.95, 0.4),
  cym: (s) => finish(mixInto(burst({ dur: 2.2, a: 0.004, d: 0.5, bands: [['hp', 5200, 0.7, 0.8], ['bp', 3400, 1.2, 0.35]], seed: s + 10 }), modal(412, [[1.34, 0.4, 0.8], [2.17, 0.5, 0.9], [3.73, 0.5, 1.1], [5.31, 0.5, 1], [7.9, 0.4, 0.8]], { dur: 1.6, seed: s }), 0, 0.16), 0.6, 0.6),
  clap: (s) => { const y = new Float32Array(0.34 * SR | 0), r = makeRng(s * 131 + 11); // a stand of people, never quite together
    for (let p = 0; p < 16; p++) mixInto(y, burst({ dur: 0.07, a: 0.0006, d: r.range(0.006, 0.014), bands: [['bp', r.range(850, 2100), r.range(1.2, 2.6), 1]], seed: s * 77 + p }), 0.004 + Math.abs(r() + r() + r() - 1.5) * 0.03, r.range(0.4, 1)); return finish(y, 0.75, 0.1); },
  stomp: (s) => { const y = new Float32Array(0.5 * SR | 0), r = makeRng(s * 57 + 3); for (let p = 0; p < 9; p++) mixInto(y, skin({ f0: r.range(110, 150), f1: r.range(52, 74), dur: 0.3, t60: 0.2, tap: 0.25, tapF: 380, seed: s * 9 + p }), r() * 0.028, r.range(0.4, 1)); return finish(y, 0.9, 0.15); },
};
/** Sampled pitched instruments: nearest root in `step` semitones is rendered, then re-pitched by playback rate. */
export const PITCHED = {
  harp: { lo: 36, hi: 99, step: 3, make: (m) => pluck(mtof(m), { dur: m > 76 ? 1.5 : m > 60 ? 2.4 : 3, t60: m > 76 ? 1.9 : 3.6, damp: m > 76 ? 0.18 : 0.34, hard: 0.34, pos: 0.36, noise: 0.1, body: [[170, 3, 0.25], [410, 3, 0.2]], seed: m * 13 }) },
  guitar: { lo: 36, hi: 88, step: 3, make: (m) => pluck(mtof(m), { dur: m > 64 ? 1.4 : 2, t60: m > 64 ? 1.7 : 2.6, damp: 0.42, hard: 0.62, pos: 0.16, noise: 0.24, body: [[108, 4, 0.5], [205, 4, 0.45], [390, 3, 0.25]], thump: 0.12, seed: m * 29 }) },
  bass: { lo: 26, hi: 62, step: 3, make: (m) => pluck(mtof(m), { dur: 1.7, t60: 1.9, damp: 0.5, hard: 0.2, pos: 0.3, noise: 0.08, body: [[95, 2, 0.5], [230, 3, 0.35], [620, 3, 0.35]], thump: 0.5, seed: m * 7 }) },
  glock: { lo: 67, hi: 108, step: 4, make: (m) => modal(mtof(m), GLOCK, { dur: 2, click: 0.12, seed: m }) },
  clang: { lo: 55, hi: 91, step: 6, make: (m) => modal(mtof(m), CLANG, { dur: 1.1, click: 0.5, seed: m }) },
};

/** Coloured noise loop. */
export function noise(kind = 'white', sec = 2, seed = 21, sr = SR) {
  const n = Math.round(sec * sr), y = new Float32Array(n), r = makeRng(seed); let b0 = 0, b1 = 0, b2 = 0, br = 0;
  for (let i = 0; i < n; i++) { const w = nz(r);
    if (kind === 'white') y[i] = w * 0.5;
    else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; y[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16; }
    else { br = (br + 0.02 * w) / 1.02; y[i] = br * 3.2; } }
  return y;
}
/** Folds the tail back over the head (equal power) so a noise bed loops without a seam. */
function seamless(y, sec, sr) { const n = Math.round(sec * sr), x = y.length - n, o = y.slice(0, n); for (let i = 0; i < x; i++) { const t = i / x * Math.PI / 2; o[i] = y[i] * Math.sin(t) + y[n + i] * Math.cos(t); } return o; }
/** People: formant-filtered pulses with speech-like or held envelopes, over formant noise. kind: 'murmur' | 'roar' */
export function crowdLoop(kind, seed = 40, sec = 6) {
  const sr = CROWD_SR, over = 0.6, n = Math.round((sec + over) * sr), y = new Float32Array(n), r = makeRng(seed), roar = kind === 'roar', src = noise('pink', sec + over, seed + 1, sr);
  const F = roar ? [[720, 1.3, 1], [1250, 1.6, 0.7], [2700, 1.4, 0.32]] : [[430, 0.9, 1], [980, 1.1, 0.42], [2300, 1.2, 0.12]], bs = F.map(([f, q, g]) => [new BQ('bp', f, q, sr), g]); let am = 1, tgt = 1;
  for (let i = 0; i < n; i++) { if (i % 2205 === 0) tgt = r.range(0.7, 1.15); am += (tgt - am) * 0.0004; let s = 0; for (const [b, g] of bs) s += b.run(src[i]) * g; y[i] = s * am * 2.2; }
  const people = roar ? 34 : 44;
  for (let p = 0; p < people; p++) {
    const len = Math.round((roar ? r.range(0.9, 2.4) : r.range(0.6, 1.9)) * sr), at = Math.floor(r() * (n - len)), f0 = roar ? r.range(150, 430) : r.range(88, 235), amp = (roar ? 0.05 : 0.07) * r.range(0.35, 1), syl = r.range(2.6, 5), glide = roar ? r.range(-0.12, 0.25) : r.range(-0.2, 0.05);
    const a = new BQ('bp', roar ? r.range(620, 860) : r.range(320, 720), 5, sr), b = new BQ('bp', roar ? r.range(1050, 1500) : r.range(900, 2000), 7, sr); let ph = r(), drift = 0;
    for (let i = 0; i < len; i++) { const t = i / len; if (i % 400 === 0) drift = r.range(-0.02, 0.02); ph += f0 * (1 + glide * t + drift) / sr; ph -= Math.floor(ph); const s = (ph < 0.12 ? 1 : -0.136) * amp;
      const e = Math.sin(Math.PI * t) ** 0.6 * (roar ? 1 : 0.25 + 0.75 * Math.abs(Math.sin(Math.PI * syl * i / sr))); y[at + i] += (a.run(s) * 1.4 + b.run(s)) * e * 3; }
  }
  return finish(seamless(y, sec, sr), 0.8, 0);
}
/** Dense patter: rain on ground ('rain') or applause ('applause'). */
export function patter(kind, seed = 60, sec = 4) {
  const sr = CROWD_SR, over = 0.3, n = Math.round((sec + over) * sr), y = new Float32Array(n), r = makeRng(seed), app = kind === 'applause', count = Math.round((app ? 300 : 420) * (sec + over));
  for (let k = 0; k < count; k++) { const at = Math.floor(r() * (n - 900)), f = app ? r.range(800, 2300) : r.range(1800, 7000), d = (app ? r.range(0.003, 0.007) : r.range(0.0012, 0.005)) * sr, g = app ? r.range(0.3, 1) : r() ** 3, b = new BQ('bp', f, app ? 1.6 : 4, sr); for (let i = 0; i < 800; i++) y[at + i] += b.run(nz(r)) * g * Math.exp(-i / d); }
  return finish(seamless(y, sec, sr), 0.7, 0);
}
/** Stereo room: a few early taps, then a tail that darkens as it decays. */
export function impulse(sr, sec = 1.6, seed = 80) {
  return [0, 1].map((ch) => { const n = Math.round(sec * sr), y = new Float32Array(n), r = makeRng(seed + ch * 7); let lp = 0;
    for (const [ms, g] of [[11, 0.5], [17, 0.4], [26, 0.36], [37, 0.28], [51, 0.22]]) y[Math.round((ms + ch * 2.3 + r() * 2) * sr / 1000)] += g * (r() < 0.5 ? -1 : 1);
    for (let i = Math.round(0.018 * sr); i < n; i++) { const t = i / sr, k = 0.55 * Math.exp(-t * 2.2) + 0.06; lp += k * (nz(r) - lp); y[i] += lp * 0.5 * 10 ** (-3 * t / sec) * Math.min(1, (t - 0.018) / 0.03); }
    return y; });
}

/** Every sample has a string key, so the worker and the on-demand path share one recipe. → { data, rate } */
export function renderSample(key) {
  const [kind, name] = key.split(':');
  if (kind === 'note') { const [, inst, m] = /^([a-z]+)(\d+)$/.exec(name); return { data: PITCHED[inst].make(+m), rate: SR }; }
  if (kind === 'drum') { const [, d, v] = /^([a-z]+)(\d)$/.exec(name); return { data: DRUMS[d](+v * 101 + 17), rate: SR }; }
  if (kind === 'noise') return { data: noise(name, 2.5), rate: SR };
  return { data: name === 'rain' || name === 'applause' ? patter(name) : crowdLoop(name), rate: CROWD_SR };
}
export function sampleKeys() {
  const k = ['noise:white', 'noise:pink', 'noise:brown']; for (const [n, d] of Object.entries(PITCHED)) for (let m = d.lo; m <= d.hi; m += d.step) k.push(`note:${n}${m}`);
  for (const n of Object.keys(DRUMS)) for (let v = 0; v < 3; v++) k.push(`drum:${n}${v}`); return k.concat(['crowd:murmur', 'crowd:roar', 'crowd:rain', 'crowd:applause']);
}
