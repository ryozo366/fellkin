// Everything that falls or drifts near the camera: rain streaks with ground ripples and splash dots, snow in depth, pollen by day,
// marsh-lights by night, leaves torn loose in a storm. Particles live in a box that wraps round the camera, so counts stay small.
import * as THREE from 'three';
import { makeRng, clamp, damp } from '../core/math.js';
const QUAD = () => { const p = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(); g.index = p.index; g.setAttribute('position', p.attributes.position); return g; };
const WRAP = /* glsl */`uniform vec3 uOff, uBox, uMid; attribute vec4 iS;
vec3 wrapPos(vec3 s, vec3 off){ vec3 p = fract(s + (off - uMid) / uBox); return (p - 0.5) * uBox + uMid; }`;
const COUNT = { low: 0.45, medium: 0.75, high: 1 };
const seeds = (n, seed) => { const r = makeRng(seed), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r(); return new THREE.InstancedBufferAttribute(a, 4); };
const mat = (u, v, f, extra = {}) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, transparent: true, depthWrite: false, fog: false, toneMapped: false, ...extra });
const RING = 96;

export class Weather {
  constructor(scene, G) {
    this.G = G; this.group = new THREE.Group(); this.group.name = 'weather'; scene.add(this.group); this.t = 0; this.r = makeRng(77); this.rain = this.snow = this.night = 0; this.vel = new THREE.Vector3(0, -18, 0); this.dir = new THREE.Vector3(); this.max = {}; this.tmpC = new THREE.Color();
    const box = (x, y, z) => ({ uOff: { value: new THREE.Vector3() }, uBox: { value: new THREE.Vector3(x, y, z) }, uMid: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 } });
    // rain
    const ur = this.ur = { ...box(24, 15, 24), uVel: { value: this.vel } };
    this.rainM = this.add('rain', 3000, 5, mat(ur, /* glsl */`${WRAP} uniform vec3 uVel; varying vec2 v; varying float vA; void main(){ v = position.xy + 0.5; vec3 p = wrapPos(iS.xyz, uOff); vec3 ax = normalize(uVel), to = p - cameraPosition; float d = length(to);
      vec3 sd = normalize(cross(ax, to)); float near = step(0.80, iS.w), len = mix(0.26 + 0.34 * iS.x, 0.75 + 0.45 * iS.y, near), w = max(0.0045, d * mix(0.00092, 0.0012, near));   // a fine dense curtain, and a few longer drops passing close by
      p += ax * position.y * len + sd * position.x * w; vA = smoothstep(1.2, 3.4, d) * (1.0 - smoothstep(9.0, 12.5, d)) * mix(0.42 + 0.30 * iS.z, 0.50, near); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      'uniform vec3 uCol; uniform float uA; varying vec2 v; varying float vA; void main(){ float a = smoothstep(0.0, 0.12, v.y) * smoothstep(1.0, 0.35, v.y); gl_FragColor = vec4(uCol, a * vA * uA); }', { side: THREE.DoubleSide }));
    // ripples (flat ring) and splash dots (upright crown) share one draw; birth times drive the animation on the GPU
    const g = new THREE.InstancedBufferGeometry(); const P = [], K = [], ix = []; for (let k = 0; k < 2; k++) { const b = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, 0); K.push(k); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    g.setIndex(ix); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(K, 1)); this.ringA = new THREE.InstancedBufferAttribute(new Float32Array(RING * 4).fill(-9), 4); this.ringA.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iB', this.ringA); this.uring = { uCol: { value: new THREE.Color() }, uA: { value: 0 }, uT: { value: 0 } }; this.ri = 0; this.rAcc = 0;
    this.ringM = new THREE.Mesh(g, mat(this.uring, /* glsl */`attribute float kind; attribute vec4 iB; uniform float uT; varying vec2 v; varying float vK, vU; void main(){ v = position.xy; vK = kind; float u = (uT - iB.w) / (kind < 0.5 ? 0.62 : 0.26); vU = u; vec3 p = iB.xyz; vec4 mv;
        if (u > 1.0 || u < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        if (kind < 0.5) { p += vec3(position.x, 0.0, -position.y) * mix(0.03, 0.17, 1.0 - (1.0 - u) * (1.0 - u)); p.y += 0.025; mv = viewMatrix * vec4(p, 1.0); } else { mv = viewMatrix * vec4(p + vec3(0.0, 0.05 + 0.02 * u, 0.0), 1.0); mv.xy += position.xy * vec2(0.085 + 0.05 * u, 0.075); }
        gl_Position = projectionMatrix * mv; gl_Position.z -= 0.0008 * gl_Position.w; }`,
      /* glsl */`uniform vec3 uCol; uniform float uA; varying vec2 v; varying float vK, vU; float dot2(vec2 q, float r){ return 1.0 - smoothstep(r * 0.7, r, length(q)); } void main(){ float a; if (vK < 0.5) { float r = length(v), w = max(fwidth(r), 0.02); a = smoothstep(0.98, 0.98 - w, r) * smoothstep(0.98 - mix(0.30, 0.10, vU) - w, 0.98 - mix(0.30, 0.10, vU), r) * (1.0 - vU) * 0.55; }
        else { float h = 4.0 * vU * (1.0 - vU); a = dot2(v - vec2(-0.62 * (0.4 + vU), h * 0.9 - 0.7), 0.20) + dot2(v - vec2(0.55 * (0.4 + vU), h * 1.1 - 0.75), 0.17) + dot2(v - vec2(0.05, h * 1.45 - 0.75), 0.15); a = min(a, 1.0) * (1.0 - vU * vU); } gl_FragColor = vec4(uCol, a * uA); }`)); this.ringM.frustumCulled = false; this.ringM.visible = false; this.ringM.renderOrder = 3; this.group.add(this.ringM);
    // snow
    const us = this.us = box(26, 14, 26);
    this.snowM = this.add('snow', 2600, 9, mat(us, /* glsl */`${WRAP} uniform float uT; varying vec2 v; varying float vA, vS; void main(){ v = position.xy * 2.0; vec3 s = iS.xyz; vec3 p = wrapPos(s, uOff * mix(0.8, 1.0, 1.0)); float ph = iS.w * 6.283; p.x += sin(uT * (0.7 + iS.w) + ph) * 0.32; p.z += cos(uT * (0.55 + iS.x) + ph * 1.7) * 0.32; p.y += sin(uT * 1.3 + ph) * 0.06;
      vec3 to = p - cameraPosition; float d = length(to); float r = mix(0.017, 0.046, iS.w * iS.w); vS = smoothstep(2.6, 1.0, d); r *= 1.0 + vS * 0.8; r = max(r, d * 0.0018); vA = smoothstep(0.45, 1.1, d) * (1.0 - smoothstep(9.5, 13.0, d)) * mix(0.95, 0.42, vS);
      vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += position.xy * 2.0 * r; gl_Position = projectionMatrix * mv; }`,
      'uniform vec3 uCol; uniform float uA; varying vec2 v; varying float vA, vS; void main(){ float r = length(v); float a = 1.0 - smoothstep(mix(0.55, 0.0, vS), 1.0, r); gl_FragColor = vec4(uCol, a * vA * uA); }'));
    // pollen by day, marsh-lights by night
    const um = this.um = { ...box(22, 7, 22), uNight: { value: 0 } };
    this.moteM = this.add('motes', 70, 13, mat(um, /* glsl */`${WRAP} uniform float uT, uNight; varying vec2 v; varying float vA, vH; void main(){ v = position.xy * 2.0; vec3 p = wrapPos(iS.xyz, uOff); float ph = iS.w * 6.283; p += vec3(sin(uT * 0.5 + ph), sin(uT * 0.8 + ph * 2.0) * 0.4, cos(uT * 0.42 + ph * 1.3)) * 0.6; float d = length(p - cameraPosition);
      float tw = 0.5 + 0.5 * sin(uT * mix(1.1, 1.7, iS.x) + ph * 3.0); vH = iS.x; float nb = pow(tw, 3.0) * step(iS.w, 0.42); vA = mix(0.25 + 0.55 * tw, nb, uNight) * smoothstep(1.4, 3.2, d) * (1.0 - smoothstep(8.0, 11.0, d)); float r = mix(mix(0.012, 0.026, iS.w), 0.075, uNight); vec4 mv = viewMatrix * vec4(p, 1.0); mv.xy += position.xy * 2.0 * r; gl_Position = projectionMatrix * mv; }`,
      'uniform vec3 uCol; uniform float uA, uNight; varying vec2 v; varying float vA, vH; void main(){ float r = length(v); float dayA = 1.0 - smoothstep(0.25, 1.0, r); float core = 1.0 - smoothstep(0.10, 0.24, r); float ng = core + 0.30 * pow(max(0.0, 1.0 - r), 2.0); vec3 fc = mix(vec3(1.0, 0.86, 0.34), vec3(0.62, 1.0, 0.50), vH); vec3 c = mix(uCol, fc * 1.9, uNight); gl_FragColor = vec4(c, mix(dayA, ng, uNight) * vA * uA); }'));
    // leaves on the gale
    const ul = this.ul = box(26, 8, 26);
    this.leafM = this.add('leaves', 34, 21, mat(ul, /* glsl */`${WRAP} uniform float uT; varying vec2 v; varying float vA, vH, vF; void main(){ v = position.xy * 2.0; vec3 p = wrapPos(iS.xyz, uOff); float ph = iS.w * 6.283; p.y += sin(uT * 2.3 + ph) * 0.6; float a = uT * (5.0 + iS.x * 5.0) + ph, b = uT * (3.0 + iS.y * 4.0); vec3 e1 = vec3(cos(a), sin(a) * 0.6, sin(b) * 0.7), e2 = normalize(vec3(-sin(a) * cos(b), cos(a), sin(a) * sin(b)));
      vF = abs(dot(normalize(cross(e1, e2)), normalize(p - cameraPosition))); float r = mix(0.05, 0.10, iS.z); float d = length(p - cameraPosition); vA = smoothstep(1.2, 2.4, d) * (1.0 - smoothstep(9.0, 13.0, d)); vH = iS.w; p += e1 * position.x * 2.0 * r + e2 * position.y * r * 1.1; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
      'uniform vec3 uCol; uniform float uA; varying vec2 v; varying float vA, vH, vF; void main(){ float e = abs(v.y) - 0.92 * (1.0 - v.x * v.x); if (e > 0.0) discard; vec3 c = vH < 0.55 ? vec3(0.23, 0.45, 0.10) : (vH < 0.8 ? vec3(0.62, 0.47, 0.09) : vec3(0.55, 0.19, 0.06)); c *= uCol * (0.75 + 0.45 * vF) * (abs(v.y) < 0.07 ? 0.75 : 1.0); gl_FragColor = vec4(c, vA * uA); }', { side: THREE.DoubleSide }));
  }
  add(name, n, seed, m) { const g = QUAD(); g.setAttribute('iS', seeds(n, seed)); g.instanceCount = n; const o = new THREE.Mesh(g, m); o.name = name; o.frustumCulled = false; o.visible = false; o.renderOrder = 6; this.max[name] = n; this.group.add(o); return o; }
  place(u, cam, ahead, lift, vx, vy, vz, dt) { const o = u.uOff.value, b = u.uBox.value; o.x = (o.x + vx * dt) % b.x; o.y = (o.y + vy * dt) % b.y; o.z = (o.z + vz * dt) % b.z; u.uMid.value.copy(cam.position).addScaledVector(this.dir, ahead); u.uMid.value.y += lift; }
  update(dt, env, rain, snow, motes) {
    const G = this.G, cam = G.engine.camera, q = COUNT[G.settings?.quality] ?? 1, L = env.light, w = env.wind; this.t += dt; if (this.t > 3600) { this.t -= 3600; this.ringA.array.fill(-9); this.ringA.needsUpdate = true; } cam.getWorldDirection(this.dir); this.dir.y *= 0.4;
    this.rainM.visible = this.ringM.visible = rain > 0.01; this.snowM.visible = snow > 0.01; const nm = env.isNight ? 1 : 0; this.night = damp(this.night, nm, 1.5, dt); const mt = env.isNight ? motes * 0.9 : motes; this.moteM.visible = mt > 0.01;
    if (this.rainM.visible) { const s = Math.min(1, rain); this.vel.set(w.x * 2.1, -17 - rain * 3, w.y * 2.1); this.place(this.ur, cam, 5, 0, this.vel.x, this.vel.y, this.vel.z, dt); this.ur.uCol.value.copy(L).multiplyScalar(0.95).addScalar(0.16); this.ur.uA.value = 0.62 * Math.min(1, 0.45 + rain * 0.45); this.rainM.geometry.instanceCount = Math.floor(this.max.rain * q * clamp(rain / 1.4)); this._ripples(dt, rain, cam, env); this.uring.uCol.value.copy(L).multiplyScalar(0.7).addScalar(0.16); this.uring.uA.value = 0.72 * s; this.uring.uT.value = this.t; }
    if (this.snowM.visible) { this.place(this.us, cam, 6, 0, w.x * 0.95, -1.25 - env.gust * 0.3, w.y * 0.95, dt); this.us.uT.value = this.t; const lm = L.r * 0.3 + L.g * 0.6 + L.b * 0.1; this.us.uCol.value.copy(L).lerp(this.tmpC.setRGB(lm, lm * 1.02, lm * 1.08), 0.7).multiplyScalar(1.0).addScalar(0.30); this.us.uA.value = Math.min(1, snow * 1.2); this.snowM.geometry.instanceCount = Math.floor(this.max.snow * q * clamp(snow)); }
    if (this.moteM.visible) { this.place(this.um, cam, 6, -0.2, w.x * 0.35 * (1 - this.night), 0.02, w.y * 0.35 * (1 - this.night), dt); this.um.uT.value = this.t; this.um.uNight.value = this.night; this.um.uCol.value.copy(env.sun.color).multiplyScalar(1.15); this.um.uA.value = mt * (this.night > 0.5 ? 1 : 0.55); this.moteM.geometry.instanceCount = Math.floor(this.max.motes * q); }
    const gale = clamp((env.gust - 0.45) * 1.2) * (env.preset === 'outdoor' && snow < 0.1 ? 1 : 0); this.gale = damp(this.gale ?? 0, gale, 1.5, dt); this.leafM.visible = this.gale > 0.02; if (this.leafM.visible) { this.place(this.ul, cam, 7, 0.4, w.x * 2.6, -0.5, w.y * 2.6, dt); this.ul.uT.value = this.t; this.ul.uCol.value.copy(L).multiplyScalar(1.25); this.ul.uA.value = this.gale; this.leafM.geometry.instanceCount = Math.floor(this.max.leaves * clamp(0.3 + this.gale)); }
  }
  _ripples(dt, rain, cam, env) {
    this.rAcc += dt * 135 * Math.min(1.3, rain); let n = Math.floor(this.rAcc); if (n <= 0) return; this.rAcc -= n; n = Math.min(n, 8); const W = this.G.world, a = this.ringA.array, r = this.r; const fl = Math.sqrt(this.dir.x * this.dir.x + this.dir.z * this.dir.z) || 1, fx = this.dir.x / fl, fz = this.dir.z / fl;
    for (let i = 0; i < n; i++) { const d = 2 + Math.sqrt(r()) * 12, s = (r() - 0.5) * 1.5, x = cam.position.x + (fx * Math.cos(s) - fz * Math.sin(s)) * d, z = cam.position.z + (fz * Math.cos(s) + fx * Math.sin(s)) * d; let y = W?.heightAt?.(x, z); if (!Number.isFinite(y)) y = env.focus.y; y = Math.max(y, 0); if (Math.abs(y - cam.position.y) > 14) continue; const k = this.ri * 4; a[k] = x; a[k + 1] = y; a[k + 2] = z; a[k + 3] = this.t; this.ri = (this.ri + 1) % RING; }
    this.ringA.needsUpdate = true;
  }
  dispose() { this.group.removeFromParent(); for (const m of this.group.children) { m.geometry.dispose(); m.material.dispose(); } }
}
