// Sky dome, painted cumulus, distant lightning, and the shared atmosphere every material uses.
// Atmosphere: importing this file upgrades three's fog chunk so haze thickens with distance, cools to blue in the middle distance,
// thins with height and warms towards the sun; it also adds drifting cloud shade to sunlight and softens the edge of the shadow map.
// Any material with fog enabled gets it. ShaderMaterials: include UniformsLib.fog plus the four fog chunks as usual.
import * as THREE from 'three';
import { noiseTexture } from './textures.js';
import { makeRng, clamp, smooth } from '../core/math.js';

/** Packed atmosphere: [0] sun dir, cloud-shade strength · [1] sunward haze rgb, amount · [2] mid haze rgb, weight · [3] height falloff, base y, height weight, enabled · [4] cloud-shade offset xz, mist banks 0..1, - */
export const atm = { data: new Float32Array(20) };
const CHUNK = THREE.ShaderChunk;
if (!CHUNK.fkAtm) {
  CHUNK.fkAtm = 'on';
  const u = { value: atm.data };                                   // a typed array survives UniformsUtils.clone by reference, so every material shares it
  THREE.UniformsLib.fog.fkAtm = u; for (const k in THREE.ShaderLib) if (THREE.ShaderLib[k].uniforms.fogColor) THREE.ShaderLib[k].uniforms.fkAtm = u;
  CHUNK.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFkPos;\n#endif\n';
  CHUNK.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFkPos = mvPosition.xyz;\n#endif\n';
  CHUNK.fog_pars_fragment = /* glsl */`
#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFkPos; uniform vec4 fkAtm[5];
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
  float fkCloudShade(){
    if (fkAtm[0].w < 0.004) return 1.0;
    vec2 p = (cameraPosition + vFkPos * mat3(viewMatrix)).xz * 0.0125 + fkAtm[4].xy;
    p += vec2(sin(p.y * 1.7 + 1.3), cos(p.x * 1.3 + 0.4)) * 0.55;
    float v = sin(p.x) * sin(p.y * 1.13) + 0.45 * sin(p.x * 2.3 + 1.7) * sin(p.y * 2.1 + 0.6) + 0.16 * sin(p.x * 4.7 + p.y * 3.9);
    return 1.0 - fkAtm[0].w * smoothstep(0.34, 0.58, v);
  }
  vec4 fkHaze(){                                                   // rgb haze colour, a amount
    #ifdef FOG_EXP2
      return vec4(fogColor, 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth));
    #else
      if (fkAtm[3].w < 0.5) return vec4(fogColor, smoothstep(fogNear, fogFar, vFogDepth));
      float d = length(vFkPos); vec3 w = vFkPos * mat3(viewMatrix); vec3 dir = w / max(d, 0.001);
      float x = max(d - fogNear, 0.0) / max(fogFar - fogNear, 1.0);
      float h = mix(1.0, exp(-max(cameraPosition.y + w.y - fkAtm[3].y, 0.0) * fkAtm[3].x), fkAtm[3].z);
      float o = 3.3 * pow(x, 1.6) * h, f = 1.0 - exp(-o);          // the near ground stays clear, planes separate further out
      if (fkAtm[4].z > 0.004) {                                    // fog weather: drifting banks, gathered into soft shelves so each depth reads as its own layer
        vec2 q = (cameraPosition + w).xz * 0.040 + fkAtm[4].xy * 2.5; float b = sin(q.x + sin(q.y * 0.7 + 1.0)) * sin(q.y * 1.15 + sin(q.x * 0.6)) + 0.4 * sin(q.x * 2.7 + q.y * 1.9);
        f = 1.0 - exp(-o * (1.0 + fkAtm[4].z * 0.45 * b)); float s5 = f * 4.5; f = mix(f, (floor(s5) + smoothstep(0.15, 0.85, fract(s5))) / 4.5, fkAtm[4].z * 0.55); }
      float s = max(dot(dir, fkAtm[0].xyz), 0.0); s *= s; s = s * s * (0.35 + 0.65 * s * s);
      vec3 c = mix(fogColor, fkAtm[2].rgb, fkAtm[2].a * (1.0 - smoothstep(0.25, 0.95, f)));
      return vec4(mix(c, fkAtm[1].rgb, s * fkAtm[1].a), f);
    #endif
  }
#endif
`;
  CHUNK.fog_fragment = '#ifdef USE_FOG\n { vec4 fkH = fkHaze(); gl_FragColor.rgb = mix(gl_FragColor.rgb, fkH.rgb, fkH.a); }\n#endif\n';
  CHUNK.lights_fragment_begin = CHUNK.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef USE_FOG\n directLight.color *= fkCloudShade();\n#endif');
  CHUNK.shadowmap_pars_fragment = CHUNK.shadowmap_pars_fragment.replace(') * 0.2;', ') * 0.2;\n vec2 fkE = abs( shadowCoord.xy - 0.5 ); shadow = mix( shadow, 1.0, smoothstep( 0.40, 0.495, max( fkE.x, fkE.y ) ) );');
}

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);
/** Uniforms shared by dome, clouds and water. gfx/environment.js writes them each frame. */
export const skyU = {
  uTime: { value: 0 }, uNoise: { value: null },
  uZenith: { value: C('#3F86D8') }, uMid: { value: C('#8ABDE6') }, uHorizon: { value: C('#CFE8F2') }, uHazeSun: { value: C('#FFE2B0') }, uHazeSunAmt: { value: 0.5 },
  uSunPos: { value: V3(0.4, 0.5, 0.6) }, uSunCol: { value: C('#FFE2B0') }, uSunDisc: { value: 1 }, uMoonPos: { value: V3(-0.4, 0.5, 0.6) }, uMoon: { value: 0 }, uStars: { value: 0 },
  uKeyDir: { value: V3(0.4, 0.5, 0.6) }, uCloudLit: { value: C('#FFF6E4') }, uCloudShade: { value: C('#A3B4DC') }, uCloudRim: { value: C('#FFE9C4') }, uCover: { value: 0.75 }, uTower: { value: 0 },
  uDeck: { value: 0 }, uDeckLit: { value: C('#DCE4EA') }, uDeckShade: { value: C('#8FA0B5') }, uDeckOff: { value: new THREE.Vector2() }, uCirrus: { value: 0.5 }, uSkyFog: { value: 0 },
  uSurge: { value: 0 }, uSpin: { value: 0 }, uFlashA: { value: new THREE.Vector4(0, 1, 0, 0) }, uFlashB: { value: new THREE.Vector4(0, 1, 0, 0) }, uSpill: { value: 0 }, uSpillCol: { value: C('#BFD4FF') },
};
/** Sky gradient without discs or clouds, for reflections. Needs uZenith uMid uHorizon. */
export const SKY_GLSL = /* glsl */`
uniform vec3 uZenith, uMid, uHorizon, uHazeSun, uKeyDir; uniform float uHazeSunAmt;
vec3 fkGrad(vec3 d){ float t = clamp(d.y, 0.0, 1.0); vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.26, t)); return mix(c, uZenith, smoothstep(0.12, 0.78, t)); }
vec3 fkHorizon(vec3 d){ float s = max(dot(d, uKeyDir), 0.0); s *= s; s = s * s * (0.35 + 0.65 * s * s); return mix(uHorizon, uHazeSun, s * uHazeSunAmt); }
`;
const DOME_V = 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * 0.999999; }';
const DOME_F = /* glsl */`
varying vec3 vD; ${SKY_GLSL}
uniform sampler2D uNoise; uniform float uTime, uSunDisc, uMoon, uStars, uDeck, uCirrus, uSkyFog, uSurge, uSpin, uSpill; uniform vec2 uDeckOff;
uniform vec3 uSunPos, uSunCol, uMoonPos, uCloudLit, uDeckLit, uDeckShade, uSpillCol; uniform vec4 uFlashA, uFlashB;
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float spark(vec3 d, vec4 f, float tight){ return f.w * pow(max(dot(d, f.xyz), 0.0), tight); }
void main(){
  vec3 d = normalize(vD); float y = max(d.y, 0.0); vec3 c = fkGrad(d); float band = exp(-y * 11.0) * 0.92 + 0.08 * exp(-y * 3.0);
  if (uStars > 0.01 && d.y > 0.02) {
    vec3 p = d * 82.0, i = floor(p), f = fract(p) - 0.5; float h = h31(i), k = fract(h * 91.7); vec3 o = (vec3(k, fract(h * 37.3), fract(h * 57.1)) - 0.5) * 0.5; float r = length(f - o);
    float tw = 0.72 + 0.28 * sin(uTime * (1.0 + k * 2.0) + h * 60.0); float s = step(0.955, h) * smoothstep(0.085 + 0.13 * k * k * k, 0.015, r) * (0.55 + 2.1 * k * k) * tw;
    float m = pow(clamp(1.0 - abs(dot(d, normalize(vec3(0.45, 0.35, 0.82)))) * 2.1, 0.0, 1.0), 2.0) * texture2D(uNoise, d.xz * 0.9 + 0.2).g;   // pale river of stars
    c += uStars * (s * mix(vec3(1.0, 0.86, 0.72), vec3(0.75, 0.86, 1.0), k) + m * vec3(0.10, 0.12, 0.20)) * smoothstep(0.02, 0.35, d.y);
  }
  float sd = max(dot(d, uSunPos), 0.0), up = smoothstep(-0.06, 0.03, uSunPos.y) * uSunDisc;
  c += uSunCol * up * (0.10 * pow(sd, 6.0) + 0.22 * pow(sd, 42.0) + 0.5 * pow(sd, 520.0));
  c = mix(c, uSunCol * 5.0 + 1.6, up * smoothstep(0.99925, 0.99945, sd));
  if (uMoon > 0.01) { float md = max(dot(d, uMoonPos), 0.0); vec3 q = d - uMoonPos * md; vec3 mx = normalize(cross(vec3(0,1,0), uMoonPos)), my = cross(uMoonPos, mx); vec2 mp = vec2(dot(q, mx), dot(q, my)) / 0.036; float r = length(mp);
    float disc = smoothstep(1.0, 0.95, r), lit = smoothstep(-0.12, 0.10, 1.02 - length(mp - vec2(-0.62, 0.36)) ) ; float sea = smoothstep(0.42, 0.62, texture2D(uNoise, mp * 0.13 + 0.37).r);
    vec3 mc = mix(vec3(1.25, 1.22, 1.08), vec3(0.86, 0.90, 1.0), sea); c = mix(c, mix(c + 0.05, mc * 1.15, lit), disc * uMoon); c += uMoon * vec3(0.42, 0.52, 0.85) * (0.16 * pow(md, 60.0) + 0.42 * pow(md, 900.0) * (1.0 - disc)); }
  vec2 pl = d.xz / (y + 0.20);
  if (uCirrus > 0.01) { vec2 q = mat2(0.86, 0.50, -0.50, 0.86) * pl; float w = texture2D(uNoise, q * vec2(0.035, 0.16) + uDeckOff * 0.18).r, w2 = texture2D(uNoise, q * vec2(0.09, 0.62) + 0.31 + uDeckOff * 0.22).b; float s = smoothstep(0.50, 0.78, w * 0.68 + w2 * 0.34);
    c = mix(c, uCloudLit, s * uCirrus * 0.62 * smoothstep(0.06, 0.4, y)); }
  if (uDeck > 0.01) { vec2 q = d.xz / (y + 0.13); vec2 o = uDeckOff; float a = texture2D(uNoise, q * 0.060 + o * 0.55).g, b = texture2D(uNoise, q * 0.155 + o * 0.9 + 0.4).r; float e = mix(0.5, texture2D(uNoise, q * 0.47 - o * 1.3).b, smoothstep(0.10, 0.50, y)); float n = a * 0.62 + b * 0.31 + e * 0.07;
    vec2 sh = normalize(uKeyDir.xz + 0.001) * 0.028; float a2 = texture2D(uNoise, q * 0.060 + o * 0.55 + sh).g, b2 = texture2D(uNoise, q * 0.155 + o * 0.9 + 0.4 + sh * 1.6).r; float l = clamp((n - a2 * 0.62 - b2 * 0.31 - 0.035) * 3.6 + 0.5 + (n - 0.5) * 0.5, 0.0, 1.0);
    l = smoothstep(0.26, 0.42, l) * 0.55 + smoothstep(0.54, 0.68, l) * 0.45; float k = smoothstep(1.02 - uDeck * 1.02, 1.22 - uDeck * 1.02, n + 0.18); vec3 dc = mix(uDeckShade, uDeckLit, l);
    dc += uDeckLit * (spark(d, uFlashA, 14.0) + spark(d, uFlashB, 14.0)) * (0.35 + n); c = mix(c, dc, k); }
  if (uSurge > 0.004) {                                            // the wheel: spiral arms of thunderhead round an amber eye, high over the pitch
    vec3 ax = normalize(vec3(0.0, 1.0, -0.42)); vec3 e1 = vec3(1.0, 0.0, 0.0), e2 = cross(ax, e1); float r = acos(clamp(dot(d, ax), -1.0, 1.0)), an = atan(dot(d, e2), dot(d, e1));
    float tw = an + uSpin + 0.62 / (r + 0.34); vec2 dr = vec2(cos(tw), sin(tw)), q = dr * (r * 0.78 + 0.05), ln = vec2(cos(tw + 0.11), sin(tw + 0.11)) * (r * 0.78 + 0.018);
    float arm = 0.5 + 0.5 * sin(tw * 3.0 - r * 2.2 + texture2D(uNoise, q * 0.4).r * 2.0);
    float n = texture2D(uNoise, q * 0.66).g * 0.50 + texture2D(uNoise, q * 1.55 + 0.23).g * 0.26 + texture2D(uNoise, q * 5.2).r * 0.07 + arm * 0.22, m = texture2D(uNoise, ln * 0.66).g * 0.50 + texture2D(uNoise, ln * 1.55 + 0.23).g * 0.26 + texture2D(uNoise, ln * 5.2).r * 0.07 + arm * 0.22;
    float near = smoothstep(1.35, 0.30, r), l = clamp((n - m) * 3.6 + 0.24 + (n - 0.56) * 1.15 + near * 0.10, 0.0, 1.0); vec3 deep = vec3(0.026, 0.005, 0.026), claret = vec3(0.125, 0.012, 0.038), rose = vec3(0.330, 0.042, 0.056), amber = vec3(1.0, 0.45, 0.10);
    vec3 s = mix(deep, claret, smoothstep(0.08, 0.26, l)); s = mix(s, rose, smoothstep(0.38, 0.50, l) * (0.35 + 0.65 * arm)); s = mix(s, mix(rose * 1.6, amber, 0.20 + 0.70 * near), smoothstep(0.66, 0.74, l) * arm * (0.20 + 0.65 * near));
    float eye = smoothstep(0.40, 0.14, r + (n - 0.62) * 0.60); s = mix(s, vec3(1.0, 0.62, 0.22) * 1.05, eye * 0.92); s += amber * 0.20 * exp(-r * 2.4);
    float fl = spark(d, uFlashA, 22.0) + spark(d, uFlashB, 22.0); s += vec3(1.0, 0.60, 0.26) * fl * smoothstep(0.34, 0.74, n) * 1.35;
    s = mix(s, vec3(0.19, 0.026, 0.045), exp(-y * 5.0) * 0.8); c = mix(c, s * 0.80, uSurge); band *= 1.0 - uSurge * 0.72; }
  c = mix(c, fkHorizon(d), max(band, uSkyFog * (0.62 + 0.38 * exp(-y * 3.2)))); 
  c += uSpillCol * uSpill * (0.30 * exp(-y * 5.0) + 0.05);
  gl_FragColor = vec4(c, 1.0);
}`;

// ── cumulus: each cloud is a heap of several hundred spheres baked to normals once, then lit live by the sun ───────
const CELLS = 8, CW = 1024, CH = 512;                             // 2×4 atlas
// Each cloud is a flat base with a few domes standing on it: [x 0..2, half width, height 0..0.85]. Round puffs fill the outline, the lower ones in front, so round tops peek over each other.
// k = how much wider than tall a puff is drawn, which undoes the stretch of the card the cell is shown on.
const SHAPES = [
  { k: 1.10, d: [[0.98, 0.86, 0.34], [0.74, 0.42, 0.62], [1.14, 0.40, 0.76], [1.50, 0.30, 0.42], [0.42, 0.28, 0.34]] },
  { k: 1.10, d: [[1.00, 0.88, 0.30], [0.56, 0.34, 0.56], [0.90, 0.36, 0.42], [1.34, 0.42, 0.74], [1.66, 0.22, 0.32]] },
  { k: 1.10, d: [[1.04, 0.80, 0.28], [1.22, 0.42, 0.66], [0.80, 0.34, 0.46], [1.52, 0.26, 0.40]] },
  { k: 0.78, d: [[1.00, 0.88, 0.20], [0.56, 0.34, 0.32], [1.10, 0.40, 0.40], [1.54, 0.26, 0.26]] },
  { k: 0.86, d: [[1.00, 0.66, 0.22], [0.88, 0.36, 0.46], [1.26, 0.28, 0.32]] },
  { k: 0.80, d: [[1.02, 0.80, 0.20], [0.66, 0.30, 0.36], [1.30, 0.36, 0.46]] },
  { k: 1.85, d: [[1.00, 0.92, 0.42], [0.58, 0.42, 0.66], [1.08, 0.50, 0.84], [1.56, 0.34, 0.60]] },
  { k: 1.85, d: [[1.00, 0.92, 0.44], [0.48, 0.36, 0.76], [0.98, 0.44, 0.62], [1.42, 0.46, 0.82]] },
];
function heap(kind, seed) { // → flat [x, y, z, r, centre x, y, z, k]
  const r = makeRng(seed), P = [], { k, d } = SHAPES[kind], base = 0.12, cap = (c, x) => { const t = Math.abs(x - c[0]) / c[1]; return t < 1 ? c[2] * Math.pow(1 - Math.pow(t, 2.3), 0.62) : 0; };
  const top = (x) => { let h = 0; for (const c of d) h = Math.max(h, cap(c, x)); return h; }, dome = (x) => { let q = d[0], h = -1; for (const c of d) { const v = cap(c, x); if (v > h) { h = v; q = c; } } return q; };
  const put = (x, y, R) => { const c = dome(x); P.push(x, y, 0.34 - y * 0.42 + r.range(-0.05, 0.05), R, c[0] + (x - c[0]) * 0.25, base + c[2] * 0.30, 0.02, k); };
  const billows = (x, y, R, n, lo, hi) => { for (let i = 0; i < n; i++) { const a = r.range(0.06, 0.94) * Math.PI, q = R * r.range(lo, hi); put(x + Math.cos(a) * R * 0.80 * k, y + Math.sin(a) * R * 0.80, q); } };
  for (let y = base + 0.02, row = 0; y < 0.95; y += 0.062, row++) for (let x = 0.08 + (row % 2) * 0.05 * k; x < 1.92; x += 0.098 * k) {
    const px = x + r.range(-0.035, 0.035) * k, py = y + r.range(-0.02, 0.02), room = base + top(px) - py, side = Math.min(top(px - 0.12 * k), top(px + 0.12 * k)) + base - py; if (room < 0.03) continue;
    const R = Math.min(0.036 + 0.40 * Math.min(room, Math.max(0.02, side) + 0.05), 0.17) * r.range(0.55, 1.18); if (room > 0.24 && r() < 0.22) continue; put(px, py, R); billows(px, py, R, room < 0.2 ? 5 : 2, 0.30, 0.52); }
  return new Float32Array(P);
}
function bakeClouds(renderer) {
  const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, ss = 2, rt = (w, h) => new THREE.WebGLRenderTarget(w, h, { ...HF, depthBuffer: false });
  const tmp = new THREE.WebGLRenderTarget(CW * ss, CH * ss, HF), a1 = rt(CW, CH), a2 = rt(CW, CH), b1 = rt(CW >> 2, CH >> 2), b2 = rt(CW >> 2, CH >> 2); const atlas = new THREE.WebGLRenderTarget(CW * 2, CH * 4, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false }); atlas.texture.anisotropy = 4;
  const cam = new THREE.OrthographicCamera(0, 2, 1, 0, -3, 3), sc = new THREE.Scene(), quad = new THREE.PlaneGeometry(2, 2), VS = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', flat = { depthTest: false, depthWrite: false, vertexShader: VS };
  const puff = new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 iP, iL; varying vec2 v, vP; varying float vZ, vR; varying vec3 vL; void main(){ v = position.xy; vZ = iP.z; vR = iP.w; vL = iL.xyz; vP = iP.xy + position.xy * iP.w * vec2(iL.w, 1.0); gl_Position = projectionMatrix * vec4(vP, 0.0, 1.0); }',
    fragmentShader: 'varying vec2 v, vP; varying float vZ, vR; varying vec3 vL; void main(){ float r2 = dot(v, v); if (r2 > 1.0) discard; float nz = sqrt(1.0 - r2), z = vZ + nz * vR; gl_FragDepth = clamp(0.5 - z * 0.45, 0.0, 1.0); vec3 n = normalize(vec3(v, nz) * 0.60 + normalize(vec3(vP, z) - vL) * 0.50); gl_FragColor = vec4(n.xy, z + 1.0, 1.0); }' });
  const blur = new THREE.ShaderMaterial({ ...flat, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, fragmentShader: 'varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec4 s = vec4(0.0); float k = 0.0; for (int i = -8; i <= 8; i++) { float x = float(i), w = exp(-x * x * 0.045); s += texture2D(t, v + d * x) * w; k += w; } gl_FragColor = s / k; }' });
  const fin = new THREE.ShaderMaterial({ ...flat, uniforms: { t: { value: tmp.texture }, tS: { value: a2.texture }, tW: { value: b2.texture }, uNoise: { value: noiseTexture() }, uCell: { value: 0 } },
    // normal (a little softened), crease (nearer or further than its neighbourhood), and a smooth coverage ramp with a wispy foot
    fragmentShader: /* glsl */`varying vec2 v; uniform sampler2D t, tS, tW, uNoise; uniform float uCell; void main(){ vec2 px = vec2(1.0 / ${CW}.0, 1.0 / ${CH}.0); vec4 s = vec4(0.0); vec2 o = v + (vec2(texture2D(uNoise, v * vec2(1.3, 0.7) + uCell * 0.31).r, texture2D(uNoise, v * vec2(1.3, 0.7) + uCell * 0.31 + 0.5).r) - 0.5) * vec2(0.030, 0.050);   // a loose hand: nothing inside stays a perfect circle
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { s += texture2D(t, o + vec2(i, j) * px * 1.6) * exp(-float(i * i + j * j) * 0.22); } vec4 b = texture2D(tS, o), w = texture2D(tW, o); float cov = texture2D(tS, mix(v, o, 0.5)).w; vec2 n = mix(b.xy / max(b.w, 0.02), s.xy / max(s.w, 0.001), step(0.02, s.w) * 0.45); n = mix(n, w.xy / max(w.w, 0.05), 0.30);
      float z = s.w > 0.02 ? s.z / s.w : b.z / max(b.w, 0.02), crease = clamp(0.5 + (z - w.z / max(w.w, 0.02)) * 2.6, 0.0, 1.0); vec2 q = v * vec2(2.2, 1.1) + uCell * 0.17; float nb = texture2D(uNoise, q).r * 0.7 + texture2D(uNoise, q * 2.7).r * 0.3;
      gl_FragColor = vec4(n * 0.5 + 0.5, crease, cov * smoothstep(0.09, 0.25, v.y + (nb - 0.5) * 0.16)); }` });
  const fs = new THREE.Mesh(quad, fin); fs.frustumCulled = false; const s2 = new THREE.Scene(); s2.add(fs);
  const soften = (from, mid, to, stepPx) => { fs.material = blur; const d = blur.uniforms.d.value; blur.uniforms.t.value = from.texture; d.set(stepPx / to.width, 0); renderer.setRenderTarget(mid); renderer.render(s2, cam); blur.uniforms.t.value = mid.texture; d.set(0, stepPx / to.height); renderer.setRenderTarget(to); renderer.render(s2, cam); };
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.autoClear = false; renderer.setClearColor(0, 0);
  for (let k = 0; k < CELLS; k++) { const P = heap(k, 100 + k * 7), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad.attributes.position); g.setIndex(quad.index); const ib = new THREE.InstancedInterleavedBuffer(P, 8); g.setAttribute('iP', new THREE.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('iL', new THREE.InterleavedBufferAttribute(ib, 4, 4)); g.instanceCount = P.length / 8; const m = new THREE.Mesh(g, puff); m.frustumCulled = false; sc.add(m);
    renderer.setRenderTarget(tmp); renderer.clear(); renderer.render(sc, cam); sc.remove(m); g.dispose(); soften(tmp, a1, a2, 1.0); soften(a2, b1, b2, 1.4); soften(b2, b1, b2, 1.4); fs.material = fin;
    fin.uniforms.uCell.value = k; atlas.viewport.set((k % 2) * CW, Math.floor(k / 2) * CH, CW, CH); atlas.scissor.copy(atlas.viewport); atlas.scissorTest = true; atlas.texture.generateMipmaps = k === CELLS - 1; renderer.setRenderTarget(atlas); if (k === 0) { atlas.scissorTest = false; renderer.setRenderTarget(atlas); renderer.clear(); atlas.scissorTest = true; renderer.setRenderTarget(atlas); } renderer.render(s2, cam); }
  renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.setClearColor(cc, ca); for (const o of [tmp, a1, a2, b1, b2, puff, blur, fin, quad]) o.dispose(); return atlas;
}
// Placed by hand, far to near: [azimuth° (0 = north, 90 = east), base elevation°, width°, height°, cell, appears above this cover, flip]
const FLOCK = [
  [8, 1.0, 20, 6, 3, 0.10, 0], [38, 1.2, 17, 7, 5, 0.22, 1], [66, 0.8, 22, 7, 3, 0.15, 1], [97, 1.0, 16, 7, 4, 0.30, 0], [128, 1.1, 21, 7, 3, 0.12, 0], [160, 0.9, 18, 8, 2, 0.25, 1], [192, 1.0, 22, 7, 3, 0.18, 1], [224, 1.1, 17, 7, 5, 0.28, 0], [255, 0.9, 21, 8, 1, 0.15, 0], [286, 1.0, 19, 7, 3, 0.2, 1], [316, 1.1, 16, 7, 4, 0.3, 0], [343, 0.9, 19, 8, 2, 0.12, 0],
  [25, 4.5, 46, 25, 0, 0.32, 0], [82, 4.0, 40, 21, 1, 0.40, 1], [140, 4.5, 44, 24, 0, 0.35, 1], [205, 4.0, 42, 22, 2, 0.45, 0], [262, 4.5, 47, 25, 1, 0.34, 0], [322, 4.0, 42, 23, 0, 0.42, 1],
  [2, 20, 22, 9, 4, 0.55, 0], [56, 26, 26, 10, 5, 0.62, 1], [112, 22, 24, 10, 2, 0.58, 0], [176, 27, 25, 10, 5, 0.6, 0], [236, 23, 24, 10, 4, 0.56, 1], [296, 28, 27, 11, 5, 0.6, 0], [334, 37, 24, 11, 4, 0.7, 1], [90, 42, 26, 12, 5, 0.75, 0],
];
const TOWERS = [[0, 1.5, 40, 38, 6, 0], [48, 1, 46, 32, 7, 1], [92, 1.5, 38, 36, 6, 1], [138, 1, 46, 34, 7, 0], [184, 1.5, 40, 38, 6, 0], [230, 1, 47, 33, 7, 0], [276, 1.5, 39, 37, 6, 1], [318, 1, 45, 32, 7, 1]];
const CLOUD_V = /* glsl */`
attribute vec4 iA, iB; uniform float uCover, uTower, uDrift, uSurge, uSpin; varying vec2 vUv, vCell; varying vec4 vL; varying vec3 vDir; varying vec4 vK;
void main(){
  float tower = step(1.5, iB.w); float az = iA.x + mix(uDrift * (0.7 + 0.6 * iB.z), uDrift - uSpin * 0.55 * uSurge, tower); float el = iA.y; float grow = mix(1.0, 0.55 + 0.45 * uTower, tower);
  float vis = mix(smoothstep(iB.y - 0.10, iB.y + 0.08, uCover) * (1.0 - uTower * 0.85), uTower, tower); vec3 c = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)); vec3 r = normalize(vec3(cos(az), 0.0, sin(az))), u = normalize(cross(r, c));
  vec2 q = position.xy; float s = 0.9 + 0.1 * vis; vec3 p = c + r * q.x * iA.z * s + u * (q.y + 0.72) * iA.w * grow * s; if (vis < 0.004) p = vec3(0.0);
  float fl = mod(iB.w, 2.0) * 2.0 - 1.0; vUv = vec2(q.x * 0.5 * fl + 0.5, q.y * 0.5 + 0.5); vCell = vec2(mod(iB.x, 2.0), floor(iB.x / 2.0)); vL = vec4(fl, el, tower, vis); vDir = p; vK = vec4(r, iB.z);
  vec4 g = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0); gl_Position = g.xyww; gl_Position.z = g.w * 0.999998; }`;
const CLOUD_F = /* glsl */`
varying vec2 vUv, vCell; varying vec4 vL; varying vec3 vDir; varying vec4 vK; ${SKY_GLSL}
uniform sampler2D uAtlas, uNoise; uniform vec3 uCloudLit, uCloudShade, uCloudRim, uDeckLit, uDeckShade; uniform vec4 uFlashA, uFlashB; uniform float uTime, uSkyFog, uDeck, uSurge;
void main(){
  vec3 d = normalize(vDir), r = vK.xyz, u = normalize(cross(r, d)); vec2 q = vUv; float sd = vK.w * 7.0;
  vec2 w = vec2(texture2D(uNoise, q * vec2(1.6, 0.8) + sd + uTime * 0.0035).r, texture2D(uNoise, q * vec2(1.6, 0.8) + sd + 0.5 - uTime * 0.003).r) - 0.5;
  q += w * vec2(0.012, 0.020); vec2 uv = (vCell + clamp(q, 0.004, 0.996)) / vec2(2.0, 4.0); vec4 t = texture2D(uAtlas, uv); float dens = t.a, aa = max(fwidth(dens), 0.13);
  float top = smoothstep(0.16, 0.46, vUv.y), a = mix(smoothstep(0.06, 0.72, dens), smoothstep(0.46 - aa, 0.46 + aa, dens), top); if (a < 0.004) discard;
  vec2 n2 = (t.xy * 2.0 - 1.0) * vec2(vL.x, 1.0); vec3 n = vec3(n2, sqrt(max(0.0, 1.0 - dot(n2, n2)))); n.xy += w * 0.35; vec3 L = vec3(dot(uKeyDir, r), dot(uKeyDir, u), -dot(uKeyDir, d)); L = mix(L, vec3(-0.34, 0.86, 0.38), vL.z * 0.72);
  // Lit mostly from above whatever the sun does, so rows of round tops catch the light and the undersides melt together
  float back = smoothstep(0.1, 0.9, -L.z); vec3 Lp = normalize(vec3(L.x * 0.62, max(L.y, 0.0) * 0.8 + 0.42, max(L.z, -0.18) * 0.7 + 0.16)); vec2 side = vec2((vUv.x - 0.5) * vL.x * 1.1, vUv.y - 0.40); float ndl = dot(n, Lp) * 0.62 + (t.b - 0.5) * 0.42 + dot(side, Lp.xy) * 0.95 + w.y * 0.16;
  ndl -= vL.z * 0.10 + (1.0 - smoothstep(0.14, 0.44, vUv.y + w.x * 0.10)) * 0.26; float k1 = smoothstep(-0.10, 0.20, ndl), k2 = smoothstep(0.24, 0.46, ndl), k3 = smoothstep(0.56, 0.82, ndl); vec3 lit = mix(uCloudLit, uDeckLit, uDeck * 0.9), sh = mix(uCloudShade, uDeckShade, uDeck * 0.9);
  if (vL.z > 0.5) { vec3 dl = mix(uDeckLit * 0.86, vec3(0.42, 0.068, 0.060), uSurge), ds = mix(uDeckShade * 0.55, vec3(0.038, 0.005, 0.026), uSurge); lit = dl; sh = ds; }
  vec3 mid = mix(sh, lit, 0.52); if (vL.z > 0.5 && uSurge > 0.0) mid = mix(mid, vec3(0.20, 0.018, 0.045), uSurge); vec3 c = mix(mix(sh * 0.93, mid, k1), lit, k2); c = mix(c, mix(lit * 1.05 + 0.015, vec3(0.86, 0.38, 0.095), uSurge * step(0.5, vL.z)), k3 * mix(0.7, 0.9, uSurge));
  c *= mix(1.0, mix(0.62, 1.08, smoothstep(0.10, 0.80, vUv.y)), vL.z * (1.0 - uSurge * 0.5)); float edge = 1.0 - smoothstep(0.50, 0.96, dens); c = mix(c, uCloudRim * 1.18, edge * (0.25 + 0.75 * k1) * (0.22 + 0.9 * back) * (1.0 - 0.6 * vL.z)); 
  float fl = uFlashA.w * pow(max(dot(d, uFlashA.xyz), 0.0), 26.0) + uFlashB.w * pow(max(dot(d, uFlashB.xyz), 0.0), 26.0); c += mix(vec3(0.72, 0.80, 1.0), vec3(1.0, 0.58, 0.24), uSurge) * fl * (0.25 + t.b) * vL.z * 0.9;
  float low = exp(-max(d.y, 0.0) * mix(7.5, 5.0, vL.z)); float hz = clamp(low * mix(0.86, 0.50, vL.z) + (1.0 - top) * 0.30, 0.0, 1.0); c = mix(c, fkHorizon(d), hz * (1.0 - uSurge * vL.z * 0.55)); c = mix(c, fkHorizon(d), uSkyFog * 0.97);
  a *= vL.w * (1.0 - smoothstep(0.30, 0.92, uDeck) * (1.0 - vL.z)) * smoothstep(0.0, 0.03, d.y + 0.004); gl_FragColor = vec4(c, a);
}`;

export class Sky {
  constructor(renderer, scene) {
    skyU.uNoise.value = noiseTexture(); this.group = new THREE.Group(); this.group.name = 'sky'; this.drift = 0;
    const flat = { depthWrite: false, depthTest: true, fog: false, toneMapped: false };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: DOME_V, fragmentShader: DOME_F, side: THREE.BackSide, ...flat })); this.dome.renderOrder = 900; // after opaque geometry, so hidden sky costs nothing
    this.atlas = bakeClouds(renderer); const n = FLOCK.length + TOWERS.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = Math.PI / 180;
    TOWERS.forEach(([az, el, w, h, c, f], i) => { A.set([az * D, el * D, Math.tan(w * D / 2), Math.tan(h * D / 2), ], i * 4); B.set([c, 0, i * 0.11, 2 + f], i * 4); });
    FLOCK.forEach(([az, el, w, h, c, th, f], k) => { const i = k + TOWERS.length; A.set([az * D, el * D, Math.tan(w * D / 2), Math.tan(h * D / 2)], i * 4); B.set([c, th, (k * 0.37) % 1, f], i * 4); });
    const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
    this.cu = { ...skyU, uAtlas: { value: this.atlas.texture }, uDrift: { value: 0 } };
    this.clouds = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.cu, vertexShader: CLOUD_V, fragmentShader: CLOUD_F, transparent: true, side: THREE.DoubleSide, ...flat })); this.clouds.renderOrder = -100;
    this.bolts = []; for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: boltTexture(i), transparent: true, blending: THREE.AdditiveBlending, fog: false, ...flat })); m.visible = false; m.renderOrder = -90; m.frustumCulled = false; m.userData.t = 9; this.bolts.push(m); this.group.add(m); }
    for (const m of [this.dome, this.clouds]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; this.group.add(m); } scene.add(this.group); this._b = 0; this.fa = 0; this.fb = 0;
  }
  /** A forked bolt on the horizon at azimuth az (radians, 0 = north), or only a glow inside the clouds when `strike` is false. */
  flash(az, el, power, strike) {
    const s = this._b++ % 2, v = s ? skyU.uFlashB.value : skyU.uFlashA.value; v.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el), 0); if (s) this.fb = power; else this.fa = power;
    if (strike) { const m = this.bolts[s]; m.userData.t = 0; m.userData.az = az; m.userData.p = power; m.material.color.setRGB(2.6, 3.0, 4.2); m.userData.flip = Math.sin(az * 57) > 0 ? 1 : -1; }
  }
  update(dt, camera) {
    this.drift += dt * 0.0011; this.cu.uDrift.value = this.drift; const fl = (t) => (t > 0 ? Math.max(0, t) : 0);
    this.fa = fl(this.fa - dt * (this.fa > 0.55 ? 6 : 2.6)); this.fb = fl(this.fb - dt * (this.fb > 0.55 ? 6 : 2.6)); const t = skyU.uTime.value; skyU.uFlashA.value.w = this.fa * (0.7 + 0.3 * Math.sin(t * 61)); skyU.uFlashB.value.w = this.fb * (0.7 + 0.3 * Math.sin(t * 53));
    for (const m of this.bolts) { const u = m.userData; if (u.t > 0.42) { m.visible = false; continue; } u.t += dt; m.visible = true; const R = 780, h = 330; m.position.set(camera.position.x + Math.sin(u.az) * R, camera.position.y * 0.3 + h * 0.46, camera.position.z - Math.cos(u.az) * R); m.scale.set(h * 0.5 * u.flip, h, 1); m.rotation.set(0, -u.az, 0); m.material.opacity = clamp(u.p) * (1 - smooth(0.05, 0.42, u.t)) * (u.t > 0.09 && u.t < 0.14 ? 0.35 : 1); m.material.side = THREE.DoubleSide; }
  }
  dispose() { this.group.removeFromParent(); this.atlas.dispose(); for (const m of [this.dome, this.clouds, ...this.bolts]) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }
}
function boltTexture(seed) {
  const W = 256, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), r = makeRng(900 + seed * 31); c.lineCap = c.lineJoin = 'round';
  const path = (x, y, len, lean, w, depth) => { const pts = [[x, y]]; const end = y + len; while (y < end) { y += r.range(12, 30); x += r.range(-17, 17) + lean; pts.push([x, y]); if (depth && r() < 0.24) path(x, y, len * r.range(0.16, 0.34), lean + r.pick([-7, 7]) * r.range(0.7, 1.3), w * 0.5, depth - 1); }
    for (const [lw, a, col] of [[w * 9, 0.06, '120,150,255'], [w * 4, 0.16, '150,180,255'], [w, 1, '255,255,255']]) { c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); } };
  path(W / 2, 4, H * 0.94, 0, 4, 2); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
