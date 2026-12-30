// Buses, reverb and output safety. Works on any BaseAudioContext, so tests render the same graph offline.
import { impulse } from './synth.js';
const MAKEUP_TRIM = 0.737;   // undoes the compressor's fixed makeup gain (measured in tests/unit/audio.test.mjs)
const CEIL = 0.96, KNEE = 0.72;
/** Linear up to KNEE, then bends to CEIL. Input is pre-scaled by 1/4 so peaks up to 4.0 still land on the curve. */
function clipCurve() { const n = 4097, c = new Float32Array(n), r = CEIL - KNEE; for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); c[i] = Math.sign(x) * (a <= KNEE ? a : KNEE + r * Math.tanh((a - KNEE) / r)); } return c; }
export class Mixer {
  constructor(ctx, dest = ctx.destination) {
    this.ctx = ctx; this.vol = { master: 0.8, music: 0.22, sfx: 0.5, amb: 0.4 }; this.muted = false;
    const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; }; this.gain = g;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -8; comp.knee.value = 8; comp.ratio.value = 9; comp.attack.value = 0.003; comp.release.value = 0.16;
    const pre = g(MAKEUP_TRIM / 4), clip = ctx.createWaveShaper(); clip.curve = clipCurve(); clip.oversample = 'none';
    this.master = g(0); this.master.connect(comp).connect(pre).connect(clip).connect(dest); this.out = clip;
    const [l, r] = impulse(ctx.sampleRate), ir = ctx.createBuffer(2, l.length, ctx.sampleRate); ir.copyToChannel(l, 0); ir.copyToChannel(r, 1);
    this.verb = ctx.createConvolver(); this.verb.buffer = ir; const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 190; this.verb.connect(hp).connect(g(1.5)).connect(this.master);
    // Each bus has a dry input and a reverb send; both follow the bus volume so a slider never leaves a ghost tail.
    for (const name of ['music', 'sfx', 'amb']) { const b = { in: g(), wet: g(), dryV: g(this.vol[name]), wetV: g(this.vol[name]) }; b.in.connect(b.dryV).connect(this.master); b.wet.connect(b.wetV).connect(this.verb); this[name] = b; }
    this.apply(0);
  }
  set(v) { for (const k in v) if (typeof v[k] === 'number' && Number.isFinite(v[k])) this.vol[k] = Math.min(1, Math.max(0, v[k])); this.apply(); }
  mute(on) { this.muted = !!on; this.apply(); }
  apply(tc = 0.02) {
    const t = this.ctx.currentTime, to = (p, v) => { p.cancelScheduledValues(t); if (tc) p.setTargetAtTime(v, t, tc); else p.value = v; };
    to(this.master.gain, this.muted ? 0 : this.vol.master); for (const n of ['music', 'sfx', 'amb']) { to(this[n].dryV.gain, this.vol[n]); to(this[n].wetV.gain, this.vol[n]); }
  }
  /** Pulls the music down for `hold` seconds so a fanfare has room. */
  duck(t, hold, depth = 0.25) { for (const n of [this.music.in, this.music.wet]) { const p = n.gain; p.cancelScheduledValues(t); p.setTargetAtTime(depth, t, 0.04); p.setTargetAtTime(1, t + hold, 0.35); } }
}
