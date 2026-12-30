// Match director's camera. Shots are described by where bodies should sit on screen; a small solver finds the lens and position,
// so the same shot reads well for a 0.35 m wagtail or a 14 m giant. Always stays on our side of the line, so "me" is left and "foe" right.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, lerp, ease, wrapAngle, smooth } from '../core/math.js';
const V = () => new THREE.Vector3(); const D2R = Math.PI / 180;
const _t = V(), _p = V(), _q = V(), _q2 = V(), _l = V(), _d = V(), _r = V(), _up = new THREE.Vector3(0, 1, 0), _box = {}, _sub = {};
// What the broadcast covers, in its own 1280 x 720 units: from the left, right or centre; from the top, or from the bottom when negative.
const PANEL = { foe: ['l', 14, 426, 16, 146], strip: ['c', -176, 176, 14, 60], allies: ['r', -278, -8, 16, 190], me: ['l', 14, 432, -218, -122], say: ['l', 0, 812, -110, -22], ask: ['l', 0, 530, -110, -22], pick: ['r', -728, -10, -154, -40], hint: ['r', -486, -10, -206, -150] };
export const LIFT = 0.13; const COVER = { pick: ['foe', 'strip', 'me', 'ask', 'pick', 'hint'], play: ['foe', 'strip', 'me', 'say'], none: [] };
const calm = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;   // players who ask for less motion get softer shakes and no spin
const N = 6;                                                          // x y z yaw pitch fov

/** Nelder-Mead over the six camera numbers; cheap (about 0.3 ms) and only run when a shot is built. */
function minimise(cost, x0, step, iters = 260) {
  const pts = [x0.slice()]; for (let i = 0; i < N; i++) { const p = x0.slice(); p[i] += step[i]; pts.push(p); }
  const val = pts.map(cost); const c = new Array(N), t = new Array(N), u = new Array(N);
  for (let it = 0; it < iters; it++) {
    let lo = 0, hi = 0, nh = -1; for (let i = 1; i <= N; i++) { if (val[i] < val[lo]) lo = i; if (val[i] > val[hi]) hi = i; } for (let i = 0; i <= N; i++) if (i !== hi && (nh < 0 || val[i] > val[nh])) nh = i;
    if (val[hi] - val[lo] < 2e-6) break;
    for (let k = 0; k < N; k++) { let s = 0; for (let i = 0; i <= N; i++) if (i !== hi) s += pts[i][k]; c[k] = s / N; t[k] = c[k] + (c[k] - pts[hi][k]); }
    const vt = cost(t);
    if (vt < val[lo]) { for (let k = 0; k < N; k++) u[k] = c[k] + 2 * (c[k] - pts[hi][k]); const vu = cost(u); const src = vu < vt ? u : t; for (let k = 0; k < N; k++) pts[hi][k] = src[k]; val[hi] = Math.min(vu, vt); }
    else if (vt < val[nh]) { for (let k = 0; k < N; k++) pts[hi][k] = t[k]; val[hi] = vt; }
    else { for (let k = 0; k < N; k++) u[k] = c[k] + 0.5 * (pts[hi][k] - c[k]); const vu = cost(u);
      if (vu < val[hi]) { for (let k = 0; k < N; k++) pts[hi][k] = u[k]; val[hi] = vu; }
      else for (let i = 0; i <= N; i++) if (i !== lo) { for (let k = 0; k < N; k++) pts[i][k] = pts[lo][k] + 0.5 * (pts[i][k] - pts[lo][k]); val[i] = cost(pts[i]); } }
  }
  let lo = 0; for (let i = 1; i <= N; i++) if (val[i] < val[lo]) lo = i; return { x: pts[lo], v: val[lo] };
}

export class BattleCam {
  constructor(stage) {
    this.stage = stage; this.pos = V(); this.look = V(); this.fov = 42; this.roll = 0; this.shot = null; this.age = 0; this.from = null; this.blend = 1; this.blendMs = 1; this.blendE = ease.inOut;
    this.shakes = []; this.time = 0; this.whipping = null; this.focus = V(); this.live = null; this.blur = 0; this.lift = this.liftT = 0;   // lift: the picture slides up (a lens shift, no tilt) while tall cards cover the lower half
    this.out = { pos: V(), look: V(), fov: 42, roll: 0 };
  }
  get cam() { return G.engine.camera; }
  get aspect() { return clamp(G.engine.camera.aspect || 16 / 9, 1, 2.6); }
  /** Start from whatever the player was looking at. */
  adopt() { const c = this.cam; this.out.pos.copy(c.position); c.getWorldDirection(_d); this.out.look.copy(c.position).addScaledVector(_d, 8); this.out.fov = c.fov; this.out.roll = 0; this.shot = { pos: this.out.pos.clone(), look: this.out.look.clone(), fov: c.fov, roll: 0 }; this.blend = 1; this.age = 0; }

  // ---------- framing ----------
  /** The panels that are up, as boxes on a screen that runs from -1 to 1 both ways. */
  panels(set = 'play') {
    const W = innerWidth, H = innerHeight, key = `${set}|${W}|${H}|${this.stage.raid}`; if (this._pk === key) return this._pv; const u = clamp(Math.min(W / 1280, H / 720), 0.7, 3), w = W / u, h = H / u, X = (v) => v / w * 2 - 1, Y = (v) => 1 - (v < 0 ? h + v : v) / h * 2;
    this._pk = key; return this._pv = [...COVER[set], ...(this.stage.raid && set !== 'none' ? ['allies'] : [])].map((k) => { const [at, x0, x1, y0, y1] = PANEL[k], o = at === 'r' ? w : at === 'c' ? w / 2 : 0; return { x0: X(o + x0), x1: X(o + x1), y0: Y(y1) - (set === 'pick' && y0 > 0 ? LIFT : 0), y1: Y(y0) }; });   // while choosing, the picture may still slide up by LIFT
  }
  /** A body as the solver sees it: its outline points, middle and face in stage coordinates (x to our right, y above the turf, z towards the foe). */
  subject(b, skip = 1) {
    const s = this.stage, S = skip > 1 ? b.shape.few : b.shape.pts, n = S.length, k = b.base * b.mul, yaw = b.yawT + b.stanceT, c = Math.cos(yaw), d = Math.sin(yaw), X = b.pos.x + b.off.x, Z = b.pos.z + b.off.z, y = s.floor(X, Z) - s.y0 + Math.max(0, b.off.y), q = new Float64Array(n); const put = (ex, ey, ez, i, out) => { s.local(_p.set(X + k * (ex * c + ez * d), s.y0, Z + k * (ez * c - ex * d)), _q); out[i] = _q.x; out[i + 1] = y + k * ey; out[i + 2] = _q.z; };
    for (let i = 0; i < n; i += 3) put(S[i], S[i + 1], S[i + 2], i, q); const f = [0, 0, 0]; put(...b.shape.face, 0, f); s.local(_p.set(X, 0, Z), _q); return { b, q, f, x: _q.x, y, z: _q.z, h: Math.max(0.3, b.h), r: Math.max(0.15, b.r), box: { x0: 0, x1: 0, y0: 0, y1: 0, z: 0, near: 0, fx: 0, fy: 0 } };
  }
  /**
   * solve([{ body, x, y | foot, hh, w }], { el, elW, az, start, minUp, hud }) → shot
   * x = where the body's middle sits across the screen (-1..1), y = its middle or foot = its feet, hh = how tall it is (2 = full height).
   * Whatever is asked for, bodies stay whole, clear of the frame edge and of the panels, and nobody stands half in the picture. `bad` says how far that failed.
   */
  solve(goals, o = {}) {
    const st = this.stage, asp = this.aspect, wide = o.fov ?? 42, pan = this.panels(o.hud); const subj = goals.map((g) => Object.assign(this.subject(g.body), { g })); const others = [...st.bodies].filter((b) => b.present && !goals.some((g) => g.body === b)).map((b) => this.subject(b, 2)); let bad = 0;
    const cost = (c) => {
      const cy = Math.cos(c[3]), sy = Math.sin(c[3]), cp = Math.cos(c[4]), sp = Math.sin(c[4]), fov = clamp(c[5], 16, 74), tan = Math.tan(fov * D2R / 2), ta = tan * asp; let e = 0, h = 0;
      const top = o.hud === 'pick' ? 0.93 - LIFT : 0.93, see = (s) => { const q = s.q, b = s.box; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, zn = 1e9; for (let i = 0; i < q.length; i += 3) { const dx = q[i] - c[0], dy = q[i + 1] - c[1], dz = q[i + 2] - c[2], hf = dx * sy + dz * cy; let z = hf * cp + dy * sp; if (z < zn) zn = z; if (z < 0.12) z = 0.12; const X = (dx * cy - dz * sy) / (z * ta), Y = (dy * cp - hf * sp) / (z * tan); if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; }
        const f = s.f, dx = f[0] - c[0], dy = f[1] - c[1], dz = f[2] - c[2], hf = dx * sy + dz * cy, z = Math.max(0.12, hf * cp + dy * sp); b.fx = (dx * cy - dz * sy) / (z * ta); b.fy = (dy * cp - hf * sp) / (z * tan); b.z = z; b.near = zn; b.x0 = x0; b.x1 = x1; b.y0 = y0; b.y1 = y1; return b; };
      for (let i = 0; i < subj.length; i++) {
        const s = subj[i], g = s.g, b = see(s), w = g.w ?? 1, mx = (b.x0 + b.x1) / 2; if (b.near < 0.3) h += 50 * (0.3 - b.near) + 20;
        if (g.x != null) e += w * 3.2 * (mx - g.x) ** 2; if (g.foot != null) e += w * 2.6 * (b.y0 - g.foot) ** 2; else if (g.y != null) e += w * 3.2 * ((b.y0 + b.y1) / 2 - g.y) ** 2; if (g.hh != null) { const q = Math.log(Math.max(0.02, b.y1 - b.y0) / g.hh); e += w * 1.5 * q * q; }
        const out = Math.max(0, b.x1 - 0.96) + Math.max(0, -0.96 - b.x0) + Math.max(0, b.y1 - top) + Math.max(0, -0.95 - b.y0); if (out) h += 2 * out + 34 * out * out;
        for (const p of pan) { const ox = Math.min(b.x1 - p.x0, p.x1 - b.x0), oy = Math.min(b.y1 - p.y0, p.y1 - b.y0); if (ox > 0 && oy > 0) { const k = Math.min(ox, oy); h += 1.2 * k + 26 * k * k; } }
        const dh = Math.hypot(s.x - c[0], s.z - c[2]), R = s.r * 1.1 + 0.3; if (dh < R && c[1] < s.y + s.h + 0.3) h += 25 * (1 - dh / R) + 4;
      }
      if (subj.length > 1 && !o.overlap) for (let i = 1; i < subj.length; i++) { const a = subj[0].box, b = subj[i].box, far = a.z > b.z ? a : b, near = far === a ? b : a; const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0); if (ox > 0 && oy > 0) h += (subj[i].g.w ?? 1) * 3.4 * Math.min(1, ox / Math.min(a.x1 - a.x0, b.x1 - b.x0) + 0.04); if (far.fx > near.x0 - 0.02 && far.fx < near.x1 + 0.02 && far.fy < near.y1 + 0.02) h += 1.2; }
      for (const s of others) {                                        // people and partners: whole or out, never in front of a fighter, face clear
        const dh = Math.hypot(s.x - c[0], s.z - c[2]); if (dh < s.r + 0.6 && c[1] < s.y + s.h + 0.2) h += 14 * (1 - dh / (s.r + 0.6)) + 2; const b = see(s); if (b.near < 0.12 || b.x1 < -1 || b.x0 > 1 || b.y1 < -1) continue; const bw = b.x1 - b.x0, bh = b.y1 - b.y0; const inx = Math.min(b.x1, 1) - Math.max(b.x0, -1), iny = Math.min(b.y1, 1) - Math.max(b.y0, -1), v = clamp(inx * iny / (bw * bh)); e += (s.b.human ? 1.5 : 0.8) * 4 * v * (1 - v); if (b.y1 > top + 0.03) e += 5 * Math.min(0.5, b.y1 - top - 0.03) * Math.min(1, inx / bw);
        for (const p of pan) if (b.fx > p.x0 - 0.02 && b.fx < p.x1 + 0.02 && b.fy > p.y0 - 0.05 && b.fy < p.y1 + 0.05) e += 3 * Math.min(0.3, b.fx - p.x0 + 0.02, p.x1 + 0.02 - b.fx, b.fy - p.y0 + 0.05, p.y1 + 0.05 - b.fy);
        for (const u of subj) { const a = u.box, ox = Math.min(b.x1, a.x1) - Math.max(b.x0, a.x0), oy = Math.min(b.y1, a.y1) - Math.max(b.y0, a.y0); if (ox > 0 && oy > 0) e += (b.z < a.z ? 3 : 0.7) * Math.min(1, ox / Math.min(bw, a.x1 - a.x0)) * Math.min(1, oy / Math.min(bh, a.y1 - a.y0)); }
      }
      st.at(c[0], c[2], _l); const up = c[1] + st.y0 - _l.y, mu = o.minUp ?? 0.28; if (up < mu) e += 20 * (mu - up) + 4 * (mu - up) ** 2; const ob = this.outside(_l.x, _l.z); if (ob) e += 1.5 * ob; bad = h;
      e += (o.elW ?? 0.9) * (c[4] - (o.el ?? -0.1)) ** 2 + 0.0011 * (fov - wide) ** 2 + (c[5] < 16 || c[5] > 74 ? 5 : 0); if (c[0] < 0 && !o.free) e += 1.4 * Math.min(4, -c[0]);
      if (o.az != null) { let a = c[3] - o.az; a = Math.atan2(Math.sin(a), Math.cos(a)); e += (o.azW ?? 0.5) * a * a; }
      return e + h;
    };
    const a = subj[0], b = subj[1] ?? subj[0], size = Math.max(a.h, 0.5), S0 = o.start; const starts = S0 ? [S0, [S0[0] * 1.5, S0[1] * 0.6, S0[2] * 1.35]] : [[a.x + size * 1.3 + 0.3, a.y + size * 0.9 + 0.3, a.z - (b.z >= a.z ? 1 : -1) * size * 2.6], [a.x + size * 2.4 + 1, a.y + size * 1.5 + 0.5, a.z - size * 1.2]];
    let best = null; const mx = (a.x + b.x) / 2, my = Math.max(a.y + a.h / 2, b.y + b.h / 2) * 0.6, mz = (a.z + b.z) / 2, sc = Math.max(0.4, st.sep * 0.18);
    for (const s of starts) { const yaw = Math.atan2(mx - s[0], mz - s[2]), pitch = Math.atan2(my - s[1], Math.hypot(mx - s[0], mz - s[2])); const r = minimise(cost, [s[0], s[1], s[2], yaw, pitch, wide], [sc, sc * 0.6, -sc, 0.25, 0.12, 5], 260); if (!best || r.v < best.v) best = r; }
    best = minimise(cost, best.x, [sc * 0.3, sc * 0.2, sc * 0.3, 0.08, 0.05, 3], 160); cost(best.x);   // a second, smaller simplex shakes it out of a narrow valley
    const c = best.x, pos = st.at(c[0], c[2], V()); pos.y = c[1] + st.y0; const cp = Math.cos(c[4]), mid = Math.max(1, Math.hypot(mx - c[0], mz - c[2]));
    _d.copy(st.rt).multiplyScalar(Math.sin(c[3]) * cp).addScaledVector(st.f, Math.cos(c[3]) * cp); _d.y = Math.sin(c[4]);
    return { pos, look: pos.clone().addScaledVector(_d, mid), fov: clamp(c[5], 16, 74), roll: 0, cost: best.v, bad, pushMax: 0.1, subjects: goals.map((g) => g.body) };
  }
  /** Where a body lies on screen for a given lens. */
  boxOf(b, pos, look, fov, out = {}) {
    _d.copy(look).sub(pos).normalize(); _r.crossVectors(_d, _up).normalize(); _q2.crossVectors(_r, _d); const tan = Math.tan(fov * D2R / 2), ta = tan * this.aspect, S = b.shape.pts, k = b.base * b.mul, yaw = b.yaw + b.stance, c = Math.cos(yaw), n = Math.sin(yaw), X = b.pos.x + b.off.x, Z = b.pos.z + b.off.z, Y = this.stage.floor(X, Z) + b.off.y; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, zn = 1e9;
    const to = (ex, ey, ez) => { _p.set(X + k * (ex * c + ez * n), Y + k * ey, Z + k * (ez * c - ex * n)).sub(pos); const z = _p.dot(_d); if (z < zn) zn = z; const w = Math.max(0.1, z); _p.set(_p.dot(_r) / (w * ta), _p.dot(_q2) / (w * tan), z); return _p; };
    for (let i = 0; i < S.length; i += 3) { to(S[i], S[i + 1], S[i + 2]); if (_p.x < x0) x0 = _p.x; if (_p.x > x1) x1 = _p.x; if (_p.y < y0) y0 = _p.y; if (_p.y > y1) y1 = _p.y; } const near = zn; to(...b.shape.face); out.fx = _p.x; out.fy = _p.y; out.z = _p.z; out.near = near; out.x0 = x0; out.x1 = x1; out.y0 = y0; out.y1 = y1; return out;
  }
  /** One body, seen from az radians off its front (0 = face on, +ve = towards our side of the line). hh = height of its true outline on screen; it slides clear of the panels by itself. */
  close(body, { az = 0.6, el = 0.12, hh = 1, x = 0, y = 0, fov = 34, k = 0.5, minUp = 0.2, hud = 'play' } = {}) {
    const st = this.stage, shot = { pos: V(), look: V(), fov, roll: 0, subjects: [body] }, c = body.at(k, V()), tan = Math.tan(fov * D2R / 2), ta = tan * this.aspect, b = _box; let dist = Math.max(body.h / (hh * tan) * 0.98, body.r * 1.5 + 0.45);
    const facing = Math.atan2(body.lookT ? body.lookT.pos.x - body.pos.x : Math.sin(body.yawT), body.lookT ? body.lookT.pos.z - body.pos.z : Math.cos(body.yawT)), a = facing + az * (body.side === 'me' ? -1 : 1), dir = V().set(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)); const put = () => { shot.pos.copy(c).addScaledVector(dir, dist); const fl = st.floor(shot.pos.x, shot.pos.z) + minUp; if (shot.pos.y < fl) shot.pos.y = fl; return this.boxOf(body, shot.pos, c, fov, b); };
    for (let i = 0; i < 4; i++) { put(); if (b.near < 0.15) { dist *= 1.35; continue; } const f = Math.max((b.y1 - b.y0) / hh, (b.x1 - b.x0) / 1.5); if (Math.abs(f - 1) < 0.03) break; dist = Math.max(body.r * 0.9 + 0.35, dist * clamp(f, 0.65, 1.7)); } put();
    const w = (b.x1 - b.x0) / 2, h = (b.y1 - b.y0) / 2, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; let X = x, Y = y; for (let i = 0; i < 4; i++) { X = clamp(X, -0.95 + w, 0.95 - w); Y = h > 0.92 ? Y : clamp(Y, -0.93 + h, 0.92 - h); for (const p of this.panels(hud)) { const l = X + w - p.x0, r = p.x1 - X + w, u = p.y1 - Y + h, d = Y + h - p.y0; if (Math.min(l, r, u, d) <= 0) continue; const m = Math.min(l, r, u * 0.9, d * 1.2); if (m === l) X -= l; else if (m === r) X += r; else if (m === d * 1.2) Y -= d; else Y += u; } }
    const D = shot.pos.distanceTo(c); _d.copy(c).sub(shot.pos).normalize(); _r.crossVectors(_d, _up).normalize(); _q.crossVectors(_r, _d); shot.look.copy(c).addScaledVector(_r, -(X - cx) * D * ta).addScaledVector(_q, -(Y - cy) * D * tan); return shot;
  }
  /** Look at a fixed point p from `dist` metres, at world azimuth az. */
  spot(p, dist, az, el = 0.15, fov = 34) { const pos = V().set(p.x + Math.sin(az) * Math.cos(el) * dist, p.y + Math.sin(el) * dist, p.z + Math.cos(az) * Math.cos(el) * dist); const f = this.stage.floor(pos.x, pos.z) + 0.15; if (pos.y < f) pos.y = f; return { pos, look: V().copy(p), fov, roll: 0, subjects: [] }; }
  /** How far p sits outside the room, metres (0 = inside). */
  outside(x, z) { const b = this.stage.arena?.bounds, c = this.stage.c; if (!b) return 0; const dx = x - c.x, dz = z - c.z; return b.r ? Math.max(0, Math.hypot(dx, dz) - b.r - 0.5) : Math.max(0, Math.abs(dx) - (b.hx ?? 99) - 3, Math.abs(dz) - (b.hz ?? 99) - 3); }
  /** Indoors, step in from the wall and widen the lens by the same amount. */
  fit(s) { if (!s?.pos || !this.outside(s.pos.x, s.pos.z)) return s; const d0 = s.pos.distanceTo(s.look); for (let i = 0; i < 40 && this.outside(s.pos.x, s.pos.z) > 0; i++) s.pos.lerp(s.look, 0.04); const fl = this.stage.floor(s.pos.x, s.pos.z) + 0.3; if (s.pos.y < fl) s.pos.y = fl; s.fov = Math.min(74, 2 * Math.atan(Math.tan(s.fov * D2R / 2) * Math.min(2.4, d0 / Math.max(0.5, s.pos.distanceTo(s.look)))) / D2R); return s; }
  /** Nothing solid between lens and subjects, the lens itself in open air, and nobody's back filling the frame. */
  blocked(shot) {
    let bad = shot.bad ?? 0; const w = G.world, subs = shot.subjects ?? []; if (w?.rayGround) for (const b of subs) for (const h of b.h > 4 ? [0.3, 0.9] : [0.72]) { b.at(h, _p); const k = w.rayGround(_p, shot.pos); if (typeof k === 'number' && k < 0.985) bad += 1 - k * 0.5; }
    if (w?.collide && this.stage.arena?.kind === 'field') { _q.copy(shot.pos); const r = w.collide(_q, 0.3, { water: true }); if (r?.hit && Math.hypot(_q.x - shot.pos.x, _q.z - shot.pos.z) > 0.02) bad += 0.6; }
    if (shot.bad == null) for (const o of this.stage.bodies) if (o.present && !subs.includes(o)) bad += 0.5 * this.inWay(o, shot);
    return bad;
  }
  /** 0 = out of everybody's way .. 1 = right across a subject, or so near the lens that only a slab of it shows. */
  inWay(o, shot, strict = false) {
    const a = this.boxOf(o, shot.pos, shot.look, shot.fov, _box); if (a.z < 0.05 || a.x1 < -1 || a.x0 > 1 || a.y1 < -1 || a.y0 > 1) return 0; const w = a.x1 - a.x0, h = a.y1 - a.y0, E = strict ? 0.965 : 1, v = clamp((Math.min(a.x1, E) - Math.max(a.x0, -E)) * (Math.min(a.y1, 1) - Math.max(a.y0, -1)) / (w * h)); let bad = a.near < 0.4 || h > 1.7 ? 1 : 0; if (o.human && ((a.y1 > 1 && a.fy > 0.8) || (strict && v < 0.86))) bad = 1;
    const m = { ...a }; for (const s of shot.subjects ?? []) { if (!s.present) continue; const b = this.boxOf(s, shot.pos, shot.look, shot.fov, _sub); if (m.z > b.z - 0.1) continue; const ox = Math.min(m.x1, b.x1) - Math.max(m.x0, b.x0), oy = Math.min(m.y1, b.y1) - Math.max(m.y0, b.y0); if (ox > 0 && oy > 0) bad = Math.max(bad, Math.min(1, ox * oy / ((b.x1 - b.x0) * (b.y1 - b.y0)) * 2.2), b.fx > m.x0 && b.fx < m.x1 && b.fy > m.y0 && b.fy < m.y1 ? 1 : 0); }
    return bad;
  }
  /** Whoever would still hide a fighter steps off camera until the next cut. Partners' and wardens' places are kept; only the picture changes. */
  clear() { const s = this.shot; if (!s || this.whipping || this.blend < 1) return; const o = this.out, now = { pos: o.pos, look: o.look, fov: o.fov, subjects: s.subjects ?? [] }; for (const b of this.stage.bodies) if (b.present && !b.cut && !now.subjects.includes(b) && !s.keep && this.inWay(b, now, s.strict) > (s.strict ? 0.2 : 0.34)) b.hide(true); }
  show() { for (const b of this.stage.bodies) b.hide(false); }
  /** Try each maker until one is unobstructed; else pull the least bad one in front of whatever is in the way. */
  first(makers) {
    let best = null, bb = 99; for (const m of makers) { const s = this.fit(m()); if (!s) continue; const b = this.blocked(s); if (b < 0.06) return s; if (b < bb) { bb = b; best = s; } }
    const w = G.world; if (best && w?.rayGround && best.subjects?.[0]) { best.subjects[0].at(0.72, _p); const k = w.rayGround(_p, best.pos); if (typeof k === 'number' && k < 0.985) best.pos.lerpVectors(_p, best.pos, Math.max(0.35, k * 0.92)); }
    return best;
  }

  // ---------- house shots ----------
  sizes() { const m = this.stage.me?.h ?? 1, f = this.stage.foe?.h ?? 1, q = m / f; return { m, f, q, hm: clamp(0.8 * q ** 0.3, 0.42, 1.05), hf: clamp(0.62 * q ** -0.3, 0.34, 1.02) }; }
  /** The standard match view: ours near left, shoulders open to the lens; theirs right of centre facing us; both whole. */
  classic(o = {}) {
    const { me, foe } = this.stage; if (!me || !foe) return this.any(); const s = this.sizes(), big = s.f > 5, mbig = s.m > 5; if (mbig && !big) return this.reverse(o);   // our giant reads best from beside the small one it towers over
    const hud = o.hud; if (big && mbig) return this.first([0.05, -0.06, 0.16].map((el) => () => this.solve([{ body: me, x: -0.40, foot: -0.38, hh: 1.0 }, { body: foe, x: 0.36, foot: -0.2, hh: 0.8, w: 1.1 }], { el, fov: 58, elW: 7, minUp: 0.4, start: [s.m * 0.9, s.m * 0.2, -this.stage.sep / 2 - s.m * 1.1], hud })));
    if (big) return this.first([0.12, 0.04, 0.2].map((el) => () => this.solve([{ body: me, x: -0.42, foot: -0.36, hh: clamp(0.24 + s.m * 0.1, 0.28, 0.5), w: 0.9 }, { body: foe, x: 0.14, foot: -0.2, hh: 1.0, w: 1.3 }], { el, fov: 60, elW: 4, minUp: 0.22, hud })));
    return this.first([-0.1, -0.2, -0.36, -0.56].map((el) => () => this.solve([{ body: me, x: -0.34, foot: -0.38, hh: s.hm }, { body: foe, x: 0.4, foot: -0.08, hh: s.hf, w: 1.1 }], { el: o.el ?? el, fov: 38, elW: 1.2, minUp: Math.min(0.5, s.m * 0.35 + 0.15), hud })));
  }
  /** Turf level, ours looming. */
  low(o = {}) { const { me, foe } = this.stage; if (!me || !foe) return this.any(); const s = this.sizes(); if (s.m > 5 || s.f > 5) return this.side(o); return this.first([0.03, -0.08, -0.26].map((el) => () => this.solve([{ body: me, x: -0.42, foot: -0.38, hh: clamp(s.hm * 1.25, 0.42, 1.1) }, { body: foe, x: 0.36, foot: -0.14, hh: s.hf * 1.02, w: 1.1 }], { el, fov: 46, elW: 1.6, minUp: Math.min(0.3, 0.12 + s.m * 0.15), hud: o.hud }))); }
  /** From the touchline, both in profile. */
  side(o = {}) { const { me, foe } = this.stage; if (!me || !foe) return this.any(); const s = this.sizes(), L = Math.max(s.m, s.f), sep = this.stage.sep, h = clamp(0.62 * Math.sqrt(1 / Math.max(0.2, L / sep)), 0.32, 1.0), pick = s.m >= s.f, g = L > 5; return this.first((g ? [0.1, 0.02, -0.1] : [-0.08, -0.2, -0.42]).map((el) => () => this.solve([{ body: me, x: -0.46, foot: -0.34, hh: pick ? h : null }, { body: foe, x: 0.44, foot: -0.28, hh: pick ? null : h }], { el, fov: g ? 50 : 34, elW: 1.2, az: -Math.PI / 2 + 0.22, azW: 1.3, start: [sep * 1.2 + L * (g ? 0.4 : 1), L * (g ? 0.15 : 0.6) + 0.4, -sep * 0.1], hud: o.hud }))); }
  /** Over the foe's shoulder at ours. */
  reverse(o = {}) {
    const { me, foe } = this.stage; if (!me || !foe) return this.any(); const s = this.sizes(); if ((s.f > 5 && s.m <= 5) || s.q < 0.28) return this.classic(o); const g = s.m > 5 && s.f <= 5, start = [s.f * 1.2 + 0.7, s.f * 0.8 + 0.3, this.stage.sep / 2 + s.f * 2.2 + 0.3], hud = o.hud;
    if (g) return this.first([0.12, 0.04, 0.2].map((el) => () => this.solve([{ body: me, x: -0.14, foot: -0.2, hh: 1.0, w: 1.3 }, { body: foe, x: 0.52, foot: -0.38, hh: clamp(0.26 + s.f * 0.1, 0.3, 0.5), w: 0.9 }], { el, fov: 60, elW: 4, minUp: 0.2, start, hud })));
    return this.first([-0.08, -0.2, -0.4].map((el) => () => this.solve([{ body: foe, x: 0.42, foot: -0.46, hh: clamp(0.8 / s.q ** 0.3, 0.42, 1.1) }, { body: me, x: -0.3, foot: -0.2, hh: clamp(0.58 * s.q ** 0.3, 0.32, 1.0), w: 1.1 }], { el, fov: 42, elW: 2, minUp: 0.18, start, hud })));
  }
  /** From behind our side: more of the ground, a touch of the crowd. */
  shoulder(o = {}) { const { me, foe } = this.stage; if (!me || !foe) return this.any(); const s = this.sizes(); if (s.m > 5 || s.f > 5) return this.classic(o); return this.first([-0.16, -0.3, -0.5].map((el) => () => this.solve([{ body: me, x: -0.32, foot: -0.34, hh: clamp(s.hm * 0.66, 0.3, 0.9) }, { body: foe, x: 0.34, foot: 0.0, hh: clamp(s.hf * 0.78, 0.24, 0.9) }], { el, fov: 38, elW: 1.4, hud: o.hud }))); }
  hero(b, o = {}) { const s = b.side === 'me' ? -1 : 1; return this.first([o.az ?? 0.62, 0.95, 0.3, 1.3].flatMap((az) => [o.el ?? 0.08, 0.35].map((el) => () => this.close(b, { x: s * 0.2, y: -0.04, hh: 1.0, fov: 34, ...o, az, el })))); }
  /** Ringside for a clash: attacker A already imagined at `to`, toe to toe with T. */
  clash(A, to, T) {
    if (A.h > 5 || T.h > 5) return null; const p = _t.copy(A.pos), y = A.off.y; A.pos.copy(to); A.off.y = 0; try { const [m, f] = A.side === 'me' ? [A, T] : [T, A], L = Math.max(m.h, f.h), hm = clamp(0.74 * (m.h / L) ** 0.6, 0.3, 0.8), hf = clamp(0.74 * (f.h / L) ** 0.6, 0.3, 0.8);
      return this.first([[-0.06, 0.55], [-0.2, 0.5], [-0.4, 0.6]].map(([el, a]) => () => this.solve([{ body: m, x: -0.24, y: -0.34 + hm / 2, hh: hm }, { body: f, x: 0.26, y: -0.32 + hf / 2, hh: hf }], { el, fov: 40, elW: 1.1, overlap: true, minUp: 0.2, az: A.side === 'me' ? -a : Math.PI + a, azW: 0.5, start: [L * 1.8 + 0.8, L * 0.7 + 0.2, this.local(T).z + (A.side === 'me' ? -1 : 1) * L * 1.2, 0] }))); } finally { A.pos.copy(p); A.off.y = y; }
  }
  local(b) { return this.stage.local(b.pos, _q); }
  /** Quick lens kick on a heavy hit. */
  punch(k = 0.12) { this.kick = Math.max(this.kick ?? 0, k); }
  /** The receiving end: target big, attacker visible behind the camera line. */
  impact(t) { const giant = t.h > 5; return this.first([[0.72, 0.1], [1.05, 0.2], [0.4, 0.35], [1.2, 0.6]].map(([az, el]) => () => this.close(t, { az, el: giant ? el * 0.4 : el, hh: giant ? 1.05 : 0.74, x: t.side === 'me' ? -0.16 : 0.16, y: -0.06, fov: giant ? 50 : 38 }))); }
  any() { const b = this.stage.foe ?? this.stage.me ?? this.stage.trainer; return b ? this.hero(b, { hh: 0.9 }) : { pos: this.out.pos.clone(), look: this.out.look.clone(), fov: 42, roll: 0 }; }
  /** Varied but readable angles while the player thinks: the match view first, then a slow rotation. */
  idleShot(i) { const { me, foe } = this.stage; if (!me || !foe) return this.any(); const set = ['classic', 'low', 'classic', 'side', 'shoulder'], o = { hud: 'pick' }; const s = this[set[i % set.length]](o) ?? this.classic(o); if (!s) return s; s.orbit = 0.005 * (i % 2 ? -1 : 1); s.push = -0.003; s.strict = true; return s; }
  /** Throwing time in a barrow: the tired boss alone in the middle, partners behind the lens. */
  target() { const f = this.stage.foe; if (!f) return this.any(); const s = this.first([[0.5, 0.06], [0.2, 0.1], [0.85, 0.06], [-0.3, 0.1], [0.4, 0.3], [1.2, 0.2]].map(([az, el]) => () => this.close(f, { az, el, hh: 0.72, x: -0.02, y: 0.12, fov: 36, hud: 'pick' }))); if (s) { s.strict = true; s.orbit = 0.006; } return s; }

  // ---------- playing shots ----------
  cut(shot) { if (!shot) return this; this.show(); this.shot = this.fit(shot); this.age = 0; this.blend = 1; this.whipping?.done(); this.whipping = null; this.live = null; return this; }
  glide(shot, ms = 700, e = 'inOut', force = false) { if (!shot) return this; const o = this.out; _d.copy(o.look).sub(o.pos).normalize(); _r.copy(shot.look).sub(shot.pos).normalize(); if (!force && (_d.dot(_r) < 0.62 || o.pos.distanceTo(shot.pos) > 1.6 * this.stage.sep + 4)) return this.cut(shot); this.show(); this.from = { pos: o.pos.clone(), look: o.look.clone(), fov: o.fov, roll: o.roll }; this.shot = this.fit(shot); this.age = 0; this.blend = 0; this.blendMs = ms; this.blendE = typeof e === 'function' ? e : ease[e]; this.whipping?.done(); this.whipping = null; this.live = null; return this; }
  /** Fast pan with a spin, from the current view into `shot`. */
  whip(shot, ms = 720, turns = 1) {
    if (calm()) { this.glide(shot, ms, 'inOut', true); return new Promise((r) => { this.arrive = r; }); }
    const o = this.out; _d.copy(o.look).sub(o.pos); const y0 = Math.atan2(_d.x, _d.z), p0 = Math.atan2(_d.y, Math.hypot(_d.x, _d.z)); const l0 = _d.length(); _d.copy(shot.look).sub(shot.pos); const y1 = Math.atan2(_d.x, _d.z), p1 = Math.atan2(_d.y, Math.hypot(_d.x, _d.z)); let dy = wrapAngle(y1 - y0); if (turns) dy += (dy >= 0 ? 1 : -1) * Math.PI * 2 * turns * (Math.abs(dy) > 2.2 ? 0 : 1);
    this.show(); this.shot = shot; this.live = null; this.blend = 1; this.age = 0; this.whipping = { t: 0, ms, y0, dy, p0, p1, l0, l1: _d.length(), pos: o.pos.clone(), fov: o.fov }; return new Promise((r) => { this.whipping.done = r; });
  }
  shake(amount = 0.3, ms = 300, freq = 26) { if (calm()) amount *= 0.25; this.shakes.push({ a: amount, ms, t: 0, f: freq, s: this.time * 7 + this.shakes.length * 13 }); if (this.shakes.length > 6) this.shakes.shift(); }
  update(dt, raw) {
    const o = this.out, s = this.shot; if (!s) return; this.time += raw; this.age += dt;
    const w = this.whipping;
    if (w) {
      w.t += dt * 1000; const t = clamp(w.t / w.ms), k = t < 0.5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4, g = Math.sin(Math.PI * t); const yaw = w.y0 + w.dy * k, pit = lerp(w.p0, w.p1, k);
      o.pos.lerpVectors(w.pos, s.pos, smooth(0.1, 0.9, k)); o.pos.y += g * 0.5; o.look.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)).multiplyScalar(lerp(w.l0, w.l1, k)).add(o.pos); o.fov = lerp(w.fov, s.fov, k) + g * 16; o.roll = g * 0.12 * Math.sign(w.dy); this.setBlur(1.3 * g ** 1.5);
      if (t >= 1) { this.whipping = null; this.setBlur(0); this.age = 0; w.done(); }
    } else {
      const a = Math.min(this.age, 14); _p.copy(s.pos); _q.copy(s.look);
      if (s.orbit) { const an = s.orbit * a, dx = _p.x - _q.x, dz = _p.z - _q.z, c = Math.cos(an), n = Math.sin(an); _p.x = _q.x + dx * c + dz * n; _p.z = _q.z - dx * n + dz * c; }
      if (s.push) _p.lerp(_q, clamp(s.push * a, -0.1, s.pushMax ?? 0.2)); if (s.rise) _p.y += s.rise * a; if (s.pan) _q.y += s.pan * a;
      let fov = s.fov + (s.zoom ?? 0) * a, roll = s.roll ?? 0;
      if (this.blend < 1) { this.blend = Math.min(1, this.blend + dt * 1000 / this.blendMs); const k = this.blendE(this.blend); _p.lerpVectors(this.from.pos, _p, k); _q.lerpVectors(this.from.look, _q, k); fov = lerp(this.from.fov, fov, k); roll = lerp(this.from.roll, roll, k); }
      o.pos.copy(_p); o.look.copy(_q); o.fov = fov; o.roll = roll; this.live?.(o, dt, this.age);
    }
    // stay in the open: inside the room, above the turf and outside every body
    for (let i = 0; i < 12 && this.outside(o.pos.x, o.pos.z) > 0.6; i++) { o.pos.x += (this.stage.c.x - o.pos.x) * 0.04; o.pos.z += (this.stage.c.z - o.pos.z) * 0.04; }
    const fl = this.stage.floor(o.pos.x, o.pos.z) + 0.14; if (o.pos.y < fl) o.pos.y = fl;
    for (const b of this.stage.bodies) { if (!b.present) continue; b.at(0, _l); const R = b.r * 0.85 + 0.2, dx = o.pos.x - _l.x, dz = o.pos.z - _l.z, d = Math.hypot(dx, dz); if (d < R && o.pos.y < _l.y + b.h + 0.15 && o.pos.y > _l.y - 0.5) { const k = R / Math.max(d, 1e-3); o.pos.x = _l.x + (d < 1e-3 ? R : dx * k); o.pos.z = _l.z + dz * k; } }
    if (this.arrive && this.blend >= 1) { this.arrive(); this.arrive = null; }
    this.clear(); const cam = this.cam; let sx = 0, sy = 0, sr = 0;
    for (let i = this.shakes.length - 1; i >= 0; i--) { const h = this.shakes[i]; h.t += raw * 1000; const k = 1 - h.t / h.ms; if (k <= 0) { this.shakes.splice(i, 1); continue; } const q = h.a * k * k, T = this.time * h.f; sx += Math.sin(T * 1.13 + h.s) * q; sy += Math.sin(T * 1.37 + h.s * 1.7) * q; sr += Math.sin(T * 0.91 + h.s) * q * 0.02; }
    cam.position.copy(o.pos); cam.up.set(0, 1, 0); cam.lookAt(o.look); if (o.roll || sr) cam.rotateZ(o.roll + sr);
    if (sx || sy) { const d = clamp(o.pos.distanceTo(o.look) * 0.05, 0.05, 0.7); cam.translateX(sx * d); cam.translateY(sy * d); const m = this.stage.floor(cam.position.x, cam.position.z) + 0.1; if (cam.position.y < m) cam.position.y = m; }
    this.kick = (this.kick ?? 0) * Math.exp(-raw * 9); cam.fov = o.fov * (1 - (this.kick > 0.002 ? this.kick : 0)); cam.updateProjectionMatrix(); this.lift = damp(this.lift, this.liftT, 9, raw); if (this.lift > 1e-3) { cam.projectionMatrix.elements[9] -= this.lift; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); } cam.updateMatrixWorld();
    const c = this.stage.c; if (c && G.env?.focus?.copy) G.env.focus.copy(this.focus.set(c.x, this.stage.y0, c.z));
  }
  setBlur(v) { this.blur = v; G.engine.post?.set?.({ blur: v }); }
}
