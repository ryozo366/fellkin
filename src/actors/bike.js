// The Fellrunner: a tinker's roadster with a football in the basket and a raft kit rolled up behind the saddle.
// Also the two-bone IK that keeps hands on grips and boots on pedals, the speed streaks and the raft's wake.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toon, glow, addOutline } from '../gfx/toon.js';
import { clamp, damp, ease, lerp } from '../core/math.js';
const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const C = { claret: '#A82444', cream: '#F4EAD0', ink: '#2C2B36', tan: '#B9753F', brass: '#D9A33A', wicker: '#C99B5B', wickerDark: '#A87A40', steel: '#C9CED6', teal: '#1F8F90', gold: '#FFB627', wood: '#B98A55', canvas: '#EFE3C4' };
export const WHEEL_R = 0.29;
const REAR = v3(0, WHEEL_R, -0.42), FRONT = v3(0, WHEEL_R, 0.54), CRANK = v3(0, 0.275, -0.02), HEAD_LOW = v3(0, 0.62, 0.375), CRANK_R = 0.115;
/** Where the rider's model sits relative to the bike's ground point. */
export const SADDLE = { y: 0.085, z: -0.17 };

// ---------- geometry helpers: everything becomes one vertex-coloured mesh per moving part ----------
function paint(g, color) { g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color(), p = v3(); const fn = typeof color === 'function' ? color : () => color;
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(g.attributes.position, i); c.set(fn(p, i)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => g.applyMatrix4(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), v3(sx, sy, sz)));
const tube = (pts, r, color, seg = 14, sides = 8) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, sides), color);
const rod = (a, b, r, color, r2 = r, sides = 8) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), sides); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize())); const m = a.clone().add(b).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return paint(g, color); };
const ball = (x, y, z, rx, ry, rz, color, w = 16, h = 12) => paint(at(new THREE.SphereGeometry(1, w, h), x, y, z, 0, 0, 0, rx, ry, rz), color);
const box = (x, y, z, w, h, d, color, rx = 0) => paint(at(new THREE.BoxGeometry(w, h, d), x, y, z, rx), color);
const disc = (x, y, z, r, h, color, n = 18) => paint(at(new THREE.CylinderGeometry(r, r, h, n), x, y, z, 0, 0, Math.PI / 2), color);
const hoop = (r, t, color, n = 30, arc = Math.PI * 2, start = 0) => paint(new THREE.TorusGeometry(r, t, 8, n, arc).rotateZ(start).rotateY(-Math.PI / 2), color); // lies in the YZ plane; angle 0 = forward, 90° = up
const arcGuard = (o, r, a0, a1, color) => tube(Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, i / 8); return v3(0, o.y + Math.sin(a) * r, o.z + Math.cos(a) * r); }), 0.024, color, 18, 6);
function part(geos, { outline = 1.7, mat = null } = {}) { const g = mergeGeometries(geos); geos.forEach((x) => x.dispose()); const m = new THREE.Mesh(g, mat ?? toon({ vertexColors: true })); m.castShadow = !mat; m.receiveShadow = !mat; const grp = new THREE.Group(); grp.add(m); if (outline) addOutline(m, { width: outline, far: 45 }); return grp; }

function wheel() {
  const g = part([hoop(0.262, 0.028, C.ink), hoop(0.231, 0.011, C.cream), disc(0, 0, 0, 0.026, 0.085, C.brass, 12)]);
  const sp = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; sp.push(rod(v3(i % 2 ? 0.028 : -0.028, Math.cos(a) * 0.02, Math.sin(a) * 0.02), v3(0, Math.cos(a) * 0.228, Math.sin(a) * 0.228), 0.0042, C.steel, 0.0042, 5)); }
  g.userData.spokes = part(sp, { outline: 0 }); g.add(g.userData.spokes);
  // At speed the spokes would strobe, so they blur into a pale disc instead.
  const blur = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.225, 28, 1).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#E7E2D6', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); blur.visible = false; g.userData.blur = blur; g.add(blur);
  return g;
}
function basketGeo() { const g = new THREE.CylinderGeometry(0.165, 0.125, 0.18, 18, 5, true).toNonIndexed(); g.setIndex([...Array(g.attributes.position.count).keys()]);
  paint(g, (p, i) => { const f = Math.floor(i / 6); return (Math.floor(f / 5) + f) % 2 ? C.wicker : C.wickerDark; }); return at(g, 0, 0.77, 0.56, 0.1, 0, 0, 1.12, 1, 0.8); }

export class Bike {
  constructor() {
    this.root = new THREE.Group(); this.root.name = 'bike'; this.tilt = new THREE.Group(); this.root.add(this.tilt); this.root.visible = false;
    this.crank = 0; this.spin = 0; this.steerA = 0; this.k = 0; this.kT = 0; this.raftK = 0; this.raftT = 0; this.bellT = 0;
    const P = v3; const seat = P(0, 0.70, -0.20);
    this.frame = part([
      tube([P(0, 0.65, 0.368), P(0, 0.44, 0.24), P(0, 0.305, 0.08), CRANK], 0.021, C.claret), tube([P(0, 0.74, 0.345), P(0, 0.545, 0.17), P(0, 0.47, -0.02), P(0, 0.49, -0.125)], 0.017, C.claret),
      rod(CRANK, P(0, 0.60, -0.165), 0.019, C.claret), rod(P(0, 0.585, -0.16), seat, 0.012, C.steel), rod(P(0, 0.615, 0.377), P(0, 0.80, 0.33), 0.027, C.cream), rod(P(0, 0.70, 0.355), P(0, 0.72, 0.35), 0.030, C.gold), ball(CRANK.x, CRANK.y, CRANK.z, 0.036, 0.036, 0.036, C.cream),
      ...[1, -1].flatMap((s) => [rod(P(0.012 * s, 0.275, -0.05), P(0.048 * s, REAR.y, REAR.z), 0.011, C.claret), rod(P(0.012 * s, 0.575, -0.155), P(0.048 * s, REAR.y, REAR.z), 0.010, C.claret), rod(P(0.05 * s, 0.30, -0.44), P(0.075 * s, 0.605, -0.52), 0.007, C.steel), rod(P(0.075 * s, 0.61, -0.28), P(0.075 * s, 0.61, -0.66), 0.008, C.steel)]),
      ...[-0.34, -0.46, -0.58].map((z) => box(0, 0.618, z, 0.18, 0.014, 0.05, C.wood)), arcGuard(REAR, 0.325, 0.55, 3.25, C.cream), box(0, 0.40, -0.735, 0.05, 0.06, 0.016, C.gold),
      // chain guard, drive side
      disc(-0.062, CRANK.y, CRANK.z, 0.082, 0.014, C.cream), paint(at(new THREE.BoxGeometry(0.012, 0.075, 0.40), -0.060, 0.29, -0.22), C.cream), disc(-0.060, REAR.y, REAR.z, 0.045, 0.012, C.cream),
      // saddle: broad leather with a nose
      ball(0, 0.728, -0.245, 0.092, 0.030, 0.090, C.tan), ball(0, 0.730, -0.145, 0.040, 0.024, 0.085, C.tan), rod(P(0.045, 0.665, -0.27), P(0.045, 0.72, -0.27), 0.012, C.steel), rod(P(-0.045, 0.665, -0.27), P(-0.045, 0.72, -0.27), 0.012, C.steel), box(0, 0.668, -0.235, 0.11, 0.012, 0.09, C.ink),
    ]); this.tilt.add(this.frame);
    this.roll = part([paint(new THREE.CylinderGeometry(0.082, 0.082, 0.36, 18, 9).rotateZ(Math.PI / 2), (p) => (Math.abs(p.x) > 0.15 ? C.teal : Math.abs(p.x) > 0.06 ? C.canvas : C.teal)), ...[0.09, -0.09].map((x) => at(hoop(0.085, 0.009, C.tan, 18), x, 0, 0))]); this.roll.position.set(0, 0.71, -0.49); this.tilt.add(this.roll);
    // Steering assembly rotates about the raked head tube.
    this.fork = new THREE.Group(); this.fork.position.copy(HEAD_LOW); this.fork.rotation.x = -0.25; this.tilt.add(this.fork); this.steer = new THREE.Group(); this.fork.add(this.steer); this.fork.updateMatrix(); const inv = this.fork.matrix.clone().invert(); const local = (g) => g.applyMatrix4(inv);
    const barGeo = tube([P(0.262, 0.955, 0.235), P(0.248, 0.965, 0.31), P(0.13, 0.935, 0.375), P(0, 0.905, 0.345), P(-0.13, 0.935, 0.375), P(-0.248, 0.965, 0.31), P(-0.262, 0.955, 0.235)], 0.0125, C.steel, 36);
    this.steer.add(part([
      ...[1, -1].flatMap((s) => [tube([P(0.035 * s, 0.605, 0.38), P(0.05 * s, 0.47, 0.425), P(0.052 * s, 0.35, 0.485), P(0.05 * s, FRONT.y, FRONT.z)], 0.0125, C.claret), rod(P(0.262 * s, 0.955, 0.275), P(0.265 * s, 0.948, 0.17), 0.020, C.tan)]),
      box(0, 0.61, 0.38, 0.10, 0.035, 0.045, C.claret), rod(P(0, 0.78, 0.335), P(0, 0.91, 0.343), 0.014, C.steel), barGeo, arcGuard(FRONT, 0.325, 0.75, 2.75, C.cream), basketGeo(), at(hoop(0.166, 0.013, C.wickerDark, 24).rotateZ(Math.PI / 2), 0, 0.862, 0.569, 0.1, 0, 0, 1.12, 1, 0.8), paint(at(new THREE.CylinderGeometry(0.125, 0.125, 0.012, 16), 0, 0.685, 0.551, 0.1, 0, 0, 1.12, 1, 0.8), C.wickerDark),
      ball(0.012, 0.86, 0.565, 0.092, 0.092, 0.092, (p) => (Math.sin(p.x * 46) * Math.sin(p.y * 44 + 0.8) * Math.cos(p.z * 45) > 0.24 ? C.claret : '#FBF6EA'), 26, 20),
      ball(0.13, 0.968, 0.368, 0.026, 0.020, 0.026, C.brass, 14, 8), paint(at(new THREE.CylinderGeometry(0.040, 0.026, 0.06, 16), 0, 0.605, 0.475, Math.PI / 2), C.brass),
    ].map(local)));
    this.lamp = new THREE.Mesh(local(at(new THREE.CircleGeometry(0.034, 18), 0, 0.605, 0.507)), glow({ color: '#FFE3A0', strength: 0.95 })); this.steer.add(this.lamp);
    this.front = wheel(); this.front.position.copy(FRONT).applyMatrix4(inv); this.front.rotation.order = 'YXZ'; const fw = new THREE.Group(); fw.position.copy(this.front.position); fw.rotation.x = 0.25; this.front.position.set(0, 0, 0); fw.add(this.front); this.steer.add(fw);
    this.rear = wheel(); const rw = new THREE.Group(); rw.position.copy(REAR); rw.add(this.rear); this.tilt.add(rw);
    this.cranks = part([rod(P(-0.075, 0, 0), P(0.075, 0, 0), 0.013, C.steel), box(0.078, CRANK_R / 2, 0, 0.012, CRANK_R + 0.02, 0.022, C.steel), box(-0.078, -CRANK_R / 2, 0, 0.012, CRANK_R + 0.02, 0.022, C.steel), at(hoop(0.058, 0.006, C.brass, 20), -0.072, 0, 0)]); this.cranks.position.copy(CRANK); this.tilt.add(this.cranks);
    this.pedalL = part([box(0.042, 0, 0, 0.075, 0.018, 0.075, C.ink)], { outline: 0 }); this.pedalR = part([box(-0.042, 0, 0, 0.075, 0.018, 0.075, C.ink)], { outline: 0 }); this.pedalL.position.set(0.078, CRANK_R, 0); this.pedalR.position.set(-0.078, -CRANK_R, 0); this.cranks.add(this.pedalL, this.pedalR);
    // Anchors the IK reaches for.
    const anchor = (p, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); p.add(o); return o; };
    const gl = P(0.256, 0.990, 0.172).applyMatrix4(inv); this.gripL = anchor(this.steer, gl.x, gl.y, gl.z); this.gripR = anchor(this.steer, -gl.x, gl.y, gl.z); this.footL = anchor(this.pedalL, 0.022, 0.082, -0.045); this.footR = anchor(this.pedalR, -0.022, 0.082, -0.045);
    // Raft kit: two canvas floats, cross planks and paddle blades on the back wheel.
    this.floats = new THREE.Group(); this.tilt.add(this.floats); this.floats.visible = false;
    const float = (s) => { const g = new THREE.CapsuleGeometry(0.155, 1.16, 10, 20, 22).rotateX(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), n = Math.max(0, z - 0.22), k = 1 - 0.32 * clamp((Math.abs(z) - 0.42) / 0.32); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k + n * n * 0.62, z); } g.computeVertexNormals(); return part([paint(g, (q) => (Math.abs(q.z) > 0.56 ? C.teal : Math.abs(q.z - 0.12) < 0.09 || Math.abs(q.z + 0.30) < 0.09 ? C.cream : C.gold)), at(hoop(0.158, 0.010, C.tan, 20).rotateY(Math.PI / 2), 0, 0, 0.30), at(hoop(0.158, 0.010, C.tan, 20).rotateY(Math.PI / 2), 0, 0, -0.38)]); };
    this.floatL = float(1); this.floatR = float(-1); this.deck = part([box(0, 0.17, 0.30, 0.86, 0.026, 0.12, C.wood), box(0, 0.17, -0.40, 0.86, 0.026, 0.12, C.wood), box(0.13, 0.186, -0.05, 0.07, 0.02, 0.84, C.wickerDark), box(-0.13, 0.186, -0.05, 0.07, 0.02, 0.84, C.wickerDark)]);
    this.floats.add(this.floatL, this.floatR, this.deck);
    this.paddle = part(Array.from({ length: 8 }, (_, i) => { const g = box(0, 0.33, 0, 0.20, 0.10, 0.014, i % 2 ? C.gold : C.cream); g.rotateX(i / 8 * Math.PI * 2); return g; }), { outline: 1.4 }); this.paddle.visible = false; this.rear.add(this.paddle);
    this.pose(0, 0);
  }
  pose(k, r) { this.root.visible = k > 0.01; const s = k <= 0 ? 0.001 : ease.outBack(Math.min(1, k)); this.root.scale.setScalar(Math.max(0.001, s));
    this.floats.visible = this.paddle.visible = r > 0.01; const f = ease.outBack(clamp(r)); this.floatL.position.set(0.10 + 0.27 * f, 0.10 + 0.0 * f, 0); this.floatR.position.set(-this.floatL.position.x, this.floatL.position.y, 0); const w = Math.max(0.02, f); this.floatL.scale.set(w, w, 0.35 + 0.65 * w); this.floatR.scale.copy(this.floatL.scale); this.deck.scale.set(w, 1, w); this.paddle.scale.set(1, w, w); const q = clamp(1 - r * 1.4); this.roll.scale.setScalar(Math.max(0.001, q)); this.roll.visible = q > 0.01; }
  /** Fold out (true) or away (false); instant skips the pop. */
  show(on, instant = false) { this.kT = on ? 1 : 0; if (instant) { this.k = this.kT; this.pose(this.k, this.raftK); } }
  raft(on, instant = false) { this.raftT = on ? 1 : 0; if (instant) { this.raftK = this.raftT; this.pose(this.k, this.raftK); } }
  ring() { this.bellT = 0.5; }
  /** speed m/s, steer = bar angle, drive 0..1 = how hard the rider pedals. */
  update(dt, { speed = 0, steer = 0, drive = 0 } = {}) {
    if (this.k !== this.kT || this.raftK !== this.raftT) { const st = (a, b, r) => (a < b ? Math.min(b, a + dt * r) : Math.max(b, a - dt * r)); this.k = st(this.k, this.kT, this.kT ? 4.2 : 7); this.raftK = st(this.raftK, this.raftT, this.raftT ? 2.6 : 4); this.pose(this.k, this.raftK); }
    if (!this.root.visible) return;
    const w = speed / WHEEL_R * lerp(1, 0.45, this.raftK); this.spin = (this.spin + w * dt) % (Math.PI * 2); this.front.rotation.x = this.spin * (this.raftK > 0.5 ? 0.15 : 1); this.rear.rotation.x = this.spin;
    this.crank = (this.crank + drive * (2.6 + Math.min(1, speed / 13) * 7.4) * dt) % (Math.PI * 2); this.cranks.rotation.x = this.crank; const lvl = -this.crank + Math.sin(this.crank) * 0.12; this.pedalL.rotation.x = lvl; this.pedalR.rotation.x = -this.crank - Math.sin(this.crank) * 0.12;
    this.bellT = Math.max(0, this.bellT - dt); this.steerA = damp(this.steerA, steer, 12, dt); this.steer.rotation.y = this.steerA + Math.sin(this.bellT * 60) * 0.03 * this.bellT;
    const blur = clamp((speed - 5) / 5) * (1 - this.raftK); for (const h of [this.front, this.rear]) { const b = h.userData.blur; b.material.opacity = 0.34 * blur; b.visible = blur > 0.02; h.userData.spokes.visible = blur < 0.75; }
  }
  dispose() { this.root.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); if (o.name !== 'outline') o.material.dispose(); } }); this.root.removeFromParent(); }
}

// ---------- two-bone IK ----------
const _t = v3(), _n = v3(), _k = v3(), _a = v3(), _b = v3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _qi = new THREE.Quaternion();
/**
 * Bend upper → lower so `end` lands on `target` (world). pole = bend direction in the space of upper.parent.
 * Rest offsets of lower/end come from their local positions, so it suits any rig with identity rest rotations. weight blends from the animated pose.
 */
export function ik2(upper, lower, end, target, pole, weight = 1) {
  if (!upper || !lower || !end || weight <= 0.001) return;
  const par = upper.parent; par.updateWorldMatrix(true, false); _t.copy(target); par.worldToLocal(_t).sub(upper.position);
  const la = lower.position.length(), lb = end.position.length(); if (la < 1e-4 || lb < 1e-4) return; let d = _t.length(); if (d < 1e-4) return;
  _t.divideScalar(d); d = clamp(d, Math.abs(la - lb) + 0.002, (la + lb) * 0.998);
  _n.copy(pole).addScaledVector(_t, -pole.dot(_t)); if (_n.lengthSq() < 1e-6) _n.set(0, 0, 1); _n.normalize();
  const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca); _k.copy(_t).multiplyScalar(ca).addScaledVector(_n, sa);       // unit direction to the joint
  _qa.setFromUnitVectors(_a.copy(lower.position).divideScalar(la), _k); _b.copy(_t).multiplyScalar(d).addScaledVector(_k, -la).normalize(); _qi.copy(_qa).invert(); _b.applyQuaternion(_qi); _qb.setFromUnitVectors(_a.copy(end.position).divideScalar(lb), _b);
  if (weight >= 0.999) { upper.quaternion.copy(_qa); lower.quaternion.copy(_qb); } else { upper.quaternion.slerp(_qa, weight); lower.quaternion.slerp(_qb, weight); }
}
/** Gives a bone a world orientation regardless of its parents. */
export function worldAim(bone, worldQuat, weight = 1) { if (!bone || weight <= 0.001) return; bone.parent.updateWorldMatrix(true, false); bone.parent.getWorldQuaternion(_pq).invert().multiply(worldQuat); if (weight >= 0.999) bone.quaternion.copy(_pq); else bone.quaternion.slerp(_pq, weight); }

// ---------- speed streaks ----------
export class Streaks {
  constructor(n = 26) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const s = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 1.25 - Math.PI * 0.125; s.set([a, 1.9 + ((i * 0.618) % 1) * 2.6, (i * 0.754877) % 1, 0.8 + ((i * 0.5698) % 1) * 1.6], i * 4); } g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
    this.u = { uTravel: { value: 0 }, uAlpha: { value: 0 }, uColor: { value: new THREE.Color('#FFF8E6') } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u,
      vertexShader: 'attribute vec4 aS; uniform float uTravel; varying vec2 vP; varying float vF; void main(){ float L = 15.0; float z = mod(aS.z * L - uTravel, L) - L * 0.62; vec3 c = vec3(cos(aS.x) * aS.y, max(0.12, sin(aS.x) * aS.y * 0.72 + 0.7), z); vec4 a = modelViewMatrix * vec4(c, 1.0); vec4 b = modelViewMatrix * vec4(c + vec3(0.0, 0.0, aS.w * 1.7), 1.0); vec4 m = mix(a, b, position.z); vec3 d = normalize(b.xyz - a.xyz); vec3 w = normalize(cross(d, m.xyz)); m.xyz += w * position.x * 0.011; vP = vec2(position.x, position.z); vF = smoothstep(-0.62 * L, -0.40 * L, z) * (1.0 - smoothstep(0.12 * L, 0.36 * L, z)) * smoothstep(1.2, 3.2, -m.z); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform float uAlpha; uniform vec3 uColor; varying vec2 vP; varying float vF; void main(){ float a = sin(vP.y * 3.14159) * (1.0 - abs(vP.x)) * vF * uAlpha; if (a < 0.004) discard; gl_FragColor = vec4(uColor, a); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.visible = false; this.mesh.name = 'speed-streaks';
  }
  update(dt, pos, yaw, speed, k) { const u = this.u; u.uAlpha.value = damp(u.uAlpha.value, k, 6, dt); this.mesh.visible = u.uAlpha.value > 0.01; if (!this.mesh.visible) return; u.uTravel.value = (u.uTravel.value + speed * 1.7 * dt) % 1500; this.mesh.position.copy(pos); this.mesh.rotation.y = yaw; }
}

// ---------- wake: a foam ribbon laid along the raft's recent path ----------
const WN = 30;
export class Wake {
  constructor() {
    this.pts = Array.from({ length: WN }, () => ({ x: 0, z: 0, nx: 1, nz: 0, a: 0 })); this.n = 0; this.last = v3(1e9, 0, 0); this.str = 0;
    const g = new THREE.BufferGeometry(); this.p = new Float32Array(WN * 6); this.d = new Float32Array(WN * 6); const idx = []; for (let i = 0; i < WN - 1; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aD', new THREE.BufferAttribute(this.d, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx);
    this.u = { uTime: { value: 0 } }; this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: 'attribute vec3 aD; varying vec3 vD; void main(){ vD = aD; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uTime; varying vec3 vD; void main(){ float e = abs(vD.x); float br = sin(vD.z * 5.0 + vD.x * 3.0) * 0.5 + 0.5; float rim = smoothstep(0.62, 0.86, e + br * 0.10) * (1.0 - smoothstep(0.94, 1.0, e)); float mid = smoothstep(0.55, 0.0, e) * (0.35 + 0.35 * sin(vD.z * 9.0 - uTime * 3.0)) * step(0.5, vD.y); float a = (rim * 0.85 + max(mid, 0.0) * 0.6) * vD.y * vD.y; if (a < 0.01) discard; gl_FragColor = vec4(vec3(0.95, 0.99, 1.0), a); }' }));
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 3; this.mesh.name = 'raft-wake'; this.dist = 0;
  }
  update(dt, pos, yaw, speed, on) {
    this.str = damp(this.str, on ? clamp(speed / 5) : 0, 5, dt); if (!on && this.str < 0.01 && !this.mesh.visible) return;
    const L = this.pts; let alive = 0; for (const p of L) { if (p.a > 0) { p.a = Math.max(0, p.a - dt * 0.55); alive++; } }
    const dx = pos.x - this.last.x, dz = pos.z - this.last.z, d2 = dx * dx + dz * dz; if (d2 > 400) for (const p of L) p.a = 0;
    if (on && d2 > 0.3) { const p = L.pop(); p.x = pos.x; p.z = pos.z; p.nx = Math.cos(yaw); p.nz = -Math.sin(yaw); p.a = this.str; L.unshift(p); this.dist += Math.min(2, Math.sqrt(d2)); this.last.copy(pos); alive++; }
    this.mesh.visible = alive > 1; if (!this.mesh.visible) return; this.u.uTime.value += dt;
    for (let i = 0; i < WN; i++) { const q = L[i], w = 0.42 + (1 - q.a) * 1.5 + i * 0.03, a = i === 0 ? 0 : L[i].a; for (let s = 0; s < 2; s++) { const k = i * 6 + s * 3, g = s ? -1 : 1; this.p[k] = q.x + q.nx * w * g; this.p[k + 1] = 0.035; this.p[k + 2] = q.z + q.nz * w * g; this.d[k] = g; this.d[k + 1] = a; this.d[k + 2] = this.dist - i * 0.55; } if (q.a <= 0 && i > 0) { const j = (i - 1) * 6; for (let s = 0; s < 6; s++) this.p[i * 6 + s] = this.p[j + s]; } }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.aD.needsUpdate = true;
  }
}
