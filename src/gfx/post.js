// Final picture: MSAA half-float scene → small bloom chain → one composite pass (radial blur, grade, shoulder, vignette, flash, fade, bars, sRGB).
//   post.set({ bloom, vignette, saturation, warmth, surge, flash, fade, letterbox, blur })
//     bloom 1, saturation 1 are neutral multipliers · warmth −1..1 (0 neutral) · vignette 0..1 adds to the ambient one · surge 0..1 claret grade
//     fade 0..1 to black · letterbox 0..1 cinema bars · flash and blur are impacts: they decay on their own, so one call is enough
//     flashColor, fadeColor (any CSS colour) and blurCenter {x,y} in 0..1 screen space are optional.
// gfx/environment.js writes the ambient grade into post.base every frame.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
const TIER = { low: { samples: 0, levels: 0, fxaa: 1 }, medium: { samples: 2, levels: 4, fxaa: 0 }, high: { samples: 4, levels: 5, fxaa: 0 } };
const VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DOWN = /* glsl */`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first;
bool bad(vec3 c){ return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))) || min(c.r, min(c.g, c.b)) < -0.004; }   // NaN, Inf or negative (MSAA extrapolates varyings at thin edges); isnan() makes some drivers warn
vec3 q(vec2 o){ vec3 c = texture2D(t, v + o * px).rgb; if (bad(c)) return vec3(0.0); c = max(c, 0.0); if (first > 0.5) { float m = max(c.r, max(c.g, c.b)); float k = max(m - 1.02, 0.0); k = k * k / (k + 0.22); c *= min(k, 3.5) / max(m, 0.001); } return min(c, vec3(6.0)); }
void main(){ gl_FragColor = vec4(q(vec2(0.0)) * 0.25 + (q(vec2(-1.0, -1.0)) + q(vec2(1.0, -1.0)) + q(vec2(-1.0, 1.0)) + q(vec2(1.0, 1.0))) * 0.125 + (q(vec2(-1.9, 0.0)) + q(vec2(1.9, 0.0)) + q(vec2(0.0, -1.9)) + q(vec2(0.0, 1.9))) * 0.0625, 1.0); }`;
const UP = /* glsl */`varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float k;
void main(){ vec3 c = texture2D(t, v).rgb * 0.25; c += (texture2D(t, v + px * vec2(-1.0, 0.0)).rgb + texture2D(t, v + px * vec2(1.0, 0.0)).rgb + texture2D(t, v + px * vec2(0.0, -1.0)).rgb + texture2D(t, v + px * vec2(0.0, 1.0)).rgb) * 0.125; c += (texture2D(t, v + px * vec2(-1.0, -1.0)).rgb + texture2D(t, v + px * vec2(1.0, -1.0)).rgb + texture2D(t, v + px * vec2(-1.0, 1.0)).rgb + texture2D(t, v + px).rgb) * 0.0625; gl_FragColor = vec4(c * k, 1.0); }`;
const FINAL = /* glsl */`varying vec2 v; uniform sampler2D tScene, tBloom; uniform vec2 px; uniform vec3 uLow, uHigh, uFlashC, uFadeC; uniform vec4 uA, uB; uniform vec4 uC; uniform vec2 uCen; uniform float uT, uAspect;
// uA: exposure, saturation, contrast, warmth · uB: vignette, bloom, surge, flash · uC: fade, letterbox, blur, -
bool bad(vec3 c){ return any(equal(floatBitsToUint(c) & uvec3(0x7f800000u), uvec3(0x7f800000u))) || min(c.r, min(c.g, c.b)) < -0.004; }   // NaN, Inf or negative (MSAA extrapolates varyings at thin edges); isnan() makes some drivers warn
float lum(vec3 c){ return dot(c, vec3(0.2627, 0.6780, 0.0593)); }
vec3 shoulder(vec3 c){ const float a = 0.70; vec3 x = max(c - a, 0.0) / (1.0 - a); return min(c, vec3(a)) + (1.0 - a) * (1.0 - exp(-x * 0.92)); }   // straight line to 0.7, then a soft roll-off
#if FXAA
vec3 scene(vec2 p){ vec3 m = texture2D(tScene, p).rgb, a = texture2D(tScene, p + px * vec2(-1.0, -1.0)).rgb, b = texture2D(tScene, p + px * vec2(1.0, -1.0)).rgb, c = texture2D(tScene, p + px * vec2(-1.0, 1.0)).rgb, d = texture2D(tScene, p + px).rgb;
  float lm = min(lum(m), 1.0), la = min(lum(a), 1.0), lb = min(lum(b), 1.0), lc = min(lum(c), 1.0), ld = min(lum(d), 1.0); float lo = min(lm, min(min(la, lb), min(lc, ld))), hi = max(lm, max(max(la, lb), max(lc, ld))); if (hi - lo < max(0.03, hi * 0.09)) return m;
  vec2 g = vec2(-((la + lb) - (lc + ld)), (la + lc) - (lb + ld)); float r = max((la + lb + lc + ld) * 0.03, 0.008); g = clamp(g / (min(abs(g.x), abs(g.y)) + r), -7.0, 7.0) * px; vec3 e = 0.5 * (texture2D(tScene, p - g * 0.1667).rgb + texture2D(tScene, p + g * 0.1667).rgb), f = e * 0.5 + 0.25 * (texture2D(tScene, p - g * 0.5).rgb + texture2D(tScene, p + g * 0.5).rgb); float lf = lum(f); return lf < lo || lf > hi ? e : f; }
#else
vec3 scene(vec2 p){ return texture2D(tScene, p).rgb; }
#endif
void main(){
  vec3 c = scene(v); vec2 q = v - 0.5;
  if (bad(c)) { c = vec3(0.0); float k = 0.0; for (int i = 0; i < 4; i++) { vec3 n = texture2D(tScene, v + px * 1.5 * vec2(i < 2 ? -1.0 : 1.0, i % 2 == 0 ? -1.0 : 1.0)).rgb; if (!bad(n)) { c += n; k += 1.0; } } c /= max(k, 1.0); }   // one bad fragment must not become a black dot
  if (uC.z > 0.002) { vec2 d = v - uCen; float fall = smoothstep(0.04, 0.6, length(d * vec2(uAspect, 1.0))); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); vec3 s = c; for (int i = 1; i < 8; i++) s += min(texture2D(tScene, v - d * uC.z * 0.10 * fall * (float(i) + j - 0.5) / 8.0).rgb, vec3(4.0)); c = s / 8.0; }
  #if BLOOM
  c += texture2D(tBloom, v).rgb * uB.y * 0.62;
  #endif
  c = max(c, 0.0) * uA.x; float l0 = clamp(lum(c), 0.0, 1.0); c *= mix(uLow, uHigh, smoothstep(0.02, 0.55, l0)); c *= vec3(1.0 + 0.10 * uA.w, 1.0 + 0.012 * uA.w, 1.0 - 0.13 * uA.w);
  if (uB.z > 0.002) { vec3 g = c * mix(vec3(1.05, 0.86, 0.97), vec3(1.04, 1.00, 0.93), smoothstep(0.05, 0.60, l0)); c = mix(c, g + vec3(0.012, 0.0, 0.004) * (1.0 - l0), uB.z); }
  float m = max(c.r, max(c.g, c.b)); vec3 a = shoulder(c); float sm = shoulder(vec3(m)).x; vec3 h = m > 0.0001 ? c * (sm / m) : c; c = mix(a, h, 0.55);       // half per-channel, half hue-true: bright colours stay coloured
  float l = lum(c); c = mix(vec3(l), c, uA.y + 0.10 * (1.0 - smoothstep(0.0, 0.5, l))); c = max(c, 0.0); c = mix(c, c * c * (3.0 - 2.0 * c), (uA.z - 1.0) * 1.6);
  float vg = dot(q * vec2(mix(1.0, uAspect, 0.45), 1.0), q * vec2(mix(1.0, uAspect, 0.45), 1.0)); float vk = smoothstep(0.16, 0.95, vg * 1.55) * uB.x; c *= mix(vec3(1.0), mix(vec3(0.40, 0.36, 0.56), vec3(0.42, 0.10, 0.20), uB.z), vk);
  c = mix(c, uFlashC, uB.w); float bar = 0.118 * uC.y; c = mix(c, uFadeC, uC.x); if (min(v.y, 1.0 - v.y) < bar) c = vec3(0.012, 0.013, 0.022);
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); float n = fract(sin(dot(gl_FragCoord.xy + fract(uT) * 61.0, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(c + (n - 0.5) / 255.0, 1.0);
}`;
export class Post {
  constructor(engine, settings) {
    this.engine = engine; this.settings = settings; this.r = engine.renderer; this.w = 0; this.h = 0; this.tier = ''; this.mips = []; this.t = 0;
    this.base = { exposure: 1, saturation: 1.05, contrast: 1.04, vignette: 0.24, bloom: 1, surge: 0, low: new THREE.Color('#ffffff'), high: new THREE.Color('#ffffff') };
    this.v = { bloom: 1, vignette: 0, saturation: 1, warmth: 0, surge: 0, flash: 0, fade: 0, letterbox: 0, blur: 0 }; this.bars = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.matrixWorldAutoUpdate = false; this.qs.add(this.quad); this.cam = new THREE.Camera();
    const M = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, fog: false, ...extra });
    this.down = M(DOWN, { t: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }); this.up = M(UP, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });
    this.final = M(FINAL, { tScene: { value: null }, tBloom: { value: null }, px: { value: new THREE.Vector2() }, uLow: { value: this.base.low }, uHigh: { value: this.base.high }, uFlashC: { value: new THREE.Color('#FFF6E2') }, uFadeC: { value: new THREE.Color('#05060C') }, uA: { value: new THREE.Vector4() }, uB: { value: new THREE.Vector4() }, uC: { value: new THREE.Vector4() }, uCen: { value: new THREE.Vector2(0.5, 0.5) }, uT: { value: 0 }, uAspect: { value: 1.78 } }, { defines: { FXAA: 0, BLOOM: 1 } });
    const s = new THREE.Vector2(); this.r.getDrawingBufferSize(s); this._alloc(s.x, s.y);
  }
  set(o) { for (const k in o) { const x = o[k]; if (k === 'flashColor') this.final.uniforms.uFlashC.value.set(x); else if (k === 'fadeColor') this.final.uniforms.uFadeC.value.set(x); else if (k === 'blurCenter') this.final.uniforms.uCen.value.set(x?.x ?? 0.5, x?.y ?? 0.5); else if (k in this.v && Number.isFinite(+x)) this.v[k] = +x; } return this; }
  setSize(w, h, pr = 1) { this._alloc(Math.max(1, Math.floor(w * pr)), Math.max(1, Math.floor(h * pr))); }
  _alloc(w, h) {
    const q = TIER[this.settings?.quality] ? this.settings.quality : 'high'; if (w === this.w && h === this.h && q === this.tier) return; const T = TIER[q]; this.w = w; this.h = h; this.tier = q;
    this.rt?.dispose(); for (const m of this.mips) m.dispose(); this.mips = []; const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, stencilBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: T.samples, resolveDepthBuffer: false }); this.rt.texture.name = 'scene'; let x = w, y = h; for (let i = 0; i < T.levels; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); this.mips.push(new THREE.WebGLRenderTarget(x, y, { ...o, type: THREE.HalfFloatType, depthBuffer: false })); }
    const d = this.final.defines, bl = T.levels ? 1 : 0; if (d.FXAA !== T.fxaa || d.BLOOM !== bl) { d.FXAA = T.fxaa; d.BLOOM = bl; this.final.needsUpdate = true; }
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.qs, this.cam); }
  render(dt) {
    const { r, engine: E, v, base: B } = this; this.t += dt; if (this.settings?.quality !== this.tier && TIER[this.settings?.quality]) this._alloc(this.w, this.h);
    const res = this.settings?.resolution ?? 1; if (this._res !== undefined && this._res !== res) { this._res = res; E.resize(); } this._res = res;                 // options menu changed the render scale
    const n = performance.now(), raw = Math.min(0.05, (n - (this._n ?? n)) / 1000); this._n = n; v.flash *= Math.exp(-raw * 5.5); if (v.flash < 0.004) v.flash = 0; v.blur *= Math.exp(-raw * 5); if (v.blur < 0.004) v.blur = 0; this.bars += (clamp(v.letterbox) - this.bars) * (1 - Math.exp(-raw * 9)); if (Math.abs(this.bars - v.letterbox) < 0.002) this.bars = clamp(v.letterbox);
    const mips = this.mips; r.setRenderTarget(this.rt); r.render(E.scene, E.camera); const L = mips.length;
    if (L) { const ac = r.autoClear; r.autoClear = false; const d = this.down.uniforms, u = this.up.uniforms; for (let i = 0; i < L; i++) { const src = i ? mips[i - 1] : this.rt; d.t.value = src.texture; d.px.value.set(1 / src.width, 1 / src.height); d.first.value = i ? 0 : 1; this.pass(this.down, mips[i]); }
      for (let i = L - 1; i > 0; i--) { u.t.value = mips[i].texture; u.px.value.set(1 / mips[i].width, 1 / mips[i].height); u.k.value = 0.86; this.pass(this.up, mips[i - 1]); } r.autoClear = ac; }
    const f = this.final.uniforms; f.tScene.value = this.rt.texture; f.tBloom.value = L ? mips[0].texture : null; f.px.value.set(1 / this.w, 1 / this.h); f.uT.value = this.t; f.uAspect.value = this.w / this.h;
    f.uA.value.set(B.exposure, B.saturation * v.saturation, B.contrast, v.warmth); f.uB.value.set(clamp(B.vignette + v.vignette), B.bloom * v.bloom / Math.max(1, L * 0.72), clamp(Math.max(B.surge, v.surge)), clamp(v.flash)); f.uC.value.set(clamp(v.fade), this.bars, clamp(v.blur, 0, 1.5), 0); this.pass(this.final, null);
  }
  dispose() { this.rt.dispose(); this.mips.forEach((m) => m.dispose()); this.quad.geometry.dispose(); for (const m of [this.down, this.up, this.final]) m.dispose(); }
}
