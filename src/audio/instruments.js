// Playable instruments: rendered samples (strings, bells, drums) and small oscillator voices (whistle, reed, brass, strings, choir).
import { SR, mtof, PITCHED, renderSample, sampleKeys } from './synth.js';
import { renderCry } from './cry.js';
const buf = ({ data, rate }) => { const b = new AudioBuffer({ length: data.length, sampleRate: rate, numberOfChannels: 1 }); b.copyToChannel(data, 0); return b; };
/** Shared sample bank. warm() renders everything in a worker; anything asked for sooner is rendered on the spot. */
export class Bank {
  #m = new Map();
  #get(k, make = () => renderSample(k)) { let b = this.#m.get(k); if (!b) this.#m.set(k, b = buf(make())); return b; }
  note(inst, midi) { const d = PITCHED[inst], r = Math.min(d.hi - (d.hi - d.lo) % d.step, Math.max(d.lo, d.lo + Math.round((midi - d.lo) / d.step) * d.step)); return { buffer: this.#get(`note:${inst}${r}`), rate: 2 ** ((midi - r) / 12) }; }
  drum(name, v = 0) { return this.#get(`drum:${name}${v}`); }
  noise(kind) { return this.#get('noise:' + kind); }
  crowd(kind) { return this.#get('crowd:' + kind); }
  cry(voice) { return this.#get('cry:' + voice.id, () => ({ data: renderCry(voice), rate: SR })); }
  get size() { return this.#m.size; }
  /** Resolves when the bank is full. voices: creature voices to include. */
  warm(voices = []) {
    if (typeof Worker === 'undefined') return Promise.resolve();
    return new Promise((done) => {
      let w; const end = () => { w?.terminate(); done(); };
      try { w = new Worker(new URL('./bankworker.js', import.meta.url), { type: 'module' }); } catch { return done(); }
      w.onerror = (e) => { e.preventDefault(); end(); };   // on-demand rendering still covers everything
      w.onmessage = ({ data }) => { if (!data) return end(); if (!this.#m.has(data.key)) this.#m.set(data.key, buf(data)); };
      w.postMessage({ keys: sampleKeys().filter((k) => !this.#m.has(k)), voices });
    });
  }
}
const WAVES = { whistle: [1, 0.24, 0.13, 0.04, 0.025, 0.01], reed: [1, 0.62, 0.46, 0.3, 0.22, 0.15, 0.13, 0.07, 0.06, 0.03, 0.02], horn: [1, 0.86, 0.72, 0.56, 0.42, 0.33, 0.25, 0.19, 0.14, 0.1, 0.08, 0.06, 0.045, 0.03] };
export const DRUM_GAIN = { bod: 0.85, bodh: 0.5, rim: 0.36, kick: 0.8, brush: 0.42, swish: 0.4, hat: 0.2, tamb: 0.24, snare: 0.42, tom: 0.62, big: 1, cym: 0.32, clap: 0.55, stomp: 0.8 };
export const SAMPLED = { harp: 0.6, guitar: 0.5, bass: 0.95, glock: 0.5, clang: 0.4 };
/** Block-rate automation: inaudible on slow sweeps and several times cheaper than per-sample. */
export const kRate = (p) => { try { p.automationRate = 'k-rate'; } catch {} return p; };
export class Band {
  constructor(ctx, bank) {
    this.ctx = ctx; this.bank = bank; this.waves = {};
    for (const [n, h] of Object.entries(WAVES)) { const im = new Float32Array(h.length + 1); h.forEach((v, i) => { im[i + 1] = v; }); this.waves[n] = ctx.createPeriodicWave(new Float32Array(h.length + 1), im); }
    this.lfo = ctx.createOscillator(); this.lfo.frequency.value = 5.2; this.lfo.start();
  }
  /** Fixed tone shaping shared by every note of one part. Returns the node notes should connect to. */
  body(inst, out) {
    const c = this.ctx, bq = (type, f, q, g) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; if (type === 'peaking') n.gain.value = g; return n; };
    if (inst === 'choir') { const i = c.createGain(); for (const [f, q, g] of [[610, 4, 1.7], [980, 5, 1.1], [2650, 6, 0.3], [240, 1, 0.45]]) { const b = bq('bandpass', f, q), gg = c.createGain(); gg.gain.value = g; i.connect(b).connect(gg).connect(out); } return i; }
    if (inst === 'strings') { const i = bq('lowpass', 2300, 0.4), p = bq('peaking', 480, 1, 3); i.connect(p).connect(out); return i; }
    if (inst === 'reed') { const i = bq('lowpass', 3600, 0.4), p = bq('peaking', 1150, 1.1, 3.5); i.connect(p).connect(out); return i; }
    return out;
  }
  #src(buffer, out, t, rate, g, end, rel) { const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = buffer; s.playbackRate.value = rate; v.gain.setValueAtTime(g, t); s.connect(v).connect(out); s.start(t); if (end) { v.gain.setTargetAtTime(0, end, rel / 4); s.stop(end + rel * 1.6); } return s; }
  drum(name, out, t, v, variant = 0, rate = 1) { this.#src(this.bank.drum(name, variant), out, t, rate, v * (DRUM_GAIN[name] ?? 0.5)); }
  /** One note. t start, d sounding length (s), m midi, v velocity 0..1 */
  play(inst, out, t, d, m, v = 0.8) {
    const c = this.ctx, f = mtof(m);
    if (SAMPLED[inst]) { const { buffer, rate } = this.bank.note(inst, m); this.#src(buffer, out, t, rate, v * SAMPLED[inst], inst === 'bass' ? t + d : inst === 'guitar' ? t + d + 0.12 : 0, inst === 'bass' ? 0.12 : 0.3); return; }
    const S = VOICES[inst] ?? VOICES.reed, end = t + Math.max(d, 0.06), stop = end + S.rel * 1.7, env = c.createGain(), pk = S.g * (0.35 + 0.65 * v), a = Math.min(S.a, d * 0.5), p = env.gain;
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(pk, t + a); p.setTargetAtTime(pk * S.sus, t + a, S.dec); p.setTargetAtTime(0, end, S.rel / 4); env.connect(out);
    let into = env; if (S.cut) { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; kRate(lp.frequency); lp.Q.value = S.q ?? 0.6; const top = Math.min(S.max, f * (S.cut[1] + S.cut[3] * v)); lp.frequency.setValueAtTime(Math.min(S.max, f * S.cut[0]), t); lp.frequency.linearRampToValueAtTime(top, t + a * 1.3); lp.frequency.setTargetAtTime(Math.min(S.max, f * S.cut[2]), t + a * 1.3, S.dec); lp.connect(env); into = lp; }
    let vg = null; if (S.vib && d > 0.3) { vg = c.createGain(); vg.gain.setValueAtTime(0, t + 0.18); vg.gain.linearRampToValueAtTime(S.vib, t + 0.5); this.lfo.connect(vg); }
    let last; for (const det of S.det) { const o = c.createOscillator(); if (this.waves[S.w]) o.setPeriodicWave(this.waves[S.w]); else o.type = S.w; o.detune.value = det; kRate(o.detune); kRate(o.frequency);
      if (S.scoop) { o.frequency.setValueAtTime(f * S.scoop, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); } else o.frequency.value = f;
      vg?.connect(o.detune); o.connect(into); o.start(t); o.stop(stop); last = o; }
    if (S.sub) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = f / 2; g.gain.value = S.sub; o.connect(g).connect(env); o.start(t); o.stop(stop); }
    if (S.air) { const n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.bank.noise('white'); n.loop = true; b.type = 'bandpass'; b.frequency.value = Math.min(9000, f * 2); b.Q.value = 1.4; g.gain.setValueAtTime(S.air * 2.4, t); g.gain.setTargetAtTime(S.air, t + 0.02, 0.03); n.connect(b).connect(g).connect(env); n.start(t, (m * 0.137) % 2); n.stop(stop); }
    if (vg) last.onended = () => { this.lfo.disconnect(vg); };   // the shared LFO would otherwise keep every finished note alive
  }
}
// w wave, det oscillator detunes (cents), a/dec/sus/rel envelope, cut [start, peak, sustain, velocity] multiples of pitch, max filter ceiling
const VOICES = {
  whistle: { w: 'whistle', det: [0], g: 0.27, a: 0.035, dec: 0.2, sus: 0.86, rel: 0.09, vib: 11, scoop: 0.982, air: 0.09 },
  reed: { w: 'reed', det: [-5, 5], g: 0.185, a: 0.04, dec: 0.25, sus: 0.85, rel: 0.1, vib: 5 },
  cornet: { w: 'horn', det: [-3, 3], g: 0.27, a: 0.03, dec: 0.16, sus: 0.78, rel: 0.11, vib: 8, scoop: 0.988, cut: [1.2, 3, 2.6, 4], max: 5200, q: 0.7 },
  brass: { w: 'horn', det: [-6, 6], g: 0.12, a: 0.06, dec: 0.4, sus: 0.8, rel: 0.2, cut: [1, 2.4, 2, 2.4], max: 3000 },
  lowbrass: { w: 'sawtooth', det: [-7, 6], g: 0.29, a: 0.022, dec: 0.18, sus: 0.7, rel: 0.13, cut: [2, 6, 4, 6], max: 2200, q: 1.1, sub: 0.5 },
  strings: { w: 'sawtooth', det: [-8, 7], g: 0.075, a: 0.28, dec: 0.5, sus: 0.9, rel: 0.5, vib: 6 },
  choir: { w: 'sawtooth', det: [-9, 0, 10], g: 0.2, a: 0.11, dec: 0.5, sus: 0.9, rel: 0.3, vib: 14, scoop: 0.985 },
};
