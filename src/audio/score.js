// Score reading: a small ABC-style melody notation, chord symbols and the voicing helpers the arranger uses. Pure.
// Melody: c = C5, C = C4, c' = C6, C, = C3 · length multiplies an eighth (d2 d3 d/ d3/2) · ^ _ = accidentals last the bar · z rest · {g} grace · ! accent · . short · | bar
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, FIFTHS = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 }, ORDER = 'FCGDAEB', MODE = { '': 0, lyd: 1, mix: -1, dor: -2, m: -3, phr: -4 };
export const pcOf = (s) => (STEP[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12;
export function keyOf(name) {
  const [, t, mode = ''] = /^([A-G][#b]?)(m|dor|mix|lyd|phr)?$/.exec(name), n = FIFTHS[t[0]] + (t[1] === '#' ? 7 : t[1] === 'b' ? -7 : 0) + MODE[mode], acc = {};
  for (let i = 0; i < 7; i++) acc[ORDER[i]] = Math.floor((n + 6 - i) / 7);
  const minor = mode === 'm' || mode === 'dor' || mode === 'phr';
  return { name, tonic: pcOf(t), minor, acc, scale: Object.keys(STEP).map((l) => (STEP[l] + acc[l] + 12) % 12).sort((a, b) => a - b), major: (pcOf(t) + (minor ? 3 : 0)) % 12 };
}
export function melody(str, key) {
  const notes = [], bars = []; let u = 0, bar = 0, local = {}, grace = null, accent = false, short = false;
  const pitch = (ac, l, oct) => { const L = l.toUpperCase(), id = l + oct; if (ac) local[id] = { '^': 1, _: -1, '=': 0 }[ac]; return 60 + STEP[L] + (local[id] ?? key.acc[L]) + (l === L ? 0 : 12) + (oct.match(/'/g)?.length ?? 0) * 12 - (oct.match(/,/g)?.length ?? 0) * 12; };
  const re = /\{([\^_=]?)([A-Ga-g])([,']*)\}|([\^_=]?)([A-Ga-gz])([,']*)(\d*)(\/?)(\d*)|(\|)|([!.])|(\s+)|(.)/g;
  for (const m of str.matchAll(re)) {
    if (m[13]) throw new Error(`bad melody token "${m[13]}" in ${str}`);
    if (m[2]) grace = pitch(m[1], m[2], m[3]);
    else if (m[5]) { const d = (m[7] ? +m[7] : 1) / (m[8] ? (m[9] ? +m[9] : 2) : 1); if (m[5] !== 'z') notes.push({ u, d, m: pitch(m[4], m[5], m[6]), grace, accent, short }); u += d; grace = null; accent = short = false; }
    else if (m[10]) { bars.push(u - bar); bar = u; local = {}; }
    else if (m[11] === '!') accent = true; else if (m[11] === '.') short = true;
  }
  bars.push(u - bar); return { notes, bars, len: u };
}
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus: [0, 5, 7], sus2: [0, 2, 7], add9: [0, 4, 7, 14], 6: [0, 4, 7, 9], 5: [0, 7], dim: [0, 3, 6] };
/** "D | G/B A | Bm7" → flat list of chords with start and length in units. */
export function chords(str, meter) {
  const out = []; str.split('|').forEach((bar, b) => { const cs = bar.trim().split(/\s+/); cs.forEach((c, i) => { const m = /^([A-G][#b]?)(maj7|m7|m|7|sus2|sus|add9|6|5|dim)?(?:\/([A-G][#b]?))?$/.exec(c); if (!m) throw new Error('bad chord ' + c);
    const root = pcOf(m[1]); out.push({ name: c, u: (b + i / cs.length) * meter, d: meter / cs.length, root, iv: QUAL[m[2] ?? ''], pcs: QUAL[m[2] ?? ''].map((x) => (root + x) % 12), bass: m[3] ? pcOf(m[3]) : root }); }); });
  return out;
}
export const chordAt = (cs, u) => { let c = cs[0]; for (const x of cs) { if (x.u > u + 1e-6) break; c = x; } return c; };
const above = (pc, lo) => lo + (((pc - lo) % 12) + 12) % 12;
export const bassNote = (c, lo = 31) => above(c.bass, lo);
/** Open voicing ladder: root, fifth, then every chord tone upward. */
export function ladder(c, lo = 48) {
  const r = above(c.root, lo), out = [r, r + (c.iv.find((x) => x >= 6 && x <= 8) ?? 7)], up = [...new Set(c.iv.map((x) => x % 12))].sort((a, b) => a - b);
  for (let o = 12; o < 48; o += 12) for (const x of up) out.push(r + o + x); return out;
}
/** Close voicing nearest the previous one, kept inside lo..hi. */
export function lead(c, prev, lo = 52, hi = 69) {
  const pcs = [...new Set(c.pcs)]; let best = null, cost = 1e9;
  for (let base = lo; base < lo + 12; base++) { if (!pcs.includes(base % 12)) continue; const v = [base]; while (v.length < pcs.length) { const l = v[v.length - 1]; let n = l + 1; while (!pcs.includes(n % 12) || v.some((x) => x % 12 === n % 12)) n++; v.push(n); }
    const top = v[v.length - 1], k = (prev ? v.reduce((s, x, i) => s + Math.abs(x - (prev[i] ?? prev[prev.length - 1])), 0) : Math.abs(v[0] - (lo + 5))) + Math.max(0, top - hi) * 4; if (k < cost) { cost = k; best = v; } }
  return best;
}
/** Second voice below a melody note: chord tone under long notes, diatonic third under passing ones. */
export function under(m, c, key, long) {
  if (long) { for (let x = m - 3; x >= m - 9; x--) if (c.pcs.includes(((x % 12) + 12) % 12)) return x; }
  let x = m, k = 0; while (k < 2 && x > m - 6) { x--; if (key.scale.includes(((x % 12) + 12) % 12)) k++; } return x;
}
