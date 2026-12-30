// Time of day, weather, presets and the Surge sky. One packed list of numbers describes the whole look; every source (hour, weather,
// preset, surge) edits that list, transitions blend it, and update() writes the result to lights, fog, sky, toon shader and grade.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { toonGlobals } from './toon.js';
import { Sky, skyU, atm } from './sky.js';
import { Weather } from './weather.js';
import { waterU } from './water.js';
import { clamp, lerp, smooth, damp, makeRng } from '../core/math.js';

const COLS = ['sun', 'hemiS', 'hemiG', 'zen', 'mid', 'hor', 'hzMid', 'hzSun', 'cLit', 'cShade', 'rim', 'gLo', 'gHi', 'dLit', 'dShade', 'spillC', 'fillC'];
const NUMS = ['sunI', 'hemiI', 'hzSunA', 'near', 'far', 'hzMidW', 'rimI', 'hK', 'hW', 'expo', 'sat', 'con', 'vig', 'bloom', 'stars', 'disc', 'moon', 'shadow', 'gShade', 'cirrus', 'cover', 'deck', 'tower', 'skyFog', 'spill', 'kx', 'ky', 'kz', 'soft', 'surge', 'edge', 'fill'];
const I = {}; let LEN = 0; for (const c of COLS) { I[c] = LEN; LEN += 3; } for (const n of NUMS) I[n] = LEN++;
const _c = new THREE.Color();
const setCol = (p, k, hex) => { _c.set(hex); p[I[k]] = _c.r; p[I[k] + 1] = _c.g; p[I[k] + 2] = _c.b; };
const BASE = { near: 28, far: 880, hzMidW: 0.95, hK: 0.011, hW: 0.7, expo: 1.0, sat: 0.98, con: 1.03, vig: 0.24, bloom: 1, stars: 0, disc: 1, moon: 0, shadow: 1, gShade: 0.40, cirrus: 0.55, cover: 0.82, deck: 0, tower: 0, skyFog: 0, spill: 0, soft: 1.7, surge: 0, kx: 0, ky: 1, kz: 0, rim: '#FFE9C4', rimI: 0.35, gLo: '#EFECFF', gHi: '#FDFBFF', dLit: '#DCE3E8', dShade: '#98A7BA', spillC: '#BFD4FF', edge: 0.20, fill: 0.20, fillC: '#FFEDE2' };
// The list being read or edited right now; small helpers instead of per-frame closures.
let P = null; const n = (k) => P[I[k]], mul = (k, v, q) => { P[I[k]] *= 1 + (v - 1) * q; }, pull = (k, v, q) => { P[I[k]] += (v - P[I[k]]) * q; };
const col = (c, k) => { const i = I[k]; return c.setRGB(P[i], P[i + 1], P[i + 2]); };
const pullCol = (k, v, q) => { const i = I[k]; P[i] += (v[0] - P[i]) * q; P[i + 1] += (v[1] - P[i + 1]) * q; P[i + 2] += (v[2] - P[i + 2]) * q; };
function pack(o) { const p = new Float32Array(LEN), q = { ...BASE, ...o }; for (const c of COLS) setCol(p, c, q[c]); for (const k of NUMS) p[I[k]] = q[k]; return p; }

// ── the day, painted by hand ───────────────────────────────────────────────────────────────────────────────────────
const night = { sun: '#A6C0FF', sunI: 1.35, hemiS: '#6F8CDC', hemiG: '#434D94', hemiI: 1.75, zen: '#0C1A46', mid: '#1B3672', hor: '#4568A0', hzMid: '#263F7C', hzSun: '#8FAAE6', hzSunA: 0.35, cLit: '#7590CE', cShade: '#2C437F', rim: '#B4CAFF', rimI: 0.45, edge: 0.42, fill: 0.20, fillC: '#A4B8F0', stars: 1, disc: 0, moon: 1, sat: 0.84, con: 1.04, vig: 0.32, cirrus: 0.25, cover: 0.62, gShade: 0.2, gLo: '#C4D2FF', gHi: '#DCE8FF', expo: 1.1, bloom: 1.15, far: 760 };
const DAY = [
  [0, night], [4.5, night],
  [5.15, { ...night, sunI: 0.05, hemiS: '#8C98D8', hemiG: '#5A548E', hemiI: 1.55, zen: '#243C80', mid: '#6476B4', hor: '#C39CB4', hzMid: '#7880B4', hzSun: '#FFB08C', hzSunA: 0.5, cLit: '#D9A9B4', cShade: '#4E5690', stars: 0.35, moon: 0.4, disc: 0.4 }],
  [6.1, { sun: '#FFCBA8', sunI: 2.3, hemiS: '#C0C6F4', hemiG: '#9A8AB8', hemiI: 1.55, zen: '#5583CE', mid: '#A5B9E2', hor: '#FBD5BE', hzMid: '#B6B8DC', hzSun: '#FFC392', hzSunA: 0.8, cLit: '#FFE6CF', cShade: '#9D97C8', rim: '#FFD2A4', rimI: 0.45, edge: 0.34, fill: 0.24, gLo: '#EEEAFF', gHi: '#FFF6EC', cirrus: 0.75 }],
  [8.2, { sun: '#FFECCB', sunI: 2.95, hemiS: '#C6D6FF', hemiG: '#9C96C2', hemiI: 1.5, zen: '#3C84DA', mid: '#88BDEB', hor: '#DBEDF4', hzMid: '#A8CBE9', hzSun: '#FFF0D4', hzSunA: 0.5, cLit: '#FFFAEE', cShade: '#A9BBE2' }],
  [12.5, { sun: '#FFF4DC', sunI: 3.15, hemiS: '#C8DCFF', hemiG: '#A0A2C6', hemiI: 1.55, zen: '#2E79DA', mid: '#74B4EC', hor: '#CDE9F6', hzMid: '#98C6EC', hzSun: '#FFF6E0', hzSunA: 0.35, cLit: '#FFFDF5', cShade: '#A4BCE6', rim: '#FFF2D6' }],
  [16.5, { sun: '#FFE2B0', sunI: 3.25, hemiS: '#C2CCFF', hemiG: '#9486BE', hemiI: 1.5, zen: '#3F86D8', mid: '#88BCE8', hor: '#CFE6F0', hzMid: '#8FB8EA', hzSun: '#FFE6BC', hzSunA: 0.62, cLit: '#FFF5E0', cShade: '#A0B0DC' }],
  [18.3, { sun: '#FFCC8E', sunI: 3.25, hemiS: '#BDC4F6', hemiG: '#9A84BC', hemiI: 1.6, zen: '#3F70C6', mid: '#9FB2E0', hor: '#FFD8B0', hzMid: '#AFAEDC', hzSun: '#FFB866', hzSunA: 0.85, cLit: '#FFE4B8', cShade: '#8D84C2', rim: '#FFD08C', rimI: 0.5, edge: 0.36, fill: 0.24, gLo: '#F0EAFF', gHi: '#FFF6E8', cirrus: 0.8, vig: 0.27 }],
  [19.6, { sun: '#FFAA84', sunI: 2.0, hemiS: '#A3A6EC', hemiG: '#7866A6', hemiI: 1.6, zen: '#2E4596', mid: '#8274BA', hor: '#FFAB88', hzMid: '#8880BC', hzSun: '#FF9C60', hzSunA: 0.85, cLit: '#FFBC9A', cShade: '#665CA0', rim: '#FFB07C', rimI: 0.5, edge: 0.44, fill: 0.26, fillC: '#EBC8E6', stars: 0.12, cirrus: 0.85, vig: 0.3, gLo: '#EAE6FF', gHi: '#FFF2EA' }],
  [20.45, { ...night, sunI: 0.05, hemiS: '#8894E0', hemiG: '#4C4A8C', hemiI: 1.6, zen: '#16266A', mid: '#40509A', hor: '#9682B8', hzMid: '#5C62A6', hzSun: '#E08C90', hzSunA: 0.4, cLit: '#A890C4', cShade: '#3C4482', stars: 0.6, moon: 0.4, disc: 0.2 }],
  [21.4, night], [24, night],
].map(([h, o]) => [h, pack(o)]);
const PRESET = {
  stadium: pack({ sun: '#F8F8FF', sunI: 3.0, hemiS: '#A6BCFF', hemiG: '#6E78B8', hemiI: 1.6, kx: 0.42, ky: 0.8, kz: 0.46, zen: '#0A1134', mid: '#151F50', hor: '#2F4080', hzMid: '#2A3A76', hzSun: '#86A8F0', hzSunA: 0.25, near: 60, far: 560, hW: 0, cLit: '#4A5C9C', cShade: '#161F4C', rim: '#DCE9FF', rimI: 0.6, stars: 0.3, disc: 0, moon: 0, gShade: 0, cirrus: 0.1, cover: 0.2, spill: 0.4, spillC: '#8FB2FF', vig: 0.32, bloom: 1.15, sat: 0.92, gLo: '#E6EBFF', gHi: '#FFFFFF', edge: 0.40, fill: 0.16, fillC: '#D4DEFF' }),
  den: pack({ sun: '#FFDCA4', sunI: 2.5, hemiS: '#CDBDEB', hemiG: '#C89A62', hemiI: 1.5, kx: 0.34, ky: 0.86, kz: 0.38, zen: '#17122C', mid: '#33264A', hor: '#6A4F58', hzMid: '#4B3A5C', hzSun: '#FFC878', hzSunA: 0.6, near: 12, far: 120, hW: 0, cLit: '#8A6A64', cShade: '#2A1F3C', rim: '#FFD992', rimI: 0.8, disc: 0, gShade: 0, cirrus: 0, cover: 0, spill: 0.12, spillC: '#FFC36A', vig: 0.4, bloom: 1.3, gLo: '#F0E6FF', gHi: '#FFF6E2', shadow: 0.85, edge: 0.42, fill: 0.16 }),
  interior: pack({ sun: '#FFEDD6', sunI: 2.35, hemiS: '#F6F0EA', hemiG: '#BFA6B0', hemiI: 1.8, kx: 0.42, ky: 0.8, kz: 0.5, zen: '#2C2540', mid: '#352C48', hor: '#3E3450', hzMid: '#3E3450', hzSun: '#3E3450', hzSunA: 0, near: 60, far: 600, hW: 0, cLit: '#3E3450', cShade: '#352C48', rim: '#FFE4C0', rimI: 0.32, disc: 0, gShade: 0, cirrus: 0, cover: 0, vig: 0.34, bloom: 0.9, sat: 1.0, gLo: '#F6EEFF', gHi: '#FFFAF0', shadow: 0.62, soft: 2.6, edge: 0.16, fill: 0.12 }),
};
// ── weather: numbers multiply the day, colours are daylight colours that take on the hour's tint ───────────────────
const WX = (() => {
  const d = { sun: 1, hemi: 1, grey: 0, deck: 0, cover: 1, tower: 0, cirrus: 1, farK: 1, fogA: 0, near: 0, far: 74, sat: 1, shadow: 1, shade: 1, disc: 1, skyFog: 0, soft: 0, wind: 0.8, gust: 0.35, rain: 0, snow: 0, bolts: 0, motes: 1, mute: 0, edge: 1, hour: 0.3, zen: '#93A3B8', mid: '#B4C0CC', hor: '#CDD6DC', dLit: '#DCE3E8', dShade: '#98A7BA' };
  const W = { sunny: {}, 
    overcast: { sun: 0.46, hemi: 1.26, mute: 0.20, edge: 1.35, hour: 0.12, grey: 0.80, deck: 0.98, cover: 0, cirrus: 0, farK: 0.74, sat: 0.95, shadow: 0.6, shade: 0, disc: 0, soft: 2.6, wind: 1.1, gust: 0.5, motes: 0.2, zen: '#8FA1BA', mid: '#B0BFCF', hor: '#CFD8DE', dLit: '#DDE4E9', dShade: '#A9B7CA' },
    rain: { sun: 0.32, hemi: 1.12, hour: 0.22, mute: 0.26, edge: 1.7, grey: 0.84, deck: 1, cover: 0, cirrus: 0, farK: 0.42, sat: 0.95, shadow: 0.45, shade: 0, disc: 0, soft: 3.4, wind: 1.35, gust: 0.7, rain: 1, motes: 0, zen: '#71839D', mid: '#92A3B6', hor: '#B2BFCA', dLit: '#B3C0CD', dShade: '#6A7C98' },
    fog: { sun: 0.46, hemi: 1.10, mute: 0.12, edge: 1.4, hour: 0.42, grey: 0.86, deck: 0.6, cover: 0, cirrus: 0, fogA: 1, near: 8, far: 84, sat: 0.95, shadow: 0.55, shade: 0, disc: 0, skyFog: 1, soft: 3.4, wind: 0.3, gust: 0.1, motes: 0, zen: '#C3D0DB', mid: '#CED9E0', hor: '#D6DFE3', dLit: '#E3E9EB', dShade: '#C3CFD9' },
    storm: { sun: 0.26, hemi: 0.92, mute: 0.30, edge: 2.0, grey: 0.95, deck: 1, cover: 0, tower: 1, cirrus: 0, farK: 0.46, sat: 0.96, shadow: 0.35, shade: 0, disc: 0, soft: 3.4, wind: 2.7, gust: 1.3, rain: 1.4, bolts: 1, motes: 0, zen: '#2B3552', mid: '#414D69', hor: '#64728B', dLit: '#5F6E89', dShade: '#212943' },
    snow: { sun: 0.72, hemi: 1.08, mute: 0.18, edge: 1.3, grey: 0.72, deck: 0.95, cover: 0, cirrus: 0, farK: 0.30, sat: 0.97, shadow: 0.85, shade: 0, disc: 0, soft: 2, wind: 0.9, gust: 0.7, snow: 1, motes: 0, zen: '#A9B9D0', mid: '#C4D1DF', hor: '#DCE5EC', dLit: '#E6EBF1', dShade: '#C2CEDF' } };
  const keys = Object.keys(d), out = {}; for (const n in W) { const o = { ...d, ...W[n] }, a = []; for (const k of keys) { if (typeof o[k] === 'string') { _c.set(o[k]); a.push(_c.r, _c.g, _c.b); } else a.push(o[k]); } out[n] = Float32Array.from(a); }
  const J = {}; let i = 0; for (const k of keys) { J[k] = i; i += typeof d[k] === 'string' ? 3 : 1; } out._J = J; out._n = i; return out;
})();
const J = WX._J;
export const WEATHERS = ['sunny', 'overcast', 'rain', 'fog', 'storm', 'snow'];
const RISE = 5.15, SET = 20.45, D2R = Math.PI / 180;
const ODDS = { default: { sunny: 50, overcast: 20, rain: 13, fog: 8, storm: 9 }, rimefell: { snow: 62, overcast: 14, sunny: 18, fog: 6 }, brasswick: { sunny: 46, overcast: 28, rain: 18, fog: 8 }, gullhaven: { sunny: 48, overcast: 18, rain: 14, fog: 8, storm: 12 }, thistlecombe: { sunny: 66, overcast: 20, rain: 14 } };
const SHADOW = { low: [1024, 34], medium: [2048, 44], high: [4096, 54] };

export class Environment {
  constructor(g = G) {
    this.G = g; const E = g.engine, scene = E.scene; this.scene = scene;
    this.sun = new THREE.DirectionalLight('#FFE2B0', 3); this.sun.castShadow = true; this.sun.shadow.normalBias = 0.035; this.sun.shadow.bias = -0.0002; this.hemi = new THREE.HemisphereLight('#C2CCFF', '#9486BC', 1.5); this.fog = new THREE.Fog('#CFE8F2', 30, 880);
    scene.add(this.sun, this.sun.target, this.hemi); scene.fog = this.fog; scene.background = null; this.sky = new Sky(E.renderer, scene); this.weatherFx = new Weather(scene, g);
    this.hour = 16.5; this.dayLength = 24; this.weather = 'sunny'; this.preset = 'outdoor'; this.autoWeather = false; this.wind = new THREE.Vector2(1, 0.35); this.focus = new THREE.Vector3(); this.shadowRange = 0; this.gust = 0;
    this._auto = new THREE.Vector3(); this._p = new Float32Array(LEN); this._from = new Float32Array(LEN); this._out = new Float32Array(LEN); this._pt = 1; this._ps = 0.6; this._wa = WX.sunny.slice(); this._wf = WX.sunny.slice(); this._wt = 1; this._ws = 6; this._wName = 'sunny'; this._wIn = 'outdoor'; this._wk = 1;
    this._surge = 0; this._sf = 0; this._st = 1; this._ss = 1; this._sT = 0; this._ht = null; this._t = 0; this._boltT = 6; this._surgeT = 1; this._pulse = 0; this._thunder = []; this._auT = 120; this._sn = this._we = 0; this._lieNow = true; this._mute = this._bank = 0; this._spin = 0; this._rng = makeRng((Date.now() ^ 0x5F3759DF) >>> 0); this._quiet = 0; this._hourInt = 16;
    this._dir = new THREE.Vector3(0.4, 0.6, 0.6); this._x = new THREE.Vector3(); this._y = new THREE.Vector3(); this._v = new THREE.Vector3(); this._deck = new THREE.Vector2(); this._shade = new THREE.Vector2(); this._range = 0; this._shKey = '';
    this._state = g.state; if (g.state) { if (Number.isFinite(g.state.hour)) this.hour = g.state.hour; if (WX[g.state.weather]) this.setWeather(g.state.weather, 0); }
    this._off = [g.bus.on('beforeSave', (s) => { if (s) { s.hour = this.hour; s.weather = this.weather; } }), g.bus.on('zone', () => { this._quiet = Math.min(this._quiet, 4); })];
    this.update(0, 0);
  }
  get isNight() { return this.hour >= 20.4 || this.hour < 5.2; }
  get surgeLevel() { return this._surge; }
  /** Jump, or roll the clock forward over `seconds`. */
  setHour(h, seconds = 0) { h = ((h % 24) + 24) % 24; if (seconds > 0) { const d = (h - this.hour + 24) % 24; this._ht = { from: this.hour, d, t: 0, s: seconds }; } else { this._ht = null; this.hour = h; this._tick(); } }
  _tick() { const i = Math.floor(this.hour); if (i !== this._hourInt) { this._hourInt = i; this.G.bus.emit('hour', { h: i }); } if (this.G.state && this.G.state === this._state) this.G.state.hour = this.hour; }
  setWeather(name, seconds = 6) {
    if (!WEATHERS.includes(name)) return; this._wIn = this.preset; this._wf.set(this._wa); this._wName = name; this._ws = Math.max(0.001, seconds); this._wt = seconds > 0 ? 0 : 1; if (seconds <= 0) { this._wa.set(WX[name]); this._lieNow = true; } this._boltT = 3 + seconds * 0.7;
    const was = this.weather; this.weather = name; if (this.G.state && this.G.state === this._state) this.G.state.weather = name; if (was !== name) this.G.bus.emit('weather', { name });
  }
  setPreset(name, seconds = 0.6) { if (name !== 'outdoor' && !PRESET[name]) name = 'outdoor'; if (name === this.preset) { if (seconds <= 0) this._pt = 1; return; } this._from.set(this._p); this.preset = name; this._pt = seconds > 0 ? 0 : 1; this._ps = Math.max(0.001, seconds); }
  surge(level, seconds = 1.2) { this._sf = this._surge; this._sT = clamp(level); this._st = seconds > 0 ? 0 : 1; this._ss = Math.max(0.001, seconds); if (seconds <= 0) this._surge = this._sT; this._surgeT = 0.5; }
  /** Sheet or fork lightning: 0.2 a distant flicker, 1 a crack overhead. */
  lightning(strength = 0.7) {
    const s = clamp(strength, 0.1, 1.2), cam = this.G.engine.camera; cam.getWorldDirection(this._v); const az = Math.atan2(this._v.x, -this._v.z) + (this._rng() - 0.5) * (s > 0.6 ? 0.9 : 2.4), indoors = this.preset === 'interior' || this.preset === 'den';
    this.sky.flash(az, 0.12 + this._rng() * 0.25, 1.1 * s, s > 0.45 && !indoors); this._pulse = Math.max(this._pulse, s * (indoors ? 0.25 : 1)); this._thunder.push({ t: s > 0.9 ? 0.08 : (1.15 - s) * 1.8, v: clamp(0.35 + s * 0.6) }); if (this._thunder.length > 6) this._thunder.shift();
  }
  // ── evaluation ──
  _day(out) { const h = this.hour; let i = 0; while (i < DAY.length - 2 && h >= DAY[i + 1][0]) i++; const a = DAY[i][0], A = DAY[i][1], b = DAY[i + 1][0], B = DAY[i + 1][1], t = clamp((h - a) / (b - a)); for (let k = 0; k < LEN; k++) out[k] = A[k] + (B[k] - A[k]) * t; 
    const sunUp = h >= RISE && h < SET, v = sunUp ? this._sunDir(this._v, h, 13) : this._moonDir(this._v, h, 30); out[I.kx] = v.x; out[I.ky] = v.y; out[I.kz] = v.z; }
  _sunDir(v, h, minEl) { const a = clamp((h - RISE) / (SET - RISE), -0.12, 1.12) * Math.PI, el = Math.max(Math.sin(a) * 46, minEl) * D2R, az = a - 0.24 * Math.sin(a * 2);   // never very high, and quick past due south: side light models the hills
    return v.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.max(0.25, Math.abs(Math.sin(az))) * Math.cos(el)).normalize(); }
  _moonDir(v, h, minEl) { const k = ((h - 19.7 + 24) % 24) / 10.2, a = clamp(k, 0, 1.3) * Math.PI, el = Math.max(Math.sin(a) * 50, minEl) * D2R; return v.set(Math.cos(a) * Math.cos(el), Math.sin(el), 0.72 * Math.cos(el)).normalize(); }
  _applyWeather(p, k) { // k: how much this space feels the weather
    const w = this._wa, r = DAY_REF, h = I.hor; let tr = clamp(p[h] / r[0], 0, 1.35), tg = clamp(p[h + 1] / r[1], 0, 1.3), tb = clamp(p[h + 2] / r[2], 0, 1.3); const tl = tr * 0.3 + tg * 0.6 + tb * 0.1; const ht = w[J.hour]; tr = tl + (tr - tl) * ht; tg = tl + (tg - tl) * ht; tb = tl + (tb - tl) * ht;   // a third of the hour's tint: a sunset storm is slate, not mud
    const grey = w[J.grey] * k; P = p;
    for (const c of SKY3) { const a = I[c], b = J[c]; p[a] += (w[b] * tr - p[a]) * grey; p[a + 1] += (w[b + 1] * tg - p[a + 1]) * grey; p[a + 2] += (w[b + 2] * tb - p[a + 2]) * grey; }
    for (const c of DECK2) { const a = I[c], b = J[c]; p[a] = w[b] * tr; p[a + 1] = w[b + 1] * tg; p[a + 2] = w[b + 2] * tb; }
    for (let i = 0; i < 3; i++) { const g = p[h + i], a = p[I.mid + i]; p[I.hzMid + i] += ((a + g) * 0.5 - p[I.hzMid + i]) * grey; p[I.hzSun + i] += (g * 1.12 - p[I.hzSun + i]) * grey * 0.8; }   // the light still breaks through low down on the sunward side
    { const i = I.sun, l = p[i] * 0.3 + p[i + 1] * 0.6 + p[i + 2] * 0.1, q = grey * 0.72; for (let c = 0; c < 3; c++) { p[i + c] += (l * COOL[c] - p[i + c]) * q; p[I.hemiG + c] += (p[I.hemiS + c] * 0.62 - p[I.hemiG + c]) * grey * 0.5; p[I.rim + c] += (COOL[c] * 0.95 - p[I.rim + c]) * grey * 0.6; p[I.gHi + c] += (COOL[c] * 0.96 - p[I.gHi + c]) * grey * 0.8; } }
    mul('sunI', w[J.sun], k); mul('hemiI', w[J.hemi], k); mul('sat', w[J.sat], k); mul('shadow', w[J.shadow], k); mul('gShade', w[J.shade], 1); mul('cirrus', w[J.cirrus], 1); mul('cover', w[J.cover], 1); mul('disc', w[J.disc], 1); mul('moon', w[J.disc], 1); mul('stars', w[J.disc], 1); mul('far', w[J.farK], k); mul('rimI', 0.4 + 0.6 * w[J.sun], k); mul('edge', w[J.edge], k); this._mute = w[J.mute] * k;
    p[I.near] = lerp(p[I.near], w[J.near], w[J.fogA] * k); p[I.far] = lerp(p[I.far], w[J.far], w[J.fogA] * k); p[I.hW] = lerp(p[I.hW], 0.86, w[J.fogA] * k); p[I.hK] = lerp(p[I.hK], 0.05, w[J.fogA] * k); this._bank = w[J.fogA] * k; p[I.deck] = w[J.deck]; p[I.tower] = w[J.tower]; p[I.skyFog] = w[J.skyFog] * k; p[I.soft] += w[J.soft] * k; }
  _applySurge(p, s) {
    if (s < 0.002) return; P = p; for (let i = 0; i < SURGE_C.length; i++) pullCol(SURGE_C[i][0], SURGE_C[i][1], s); for (let i = 0; i < SURGE_N.length; i++) pull(SURGE_N[i][0], SURGE_N[i][1], s * SURGE_N[i][2]); }
  update(dt, raw = dt) {
    const g = this.G, E = g.engine, cam = E.camera, p = this._p; this._t += dt;
    if (g.state && g.state !== this._state) { this._state = g.state; if (Number.isFinite(g.state.hour)) this.setHour(g.state.hour); if (WX[g.state.weather]) this.setWeather(g.state.weather, 0); } // a save was loaded
    if (this._ht) { const a = this._ht; a.t += raw; const k = clamp(a.t / a.s); this.hour = (a.from + a.d * (k * k * (3 - 2 * k))) % 24; if (k >= 1) this._ht = null; this._tick(); }
    else if (g.mode === 'world' && dt > 0) { this.hour += dt * 24 / (this.dayLength * 60); if (this.hour >= 24) { this.hour -= 24; if (g.state) g.state.day = (g.state.day ?? 1) + 1; } this._tick(); }
    if (this._wt < 1) { this._wt = Math.min(1, this._wt + raw / this._ws); const k = smooth(0, 1, this._wt), a = this._wf, b = WX[this._wName]; for (let i = 0; i < WX._n; i++) this._wa[i] = a[i] + (b[i] - a[i]) * k; }
    if (this._st < 1) { this._st = Math.min(1, this._st + raw / this._ss); this._surge = lerp(this._sf, this._sT, smooth(0, 1, this._st)); }
    if (this.preset === 'outdoor') this._day(p); else p.set(PRESET[this.preset]);
    const local = this._wIn === this.preset, feel = this.preset === 'outdoor' ? 1 : this.preset === 'stadium' ? 0.42 : 0; this._wk = damp(this._wk, this.preset === 'outdoor' || this.preset === 'stadium' || local ? 1 : 0, raw > 0 ? 6 : 1e3, raw || 1); this._applyWeather(p, feel); if (feel === 0) { p[I.deck] = p[I.tower] = 0; }
    if (this._pt < 1) { this._pt = Math.min(1, this._pt + raw / this._ps); const k = smooth(0, 1, this._pt), f = this._from; for (let i = 0; i < LEN; i++) p[i] = f[i] + (p[i] - f[i]) * k; }
    const o = this._out; o.set(p); this._applySurge(o, this._surge); this._auto_(raw); this._storm(dt, o); this._write(o, dt, raw, cam, E);
  }
  _storm(dt, o) {
    this._pulse = Math.max(0, this._pulse - dt * (this._pulse > 0.5 ? 5 : 2.4)); for (let i = this._thunder.length - 1; i >= 0; i--) { const t = this._thunder[i]; if ((t.t -= dt) <= 0) { this._thunder.splice(i, 1); this.G.audio?.sfx?.('thunder', { vol: t.v }); } }
    if (this._wa[J.bolts] > 0.6 && this._wk > 0.5 && this.preset !== 'interior' && this._surge < 0.3 && (this._boltT -= dt) <= 0) { const r = this._rng(); this._boltT = 4 + this._rng() * 9; this.lightning(r < 0.6 ? 0.25 + r * 0.35 : 0.6 + r * 0.3); }
    if (this._surge > 0.4 && (this._surgeT -= dt) <= 0) { this._surgeT = 0.7 + this._rng() * 1.9; const c = this.G.engine.camera; c.getWorldDirection(this._v); this.sky.flash(Math.atan2(this._v.x, -this._v.z) + (this._rng() - 0.5) * 2, 0.15 + this._rng() * 0.9, (0.55 + this._rng() * 0.6) * this._surge, false); }
  }
  _auto_(dt) {
    if (!this.autoWeather || this.G.mode !== 'world' || this.preset !== 'outdoor') return; const pp = this.G.player?.pos, x = pp?.x, z = pp?.z; this._quiet -= dt; this._auT -= dt;
    if (this._quiet <= 0) { this._quiet = 3; const zn = Number.isFinite(x) ? this.G.world?.zoneAt?.(x, z) : null, sub = zn?.sub?.id ?? zn?.sub, id = sub === 'rimefell' ? 'rimefell' : zn?.id; this._zone = ODDS[id] ? id : 'default'; if (this._zone === 'rimefell' ? this._zoneWas !== 'rimefell' && this.weather !== 'snow' : this.weather === 'snow') this._auT = Math.min(this._auT, 2); this._zoneWas = this._zone; }
    if (this._auT <= 0) { this._auT = 240 + this._rng() * 180; const t = ODDS[this._zone ?? 'default'], names = Object.keys(t); const pick = this._rng.weighted(names, (n) => (n === this.weather ? t[n] * 0.35 : t[n])); if (pick !== this.weather) this.setWeather(pick, 14); }
  }
  _write(o, dt, raw, cam, E) {
    P = o; const w = this._wa, U = skyU, s = this._surge, pulse = this._pulse; const T = (U.uTime.value += dt); toonGlobals.uTime.value += dt;
    // wind: a steady breeze with slow gusts
    const gv = Math.sin(T * 0.31) * 0.5 + Math.sin(T * 0.83 + 1.7) * 0.3 + Math.sin(T * 1.9 + 0.4) * 0.2; this.gust = Math.max(0, gv) * w[J.gust] + s * 0.8; const wa = 0.34 + Math.sin(T * 0.045) * 0.35, ws = (w[J.wind] + this.gust * 0.9) * (this.preset === 'interior' || this.preset === 'den' ? 0.12 : 1) + s * 0.9; this.wind.set(Math.cos(wa) * ws, Math.sin(wa) * ws); toonGlobals.uWind.value.set(this.wind.x, this.gust, this.wind.y);
    // key light
    const dir = this._dir.set(n('kx'), n('ky'), n('kz')).normalize(); col(this.sun.color, 'sun'); this.sun.intensity = n('sunI') * (1 + pulse * 0.4); col(this.hemi.color, 'hemiS'); col(this.hemi.groundColor, 'hemiG'); this.hemi.intensity = n('hemiI') + pulse * 1.5; this._shadows(dir, n('shadow'), n('soft'), cam);
    // haze
    this.fog.near = n('near'); this.fog.far = Math.max(n('far'), this.fog.near + 5); col(this.fog.color, 'hor'); const a = atm.data; a[0] = dir.x; a[1] = dir.y; a[2] = dir.z; a[3] = n('gShade') * (this._battleK = damp(this._battleK ?? 1, this.G.mode === 'battle' ? 0 : 1, 3, raw)); a[4] = o[I.hzSun]; a[5] = o[I.hzSun + 1]; a[6] = o[I.hzSun + 2]; a[7] = n('hzSunA'); a[8] = o[I.hzMid]; a[9] = o[I.hzMid + 1]; a[10] = o[I.hzMid + 2]; a[11] = n('hzMidW'); a[12] = n('hK'); a[13] = lerp(6, this.focus.y + 0.5, this._bank); a[14] = n('hW'); a[15] = 1;
    this._shade.x -= this.wind.x * dt * 0.022; this._shade.y -= this.wind.y * dt * 0.022; a[16] = this._shade.x; a[17] = this._shade.y; a[18] = this._bank;
    // sky
    col(U.uZenith.value, 'zen'); col(U.uMid.value, 'mid'); col(U.uHorizon.value, 'hor'); col(U.uHazeSun.value, 'hzSun'); U.uHazeSunAmt.value = n('hzSunA'); this._sunDir(U.uSunPos.value, this.hour, -90); this._moonDir(U.uMoonPos.value, this.hour, 14); col(U.uSunCol.value, 'sun'); U.uSunDisc.value = n('disc'); U.uMoon.value = n('moon'); U.uStars.value = n('stars'); U.uKeyDir.value.copy(dir);
    col(U.uCloudLit.value, 'cLit'); col(U.uCloudShade.value, 'cShade'); col(U.uCloudRim.value, 'rim'); U.uCover.value = n('cover'); U.uTower.value = n('tower'); U.uDeck.value = n('deck'); col(U.uDeckLit.value, 'dLit'); col(U.uDeckShade.value, 'dShade'); this._deck.x += this.wind.x * dt * 0.0042; this._deck.y += this.wind.y * dt * 0.0042; U.uDeckOff.value.copy(this._deck); U.uCirrus.value = n('cirrus'); U.uSkyFog.value = n('skyFog'); U.uSurge.value = n('surge'); this._spin += dt * (0.05 + 0.05 * s); U.uSpin.value = this._spin; U.uSpill.value = n('spill'); col(U.uSpillCol.value, 'spillC'); this.sky.update(dt, cam);
    // toon shader
    cam.updateMatrixWorld(); toonGlobals.uSunDirView.value.copy(dir).transformDirection(cam.matrixWorldInverse); col(toonGlobals.uRimColor.value, 'rim'); toonGlobals.uRimStrength.value = n('rimI'); toonGlobals.uHazeSun.value.copy(U.uHazeSun.value); toonGlobals.uHazeAmount.value = n('hzSunA'); col(toonGlobals.uEdge.value, 'rim').multiplyScalar(n('edge') * (1 + pulse)); col(toonGlobals.uFill.value, 'fillC').multiplyScalar(n('fill')); col(toonGlobals.uSkyWet.value, 'mid').lerp(this.fog.color, 0.5); this._lie(dt);
    // light level for unlit things (particles, rain, water)
    const L = this.light ??= new THREE.Color(); L.copy(this.sun.color).multiplyScalar(this.sun.intensity * 0.20).add(_c.copy(this.hemi.color).multiplyScalar(this.hemi.intensity * 0.27)); 
    waterU.uRain.value = w[J.rain] * this._wk; waterU.uSunCol.value.copy(this.sun.color).multiplyScalar(clamp(this.sun.intensity / 3)); waterU.uWindV.value.copy(this.wind); waterU.uChop.value = clamp(w[J.wind] / 2.7);
    this.weatherFx.update(dt, this, w[J.rain] * this._wk * (this.preset === 'interior' ? 0 : 1), w[J.snow] * this._wk * (this.preset === 'interior' ? 0 : 1), this.preset === 'outdoor' ? w[J.motes] * (1 - s) : 0);
    // grade
    const b = E.post?.base; if (b) { b.exposure = n('expo') + pulse * 0.10; b.saturation = n('sat'); b.contrast = n('con'); b.vignette = n('vig'); b.bloom = n('bloom'); b.surge = s; col(b.low, 'gLo'); col(b.high, 'gHi'); }
  }
  /** Snow settles over about 12 s and melts over 20; wet comes quickly and dries slowly. An instant change of weather (a loaded save) lands at once. */
  _lie(dt) {
    const out = this.preset === 'outdoor' ? 1 : 0, sn = this.weather === 'snow' ? 1 : 0, wt = this.weather === 'rain' || this.weather === 'storm' ? 1 : 0; if (this._lieNow) { this._lieNow = false; this._sn = sn; this._we = wt; }
    this._sn = clamp(this._sn + (sn ? dt / 12 : -dt / 20)); this._we = clamp(this._we + (wt ? dt / 9 : -dt / 26)); const s = smooth(0, 1, this._sn) * out, w = smooth(0, 1, this._we) * out; toonGlobals.uSnow.value = s; toonGlobals.uWet.value = w; toonGlobals.uClime.value.set(s, w, this._mute, out);
  }
  _shadows(dir, strength, soft, cam) {
    const S = this.sun, q = E_settings(this.G); if (q.shadows !== this._shKey) { this._shKey = q.shadows; const on = q.shadows !== 'off', [size, r] = SHADOW[q.shadows] ?? SHADOW.high; S.castShadow = on; this._baseRange = r; if (S.shadow.mapSize.x !== size) { S.shadow.mapSize.set(size, size); S.shadow.map?.dispose(); S.shadow.map = null; } }
    if (this.focus.equals(this._auto)) { const p = this.G.player?.pos; if (p?.isVector3) this._auto.copy(p); else { cam.getWorldDirection(this._v); this._auto.copy(cam.position).addScaledVector(this._v, 14); } this.focus.copy(this._auto); }   // nobody steers it yet
    const range = this.shadowRange || (this.G.mode === 'battle' ? Math.min(34, this._baseRange) : this._baseRange), c = S.shadow.camera; if (range !== this._range) { this._range = range; c.left = c.bottom = -range; c.right = c.top = range; c.near = 1; c.far = 340; c.updateProjectionMatrix(); }
    const t = 2 * range / S.shadow.mapSize.x, x = this._x.set(0, 1, 0).cross(dir).normalize(), y = this._y.copy(dir).cross(x), f = this.focus, a = Math.round(f.dot(x) / t) * t, b = Math.round(f.dot(y) / t) * t, d = f.dot(dir);
    S.target.position.set(x.x * a + y.x * b + dir.x * d, x.y * a + y.y * b + dir.y * d, x.z * a + y.z * b + dir.z * d); S.position.copy(S.target.position).addScaledVector(dir, 170); S.shadow.intensity = clamp(strength); S.shadow.radius = soft; S.target.updateMatrixWorld();
  }
  dispose() { this._off.forEach((f) => f()); this.sky.dispose(); this.weatherFx.dispose(); this.scene.remove(this.sun, this.sun.target, this.hemi); this.sun.dispose(); this.hemi.dispose(); this.scene.fog = null; }
}
const E_settings = (g) => g.settings ?? g.engine.settings ?? {};
const COOL = [0.96, 1.0, 1.07]; const SKY3 = ['zen', 'mid', 'hor'], DECK2 = ['dLit', 'dShade']; const DAY_REF = [..._c.set('#CFE6F0').toArray()];
const SURGE_C = Object.entries({ zen: '#240A1E', mid: '#4C1224', hor: '#74263C', hzMid: '#54203C', hzSun: '#E8743E', rim: '#FFBE66', sun: '#FFEBD2', hemiS: '#E6C2CE', hemiG: '#A06A7A', gLo: '#FFEAF0', gHi: '#FFF8EC' }).map(([k, h]) => [k, _c.set(h).toArray()]);
const SURGE_N = [['surge', 1, 1], ['tower', 1, 1], ['deck', 0, 0.9], ['cover', 0, 1], ['cirrus', 0, 1], ['stars', 0, 1], ['disc', 0, 1], ['moon', 0, 1], ['gShade', 0, 1], ['skyFog', 0, 1], ['hzSunA', 0.4, 1], ['rimI', 0.85, 1], ['sunI', 3, 0.7], ['hemiI', 1.55, 0.7], ['vig', 0.4, 1], ['bloom', 1.2, 1], ['sat', 1.02, 1], ['far', 420, 0.5], ['spill', 0, 1], ['shadow', 1, 0.6]]; // name, value, how far
