// Wild fellkin living their lives: herds, loners, sleepers, flocks that flush, curious noses, grumpy chasers and the giants you do not poke.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, wrapAngle, lerp, smooth, ease, makeRng } from '../core/math.js';
import { wait } from '../core/tween.js';
import { creatureSync } from './actor.js';
import { Marks, disposeActor } from './npcs.js';
const { sin, cos, abs, min, max, hypot, atan2, sqrt, PI } = Math; const TAU = PI * 2; const V = () => new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0);
const libs = import.meta.glob(['../data/encounters.js', '../data/creatures.js', '../battle/fellkin.js']);
const BUDGET = 18, NEAR = 19, FAR = 56, DROP = 84;

/**
 * Temperament. mood: calm | shy | curious | bold | bird (flushes) | glider (circles, lands now and then)
 * herd [min,max] · day/night = when it is up and about · wade = at home in water · hover = floats that high · walk/run in m/s · tricks = idle flourishes
 */
const T = {
  clovub: { mood: 'curious', herd: [1, 2], nap: 0.4 }, brambrock: { mood: 'calm', herd: [1, 1] }, thornbarrow: { mood: 'calm', herd: [1, 1], walk: 1.1, run: 4 },
  sootlet: { mood: 'curious', herd: [1, 2], run: 5.2, tricks: ['cheer', 'jump'] }, flumarten: { mood: 'shy', herd: [1, 1], run: 6.2 }, chimneral: { mood: 'bold', herd: [1, 1], up: 'night' },
  tarnlet: { mood: 'calm', herd: [2, 4], wade: true, graze: true }, lochorn: { mood: 'bold', herd: [1, 2], wade: true, graze: true, notice: 6 }, tarnabull: { mood: 'bold', herd: [1, 1], wade: true },
  wagfinch: { mood: 'bird', herd: [4, 7], up: 'day' }, vanewing: { mood: 'glider', herd: [1, 1], up: 'day' }, bumbell: { mood: 'curious', herd: [2, 4], hover: 0.55, up: 'day', walk: 1.3 }, morrisbee: { mood: 'calm', herd: [2, 3], hover: 0.12, up: 'day', tricks: ['cheer'], lively: true },
  cottagail: { mood: 'calm', herd: [1, 2], walk: 0.4, run: 0.9 }, grimlet: { mood: 'bold', herd: [2, 3], up: 'night', run: 4.4 }, barghast: { mood: 'bold', herd: [1, 1], walk: 1.5, run: 5.7 }, jackolume: { mood: 'curious', herd: [2, 3], hover: 0.5, up: 'night', keep: 3.8, walk: 1.4 },
  tupstone: { mood: 'calm', herd: [3, 5], graze: true }, slateram: { mood: 'bold', herd: [1, 2], graze: true, notice: 7, run: 5.5 }, selkit: { mood: 'curious', herd: [2, 4], wade: true, nap: 0.35, tricks: ['cheer'] }, selkora: { mood: 'calm', herd: [1, 1], wade: true, tricks: ['cheer'] },
  levervolt: { mood: 'shy', herd: [1, 3], run: 7.6, notice: 15 }, rimehart: { mood: 'shy', herd: [1, 1], run: 7.2, notice: 19, walk: 1.2 }, ptarmigale: { mood: 'calm', herd: [3, 5], nap: 0.2 }, conkit: { mood: 'bold', herd: [1, 2], up: 'day', run: 5, tricks: ['attack', 'cheer'] },
  conkeror: { mood: 'bold', herd: [1, 1], tricks: ['attack'] }, kettlaw: { mood: 'calm', herd: [1, 3], wade: true, walk: 0.7, nap: 0.3 }, maylord: { mood: 'calm', herd: [1, 1], walk: 0.6 }, maelmare: { mood: 'bold', herd: [1, 1], wade: true }, chalkanoth: { mood: 'calm', herd: [1, 1], walk: 0.8 },
};
const NOTICE = { calm: 5, shy: 13, curious: 11, bold: 9, bird: 8.5, glider: 7 };
/** Giants keep to a beat. [x, z] laps; `s` is how far over natural size they have grown. */
const GIANTS = {
  barghast: { biome: 'ruins', s: 2.0, beat: [[-186, 74], [-158, 82], [-124, 74], [-92, 84], [-64, 84], [-44, 80], [-36, 68], [-58, 62], [-92, 70], [-126, 62], [-160, 66], [-188, 58], [-216, 62]] },
  slateram: { biome: 'quarry', s: 1.9, beat: [[198, -92], [172, -88], [140, -88], [108, -80], [78, -74], [62, -68], [84, -66], [118, -76], [156, -82], [186, -98]] },
  thornbarrow: { biome: 'wood', s: 1.5, beat: [[-124, 124], [-146, 118], [-168, 120], [-150, 112]] },
  tarnabull: { biome: 'lakeshore', s: 1.45, beat: [[90, -48], [112, -54], [140, -52], [116, -48]] },
  conkeror: { biome: 'meadow', s: 1.6, beat: [[-56, -92], [-30, -96], [-12, -86], [-34, -78]] },
  rimehart: { biome: 'snow', s: 1.5, beat: [[-214, -88], [-226, -78], [-236, -92], [-220, -100]] },
};
const _v = V(), _w = V(), _n = V(), _q = new THREE.Quaternion(), _y = new THREE.Quaternion(), DRY = { water: false }, WET = { water: true };

// ---------- level pips ----------
const pipTex = new Map();
function pip(level, caught, danger, gilded) {
  const key = level + (caught ? 'c' : '') + (danger ? 'd' : '') + (gilded ? 'g' : ''); if (pipTex.has(key)) return pipTex.get(key);
  const H = 64, text = 'Lv ' + level, f = '700 44px "Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif'; const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = f; const tw = x.measureText(text).width, W = Math.ceil(tw + 56 + (caught ? 46 : 0)); c.width = W; c.height = H + 8;
  x.beginPath(); x.moveTo(16, 4); x.lineTo(W - 4, 4); x.lineTo(W - 16, H + 4); x.lineTo(4, H + 4); x.closePath(); x.fillStyle = danger ? '#B3264A' : gilded ? '#FFB627' : '#1E2230'; x.globalAlpha = 0.94; x.fill(); x.globalAlpha = 1; x.fillStyle = danger ? '#FFB627' : gilded ? '#1E2230' : '#FFB627'; x.beginPath(); x.moveTo(5.5, H - 2); x.lineTo(W - 15, H - 2); x.lineTo(W - 16, H + 4); x.lineTo(4, H + 4); x.fill();
  const ink = gilded && !danger ? '#1E2230' : '#FBF8F0'; x.font = f; x.textBaseline = 'middle'; x.fillStyle = ink; x.fillText(text, 26, H / 2 + 3);
  if (caught) { const cx = W - 42, cy = H / 2 + 2; x.lineWidth = 4.5; x.strokeStyle = ink; x.beginPath(); x.arc(cx, cy + 2, 14, 0, TAU); x.stroke(); x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx, cy + 16); x.moveTo(cx - 13, cy - 3); x.lineTo(cx + 13, cy - 3); x.moveTo(cx - 13, cy + 7); x.lineTo(cx + 13, cy + 7); x.lineWidth = 3; x.stroke(); x.fillStyle = ink; x.fillRect(cx - 6, cy - 19, 12, 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData = { a: W / (H + 8) }; if (pipTex.size > 90) { const k = pipTex.keys().next().value; pipTex.get(k).dispose(); pipTex.delete(k); } pipTex.set(key, t); return t;
}

let serial = 0;
export class Roamers {
  constructor() {
    this.list = []; this.pool = new Map(); this.group = new THREE.Group(); this.group.name = 'roamers'; G.engine.scene.add(this.group); this.marks = new Marks(); this.rng = makeRng(); this.frame = 0; this.spawnT = 0; this.grace = 1; this.engaged = null; this.queue = []; this.pips = []; this.rustles = []; this.rustleT = 5; this.fill = 14; this.giantDown = new Map(); this.clock = 0; this.cost = 0; this.lib = {}; this.enabled = true;
  }
  async init(onProgress) {
    const [enc, cre, fel] = await Promise.all(['../data/encounters.js', '../data/creatures.js', '../battle/fellkin.js'].map((k) => libs[k]?.().catch((e) => { console.error('[roamers]', e); return null; }))); this.lib = { roll: enc?.rollEncounter, tables: enc?.ENCOUNTERS ?? {}, data: cre?.CREATURES ?? {}, make: fel?.createFellkin };
    const ids = new Set(Object.keys(GIANTS)); for (const l of Object.values(this.lib.tables)) for (const e of l) ids.add(e.id); await G.assets.preload([...ids].map((id) => 'creatures/' + id), (p) => onProgress?.(p));
    G.bus.on('mode', ({ mode, prev }) => { if (mode === 'battle') { this.marks.clear(); this.dropRustles(); this.at = G.player?.pos?.isVector3 ? G.player.pos.clone() : V(); } else if (prev === 'battle') this.grace = max(this.grace, 3); });
    G.bus.on('space', () => { this.grace = 1.5; this.marks.clear(); this.dropRustles(); });
  }
  // ---------- public ----------
  /** Put one in the world now. Without x,z it appears a few steps ahead of the player. */
  spawn(id, { level = 5, gilded = false, x = null, z = null, giant = false, yaw = null, state = null } = {}) {
    if (x == null || z == null) { const P = G.player?.pos ?? _v.set(0, 0, 0), yw = G.player?.yaw ?? 0; x = P.x; z = P.z; for (let i = 0; i < 14; i++) { const a = yw + (i % 2 ? 1 : -1) * i * 0.22, d = 7 + i * 0.3; if (this.standable(P.x + sin(a) * d, P.z + cos(a) * d, id)) { x = P.x + sin(a) * d; z = P.z + cos(a) * d; break; } } }
    const r = this.create(id, { level, gilded, x, z, giant, yaw, herd: null }); if (state) this.go(r, state, 4); r.guest = true; return r;
  }
  clear() { this.dropRustles(); for (const r of [...this.list]) this.retire(r); this.marks.clear(); this.giantDown.clear(); this.fill = 14; }
  nearestTo(p, rad = 9) { let b = null, bd = rad * rad; for (const r of this.list) { if (!r.shown) continue; const d = (r.pos.x - p.x) ** 2 + (r.pos.z - p.z) ** 2; if (d < bd) { bd = d; b = r; } } return b; }
  /** The player jumped somewhere else: old neighbours leave, and the new place fills up at once. */
  onTeleport() { const P = G.player?.pos; if (!P) return; this.dropRustles(); for (const r of [...this.list]) if (!r.giant && !r.guest && hypot(r.pos.x - P.x, r.pos.z - P.z) > 60) this.retire(r); this.fill = 14; this.grace = max(this.grace, 2); }

  // ---------- helpers ----------
  ground(x, z) { const h = G.world?.heightAt?.(x, z); return Number.isFinite(h) ? h : 0; }
  depth(x, z) { const d = G.world?.waterDepth?.(x, z); return Number.isFinite(d) ? d : 0; }
  night() { const n = G.env?.isNight; return n === true; }
  standable(x, z, id) {
    const t = T[id] ?? T.clovub, w = this.depth(x, z), g = this.ground(x, z); if (w > 0.05 && g < 0.3 && !t.wade) return false; if (x < -292 || x > 292 || z < -392 || z > 392) return false; const n = G.world?.normalAt?.(x, z, _n); if (n !== undefined && _n.y < 0.84) return false;
    _w.set(x, g, z); G.world?.collide?.(_w, 0.5, t.wade ? WET : DRY); return hypot(_w.x - x, _w.z - z) < 0.06;
  }
  lead() { let l = 0; for (const f of G.state?.party ?? []) if (f.hp > 0) l = max(l, f.level ?? 0); return l; }
  /** Is the world in a state where touching a fellkin means a battle? */
  armed() { const P = G.player; return G.mode === 'world' && G.input.context === 'world' && this.grace <= 0 && !this.engaged && !G.cheats.noEncounters && !P?.frozen && !P?.walk && !P?.hop && !G.npcs?.spotting && !!G.state?.party?.some?.((f) => f.hp > 0); }

  // ---------- pool ----------
  take(id, gilded) { const k = id + (gilded ? '*' : ''); const a = this.pool.get(k)?.pop(); if (a) { a.anim.reset(); a.anim.setPose(null); a.anim.poseW = 0; a.anim.first = true; a.root.visible = true; return a; } const b = creatureSync(id, { gilded }); b.key = k; b.outs = []; b.casts = []; b.root.traverse((o) => { if (o.name === 'outline') b.outs.push(o); else if (o.isMesh && o.castShadow) b.casts.push(o); }); b.flap = !!b.anim.rig.flap; b.root.rotation.order = 'YXZ'; return b; }
  give(a) { a.root.removeFromParent(); a.anim.onStep = null; a.anim.rig.flap = a.flap; a.mat.setDissolve(0); const l = this.pool.get(a.key) ?? this.pool.set(a.key, []).get(a.key); if (l.length < 7 && !a.placeholder) l.push(a); else disposeActor(a); }
  create(id, { level, gilded, x, z, giant = false, yaw = null, herd = null, slot = null }) {
    const t = T[id] ?? T.clovub, h = this.lib.data?.[id]?.height ?? 0.8, R = this.rng; const g = giant ? GIANTS[id] : null; // the smallest are drawn a little larger than life so they read across a field
    const scale = (g?.s ?? (giant ? 1.6 : 1)) * (giant ? 1 : (0.94 + R() * 0.14) * (1 + 0.32 * clamp((0.95 - h) / 0.55)));
    const r = { id, k: serial++, t, level, gilded, giant, scale, h: h * scale, herd, slot, actor: null, pos: V().set(x, this.ground(x, z), z), n: V().set(0, 1, 0), nT: V().set(0, 1, 0), yaw: yaw ?? R() * TAU, yawT: 0, v: 0, vT: 0, turn: 0, state: 'idle', st: 0, dur: 1 + R() * 3, home: { x, z }, goal: { x, z }, thinkT: R() * 0.4, calm: 0, alt: 0, altT: 0, vy: 0, acc: 0, shown: false, born: 0, away: 0, dodge: 0, dodgeT: 0, gnaw: 0, sparkle: 0, mark: null, pip: null, guest: false, beat: g?.beat ?? null, leg: 0, d: 99, far: -1, zz: 0, trick: 3 + R() * 6, asleep: false };
    r.yawT = r.yaw; r.walk = t.walk ?? 0.75 + h * 0.5; r.run = t.run ?? min(6.6, 3.5 + h * 1.2); r.rad = max(0.3, h * 0.4) * scale; if (t.hover) r.alt = r.altT = t.hover * scale; if (t.mood === 'glider' && !giant) { r.state = R() < 0.6 ? 'circle' : 'idle'; r.dur = 14 + R() * 16; r.ang = R() * TAU; if (r.state === 'circle') r.alt = r.altT = 13; }
    this.list.push(r); this.queue.push(r); return r;
  }
  embody(r) { const a = r.actor = this.take(r.id, r.gilded); a.setScale(r.scale); r.rad = max(0.28, a.radius) * r.scale; r.h = a.height * r.scale; r.far = -1; r.born = 0; this.group.add(a.root); if (r.giant) a.anim.onStep = () => this.stomp(r); this.pose(r, 1, true); if (r.gilded) this.glint(r, true); }
  retire(r) { const i = this.list.indexOf(r); if (i >= 0) this.list.splice(i, 1); const q = this.queue.indexOf(r); if (q >= 0) this.queue.splice(q, 1); r.gone = true; r.mark?.stop(); if (r.pip) { this.freePip(r.pip); r.pip = null; } if (r.actor) { this.give(r.actor); r.actor = null; } if (r.herd) { const m = r.herd.members, j = m.indexOf(r); if (j >= 0) m.splice(j, 1); } }
  glint(r, first) { r.sparkle = 1.3 + this.rng(); _v.set(r.pos.x, r.pos.y + r.alt + r.h * 0.6, r.pos.z); G.fx?.burst?.('gild', _v, { count: first ? 16 : 5, scale: 0.8 }); if (first && r.d < 45) G.audio?.sfx?.('fairy', { vol: 0.45 }); }

  // ---------- populating ----------
  populate(dt) {
    const P = G.player?.pos; if (!P?.isVector3 || !this.lib.roll) return; this.spawnT -= dt; this.giants(P); if (this.spawnT > 0) return; let n = 0; for (const r of this.list) if (!r.giant && !r.rustle) n++; const rush = this.fill > 0 && n < 12; this.spawnT = rush ? 0.02 : 0.45; if (this.fill > 0) this.fill--; if (n >= BUDGET) { this.fill = 0; return; }
    const R = this.rng, ahead = atan2(G.player.vel?.x ?? 0, G.player.vel?.z ?? 0), moving = (G.player.speed ?? 0) > 2; const night = this.night(), weather = G.env?.weather, w = typeof weather === 'string' ? weather : 'sunny';
    for (let tries = 0; tries < 5; tries++) {
      const front = moving ? ahead : G.camera?.yaw ?? 0, a = R() < 0.65 ? front + (R() - 0.5) * 1.9 : R() * TAU, d = rush ? 12 + R() * 34 : NEAR + 4 + R() * (FAR - NEAR - 4), x = P.x + sin(a) * d, z = P.z + cos(a) * d; const biome = G.world?.biomeAt?.(x, z); if (typeof biome !== 'string' || !this.lib.tables[biome]?.length) continue;
      const seen = G.camera?.sees?.(_v.set(x, this.ground(x, z) + 0.5, z), 2) === true; if (seen && d < (rush ? 13 : 27)) continue;
      const e = this.lib.roll(biome, { night, weather: w, crests: G.state?.crests?.length ?? 0, giants: false, rng: R }); if (!e) continue; const t = T[e.id] ?? T.clovub; if (!this.standable(x, z, e.id)) continue; const sf = G.world?.surfaceAt?.(x, z); if ((sf === 'path' || sf === 'stone') && biome !== 'ruins' && biome !== 'quarry' && R() < 0.8) continue;
      let crowd = 0, same = 0; for (const r of this.list) { const q = (r.pos.x - x) ** 2 + (r.pos.z - z) ** 2; if (q < 100) crowd++; if (r.id === e.id && q < 1600) same++; } if (crowd > 1 || same > 5) continue;
      const want = min(R.int(t.herd[0], t.herd[1]), BUDGET - n); const herd = { members: [], home: { x, z }, fear: 0 }; const asleep = this.depth(x, z) < 0.1 && (this.sleepy(t, night) || R() < (t.nap ?? 0));
      for (let i = 0; i < want; i++) { let sx = x, sz = z; if (i) { let ok = false; for (let j = 0; j < 5 && !ok; j++) { const b = R() * TAU, q = 1.3 + R() * 2.6; sx = x + sin(b) * q; sz = z + cos(b) * q; ok = this.standable(sx, sz, e.id); } if (!ok) continue; } const r = this.create(e.id, { level: max(2, e.level + (i ? R.int(-1, 1) : 0)), gilded: i === 0 && e.gilded, x: sx, z: sz, herd, slot: i ? { x: sx - x, z: sz - z } : null }); herd.members.push(r); if (asleep && t.mood !== 'glider') this.go(r, 'sleep', 999); }
      this.fill = max(0, this.fill - 1); return;
    }
  }
  sleepy(t, night) { return t.up ? (t.up === 'day') === night && this.rng() < 0.95 : night && this.rng() < 0.45; }
  /** One of each landmark giant, somewhere on its beat, starting where a newcomer will notice it. */
  giants(P) {
    if ((this.giantT = (this.giantT ?? 0) - 1) > 0) return; this.giantT = 50; const w = G.env?.weather, weather = typeof w === 'string' ? w : 'sunny'; if (P.z > 262) return;
    for (const [id, g] of Object.entries(GIANTS)) { const e = this.lib.tables[g.biome]?.find((x) => x.giant && x.id === id); if (!e || (this.giantDown.get(id) ?? 0) > this.clock) continue; const have = this.list.find((r) => r.giant && r.id === id && r.beat === g.beat); const fits = !e.weather || e.weather === weather; if (have) { if (!fits && !have.shown && have.state !== 'chase') this.retire(have); continue; } if (!fits) continue;
      let leg = 0, best = 1e9; g.beat.forEach(([x, z], i) => { const d = hypot(x - P.x, z - P.z), off = abs(wrapAngle(atan2(x - P.x, z - P.z) - (G.player.yaw ?? 0))), c = (d < 45 ? 500 - d : abs(d - 75)) + (off > 0.52 ? 70 : 0); if (c < best) { best = c; leg = i; } }); if (hypot(g.beat[leg][0] - P.x, g.beat[leg][1] - P.z) < 40) continue; const [x, z] = g.beat[leg]; const r = this.create(id, { level: this.rng.int(e.min, e.max), gilded: false, x, z, giant: true }); r.leg = leg; r.calm = 3; }
  }

  // ---------- behaviour ----------
  go(r, s, dur = 3) { r.state = s; r.st = 0; r.dur = dur; r.asleep = s === 'sleep'; const A = r.actor?.anim; if (A) A.setPose(s === 'sleep' ? 'sleep' : null); if (s === 'idle' || s === 'sleep' || s === 'watch') r.vT = 0; }
  mark(r, kind, ms = 1000) { r.mark = this.marks.pop(kind, r, { h: r.alt + r.h * (r.giant ? 1.0 : 1.05) + 0.25, ms, size: r.giant ? 1.0 : 0.56, quiet: kind !== 'danger' }); }
  cry(r, vol = 1) { const v = vol * clamp(1.25 - r.d / (r.giant ? 90 : 32)); if (v > 0.05) G.audio?.cry?.(r.id, { pitch: r.giant ? 0.78 : 1, vol: v }); }
  alarm(r, state) { const m = r.herd?.members ?? [r]; for (const o of m) if (o.state !== state && !o.calm) { this.go(o, state, 3.5 + this.rng() * 2); o.thinkT = this.rng() * (state === 'fly' ? 0.4 : 0.22); o.delay = o === r ? 0 : o.thinkT; } }
  toward(r, x, z, v) { r.yawT = atan2(x - r.pos.x, z - r.pos.z); r.vT = v; }
  think(r, P, pl) { // decides goals only; locomote() does the walking
    const R = this.rng, t = r.t, dx = P.x - r.pos.x, dz = P.z - r.pos.z, d = r.d, S = r.state; const aware = pl.active && r.calm <= 0 && abs(P.y - r.pos.y) < 6; const reach = (t.notice ?? NOTICE[t.mood]) * (r.giant ? 1.75 : 1) * pl.noise;
    switch (S) {
      case 'sleep': if (r.st > 1 && pl.active && d < 1.2 + 2.4 * pl.noise * pl.noise) { this.go(r, 'watch', 1.6); this.mark(r, '?', 900); r.calm = 0.4; } else if ((r.zz -= 0.3) < 0 && d < 22 && r.shown) { r.zz = 3.2 + R() * 3; this.mark(r, 'zzz', 2600); } if (!this.sleepy(t, pl.night) && R() < 0.004) this.go(r, 'idle', 2); return;
      case 'idle': case 'roam': case 'graze': break;
      case 'watch': r.vT = 0; r.yawT = atan2(dx, dz); if (r.st > r.dur || d > reach * 1.7) { this.go(r, 'idle', 1 + R() * 2); r.calm = max(r.calm, 4 + R() * 4); } else if (d < 2.4 && t.mood === 'calm' && !r.giant) { this.toward(r, r.pos.x - dx, r.pos.z - dz, r.walk); } return;
      case 'flee': { if (r.st > r.dur || d > 34) { r.home.x = r.pos.x; r.home.z = r.pos.z; if (r.herd) { r.herd.home.x = r.pos.x; r.herd.home.z = r.pos.z; } this.go(r, 'watch', 1.5); r.calm = 2.5; return; } if (r.dodge <= 0) { const a = atan2(-dx, -dz) + sin(r.k * 1.7 + r.st * 1.3) * 0.5; r.yawT = a; } r.vT = r.run * clamp(1.15 - r.st * 0.05, 0.7, 1.1); return; }
      case 'approach': { const keep = (t.keep ?? 2.3) + r.rad; if (r.st > r.dur || d > reach * 2 || !pl.active) { this.go(r, 'idle', 1.5); r.calm = 9 + R() * 8; return; } if (pl.speed > 5 && d < 5 && r.st > 0.5) { this.go(r, 'flee', 1.6); this.mark(r, '!', 700); return; } if (t.keep && d < keep - 0.8) { this.toward(r, r.pos.x - dx, r.pos.z - dz, 2.5); return; }
        if (d > keep) this.toward(r, P.x, P.z, clamp(d * 0.5, r.walk, r.run * 0.6)); else { r.vT = 0; r.yawT = atan2(dx, dz); if ((r.trick -= 0.25) < 0) { r.trick = 3 + R() * 3; this.act(r, R() < 0.5 ? 'cheer' : 'nod'); this.mark(r, 'happy', 1100); this.cry(r, 0.7); } } return; }
      case 'warn': r.vT = 0; r.yawT = atan2(dx, dz); if (r.st > r.dur) { if (pl.active && d < reach * 1.8) this.go(r, 'chase', r.giant ? 11 : 7); else this.go(r, 'idle', 1); } return;
      case 'chase': { const lost = r.st > r.dur || !pl.active || hypot(r.pos.x - r.home.x, r.pos.z - r.home.z) > (r.giant ? 52 : 32) || d > 30 || (pl.afloat && !t.wade); if (lost) { this.go(r, 'home', 12); this.mark(r, '...', 1300); r.calm = r.giant ? 14 : 10; return; } const k = clamp(d / 9, 0, 0.7); if (r.dodge <= 0) this.toward(r, P.x + pl.vx * k, P.z + pl.vz * k, r.run); r.vT = r.run; return; }
      case 'home': { const q = hypot(r.home.x - r.pos.x, r.home.z - r.pos.z); if (q < 2 || r.st > r.dur) { this.go(r, 'idle', 2 + R() * 2); return; } if (r.dodge <= 0) this.toward(r, r.home.x, r.home.z, r.walk * 1.5); r.vT = r.walk * 1.5; return; }
      case 'fly': case 'circle': case 'land': case 'engage': return;
    }
    // at ease: notice the player, or carry on
    if (aware && d < reach && !r.asleep) {
      switch (t.mood) {
        case 'shy': if (!this.engaged) { this.mark(r, '!', 700); this.alarm(r, 'flee'); this.cry(r, 0.6); } return;
        case 'bird': this.alarm(r, 'fly'); G.audio?.sfx?.('wind', { vol: 0.35 * clamp(1.2 - d / 25), pitch: 1.6 }); this.cry(r, 0.7); return;
        case 'glider': if (r.alt < 1) { this.takeOff(r); this.cry(r, 0.8); return; } break;
        case 'bold': if (!pl.fights) { this.go(r, 'watch', 2.5); return; } if (!r.giant && pl.lead > r.level + 11) { this.mark(r, '!', 700); this.go(r, 'flee', 2.6); return; } this.go(r, 'warn', r.giant ? 1.25 : 0.7); this.mark(r, 'danger', r.giant ? 1800 : 1100); G.audio?.sfx?.('alert', { vol: r.giant ? 0.9 : 0.55, pitch: r.giant ? 0.7 : 1.15 }); this.act(r, r.giant ? 'roar' : 'special', r.giant ? 1.25 : 0.7); this.cry(r); if (r.giant) { G.camera?.shake?.(0.45, 700); G.audio?.sfx?.('roar', { vol: 0.8 }); } return;
        case 'curious': if (d > 2.6) { this.go(r, 'approach', 9 + R() * 5); this.mark(r, '?', 900); r.trick = 0.8; } return;
        default: this.go(r, 'watch', 1.8 + R() * 2); return;
      }
    }
    if (r.beat) { const [gx, gz] = r.beat[r.leg]; const q = hypot(gx - r.pos.x, gz - r.pos.z); if (q < 3.5) { r.home.x = gx; r.home.z = gz; r.leg = (r.leg + 1) % r.beat.length; if (R() < 0.55) { this.go(r, 'graze', 3 + R() * 4); if (R() < 0.4) { this.act(r, 'roar'); this.cry(r, 0.8); } } return; } if (S === 'graze' && r.st < r.dur) { r.vT = 0; return; } r.state = 'roam'; if (r.dodge <= 0) this.toward(r, gx, gz, r.walk); return; }
    if (r.st < r.dur && S !== 'roam') { r.vT = 0; if ((r.trick -= 0.3) < 0) { r.trick = (t.lively ? 1.5 : 6) + R() * 7; if (r.shown && t.tricks) this.act(r, R.pick(t.tricks)); else if (t.lively) r.yawT = R() * TAU; } return; }
    if (S === 'roam') { const q = hypot(r.goal.x - r.pos.x, r.goal.z - r.pos.z); if (q < 0.5 + r.rad || r.st > r.dur) { this.go(r, t.graze || R() < 0.4 ? 'graze' : 'idle', 2 + R() * 5); if (t.mood === 'glider' && R() < 0.5) this.takeOff(r); return; } if (r.dodge <= 0) this.toward(r, r.goal.x, r.goal.z, r.walk); return; }
    // pick somewhere to go: leaders wander round home, the rest keep their place in the group
    const L = r.herd?.members[0]; let gx, gz; if (L && L !== r) { const s = r.slot ?? { x: 1.5, z: 1.5 }; const g = L.state === 'roam' ? L.goal : L.pos; gx = g.x + s.x * (0.8 + R() * 0.5); gz = g.z + s.z * (0.8 + R() * 0.5); if (hypot(gx - r.pos.x, gz - r.pos.z) < 0.9) { this.go(r, t.graze ? 'graze' : 'idle', 2 + R() * 3); return; } }
    else { const h = r.herd?.home ?? r.home, a = R() * TAU, q = 3 + R() * 9; gx = h.x + sin(a) * q; gz = h.z + cos(a) * q; }
    if (!this.standable(gx, gz, r.id)) { r.st = 0; r.dur = 0.6 + R(); return; } r.goal.x = gx; r.goal.z = gz; this.go(r, 'roam', 12);
  }
  act(r, name, dur) { r.actor?.anim.play(name, dur); }
  takeOff(r) { r.home.x = r.pos.x; r.home.z = r.pos.z; this.go(r, 'circle', 22 + this.rng() * 18); r.ang = r.yaw - PI / 2; r.altT = 11 + this.rng() * 5; if (r.actor) r.actor.anim.rig.flap = true; if (r.d < 40) { _v.copy(r.pos); G.fx?.burst?.('leaf', _v, { count: 5, scale: 0.6, color: '#D9E2EE' }); } }
  stomp(r) { if (r.d > 34) return; const k = 1 - r.d / 34, run = r.state === 'chase' ? 1 : 0.55; if (r.d < 20) G.camera?.shake?.(0.16 * k * run, 170); G.audio?.sfx?.('land', { vol: 0.5 * k * run, pitch: 0.55 }); if (r.shown) { _v.set(r.pos.x, r.pos.y + 0.1, r.pos.z); G.fx?.burst?.('dust', _v, { count: 4, scale: 1.1 }); } }

  // ---------- movement ----------
  locomote(r, dt, P) {
    const t = r.t, p = r.pos; r.st += dt; if (r.calm > 0) r.calm = max(0, r.calm - dt); if (r.dodge > 0) r.dodge -= dt; const near = r.d < 40;
    if (r.state === 'fly') { if (r.delay > 0) { r.delay -= dt; return; } if (r.st < 0.02 + dt || !r.fled) { r.fled = true; r.actor && (r.actor.anim.rig.flap = true); r.yawT = r.yaw = atan2(p.x - P.x, p.z - P.z) + (this.rng() - 0.5) * 1.5; r.vy = 4.2 + this.rng() * 1.6; r.v = 3; if (r.shown && r.d < 30) { _v.copy(p); _v.y += 0.2; G.fx?.burst?.('leaf', _v, { count: 2, scale: 0.45, color: '#E9EEF4' }); } } r.vT = 8.4; r.v = damp(r.v, r.vT, 2.2, dt); r.vy = damp(r.vy, r.st > 3 ? 1.2 : 3.4, 1.2, dt); r.alt += r.vy * dt; r.yaw += sin(r.st * 2.1 + r.k) * 0.5 * dt; p.x += sin(r.yaw) * r.v * dt; p.z += cos(r.yaw) * r.v * dt; p.y = damp(p.y, max(0, this.ground(p.x, p.z)), 2, dt); r.pitch = -0.35; if (r.st > 7.5 || (r.st > 4 && !r.shown)) r.leave = true; return; }
    if (r.state === 'circle') { r.pitch = 0; const q = 15 + (r.k % 5) * 1.6; r.ang += 7.2 / q * dt; const tx = r.home.x + sin(r.ang) * q, tz = r.home.z + cos(r.ang) * q; const k = 1 - Math.exp(-1.6 * dt); const ox = p.x, oz = p.z; p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; r.v = hypot(p.x - ox, p.z - oz) / max(dt, 1e-4); if (r.v > 0.4) { const w = atan2(p.x - ox, p.z - oz); r.turn = damp(r.turn, 0.5, 2, dt); r.yaw += wrapAngle(w - r.yaw) * min(1, 6 * dt); } r.alt = damp(r.alt, r.altT + sin(r.st * 0.5) * 1.5, 0.55, dt); p.y = damp(p.y, max(0, this.ground(p.x, p.z)), 1.2, dt); if (r.actor) r.actor.anim.rig.flap = r.alt < r.altT - 2 || sin(r.st * 0.7 + r.k) > 0.35; if (r.st > r.dur && this.standable(p.x + sin(r.yaw) * 9, p.z + cos(r.yaw) * 9, r.id)) { this.go(r, 'land', 5); r.goal.x = p.x + sin(r.yaw) * 9; r.goal.z = p.z + cos(r.yaw) * 9; } return; }
    if (r.state === 'land') { const dx = r.goal.x - p.x, dz = r.goal.z - p.z, d = hypot(dx, dz); r.yaw += wrapAngle(atan2(dx, dz) - r.yaw) * min(1, 4 * dt); r.v = damp(r.v, clamp(d * 0.9, 0.6, 7), 3, dt); const s = min(d, r.v * dt); if (d > 0.05) { p.x += dx / d * s; p.z += dz / d * s; } r.alt = damp(r.alt, clamp(d - 0.6, 0, 11), 2.4, dt); p.y = damp(p.y, this.ground(p.x, p.z), 6, dt); r.actor && (r.actor.anim.rig.flap = true); if (r.alt < 0.12 && d < 1) { r.alt = 0; r.home.x = p.x; r.home.z = p.z; if (r.actor) r.actor.anim.rig.flap = r.actor.flap; this.go(r, 'idle', 6 + this.rng() * 8); r.calm = 1; } return; }
    // walkers, hoppers and floaters
    const df = wrapAngle((r.dodge > 0 ? r.dodgeYaw : r.yawT) - r.yaw), tr = (r.vT > 0.1 || abs(df) > 0.35 || r.state === 'warn' || r.state === 'engage' ? 1 : 0) * (r.giant ? 2.4 : 6.5) * (r.state === 'chase' ? 1.4 : 1) * dt; const st = clamp(df * min(1, 9 * dt), -tr, tr); r.yaw = wrapAngle(r.yaw + st); r.turn = damp(r.turn, dt > 0 ? st / dt : 0, 8, dt);
    const gate = r.vT * (abs(df) > 1.2 ? 0.25 : 1 - abs(df) * 0.35); r.v = damp(r.v, gate, r.state === 'flee' || r.state === 'chase' ? 5 : 3.2, dt); if (r.v < 0.02 && r.vT === 0) r.v = 0;
    if (r.v > 0) {
      const s = r.v * dt; let nx = p.x + sin(r.yaw) * s, nz = p.z + cos(r.yaw) * s; let hit = false;
      if ((this.frame + r.k) % (near ? 3 : 7) === 0 || r.bumped) { _w.set(nx, p.y, nz); G.world?.collide?.(_w, min(0.9, r.rad * 0.8), t.wade ? WET : DRY); const push = hypot(_w.x - nx, _w.z - nz); r.bumped = push > 0.004; if (push > s * 0.4 + 0.01) hit = true; if (Number.isFinite(_w.x) && push < 2) { nx = _w.x; nz = _w.z; } if (!t.wade && !t.hover && this.depth(p.x + sin(r.yaw) * 1.4, p.z + cos(r.yaw) * 1.4) > 0.12) hit = true; const g = this.ground(p.x + sin(r.yaw) * (0.8 + r.rad), p.z + cos(r.yaw) * (0.8 + r.rad)) - p.y; if (g > (0.8 + r.rad) * 1.25 || g < -(0.8 + r.rad) * 1.7) hit = true; }
      p.x = nx; p.z = nz; if (hit && r.dodge <= 0) { r.hits = (r.hits ?? 0) + 1; const side = (r.k + r.hits) % 2 ? 1 : -1; r.dodgeYaw = r.yaw + side * (0.9 + this.rng() * 0.9); r.dodge = 0.55 + this.rng() * 0.5; if (r.state === 'roam' && !r.beat && r.hits > 2) { r.hits = 0; this.go(r, 'idle', 1); } if (r.beat && r.hits > 9) { r.hits = 0; r.leg = (r.leg + 1) % r.beat.length; } }
    }
    let g = this.ground(p.x, p.z); const w = t.wade ? this.depth(p.x, p.z) : 0; r.swim = w > r.h * 0.45; if (r.swim) g = max(g, -r.h * 0.42 + sin(this.clock * 1.8 + r.k) * 0.03); if (t.hover && g < 0.05) g = 0.05; p.y = abs(g - p.y) > 1.5 ? g : damp(p.y, g, r.giant ? 9 : 16, dt); if (t.hover) r.alt = damp(r.alt, r.altT, 3, dt); else if (r.alt > 0) r.alt = max(0, r.alt - 5 * dt); r.pitch = 0;
  }
  pose(r, dt, snap = false) { // logic → body: ground tilt, lean, blob, animation speed
    const a = r.actor, p = r.pos, A = a.anim, up = r.alt > 1.2 || r.swim; if (snap || (this.frame + r.k) % 4 === 0) { const n = G.world?.normalAt?.(p.x, p.z, _n); if (n !== undefined && _n.lengthSq() > 0.5 && !up) { const g = A.rig.gait, k = r.t.hover ? 0.15 : g === 'biped' || g === 'bird' || g === 'human' ? 0.25 : 0.92; r.nT.set(_n.x * k, 1 - (1 - _n.y) * k, _n.z * k).normalize(); } else r.nT.set(0, 1, 0); }
    if (snap) r.n.copy(r.nT); else r.n.lerp(r.nT, 1 - Math.exp(-(r.giant ? 4 : 9) * dt)).normalize(); _q.setFromUnitVectors(UP, r.n); a.root.quaternion.copy(_q).multiply(_y.setFromAxisAngle(UP, r.yaw)); a.root.position.set(p.x, p.y + r.alt, p.z);
    const lean = r.state === 'circle' ? -0.38 : clamp(-r.turn * r.v * 0.035, -0.28, 0.28); a.body.rotation.z = damp(a.body.rotation.z, lean, 5, dt); a.body.rotation.x = damp(a.body.rotation.x, r.pitch ?? 0, 4, dt); r.born = min(1, r.born + dt * 2.6); const k = r.scale * (r.born < 1 ? max(0.02, ease.outBack(r.born)) : 1); if (a.body.scale.x !== k) a.body.scale.setScalar(k);
    if (a.blob) { const v = r.alt < 5 && !r.swim && r.d < 60; a.blob.visible = v; if (v) { a.blob.position.y = 0.035 - r.alt; const s = a.radius * 2.6 * r.scale * (1 - clamp(r.alt * 0.12, 0, 0.5)) * r.born; a.blob.scale.set(s, s, 1); } }
    A.setSpeed(r.alt > 1.2 ? 0 : r.v / r.scale * (r.state === 'approach' && r.v < 0.05 ? 0 : 1));
  }
  gaze(r, P) { const A = r.actor.anim; if (r.state === 'graze') { const c = sin(r.st * 0.9 + r.k); A.lookAt(sin(r.st * 0.4 + r.k) * 0.35, c > -0.6 ? 0.6 : -0.05); if (c > -0.2 && r.d < 20) A.talking = max(A.talking, 0.2); return; } const eager = r.state === 'watch' || r.state === 'approach' || r.state === 'warn' || r.state === 'chase' || r.state === 'engage'; if (eager || (r.d < 8 && r.state !== 'flee' && !r.asleep && r.alt < 2)) { const a = wrapAngle(atan2(P.x - r.pos.x, P.z - r.pos.z) - r.yaw); if (abs(a) < 2) A.lookAt(a * 0.8, clamp(-(P.y + 1.1 - (r.pos.y + r.alt + r.h * 0.8)) / max(1, r.d) * 0.9, -0.55, 0.5)); else A.lookAt(0, 0); } else A.lookAt(sin(r.st * 0.6 + r.k) * 0.4, 0); }
  detail(r) { const f = r.d < 30 ? 0 : r.d < 56 ? 1 : 2; if (f === r.far) return; r.far = f; const a = r.actor; for (const o of a.outs) o.visible = f < 2; for (const o of a.casts) o.castShadow = f === 0 || (r.giant && f === 1); }

  // ---------- meetings ----------
  touch(r) { this.engage(r); }
  async engage(r, { hidden = false } = {}) {
    if (this.engaged || !r || r.gone) return; this.engaged = r; const P = G.player, nap = r.asleep; P.freeze(); G.ui?.prompt?.(null); r.mark?.stop(); let out = null;
    try {
      this.go(r, 'engage', 9); r.asleep = false; r.v = 0; const yaw = atan2(r.pos.x - P.pos.x, r.pos.z - P.pos.z); r.yawT = yaw + PI; r.vT = 0; P.face(yaw); this.mark(r, '!', 700); G.audio?.sfx?.('alert', { vol: 0.8 }); this.cry(r); if (r.giant) { this.act(r, 'roar', 1); G.camera?.shake?.(0.5, 600); } else if (!nap) this.act(r, 'jump', 0.42);
      if (r.giant || hidden) { _v.copy(r.pos); _v.y += 0.2; G.fx?.burst?.(hidden ? 'leaf' : 'dust', _v, { count: 14, scale: 1 }); } G.engine.freeze?.(55); await wait(r.giant ? 780 : 380);
      const foe = this.lib.make ? this.lib.make(r.id, r.level, { gilded: r.gilded }) : { id: r.id, level: r.level, gilded: r.gilded }; if (nap && 'status' in foe) foe.status = 'sleep'; const mid = P.pos.clone().lerp(r.pos, 0.5); mid.y = this.ground(mid.x, mid.z);
      this.at = mid; out = await G.battle?.start?.({ kind: 'wild', foes: [foe], arena: 'field', pos: mid, yaw, canRun: true });
    } catch (e) { console.error('[roamers] engage', e); } finally { this.engaged = null; this.grace = 3; P.unfreeze(); }
    if (r.gone) return out; if (out?.outcome === 'win' || out?.outcome === 'caught' || out?.caught) { if (r.giant && r.beat) this.giantDown.set(r.id, this.clock + 900); this.retire(r); } else { r.calm = 12; if (r.giant) this.go(r, 'home', 14); else { r.calm = 0; this.alarm(r, 'flee'); r.calm = 12; } } return out;
  }

  // ---------- rustling grass ----------
  // Each patch also sits in `list` as a body without an actor, so the world's grass parts and shivers round it.
  dropRustles() { for (const u of this.rustles) this.unlist(u); this.rustles.length = 0; this.rustleT = 4; }
  unlist(u) { const i = this.list.indexOf(u.body); if (i >= 0) this.list.splice(i, 1); }
  rustle(dt, P, armed) {
    const inG = (x, z) => G.world?.inTallGrass?.(x, z) === true; const R = this.rng;
    if (!G.cheats.noEncounters && (this.rustleT -= dt) < 0) { this.rustleT = 1.2; if (this.rustles.length < 2 && this.lib.roll && G.mode === 'world') for (let i = 0; i < 7; i++) { const a = R() * TAU, d = 4.5 + R() * 9, x = P.x + sin(a) * d, z = P.z + cos(a) * d; if (!inG(x, z) || G.world?.biomeAt?.(x, z) === 'village') continue; const u = { x, z, a: R() * TAU, t: 0, life: 9 + R() * 6, puff: 0, snd: 0.1, body: { id: 'rustle', rustle: true, actor: null, shown: false, level: 0, d: d, pos: V().set(x, this.ground(x, z), z) } }; this.rustles.push(u); this.list.unshift(u.body); this.rustleT = 6 + R() * 7; break; } }
    for (let i = this.rustles.length - 1; i >= 0; i--) { const u = this.rustles[i]; u.t += dt; const d = hypot(u.x - P.x, u.z - P.z); if (u.t > u.life || d > 30) { this.unlist(u); this.rustles.splice(i, 1); continue; } u.body.pos.set(u.x + sin(u.t * 23) * 0.3, this.ground(u.x, u.z), u.z + cos(u.t * 19) * 0.3);
      u.a += (R() - 0.5) * 3 * dt; const nx = u.x + sin(u.a) * 0.55 * dt, nz = u.z + cos(u.a) * 0.55 * dt; if (inG(nx, nz)) { u.x = nx; u.z = nz; } else u.a += PI * 0.6;
      if ((u.puff -= dt) < 0) { u.puff = 0.32 + R() * 0.25; _v.set(u.x + (R() - 0.5) * 0.5, this.ground(u.x, u.z) + 0.55, u.z + (R() - 0.5) * 0.5); G.fx?.burst?.('leaf', _v, { count: 3, scale: 0.7, color: '#7FBF52' }); } if ((u.snd -= dt) < 0) { u.snd = 0.7 + R() * 0.5; const c = G.camera?.yaw ?? 0; G.audio?.sfx?.('rustle', { vol: 0.5 * clamp(1.2 - d / 14), pan: clamp(-sin(atan2(u.x - P.x, u.z - P.z) - c), -0.8, 0.8) }); }
      if (armed && d < 1.15 && !this.engaged) { this.unlist(u); this.rustles.splice(i, 1); const biome = G.world?.biomeAt?.(u.x, u.z); const e = this.lib.roll(biome, { night: this.night(), weather: typeof G.env?.weather === 'string' ? G.env.weather : 'sunny', crests: G.state?.crests?.length ?? 0, rng: R }); if (!e) return; const r = this.create(e.id, { level: e.level + R.int(0, 2), gilded: e.gilded, x: u.x + sin(G.player.yaw) * 0.9, z: u.z + cos(G.player.yaw) * 0.9, yaw: G.player.yaw + PI }); this.queue.splice(this.queue.indexOf(r), 1); this.embody(r); r.d = 1; r.shown = true; this.engage(r, { hidden: true }); return; } }
  }

  // ---------- pips ----------
  usePip(r) { const s = this.pips.pop() ?? new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false })); const caught = !!G.state?.guide?.caught?.[r.id], danger = r.level >= this.lead() + 9; const t = pip(r.level, caught, danger, r.gilded); if (s.material.map !== t) { const had = !!s.material.map; s.material.map = t; if (!had) s.material.needsUpdate = true; } s.userData.a = t.userData.a; s.center.set(0.5, 0); s.renderOrder = 12; this.group.add(s); r.pip = s; r.pipK = 0; }
  freePip(s) { s.removeFromParent(); this.pips.push(s); }
  label(r, dt, cam, on) { const lim = r.giant ? 46 : 15; const want = on && r.shown && r.d < lim && (!r.mark || r.mark.dead) && r.state !== 'engage' && r.alt < 6; if (!want && !r.pip) return; if (want && !r.pip) this.usePip(r); r.pipK = damp(r.pipK, want ? 1 : 0, 10, dt); if (!want && r.pipK < 0.03) { this.freePip(r.pip); r.pip = null; return; }
    const s = r.pip, y = r.pos.y + r.alt + r.h * 1.04 + 0.16; s.position.set(r.pos.x, y, r.pos.z); const h = clamp(s.position.distanceTo(cam.position), 2.2, 60) * 0.031 * Math.tan(cam.fov * PI / 360) / 0.445; s.scale.set(h * s.userData.a * (0.7 + 0.3 * r.pipK), h, 1); s.material.opacity = r.pipK * smooth(lim, lim - 3, r.d); }

  // ---------- frame ----------
  update(dt, raw) {
    const t0 = performance.now(); this.frame++; this.clock += dt; const W = G.world, out = (typeof W?.space === 'string' ? W.space : 'overworld') === 'overworld' && this.enabled; this.group.visible = out; this.marks.group.visible = out; if (!out || dt <= 0) { this.cost = 0; return; }
    const P0 = G.player, P = P0?.pos; if (!P?.isVector3) return; if (this.grace > 0) this.grace -= dt; const cam = G.engine.camera, rig = G.camera, battle = G.mode === 'battle', world = G.mode === 'world'; const pl = this.pl ??= {}; const v = P0.speed ?? 0; pl.active = world && !P0.frozen && !this.engaged; pl.speed = v; pl.vx = P0.vel?.x ?? 0; pl.vz = P0.vel?.z ?? 0; pl.afloat = P0.afloat; pl.noise = (v < 0.3 ? 0.7 : v < 4 ? 0.85 : v < 8 ? 1.2 : 1.35) * (P0.inGrass ? 0.65 : 1); pl.night = this.night(); if (this.frame % 30 === 1) pl.lead = this.lead(); pl.fights = !G.cheats.noEncounters && pl.lead > 0 && this.grace <= 0; const armed = this.armed();
    if (this.queue.length) { const r = this.queue.shift(); if (!r.gone) this.embody(r); if (this.queue.length && this.fill > 0) { const q = this.queue.shift(); if (!q.gone) this.embody(q); } } if (!battle) { this.populate(dt); this.rustle(dt, P, armed); } this.marks.update(dt);
    for (let i = this.list.length - 1; i >= 0; i--) {
      const r = this.list[i]; if (!r || !r.actor) continue; const dx = r.pos.x - P.x, dz = r.pos.z - P.z; r.d = sqrt(dx * dx + dz * dz); const a = r.actor; r.acc += dt; const dc = r.pos.distanceTo(cam.position);
      const lost = r.leave || (!r.giant && (r.d > DROP || (r.d > 54 && !r.shown && !r.guest))); if (lost && r !== this.engaged) { this.retire(r); continue; }
      const seen = dc < (r.giant ? 300 : 130) && !(battle && this.at && hypot(r.pos.x - this.at.x, r.pos.z - this.at.z) < 42) && (typeof rig?.sees !== 'function' || rig.sees(_v.set(r.pos.x, r.pos.y + r.alt + r.h * 0.5, r.pos.z), r.h * 0.9 + (dc < 30 ? 2.5 : 0.8))); a.root.visible = seen; r.shown = seen;
      const step = r === this.engaged || r.d < 22 ? 1 : seen ? (r.d < 48 || r.giant ? 2 : 3) : 5; if ((this.frame + r.k) % step) { if (r.pip) this.label(r, dt, cam, world); continue; } const k = min(0.12, r.acc); r.acc = 0;
      if (battle) { if (seen) { r.v = damp(r.v, 0, 4, k); this.pose(r, k); a.update(k); } continue; }
      r.thinkT -= k; if (r.thinkT <= 0 && r !== this.engaged) { r.thinkT = r.d < 20 ? 0.14 + (r.k % 5) * 0.02 : 0.35 + (r.k % 5) * 0.05; this.think(r, P, pl); }
      this.locomote(r, k, P); if (r.gone) continue; if (r.gilded && seen && (r.sparkle -= k) < 0) this.glint(r, false);
      if (seen) { this.pose(r, k); if (r.d < 30) this.gaze(r, P); this.detail(r); a.update(k); } this.label(r, dt, cam, world);
      const reach = r.rad * 0.85 + (P0.riding ? 0.62 : 0.42); if (r.d < reach && r.alt < 1.3 && abs(P.y - r.pos.y) < 1.7 + r.h * 0.5) { if (armed && !this.engaged) this.engage(r); else if (r !== this.engaged && r.d > 0.01) { r.pos.x += dx / r.d * (reach - r.d) * 0.5; r.pos.z += dz / r.d * (reach - r.d) * 0.5; } }
    }
    this.cost = lerp(this.cost, performance.now() - t0, 0.05);
  }
}
