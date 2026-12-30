// Creature voices: a tiny source-filter synth rendered once per species. Pure, so every voice is testable and repeatable.
import { makeRng, clamp, lerp } from '../core/math.js';
import { SR, BQ, finish, hash } from './synth.js';
// Each shape: f0 (Hz), sylls [min,max], len, gap, pitch contour points [t, multiple], formants [start, end, q, gain], rough [Hz, depth], breath, vib [Hz, depth], src saw|sine|buzz|bell, sub
const SHAPES = {
  growl: { f0: 128, n: [1, 2], len: 0.34, gap: 0.05, c: [[0, 0.8], [0.25, 1.15], [1, 0.72]], F: [[520, 420, 4, 1], [1150, 900, 5, 0.6]], rough: [34, 0.75], breath: 0.22, src: 'saw', sub: 0.4 },
  bark: { f0: 210, n: [2, 3], len: 0.13, gap: 0.075, c: [[0, 0.75], [0.2, 1.3], [1, 0.7]], F: [[700, 520, 4, 1], [1500, 1100, 5, 0.7]], rough: [48, 0.35], breath: 0.3, src: 'saw', sub: 0.2 },
  bleat: { f0: 290, n: [1, 2], len: 0.46, gap: 0.07, c: [[0, 0.92], [0.12, 1.06], [0.8, 1], [1, 0.85]], F: [[820, 760, 5, 1], [1750, 1650, 6, 0.8], [2900, 2800, 7, 0.4]], rough: [11, 0.55], breath: 0.1, vib: [11, 0.05], src: 'saw' },
  chirp: { f0: 2100, n: [2, 4], len: 0.085, gap: 0.05, c: [[0, 0.8], [0.35, 1.35], [1, 0.95]], F: [], breath: 0.03, src: 'sine' },
  squeak: { f0: 880, n: [2, 3], len: 0.12, gap: 0.05, c: [[0, 0.85], [0.4, 1.35], [1, 1.1]], F: [[1400, 1900, 3, 1], [3100, 3500, 4, 0.5]], breath: 0.08, vib: [17, 0.03], src: 'saw' },
  moo: { f0: 142, n: [1, 1], len: 0.85, gap: 0.05, c: [[0, 0.82], [0.25, 1.05], [0.7, 1.12], [1, 0.84]], F: [[330, 620, 4, 1], [880, 1100, 5, 0.45]], rough: [23, 0.18], breath: 0.1, vib: [5, 0.015], src: 'saw', sub: 0.35 },
  bell: { f0: 760, n: [2, 3], len: 0.36, gap: -0.2, c: [[0, 1.03], [0.1, 1], [1, 1]], F: [], breath: 0, src: 'bell' },
  buzz: { f0: 245, n: [1, 2], len: 0.4, gap: 0.04, c: [[0, 0.8], [0.3, 1.2], [0.6, 1.05], [1, 1.35]], F: [[1100, 1700, 3, 1], [2400, 3000, 4, 0.7]], rough: [62, 0.5], breath: 0.05, vib: [24, 0.05], src: 'buzz' },
  howl: { f0: 235, n: [1, 1], len: 1.1, gap: 0.05, c: [[0, 0.7], [0.3, 1.25], [0.7, 1.3], [1, 0.82]], F: [[420, 560, 5, 1], [900, 780, 6, 0.4]], breath: 0.12, vib: [5.5, 0.018], src: 'saw', sub: 0.12 },
  hum: { f0: 330, n: [1, 3], len: 0.36, gap: 0.03, c: [[0, 0.94], [0.3, 1.1], [1, 1.02]], F: [[480, 700, 3, 1], [1300, 1500, 5, 0.25]], breath: 0.06, vib: [6, 0.02], src: 'sine', sub: 0.2 },
  roar: { f0: 84, n: [1, 1], len: 1.25, gap: 0.05, c: [[0, 0.75], [0.18, 1.35], [0.6, 1.05], [1, 0.62]], F: [[620, 380, 3, 1], [1250, 850, 4, 0.7], [2500, 1900, 4, 0.3]], rough: [29, 0.6], breath: 0.24, src: 'saw', sub: 0.7 },
  coo: { f0: 440, n: [2, 3], len: 0.2, gap: 0.06, c: [[0, 0.9], [0.4, 1.12], [1, 0.92]], F: [], breath: 0.07, vib: [22, 0.03], src: 'sine', sub: 0.15 },
  click: { f0: 520, n: [4, 6], len: 0.05, gap: 0.045, c: [[0, 1.5], [0.2, 1], [1, 0.9]], F: [[1500, 1200, 7, 1], [2700, 2500, 9, 0.8]], breath: 0.5, src: 'buzz' },
  song: { f0: 520, n: [3, 4], len: 0.24, gap: -0.02, c: [[0, 0.96], [0.3, 1.04], [1, 1]], F: [[640, 900, 4, 1], [1500, 1900, 5, 0.4]], breath: 0.05, vib: [6, 0.025], src: 'saw' },
  grind: { f0: 96, n: [2, 3], len: 0.22, gap: 0.04, c: [[0, 1.15], [0.5, 0.9], [1, 0.75]], F: [[420, 300, 5, 1], [1300, 1000, 6, 0.8], [2300, 2000, 8, 0.4]], rough: [71, 0.8], breath: 0.55, src: 'saw', sub: 0.3 },
  zap: { f0: 610, n: [2, 4], len: 0.09, gap: 0.03, c: [[0, 1.7], [0.3, 0.9], [0.6, 1.4], [1, 0.8]], F: [[1800, 2600, 3, 1]], rough: [90, 0.6], breath: 0.15, src: 'buzz' },
};
// Casting for the roster: [shape, pitch]. Creature data wins when it supplies a cry.
const CAST = { clovub: ['growl', 1.75], brambrock: ['growl', 1.25], thornbarrow: ['growl', 0.62], sootlet: ['squeak', 0.92], flumarten: ['bark', 1.5], chimneral: ['howl', 1.35], tarnlet: ['moo', 1.9], lochorn: ['moo', 1.15], tarnabull: ['roar', 1.15],
  wagfinch: ['chirp', 1.25], vanewing: ['chirp', 0.55], bumbell: ['bell', 1.35], morrisbee: ['buzz', 1.5], cottagail: ['hum', 0.72], grimlet: ['bark', 1.15], barghast: ['howl', 0.6], jackolume: ['song', 1.5], tupstone: ['bleat', 1.2], slateram: ['grind', 1.1], selkit: ['bark', 2.1],
  selkora: ['song', 0.95], levervolt: ['zap', 1], rimehart: ['bell', 0.8], ptarmigale: ['click', 0.9], conkit: ['squeak', 1.4], conkeror: ['bark', 0.8], kettlaw: ['click', 1.7], maylord: ['hum', 0.45], maelmare: ['howl', 0.95], chalkanoth: ['roar', 0.68] };
const ALIAS = [[/growl|snarl|grunt|snuff/, 'growl'], [/bark|yap|woof|yip/, 'bark'], [/bleat|baa/, 'bleat'], [/chirp|tweet|trill|twitter|peep/, 'chirp'], [/squeak|chitter|chatter|mew/, 'squeak'], [/moo|low|bellow/, 'moo'], [/bell|chime|ring|glass/, 'bell'], [/buzz|drone/, 'buzz'], [/howl|wail|whinny|neigh/, 'howl'], [/hum|purr|murmur/, 'hum'], [/roar|boom/, 'roar'], [/coo|hoot|warble/, 'coo'], [/click|clack|tick|clank|rattle/, 'click'], [/song|sing|flute|whistle/, 'song'], [/grind|stone|rumble|scrape/, 'grind'], [/zap|crackle|spark|saw|square/, 'zap']];
export const CRY_SHAPES = Object.keys(SHAPES);
/** Full voice for a species: archetype from data (or casting, or the id's hash), then seeded individual detail. */
export function voiceOf(id, data) {
  const h = hash(String(id)), r = makeRng(h), cast = CAST[id], want = String(data?.cry?.shape ?? '').toLowerCase(), k = SHAPES[want] ? want : ALIAS.find(([re]) => want && re.test(want))?.[1] ?? cast?.[0] ?? CRY_SHAPES[h % CRY_SHAPES.length], S = SHAPES[k];
  const p = data?.cry?.pitch, size = data?.height ? clamp((1 / data.height) ** 0.3, 0.6, 1.4) : r.range(0.8, 1.3), f0 = typeof p === 'number' && p > 20 ? p : S.f0 * (typeof p === 'number' && p > 0 ? p : cast?.[1] ?? size), tract = clamp((f0 / S.f0) ** 0.45, 0.65, 1.5) * r.range(0.9, 1.12);
  const n = r.int(...S.n), sylls = []; for (let i = 0; i < n; i++) sylls.push({ len: S.len * r.range(0.8, 1.25) * (i === n - 1 ? 1.25 : 1), gap: S.gap * r.range(0.7, 1.3), mul: 1 + (i ? r.pick([-0.2, -0.11, 0.12, 0.19, 0.26]) : 0), amp: i === 0 ? 1 : r.range(0.75, 1), c: S.c.map(([t, m]) => [t, m * (1 + (r() - 0.5) * 0.14)]) });
  return { id, shape: k, f0, sylls, F: S.F.map(([a, b, q, g]) => [a * tract * r.range(0.93, 1.08), b * tract * r.range(0.93, 1.08), q, g]), rough: S.rough ? [S.rough[0] * r.range(0.8, 1.25), S.rough[1]] : null, breath: S.breath * r.range(0.7, 1.3), vib: S.vib ?? null, src: S.src, sub: S.sub ?? 0, seed: h };
}
const curve = (c, t) => { for (let i = 1; i < c.length; i++) if (t <= c[i][0]) { const [a, x] = c[i - 1], [b, y] = c[i], k = (t - a) / (b - a); return lerp(x, y, k * k * (3 - 2 * k)); } return c[c.length - 1][1]; };
export function renderCry(v) {
  const r = makeRng(v.seed ^ 0x5bd1), dur = v.sylls.reduce((s, x) => s + x.len + Math.max(0, x.gap), 0) + (v.src === 'bell' ? 0.7 : 0.08), y = new Float32Array(Math.round(dur * SR)); let at = 0;
  for (const s of v.sylls) {
    const n = Math.round((v.src === 'bell' ? s.len + 0.65 : s.len) * SR), o = Math.round(at * SR), fs = v.F.map(([a, , q]) => new BQ('bp', a, q)), nb = new BQ('bp', clamp(v.f0 * 3, 420, 5000), 0.8); let ph = 0, sp = 0, lp = 0, nl = 0;
    for (let i = 0; i < n && o + i < y.length; i++) {
      const t = i / n, ts = i / SR; if (fs.length && i % 64 === 0) fs.forEach((b, j) => b.set('bp', lerp(v.F[j][0], v.F[j][1], t), v.F[j][2], SR));
      let f = v.f0 * s.mul * curve(s.c, t); if (v.vib) f *= 1 + Math.sin(ts * v.vib[0] * 6.2832) * v.vib[1]; const dt = f / SR; ph += dt; if (ph >= 1) ph -= 1; sp += dt / 2; if (sp >= 1) sp -= 1;
      let x; if (v.src === 'sine') x = Math.sin(ph * 6.2832) + 0.18 * Math.sin(ph * 12.566) + 0.06 * Math.sin(ph * 18.85);
      else if (v.src === 'bell') { x = (Math.sin(ts * f * 6.2832) * Math.exp(-ts * 6) + 0.5 * Math.sin(ts * f * 17.32) * Math.exp(-ts * 11) + 0.28 * Math.sin(ts * f * 33.9) * Math.exp(-ts * 22)); }
      else { x = 2 * ph - 1; if (ph < dt) { const q = ph / dt; x -= q + q - q * q - 1; } else if (ph > 1 - dt) { const q = (ph - 1) / dt; x -= q * q + q + q + 1; } if (v.src === 'buzz') x = Math.tanh(x * 3) * 0.8; }
      if (v.sub) x += Math.sin(sp * 6.2832) * v.sub; if (v.rough) x *= 1 - v.rough[1] * (0.5 + 0.5 * Math.sin(ts * v.rough[0] * 6.2832 + Math.sin(ts * 7) * 0.8));
      const w = r() * 2 - 1; nl = nb.run(w); let z = fs.length ? x * 0.12 : x; for (let j = 0; j < fs.length; j++) z += fs[j].run(x + w * v.breath * 0.5) * v.F[j][3]; z += nl * v.breath * 0.8;
      lp += 0.6 * (z - lp); const e = v.src === 'bell' ? Math.min(1, ts / 0.002) : Math.min(1, ts / 0.012) * Math.min(1, (1 - t) / 0.28) ** 1.4; y[o + i] += Math.tanh(lp * 1.4) * e * s.amp;
    }
    at += s.len + s.gap;
  }
  return finish(y, 0.85, 0.04);
}
