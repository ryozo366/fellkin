// Arranger + look-ahead sequencer. A song compiles to bars of events once; a Player turns them into notes just ahead of time.
import { makeRng } from '../core/math.js';
import { hash } from './synth.js';
import { SONGS } from './songs.js';
import { keyOf, melody, chords, chordAt, bassNote, ladder, lead as voiceLead, under } from './score.js';
const PAN = { lead: 0.05, dbl: 0.24, har: -0.3, ctr: -0.36, arp: 0.32, strum: -0.24, bass: 0, pad: 0.1, riff: -0.06, stab: 0.28 };
const WET = { lead: 0.3, dbl: 0.4, har: 0.3, ctr: 0.36, arp: 0.34, strum: 0.16, bass: 0.03, pad: 0.42, riff: 0.18, stab: 0.24, drums: 0.13 };
const DPAN = { hat: 0.35, tamb: -0.35, bodh: 0.18, rim: 0.3, clap: -0.2, tom: 0.2, cym: 0.25, brush: 0.08, swish: -0.12 };
const VEL = { X: 1, x: 0.68, o: 0.38, D: 0.95, d: 0.62, u: 0.5, B: 0.85, R: 1 };
const inst = (spec) => spec.split('|').map((s) => { const m = /^([a-z]+)([+-]\d+)?$/.exec(s); return { i: m[1], tr: m[2] ? +m[2] : 0 }; });
/** Steps a '/'-cycled pattern: fn(char, unit, lengthInUnits) with '-' extending the previous step. */
function steps(pat, nb, meter, fn) {
  const alts = pat.split('/'); for (let b = 0; b < nb; b++) { const p = alts[b % alts.length], st = meter / p.length; for (let i = 0; i < p.length; i++) { if (p[i] === '.' || p[i] === '-') continue; let n = 1; while (p[i + n] === '-') n++; fn(p[i], b * meter + i * st, n * st, b); } }
}
const cache = new Map();
export function compile(name) {
  if (cache.has(name)) return cache.get(name); const song = SONGS[name], M = song.meter, bars = [], starts = [];
  song.form.forEach((f, fi) => {
    const sec = song.sec[f.s], key = keyOf(sec.key ?? song.key), cs = chords(sec.ch, M), nb = sec.ch.split('|').length, out = Array.from({ length: nb }, () => []), dyn = f.dyn ?? 1; starts.push(bars.length);
    const add = (r, i, u, d, m, v, x) => { const b = Math.min(nb - 1, Math.floor(u / M + 1e-6)); out[b].push({ u: u - b * M, d, r, i, m, v: v * dyn * (f.vol?.[r] ?? 1), ...x }); };
    const line = (r, src, spec) => { const I = inst(spec); for (const n of melody(sec[src], key).notes) add(r, I, n.u, n.d, n.m, 0.78 + (n.u % M === 0 ? 0.12 : n.u % song.beat === 0 ? 0.05 : 0) + (n.accent ? 0.15 : 0), { grace: n.grace, short: n.short }); };
    if (f.lead) line('lead', 'mel', f.lead); if (f.dbl) line('dbl', 'mel', f.dbl); if (f.ctr && sec.ctr) line('ctr', 'ctr', f.ctr); if (f.riff && sec.riff) line('riff', 'riff', f.riff);
    if (f.har) { const I = inst(f.har); for (const n of melody(sec.mel, key).notes) add('har', I, n.u, n.d, under(n.m, chordAt(cs, n.u), key, n.d >= song.beat), 0.7); }
    const two = (s) => { const k = s.indexOf(' '); return k < 0 ? [s, ''] : [s.slice(0, k), s.slice(k + 1)]; };
    if (f.arp) { const [i, p] = two(f.arp), I = inst(i); steps(p, nb, M, (c, u, d) => { const L = ladder(chordAt(cs, u), 47); add('arp', I, u, d, L[+c], 0.62 + (u % M === 0 ? 0.2 : 0) + (+c === 5 ? 0.06 : 0)); }); }
    if (f.strum) { const [i, p] = two(f.strum), I = inst(i); steps(p, nb, M, (c, u, d) => { const ch = chordAt(cs, u); if (c === 'B') return add('strum', I, u, d * 2, bassNote(ch, 41), 0.85);
      const L = ladder(ch, 43), n = c === 'u' ? [4, 3, 2] : [1, 2, 3, 4]; n.forEach((x, k) => add('strum', I, u, d * 1.6, L[x], VEL[c] * (0.8 - k * 0.07), { lag: k * 0.011 })); }); }
    if (f.bass) steps(f.bass, nb, M, (c, u, d) => { const ch = chordAt(cs, u), nx = chordAt(cs, Math.min(u + d + 0.01, nb * M - 0.01)), r = bassNote(ch), fifth = r + (ch.iv.find((x) => x >= 6 && x <= 8) ?? 7);
      const m = c === '5' ? (fifth > 45 ? fifth - 12 : fifth) : c === '3' ? r + ch.iv[1] : c === '8' ? r + 12 : c === 'w' ? (() => { const t = bassNote(nx === ch ? cs[0] : nx); return t + (t > r ? -1 : 2); })() : r;
      add('bass', inst('bass'), u, d * 0.94, m, 0.72 + (u % M === 0 ? 0.2 : 0)); });
    if (f.pad) { const I = inst(f.pad); let prev = null; for (const c of cs) { prev = voiceLead(c, prev); prev.forEach((m, k) => add('pad', I, c.u, c.d, m, 0.55 - k * 0.04)); } }
    if (f.stab) { const [i, p] = two(f.stab), I = inst(i); let prev = null; steps(p, nb, M, (c, u, d) => { prev = voiceLead(chordAt(cs, u), prev, 55, 72); prev.forEach((m) => add('stab', I, u, Math.min(d, 1) * 0.7, m, VEL[c])); }); }
    if (f.drums) for (let b = 0; b < nb; b++) { const kit = song.drums[b === nb - 1 && f.fill ? f.fill : f.drums]; for (const [n, p] of Object.entries(kit)) { const alts = p.split('/'), q = alts[b % alts.length], st = M / q.length; for (let i = 0; i < q.length; i++) if (VEL[q[i]]) out[b].push({ u: i * st, d: st, r: 'drums', n, v: VEL[q[i]] * dyn }); } }
    for (const b of out) { b.sort((a, c) => a.u - c.u); bars.push({ ev: b, form: fi }); }
  });
  const res = { name, song, bars, loop: starts[song.loop ?? 0], key: keyOf(song.key), spu: 60 / song.bpm / song.beat }; cache.set(name, res); return res;
}
export const songSeconds = (name) => { const c = compile(name); return c.bars.length * c.song.meter * c.spu; };

export class Player {
  constructor(ctx, mix, band, name, { at, bar = 0, bpm, shift = 0, fade = 0.02 } = {}) {
    Object.assign(this, { ctx, mix, band, name, shift, c: compile(name), strips: new Map(), ei: 0, pass: 0, dead: Infinity }); this.spu = bpm ? 60 / bpm / this.c.song.beat : this.c.spu;
    this.bi = bar % this.c.bars.length; this.t = at ?? ctx.currentTime + 0.06; this.rng = makeRng(hash(name) + bar);
    this.out = mix.gain(0); this.wet = mix.gain(0); this.out.connect(mix.music.in); this.wet.connect(mix.music.wet);
    for (const n of [this.out, this.wet]) { n.gain.setValueAtTime(0, this.t); n.gain.linearRampToValueAtTime(this.c.song.level, this.t + Math.max(0.01, fade)); }
  }
  get barLen() { return this.c.song.meter * this.spu; }
  get beatLen() { return this.c.song.beat * this.spu; }
  strip(role, i, pan, gain) {
    const k = role + i; let s = this.strips.get(k); if (s) return s; const c = this.ctx, g = this.mix.gain(gain), w = this.mix.gain(WET[role] ?? 0.2);
    if (c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.out); p.connect(w); } else { g.connect(this.out); g.connect(w); }
    w.connect(this.wet); s = role === 'drums' ? g : this.band.body(i, g); this.strips.set(k, s); return s;
  }
  schedule(until) {
    const { bars, song, loop } = this.c, B = song.beat, sw = song.swing ?? 0.5, now = this.ctx.currentTime;
    const warp = (u) => { if (sw === 0.5) return u; const k = Math.floor(u / B), p = (u - k * B) / B; return (k + (p < 0.5 ? p * 2 * sw : sw + (p - 0.5) * 2 * (1 - sw))) * B; };
    for (;;) {
      const bar = bars[this.bi];
      while (this.ei < bar.ev.length) { const e = bar.ev[this.ei]; let t = this.t + warp(e.u) * this.spu; if (t >= until || t > this.dead) return;
        if (t < now - 0.03) { this.t += now + 0.05 - t; t = now + 0.05; }   // the page stalled: slide the song along rather than firing a burst
        this.fire(e, t, now); this.ei++; }
      if (this.t + this.barLen >= until) return;
      this.t += this.barLen; this.ei = 0; if (++this.bi >= bars.length) { this.bi = loop; this.pass++; }
    }
  }
  fire(e, t0, now) {
    const { song } = this.c, r = this.rng, tight = e.r === 'bass' || e.r === 'drums' ? 0.006 : 0.014, t = Math.max(now, t0 + (r() - 0.5) * tight + (e.lag ?? 0)), v = e.v * (0.92 + r() * 0.14);
    if (e.r === 'drums') { const p = DPAN[e.n] ?? 0; this.band.drum(e.n, this.strip('drums', p, p, song.mix.drums ?? 0.4), t, v, Math.floor(r() * 3), 0.98 + r() * 0.04); return; }
    const I = e.i[this.pass % e.i.length], m = e.m + I.tr + this.shift, d = e.d * this.spu, out = this.strip(e.r, I.i, PAN[e.r] ?? 0, song.mix[e.r] ?? 0.3), wind = I.i === 'whistle' || I.i === 'reed';
    let grace = e.grace; if (grace == null && e.r === 'lead' && wind && this.pass + this.bi > 8 && e.d >= 1.5 && r() < 0.14) grace = under(e.m + 5, { pcs: [] }, this.c.key, false);  // a light cut on repeats
    if (grace != null && d > 0.14) { this.band.play(I.i, out, t, 0.045, grace + I.tr + this.shift, v * 0.7); this.band.play(I.i, out, t + 0.05, d * 0.95 - 0.05, m, v); return; }
    this.band.play(I.i, out, t, d * (e.short ? 0.5 : e.r === 'pad' ? 1.02 : 0.95), m, v);
  }
  stop(fade) { const t = this.ctx.currentTime; this.dead = t + fade; for (const n of [this.out, this.wet]) { const p = n.gain, v = p.value; p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.linearRampToValueAtTime(0, t + fade); } }
  dispose() { this.out.disconnect(); this.wet.disconnect(); this.strips.clear(); }
}

export class Music {
  constructor(ctx, mix, band) { Object.assign(this, { ctx, mix, band, cur: null, dying: [], marks: new Map() }); }
  get name() { return this.cur?.name ?? null; }
  /** Pitch class of the major key that fits what is playing, so fanfares never clash. */
  get root() { return this.cur ? (this.cur.c.key.major + this.cur.shift + 120) % 12 : 2; }
  play(name, { fade } = {}) {
    if (name && !SONGS[name]) return false; const old = this.cur, t = this.ctx.currentTime; if ((old?.name ?? null) === (name ?? null)) return true;
    const next = name ? SONGS[name] : null; let at = t + 0.06, bpm, shift = 0;
    if (old) {
      this.marks.set(old.name, { bar: old.bi, t }); const same = old.c.song.meter === next?.meter;
      if (next?.follow && same && old.c.song.bpm > 120) { bpm = 60 / old.beatLen; if (old.c.key.minor) { shift = ((old.c.key.tonic + 5 - keyOf(next.key).tonic + 18) % 12) - 6; } }   // surge: same pulse, a fourth up from the match it interrupts
      if (same && (next.follow || old.c.song.follow)) { const b = old.beatLen, k = Math.ceil((t + 0.05 - old.t) / b); at = old.t + k * b; }
      const out = fade ?? Math.min(old.c.song.leave ?? 1, (next?.enter ?? 1) + 0.4); old.stop(Math.max(0.05, out)); this.dying.push(old);
    }
    this.cur = null; if (!next) return true;
    const mk = this.marks.get(name), bar = next.resume && mk && t - mk.t < 240 ? mk.bar : 0;
    this.cur = new Player(this.ctx, this.mix, this.band, name, { at, bar, bpm, shift, fade: Math.min(fade ?? 9, next.enter ?? (old ? 0.9 : 0.1)) }); return true;
  }
  tick(until) { this.cur?.schedule(until); if (this.dying.length) { const t = this.ctx.currentTime; this.dying = this.dying.filter((p) => { if (t > p.dead + 0.1) { p.dispose(); return false; } p.schedule(Math.min(until, p.dead)); return true; }); } }
}
