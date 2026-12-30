// Procedural animation for every rigged actor. Bones have identity rest rotation (model axes): x = left, y = up, z = forward.
// Rotation signs: rx>0 tips forward/down, ry>0 turns to its left, rz>0 rolls to its right.
import * as THREE from 'three';
import { clamp, damp, smooth } from '../core/math.js';
const { sin, cos, PI, abs, max, min } = Math; const T = PI * 2;
const bump = (t, a, b) => sin(PI * clamp((t - a) / (b - a)));            // 0→1→0 between a and b
const SIDES = [['L', 1], ['R', -1]];
const hold = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t));   // rise a-b, hold, fall c-d
export const ACTIONS = { attack: 0.72, special: 1.15, hit: 0.5, faint: 1.25, cheer: 1.3, jump: 0.6, enter: 0.7, dodge: 0.5, roar: 1.6, wave: 1.6, throw: 0.95, nod: 0.7, point: 1.2, shrug: 1.1 };
export class Animator {
  /** rig: { gait:'quad'|'biped'|'bird'|'hop'|'float'|'slither'|'crawl'|'human', stride, bounce, energy, armSwing, headLook } */
  constructor(root, rig = {}, seed = Math.random() * 100) {
    this.root = root; this.rig = { gait: 'quad', stride: 1, bounce: 1, energy: 1, ...rig }; this.b = {}; this.rest = new Map(); this.dyn = []; this.t = seed; this.phase = seed % 1;
    root.traverse((o) => { if (o.isBone) { this.b[o.name] = o; this.rest.set(o, { p: o.position.clone(), s: o.scale.clone() }); if (o.name.startsWith('dyn_')) this.dyn.push({ o, x: 0, z: 0, vx: 0, vz: 0, depth: 0 }); } });
    for (const d of this.dyn) { let p = d.o.parent; while (p?.name?.startsWith('dyn_')) { d.depth++; p = p.parent; } }
    this.height = this.rig.height ?? 1; this.speed = 0; this.move = 0; this.run = 0; this.action = null; this.at = 0; this.adur = 1; this.pose = null; this.poseW = 0;
    this.blinkT = 1 + Math.random() * 3; this.blink = 0; this.look = { x: 0, y: 0, tx: 0, ty: 0 }; this.lastPos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.first = true; this.eyesClosed = false; this.talking = 0; this.lean = 0; this.riding = false; this._wp = new THREE.Vector3(); this._q = new THREE.Quaternion();
    this.onStep = null;
  }
  /** Loop speed in m/s of ground movement; animator blends idle/walk/run. */
  setSpeed(v) { this.speed = v; }
  /** One-shot action by ACTIONS name → Promise resolving at the end. `faint` and poses hold their last frame. */
  play(name, dur) { if (name === 'faint') this.measureLift(); this._res?.(); this.action = name; this.at = 0; this.adur = dur ?? ACTIONS[name] ?? 0.8; return new Promise((r) => { this._res = r; }); }
  /** Impact moment (0..1 of duration) of an attack action: use it to time hits. */
  static impact(name) { return name === 'special' ? 0.55 : name === 'throw' ? 0.6 : 0.42; }
  setPose(p) { this.pose = p; }                       // 'sleep' | 'sit' | 'ride' | 'ready' | 'talk' | null
  reset() { this.action = null; this.eyesClosed = false; this._res?.(); this._res = null; }
  lookAt(yaw, pitch) { this.look.tx = clamp(yaw, -1.1, 1.1); this.look.ty = clamp(pitch, -0.6, 0.6); }
  r(n, x = 0, y = 0, z = 0) { const o = this.b[n]; if (o) { o.rotation.x += x; o.rotation.y += y; o.rotation.z += z; } }
  p(n, x = 0, y = 0, z = 0) { const o = this.b[n]; if (o) { o.position.x += x; o.position.y += y; o.position.z += z; } }
  s(n, x = 1, y = x, z = x) { const o = this.b[n]; if (o) { o.scale.x *= x; o.scale.y *= y; o.scale.z *= z; } }
  update(dt) {
    for (const [o, r] of this.rest) { o.position.copy(r.p); o.scale.copy(r.s); if (!o.name.startsWith('dyn_')) o.rotation.set(0, 0, 0); }
    const R = this.rig, H = this.height, E = R.energy; this.t += dt; const t = this.t;
    const refSpd = max(0.6, H * 1.7) * R.stride; const m = clamp(this.speed / (refSpd * 0.5)); const run = smooth(refSpd * 1.2, refSpd * 2.6, this.speed);
    this.move = damp(this.move, m, 10, dt); this.run = damp(this.run, run, 8, dt);
    const human = R.gait === 'human'; const cad = human ? (this.speed > 0.05 ? 1.15 + this.speed * 0.235 : 0) : (this.speed > 0.02 ? 1.1 + this.speed / (max(0.5, H) * 1.9 * R.stride) : 0);
    const pp = this.phase; this.phase = (this.phase + dt * cad) % 1; const w = this.phase * T, M = this.move, Q = this.run;
    if (this.onStep && M > 0.3 && (Math.floor(pp * 2) !== Math.floor(this.phase * 2))) this.onStep(Q);
    const br = sin(t * 2.1 * E), br2 = sin(t * 2.1 * E - 0.6); const idle = 1 - M;
    // breathing, shared
    this.s('chest', 1 + br * 0.012, 1 + br * 0.02, 1 + br * 0.018); this.p('hips', 0, br * 0.006 * H * idle, 0);
    this.r('head', br2 * 0.025 * idle, sin(t * 0.7) * 0.06 * idle, 0);
    this[R.gait]?.(w, M, Q, t, idle, H, R, dt);
    this.shared(t, M, Q, w, H, R, idle); this.poses(t, dt, H, R); if (this.action) this.act(dt, H, R);
    // look target, blink, talk
    const L = this.look; L.x = damp(L.x, L.tx, 6, dt); L.y = damp(L.y, L.ty, 6, dt); this.r('neck', L.y * 0.35, L.x * 0.35); this.r('head', L.y * 0.6, L.x * 0.6);
    this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 1; this.blinkT = 1.8 + Math.random() * 3.6; } this.blink = max(0, this.blink - dt * 8);
    const cl = this.eyesClosed || this.pose === 'sleep' ? 1 : (this.blink > 0.15 ? 1 : 0);
    for (const s of ['L', 'R']) { const e = this.b['eye' + s], l = this.b['lid' + s]; if (e && l) { e.scale.setScalar(cl ? 0.0001 : 1); l.scale.setScalar(cl ? 1 : 0.0001); } }
    if (this.talking > 0) { this.talking -= dt; const j = abs(sin(t * 17)) * 0.5 + abs(sin(t * 11)) * 0.5; this.r('jaw', j * 0.35); this.s('mouth', 1, 0.35 + j * 1.3, 1); this.r('head', sin(t * 6) * 0.03, sin(t * 3.1) * 0.05); }
    this.springs(dt);
  }
  shared(t, M, Q, w, H, R, idle) { // ears and tail life
    const e = sin(t * 1.7) * 0.05 + max(0, sin(t * 0.83 + 1)) ** 24 * 0.35;
    this.r('earL1', -Q * 0.5 + e * 0.5, 0, e); this.r('earR1', -Q * 0.5 + e * 0.4, 0, -e * 0.8); this.r('earL2', -Q * 0.35 + sin(w) * 0.1 * M, 0, e); this.r('earR2', -Q * 0.35 + sin(w) * 0.1 * M, 0, -e);
    const a = R.tailWag ?? 1; for (let i = 1; i <= 6; i++) { const k = i * 0.55; this.r('tail' + i, sin(t * 1.6 - k) * 0.05 + Q * 0.08, (sin(t * 2.3 - k) * 0.12 * idle + sin(w - k) * 0.16 * M) * a, 0); this.r('tailB' + i, sin(t * 1.5 - k + 1) * 0.05, (sin(t * 2.1 - k + 1) * 0.12 * idle + sin(w - k + 1) * 0.16 * M) * a, 0); }
    this.r('crest', sin(t * 2.2) * 0.05 + Q * -0.2); this.r('jaw', 0.02 + 0.02 * sin(t * 2.1));
    for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1; this.r('fin' + s, 0, 0, sin(t * 2 + g) * 0.12 * g); this.r('ant' + s + '1', sin(t * 2.4 + g) * 0.07, 0, sin(t * 1.9) * 0.05 * g); this.r('ant' + s + '2', sin(t * 2.4 + g - 0.7) * 0.12, 0, sin(t * 1.9 - 0.6) * 0.09 * g); }
  }
  leg(n, sw, lift, knee) { this.r(n + '1', sw); this.r(n + '2', knee); this.r(n + '3', -sw * 0.5 - knee * 0.55 + lift); }
  quad(w, M, Q, t, idle, H, R) {
    const A = (0.42 + Q * 0.38) * M; const trot = 1 - Q; const legs = [['legFL', 0, 0], ['legBR', 0.5 * trot * 0 + 0.0, 0.42], ['legFR', 0.5, 0.12], ['legBL', 0.5, 0.55]];
    for (const [n, tr, ga] of legs) { const ph = w + T * (tr * trot + ga * Q); const s = sin(ph), up = max(0, cos(ph)); const back = n.includes('B') ? 1 : -1; this.leg(n, -s * A, up * 0.15 * M, up * (0.7 + Q * 0.35) * M * back * (n.includes('B') ? 1 : -1) * 0.9); }
    this.p('hips', 0, (abs(sin(w)) * 0.05 + Q * sin(w * 1 + 0.8) * 0.05) * H * M * R.bounce, 0); this.r('hips', Q * sin(w) * 0.13 * M, 0, sin(w) * 0.035 * M * trot); this.r('chest', -Q * sin(w - 0.6) * 0.14 * M, sin(w) * 0.05 * M * trot); this.r('neck', Q * sin(w - 0.9) * 0.1 * M); this.r('head', -sin(w * 2) * 0.045 * M, 0, 0);
    this.r('hips', 0, 0, sin(t * 0.9) * 0.012 * idle);
  }
  biped(w, M, Q, t, idle, H, R) {
    const A = (0.5 + Q * 0.4) * M; for (const [s, o] of [['L', 0], ['R', PI]]) { const ph = w + o, k = max(0, cos(ph)); this.leg('leg' + s, -sin(ph) * A, k * 0.2 * M, k * (0.7 + Q * 0.6) * M); const g = s === 'L' ? 1 : -1; this.r('arm' + s + '1', sin(ph) * A * 0.8 * (R.armSwing ?? 1) + sin(t * 2.1) * 0.03, 0, g * (sin(t * 2.1) * 0.03 + 0.04 + Q * 0.1)); this.r('arm' + s + '2', -(0.15 + Q * 0.7 * M) * (R.armSwing ?? 1)); }
    this.p('hips', 0, abs(cos(w)) * 0.045 * H * M * R.bounce - 0.02 * H * M, 0); this.r('hips', 0.06 * M + Q * 0.12, sin(w) * 0.08 * M, sin(w) * 0.05 * M); this.r('chest', 0.02, -sin(w) * 0.12 * M, -sin(w) * 0.04 * M); this.r('head', -0.06 * M - Q * 0.1);
  }
  human(w, M, Q, t, idle, H, R) {
    const A = (0.46 + Q * 0.42) * M;
    for (const [s, o] of [['L', 0], ['R', PI]]) { const ph = w + o, k = max(0, cos(ph - 0.25)), g = s === 'L' ? 1 : -1; this.r('leg' + s + '1', -sin(ph) * A - Q * 0.18 * M); this.r('leg' + s + '2', (0.06 + k * (0.75 + Q * 0.95)) * M); this.r('foot' + s, (sin(ph) * 0.28 - k * 0.2) * M);
      this.r('arm' + s + '1', sin(ph) * A * (0.75 + Q * 0.35), 0, g * (0.02 + br(t, g) * 0.015 + Q * 0.12 * M)); this.r('arm' + s + '2', -(0.14 + 0.12 * M + Q * 1.25 * M)); this.r('hand' + s, 0, 0, -g * 0.05); }
    function br(tt, g) { return sin(tt * 2.1 + g * 0.3); }
    this.p('hips', 0, (abs(cos(w)) * (0.022 + Q * 0.035) - 0.02 - Q * 0.02) * H * M, 0); this.r('hips', 0.03 * M + Q * 0.1, -sin(w) * 0.09 * M, sin(w) * 0.03 * M + sin(t * 0.8) * 0.012 * idle); this.r('spine', 0.02 * M + Q * 0.06, sin(w) * 0.05 * M); this.r('chest', br(t, 0) * 0.012 * idle + Q * 0.04, sin(w) * 0.12 * M, -sin(t * 0.8) * 0.014 * idle); this.r('head', -Q * 0.14, -sin(w) * 0.06 * M);
  }
  bird(w, M, Q, t, idle, H, R) {
    const A = 0.55 * M; for (const [s, o] of [['L', 0], ['R', PI]]) { const ph = w + o, k = max(0, cos(ph)), g = s === 'L' ? 1 : -1; this.leg('leg' + s, -sin(ph) * A, k * 0.3 * M, k * 0.8 * M); if (R.flap) { this.r('wing' + s + '1', 0, 0, g * (1.15 + sin(t * 9) * 0.65)); this.r('wing' + s + '2', 0, 0, g * (0.1 + sin(t * 9 - 0.9) * 0.4)); continue; } const fl = sin(t * 1.9) * 0.03 + max(0, sin(t * 0.6)) ** 30 * 0.6 * abs(sin(t * 16)); this.r('wing' + s + '1', 0, 0, g * (fl + Q * 0.9 * abs(sin(w * 2)))); this.r('wing' + s + '2', 0, 0, g * fl * 0.8); }
    const pk = (t * 0.5) % 1; this.p('hips', 0, abs(cos(w)) * 0.05 * H * M, 0); this.r('neck', M * sin(w * 2) * 0.12); this.r('head', -M * sin(w * 2) * 0.12 + bump(pk, 0.7, 0.78) * 0.2 * idle, (pk > 0.35 && pk < 0.6 ? 0.45 : 0) * idle, 0);
  }
  hop(w, M, Q, t, idle, H, R) {
    const h = max(0, sin(w)) ** 0.8, sq = max(0, -sin(w)); this.p('hips', 0, h * (0.32 + Q * 0.25) * H * M * R.bounce, 0); this.s('hips', 1 + sq * 0.07 * M, 1 - sq * 0.12 * M + h * 0.05 * M, 1 + sq * 0.05 * M); this.r('hips', (cos(w) * -0.22) * M);
    for (const s of ['L', 'R']) for (const n of ['leg' + s, 'legB' + s]) { this.r(n + '1', (h * 0.7 - sq * 0.45) * M); this.r(n + '2', (-h * 0.5 + sq * 0.8) * M); this.r(n + '3', (h * 0.5) * M); } for (const s of ['L', 'R']) { this.r('legF' + s + '1', (-h * 0.8 + sq * 0.3) * M); this.r('legF' + s + '2', h * 0.6 * M); this.r('arm' + s + '1', -h * 0.7 * M + sin(t * 2.1) * 0.04, 0, (s === 'L' ? 1 : -1) * h * 0.4 * M); }
    this.r('head', cos(w) * 0.16 * M); this.r('earL1', -h * 0.5 * M); this.r('earR1', -h * 0.5 * M);
  }
  float(w, M, Q, t, idle, H, R) {
    this.p('hips', sin(t * 0.9) * 0.03 * H, (sin(t * 1.8) * 0.07 + 0.05) * H, 0); this.r('hips', M * 0.25 + sin(t * 1.3) * 0.04, 0, sin(t * 0.9) * 0.06);
    for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1; const f = R.buzz ? sin(t * 58) * 0.55 : sin(t * 5) * 0.35; this.r('wing' + s + '1', 0, 0, g * f); this.r('wing' + s + '2', 0, 0, g * f * 0.6); this.r('arm' + s + '1', sin(t * 1.8 + g) * 0.12 - M * 0.3, 0, g * (0.08 + sin(t * 1.8) * 0.06)); this.r('arm' + s + '2', -0.2 + sin(t * 1.8) * 0.08); this.r('leg' + s + '1', 0.15 + M * 0.35 + sin(t * 1.8 + g) * 0.1); this.r('leg' + s + '2', 0.2 + M * 0.3); }
  }
  slither(w, M, Q, t, idle, H, R) {
    for (let i = 1; i <= 10; i++) { const k = i * 0.62; const a = (0.05 * idle + 0.2 * M) * (0.5 + i * 0.1); this.r('seg' + i, sin(t * 1.4 - k) * 0.03, sin((M > 0.05 ? w : t * 1.3) - k) * a, 0); } this.p('hips', 0, sin(t * 1.4) * 0.012 * H, 0); this.r('chest', sin(t * 1.4) * 0.03, sin(w) * 0.12 * M); this.r('neck', sin(t * 1.4 - 0.4) * 0.04, 0); this.r('head', 0, -sin(w) * 0.12 * M);
    const st = max(0, sin(w)); this.s('foot', 1, 1 - st * 0.12 * M, 1 + st * 0.12 * M); for (const s of ['L', 'R']) { const g = s === 'L' ? 1 : -1; this.r('arm' + s + '1', sin(w + (g > 0 ? 0 : PI)) * 0.35 * M, 0, sin(t * 1.4) * 0.05 * g); this.r('stalk' + s, sin(t * 1.9 + g) * 0.08, 0, sin(t * 1.3 + g) * 0.1); }
  }
  crawl(w, M, Q, t, idle, H, R) {
    for (const s of ['L', 'R']) for (let i = 1; i <= 4; i++) { const g = s === 'L' ? 1 : -1; const ph = w * 1 + i * PI + (g > 0 ? 0 : PI); this.r('foot' + s + i, 0, sin(ph) * 0.4 * M * g, -g * max(0, cos(ph)) * 0.45 * M); } this.p('hips', 0, abs(sin(w * 2)) * 0.02 * H * M, 0); this.r('hips', 0, 0, sin(w) * 0.05 * M);
    this.r('clawL1', sin(t * 1.5) * 0.08, sin(t * 0.9) * 0.1); this.r('clawR1', sin(t * 1.5 + 1) * 0.08, -sin(t * 0.9) * 0.1); this.r('clawL2', abs(sin(t * 1.1)) ** 8 * 0.4); this.r('clawR2', abs(sin(t * 1.1 + 1)) ** 8 * 0.4);
  }
  poses(t, dt, H, R) {
    const human = R.gait === 'human'; this.poseW = damp(this.poseW, this.pose ? 1 : 0, 8, dt); if (this.pose) this._pose = this.pose; const k = this.poseW; if (k < 0.01) return;
    switch (this._pose) {
      case 'sleep': this.p('hips', 0, -0.12 * H * k, 0); this.r('head', 0.4 * k, 0, 0.12 * k); this.s('chest', 1 + sin(t * 1.3) * 0.03 * k); break;
      case 'sit': this.p('hips', 0, -0.2 * H * k, 0); for (const s of 'LR') { this.r('leg' + s + '1', -1.45 * k); this.r('leg' + s + '2', 1.4 * k); } break;
      case 'ride': { const c = this.phase * T * 1.0; this.p('hips', 0, 0, -0.02 * H); this.r('hips', 0.42 * k); this.r('chest', 0.16 * k); this.r('head', -0.5 * k); for (const [s, o] of [['L', 0], ['R', PI]]) { this.b['leg' + s + '1']?.rotation.set((-0.95 + sin(c + o) * 0.42) * k, 0, 0); this.b['leg' + s + '2']?.rotation.set((1.15 - cos(c + o) * 0.42) * k, 0, 0); this.b['foot' + s]?.rotation.set(-0.15 * k, 0, 0); this.b['arm' + s + '1']?.rotation.set(-1.12 * k, 0, 0); this.b['arm' + s + '2']?.rotation.set(-0.32 * k, 0, 0); } break; }
      case 'ready': if (human) { this.r('legL1', 0, 0, 0.12 * k); this.r('legR1', 0, 0, -0.12 * k); this.r('armL2', -0.7 * k); this.r('armR2', -0.9 * k); this.r('armR1', -0.15 * k, 0, -0.1 * k); this.p('hips', 0, -0.012 * H * k, 0); } else this.r('chest', 0.05 * k); break;
      case 'talk': this.r('armR1', (-0.35 + sin(t * 2.6) * 0.12) * k, 0, -0.1 * k); this.r('armR2', (-0.9 + sin(t * 3.1) * 0.25) * k); this.r('head', sin(t * 2) * 0.04 * k, 0, sin(t * 1.4) * 0.05 * k); break;
      case 'crossed': for (const s of 'LR') { const g = s === 'L' ? 1 : -1; this.r('arm' + s + '1', -0.55 * k, -0.35 * g * k, 0); this.r('arm' + s + '2', -1.35 * k, -0.95 * g * k, 0); } break;
    }
  }
  /** Going down. Legged animals roll onto their side; low, long or many-legged ones sag where they are. `lift` puts the fallen body exactly on the ground. */
  collapse(t, H, R, lift) {
    const low = R.gait === 'slither' || R.gait === 'crawl', human = R.gait === 'human', two = R.gait === 'biped' || human; const a = smooth(0, 0.3, t), f = smooth(0.25, 0.8, t), roll = R.faintRoll ?? (R.gait === 'float' ? 0.4 : low ? 0.32 : 1.32);
    this.r('hips', -0.12 * a * (1 - f) + (two ? 0.15 * f : 0), 0, roll * f); this.p('hips', -0.12 * f * H, lift * f + bump(t, 0.72, 0.9) * 0.02 * H, 0); this.r('head', (low ? 0.55 : 0.3) * f, 0, 0.2 * f); if (low) { this.r('chest', 0.3 * f); this.r('neck', 0.3 * f); }
    for (const [s, g] of SIDES) { const under = g < 0 && two; this.r('arm' + s + '1', (under ? -0.9 : 0.3) * f, 0, (under ? -0.1 : 0.4 * g) * f); this.r('leg' + s + '1', -0.3 * f); this.r('legF' + s + '1', -0.3 * f); this.r('wing' + s + '1', 0, 0, g * 0.6 * f); this.r('claw' + s + '1', 0.5 * f, -0.3 * g * f); this.r('stalk' + s, 0.5 * f, 0, -0.5 * g * f); if (R.gait === 'crawl') for (let i = 1; i <= 4; i++) this.r('foot' + s + i, 0, 0, g * 0.35 * f); }
  }
  /** Height that rests this particular body on the ground once it has fallen: read once from the skin itself, ignoring the odd trailing tip. */
  measureLift() {
    if (this.lift != null) return; const H = this.height, v = new THREE.Vector3(), ys = []; for (const [o, r] of this.rest) { o.position.copy(r.p); o.scale.copy(r.s); o.rotation.set(0, 0, 0); } this.collapse(1, H, this.rig, 0); this.root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(this.root.matrixWorld).invert();
    this.root.traverse((m) => { if (!m.isSkinnedMesh || m.userData.outline || m.name === 'outline') return; m.skeleton.update(); const n = m.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 260)); for (let i = 0; i < n; i += st) { m.getVertexPosition(i, v); ys.push(v.applyMatrix4(m.matrixWorld).applyMatrix4(inv).y); } });
    if (!ys.length) { this.lift = -0.2 * H; return; } ys.sort((x, y) => x - y); this.lift = clamp(-ys[Math.floor(ys.length * 0.02)], -0.6 * H, 0.6 * H);
  }
  act(dt, H, R) {
    this.at += dt; const t = clamp(this.at / this.adur), n = this.action, human = R.gait === 'human'; const both = (f) => { f('L', 1); f('R', -1); };
    switch (n) {
      case 'attack': { const c = hold(t, 0, 0.26, 0.28, 0.4), l = hold(t, 0.32, 0.42, 0.52, 0.9); this.p('hips', 0, (-0.06 * c + 0.1 * bump(t, 0.28, 0.6)) * H, (-0.22 * c + 0.62 * l) * H); { const pitch = -0.22 * c + 0.3 * l, long = R.gait === 'slither'; this.r('hips', pitch * (long ? 0.3 : 1)); if (long) { this.r('chest', pitch * 0.5); this.r('neck', pitch * 0.35); } } this.s('hips', 1 + 0.06 * c - 0.05 * l, 1 - 0.08 * c + 0.02 * l, 1 + 0.12 * l); this.r('head', -0.25 * c + 0.12 * l); this.r('jaw', 0.55 * l + 0.1 * c); both((s, g) => { this.r('arm' + s + '1', 0.5 * c - 1.7 * l, 0, g * 0.2 * c); this.r('legF' + s + '1', 0.35 * c - 0.9 * l); this.r('legB' + s + '1', -0.3 * c + 0.7 * l); this.r('wing' + s + '1', 0, 0, g * (0.9 * c - 0.3 * l)); this.r('claw' + s + '1', -0.6 * c + 0.7 * l, g * 0.2 * c); }); this.r('tail1', -0.35 * c + 0.4 * l, 0.5 * l); this.r('earL1', -0.6 * l); this.r('earR1', -0.6 * l); break; }
      case 'special': { const c = hold(t, 0, 0.4, 0.46, 0.54), l = hold(t, 0.5, 0.56, 0.74, 1); const sh = sin(this.at * 60) * 0.012 * c * H; this.p('hips', sh, (-0.05 * c + 0.03 * l) * H, (-0.08 * c + 0.08 * l) * H); this.r('hips', -0.12 * c + 0.1 * l); this.r('chest', -0.22 * c + 0.14 * l); this.r('head', -0.32 * c + 0.18 * l); this.r('jaw', 0.75 * l); this.s('chest', 1 + 0.09 * c); both((s, g) => { this.r('arm' + s + '1', -0.5 * c - 1.35 * l, 0, g * (0.55 * c + 0.1 * l)); this.r('wing' + s + '1', 0, 0, g * (1 * c + 0.6 * l)); this.r('claw' + s + '1', -0.8 * l); }); this.r('tail1', -0.5 * c); this.r('crest', -0.4 * c); break; }
      case 'hit': { const k = bump(t, 0, 0.9) * (1 - t * 0.3); this.p('hips', sin(this.at * 48) * 0.035 * H * (1 - t), 0, -0.2 * k * H); this.r('hips', -0.28 * k, 0, 0.08 * k); this.r('head', 0.35 * k, 0.1 * k); this.blink = 1; both((s, g) => { this.r('arm' + s + '1', -0.4 * k, 0, g * 0.5 * k); this.r('wing' + s + '1', 0, 0, g * 0.5 * k); }); break; }
      case 'faint': this.collapse(t, H, R, this.lift ?? 0); this.eyesClosed = t > 0.25; break;
      case 'cheer': { const h = abs(sin(t * PI * 3)) * (1 - smooth(0.85, 1, t)), k = hold(t, 0, 0.12, 0.85, 1); this.p('hips', 0, h * 0.16 * H, 0); this.r('head', -0.2 * k, 0, sin(t * PI * 6) * 0.1); both((s, g) => { this.r('arm' + s + '1', -2.6 * k, 0, g * 0.35 * k); this.r('arm' + s + '2', -0.3 * k); this.r('wing' + s + '1', 0, 0, g * (0.6 + h * 0.6) * k); this.r('legF' + s + '1', -0.5 * h); }); this.r('tail1', -0.2 * k, sin(t * 40) * 0.35 * k); break; }
      case 'roar': { const c = hold(t, 0, 0.22, 0.26, 0.34), l = hold(t, 0.3, 0.38, 0.8, 1); this.r('chest', -0.3 * c - 0.12 * l + sin(this.at * 40) * 0.01 * l); this.r('neck', -0.2 * c - 0.15 * l); this.r('head', -0.3 * c - 0.3 * l + sin(this.at * 34) * 0.03 * l, 0, sin(this.at * 9) * 0.06 * l); this.r('jaw', 0.9 * l); this.s('chest', 1 + 0.07 * c + 0.03 * l); both((s, g) => { this.r('arm' + s + '1', -0.4 * l, 0, g * 0.8 * l); this.r('wing' + s + '1', 0, 0, g * 1.1 * l); }); break; }
      case 'jump': { const h = bump(t, 0.12, 0.9); this.p('hips', 0, (-0.06 * bump(t, 0, 0.2)) * H, 0); if (human) both((s, g) => { this.r('leg' + s + '1', (g > 0 ? -0.9 : -0.25) * h); this.r('leg' + s + '2', (g > 0 ? 1.2 : 0.7) * h); this.r('arm' + s + '1', -0.9 * h, 0, g * 0.7 * h); }); break; }
      case 'enter': { const k = 1 - smooth(0, 0.55, t); this.p('hips', 0, bump(t, 0, 0.6) * 0.25 * H, 0); this.s('hips', 1 - 0.12 * bump(t, 0.5, 0.8), 1 - 0.18 * bump(t, 0.5, 0.75), 1); this.r('hips', 0.3 * k); break; }
      case 'dodge': { const k = bump(t, 0, 1); this.p('hips', 0.55 * k * H, 0.12 * bump(t, 0, 0.7) * H, -0.1 * k * H); this.r('hips', 0, 0, -0.28 * k); break; }
      case 'throw': { const c = hold(t, 0, 0.4, 0.46, 0.58), l = hold(t, 0.48, 0.6, 0.74, 1); this.r('hips', 0, -0.35 * c + 0.4 * l); this.r('chest', -0.12 * c + 0.22 * l, -0.4 * c + 0.45 * l); this.r('head', 0, 0.5 * c - 0.4 * l); this.r('armR1', 0.7 * c - 2.1 * l - hold(t, 0.3, 0.48, 0.5, 0.62) * 1.9, 0, -0.5 * c); this.r('armR2', -1.5 * c); this.r('armL1', -0.9 * c + 0.4 * l, 0, 0.3); this.r('legL1', -0.5 * bump(t, 0.25, 0.7)); this.r('legR1', 0.28 * l); break; }
      case 'wave': { const k = hold(t, 0, 0.15, 0.85, 1); this.r('armR1', -2.55 * k, 0, -0.35 * k); this.r('armR2', -0.35 * k, 0, sin(this.at * 11) * 0.45 * k); this.r('head', 0, 0, 0.09 * k); break; }
      case 'nod': this.r('head', bump(t, 0, 0.45) * 0.28 + bump(t, 0.5, 0.95) * 0.2); break;
      case 'point': { const k = hold(t, 0, 0.22, 0.8, 1); this.r('armR1', -1.5 * k, 0.1 * k); this.r('armR2', 0.1 * k); this.r('chest', 0.05 * k, 0.22 * k); break; }
      case 'shrug': { const k = hold(t, 0, 0.25, 0.7, 1); both((s, g) => { this.r('arm' + s + '1', -0.3 * k, 0, g * 0.35 * k); this.r('arm' + s + '2', -1.3 * k, 0, g * 0.5 * k); }); this.r('head', 0, 0, 0.12 * k); break; }
    }
    if (t >= 1) { const r = this._res; this._res = null; if (n !== 'faint') this.action = null; else this.at = this.adur; r?.(); }
  }
  springs(dt) { // secondary motion for dyn_* chains: hair, scarves, ribbons, capes
    if (!this.dyn.length) return; const wp = this.root.getWorldPosition(this._wp); if (this.first) { this.lastPos.copy(wp); this.first = false; }
    if (dt > 0) { const v = this.vel; const inv = 1 / dt; const vx = clamp((wp.x - this.lastPos.x) * inv, -20, 20), vy = clamp((wp.y - this.lastPos.y) * inv, -20, 20), vz = clamp((wp.z - this.lastPos.z) * inv, -20, 20); v.set(damp(v.x, vx, 12, dt), damp(v.y, vy, 12, dt), damp(v.z, vz, 12, dt)); this.lastPos.copy(wp); }
    const q = this.root.getWorldQuaternion(this._q).invert(); const lv = this._lv ??= new THREE.Vector3(); lv.copy(this.vel).applyQuaternion(q);
    for (const d of this.dyn) { const wob = sin(this.t * 2.2 + d.depth * 0.8 + d.o.id) * 0.05; const tx = clamp(lv.z * 0.075 - lv.y * 0.03 + abs(sin(this.phase * T)) * 0.1 * this.move, -0.9, 1.0) * (1 / (1 + d.depth * 0.35)) + wob; const tz = clamp(-lv.x * 0.06, -0.6, 0.6) + wob * 0.5;
      const st = 70 - d.depth * 12, da = 9; const s = min(dt, 0.033); d.vx += ((tx - d.x) * st - d.vx * da) * s; d.vz += ((tz - d.z) * st - d.vz * da) * s; d.x = clamp(d.x + d.vx * s, -1.2, 1.4); d.z = clamp(d.z + d.vz * s, -0.9, 0.9); d.o.rotation.set(d.x, 0, d.z); }
  }
}
