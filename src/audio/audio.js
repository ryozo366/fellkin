// G.audio: the game's one door to sound. Nothing is created until the first gesture; before that (or without WebAudio)
// every call is remembered or quietly ignored, so callers never need to check.
import { G as sharedG } from '../core/game.js';
import { Mixer } from './mixer.js';
import { Bank, Band } from './instruments.js';
import { Music } from './music.js';
import { Sfx, STINGS } from './sfx.js';
import { Ambience } from './ambience.js';
import { voiceOf } from './cry.js';
const LOOKAHEAD = 0.75, GESTURES = ['pointerdown', 'keydown', 'touchend'];
const secs = (f) => (f > 20 ? f / 1000 : f);   // fades are seconds; forgive a caller thinking in milliseconds
// What free roam sounds like where nobody has set a scene.
const BIOME = { ruins: 'wind', snow: 'wind', quarry: 'wind', coast: 'sea', water: 'sea', city: 'city' }, ROOMS = [[/pitch/, 'stadium'], [/den|sluice/, 'cave'], [/maze/, 'birds']];
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
export class AudioSystem {
  /** opts.ctx: render into a given context (tests use an OfflineAudioContext). */
  constructor(G = sharedG, { ctx = null } = {}) {
    this.G = G; this.ctx = null; this.want = { music: null, fade: undefined, amb: null, crowd: 0 }; this.creatures = null; this.voices = new Map(); this.bank = typeof AudioBuffer === 'undefined' ? null : new Bank(); this.off = [];
    const s = G.settings ?? {}; this.vol = { master: num(s.master, 0.8), music: num(s.music, 0.22), sfx: num(s.sfx, 0.5) }; this.muted = !!s.muted;
    if (G.bus) this.off.push(G.bus.on('settings', (x) => this.#fromSettings(x ?? G.settings)), G.bus.on('step', (e) => this.#step(e)), ...['mode', 'zone', 'space'].map((k) => G.bus.on(k, () => { this.held = false; })));
    if (ctx) this.#build(ctx); else if (typeof window !== 'undefined') this.#listen();
  }
  /** Starts filling the sample bank in the background; never blocks boot. */
  async init() {
    if (this.bank && !this.ready) this.ready = (async () => { try { this.creatures = await (await import('./species.js')).loadCreatures(); } catch {} this.voices.clear(); await this.bank.warm(Object.keys(this.creatures ?? {}).map((id) => this.#voice(id))); })();
  }
  // --- life cycle
  #listen() {
    const go = () => this.unlock(); for (const e of GESTURES) addEventListener(e, go, { capture: true, passive: true }); this.unlisten = () => { for (const e of GESTURES) removeEventListener(e, go, { capture: true }); this.unlisten = null; };
    const vis = () => { if (!this.ctx || this.ctx.state === 'closed') return; if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); }; document.addEventListener('visibilitychange', vis); this.off.push(() => document.removeEventListener('visibilitychange', vis), () => this.unlisten?.());
  }
  /** Creates or resumes the context. Called by the first key, click or touch; safe to call again. */
  unlock() {
    if (!this.bank) return; const active = typeof navigator !== 'undefined' ? navigator.userActivation?.hasBeenActive : true; if (active === false) return;   // creating it earlier only earns a browser warning
    if (!this.ctx) { try { this.#build(new AudioContext({ latencyHint: 'interactive' })); } catch { this.unlisten?.(); return; } this.timer = setInterval(() => this.tick(), 120); }
    this.wokeAt = performance.now(); if (this.ctx.state === 'running') { this.unlisten?.(); return; } this.ctx.resume().then(() => { if (this.ctx.state === 'running') this.unlisten?.(); }, () => {});
  }
  #build(ctx) {
    this.ctx = ctx; this.mix = new Mixer(ctx); this.band = new Band(ctx, this.bank); this.player = new Music(ctx, this.mix, this.band); this.fx = new Sfx(ctx, this.mix, this.bank, this.band, () => this.player.root); this.amb = new Ambience(ctx, this.mix, this.bank, this.fx);
    this.mix.muted = this.muted; this.#push(0); const w = this.want; if (w.music) this.player.play(w.music, { fade: w.fade }); if (w.amb) this.amb.play(w.amb); if (w.crowd) this.amb.crowd(w.crowd);
  }
  get live() { return !!this.ctx && (this.ctx.state === 'running' || typeof this.ctx.startRendering === 'function' || performance.now() - (this.wokeAt ?? -1e9) < 1500) && !(typeof document !== 'undefined' && document.hidden && !this.ctx.startRendering); }
  tick(ahead = LOOKAHEAD) { if (!this.ctx || (this.ctx.state !== 'running' && !this.ctx.startRendering)) return; const now = this.ctx.currentTime, until = now + ahead; if (!(now < this.placeAt)) { this.placeAt = now + 1.2; this.#place(); } this.player.tick(until); this.amb.tick(until); }
  /** Picks the ambience from space, weather, hour and biome while roaming or battling. An explicit ambience() holds until the next move or mode change. */
  #place() {
    const { world: w, env, player, mode, state } = this.G; if (this.held || (mode !== 'world' && mode !== 'battle') || typeof w?.space !== 'string') return; let pick = null;
    if (w.space !== 'overworld') pick = ROOMS.find(([re]) => re.test(w.space))?.[1] ?? null;
    else { const p = player?.pos, b = typeof p?.x === 'number' ? w.biomeAt?.(p.x, p.z) : 'meadow', h = num(env?.hour, state?.hour ?? 12), wx = env?.weather; pick = wx === 'rain' || wx === 'storm' ? 'rain' : wx === 'snow' ? 'wind' : BIOME[b] ?? (h >= 20.5 || h < 5.5 ? 'night' : 'birds'); }
    if (pick === this.lastPick && pick !== this.amb.name) this.amb.play(pick, { fade: 2.4 }); this.lastPick = pick;   // two readings in a row, so a biome edge does not flicker
  }
  update() { }   // scheduling runs on its own timer so slow frames never thin the music
  dispose() { clearInterval(this.timer); this.off.forEach((f) => f?.()); this.off = []; if (this.ctx && this.ctx.close) this.ctx.close(); this.ctx = null; }
  // --- levels
  #push(tc) { this.mix.set({ ...this.vol, amb: this.vol.sfx * 0.8 }); if (tc === 0) this.mix.apply(0); }
  #fromSettings(s = {}) { this.vol = { master: num(s.master, this.vol.master), music: num(s.music, this.vol.music), sfx: num(s.sfx, this.vol.sfx) }; this.muted = !!s.muted; if (this.ctx) { this.mix.muted = this.muted; this.#push(); } }
  /** Live levels 0..1; also written to G.settings (not saved: the settings screen does that). Returns the current levels. */
  volumes(v = {}) { const S = this.G.settings; for (const k of ['master', 'music', 'sfx']) if (typeof v[k] === 'number' && Number.isFinite(v[k])) { this.vol[k] = Math.min(1, Math.max(0, v[k])); if (S) S[k] = this.vol[k]; } if (this.ctx) this.#push(); return { ...this.vol }; }
  toggleMute() { const { G } = this, on = !this.muted; this.muted = on; if (G.settings) G.settings.muted = on; if (this.ctx) this.mix.mute(on); G.save?.saveSettings?.(); G.ui?.toast?.(on ? 'Sound off' : 'Sound on'); return on; }
  // --- playing things
  music(track = null, { fade } = {}) { fade = secs(fade); this.want.music = track || null; this.want.fade = fade; if (this.ctx) { this.player.play(track || null, { fade }); this.tick(); } }
  get track() { return this.ctx ? this.player.name : this.want.music; }
  sfx(name, opts = {}) { if (this.live && !this.muted) this.fx.play(name, opts ?? {}); }
  sting(name) { this.sfx(STINGS[name] ?? name); }
  #voice(id) { let v = this.voices.get(id); if (!v) this.voices.set(id, v = voiceOf(id, this.creatures?.[id])); return v; }
  cry(id, opts = {}) { if (id && this.live && !this.muted) this.fx.cry(this.#voice(id), opts ?? {}); }
  ambience(name = null, { fade } = {}) { this.held = this.G.mode === 'world'; this.want.amb = name || null; if (this.ctx) { this.amb.play(name || null, { fade: secs(fade) }); this.tick(); } }
  crowd(level = 0) { this.want.crowd = level; if (this.ctx) { this.amb.crowd(level); this.tick(); } }
  #step({ surface = 'grass', run = false } = {}) { this.sfx('step_' + (surface || 'grass'), { vol: run ? 0.95 : 0.6, pitch: run ? 1.06 : 1 }); }
}
