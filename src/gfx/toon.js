// House cel shader. Everything solid in the game uses toon(); creatures/people/hero props also get addOutline().
import * as THREE from 'three';
/** Shared uniforms: gfx/environment.js drives these every frame. */
export const toonGlobals = {
  uTime: { value: 0 },
  uRimColor: { value: new THREE.Color('#FFE9C4') }, uRimStrength: { value: 0.35 },
  uSunDirView: { value: new THREE.Vector3(0.4, 0.8, 0.4) },         // sun direction in VIEW space
  uWind: { value: new THREE.Vector3(1, 0.3, 0.5) },                 // x,z direction * strength, y gust
  uHazeSun: { value: new THREE.Color('#FFE2B0') }, uHazeAmount: { value: 0.35 },
  uSnow: { value: 0 }, uWet: { value: 0 },                          // 0..1, eased: how much snow lies, how wet things are. Ground and grass shaders declare and read these two themselves
  uClime: { value: new THREE.Vector4() },                           // the same pair packed for toon(): snow, wet, grey-day muting, 1 outdoors (Rimefell keeps its snow in any weather)
  uSkyWet: { value: new THREE.Color('#CFE6F0') },                   // what a wet surface reflects
  uEdge: { value: new THREE.Color(0.1, 0.1, 0.1) }, uFill: { value: new THREE.Color(0.1, 0.1, 0.1) },   // people and creatures: a soft rim all round, and light in the shadows so faces read
};
const PARS = /* glsl */`
uniform float uTime; uniform vec3 uRimColor; uniform float uRimStrength; uniform vec3 uSunDirView; uniform vec3 uHazeSun; uniform float uHazeAmount;
uniform vec4 uClime; uniform vec3 uSkyWet, uEdge, uFill; uniform float uActor, uSettle;
uniform float uSurge; uniform vec3 uSurgeColor; uniform float uFlash; uniform vec3 uFlashColor; uniform float uRimMul; uniform float uDissolve; uniform float uBands;
varying vec3 vObj;
float fk_band(float ndl){ // -1..1 → three soft-edged bands
  float w = max(fwidth(ndl), 0.012);
  float a = smoothstep(-0.05 - w, 0.05 + w, ndl);
  float b = smoothstep(0.42 - w, 0.50 + w, ndl);
  return a * 0.80 + b * 0.20;
}
float fk_hash(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9898,78.233,37.719))) * 43758.5453); }
float fk_knot(vec3 p){ // glowing chalk knotwork: interlaced spirals wrapped round the body
  float ang = atan(p.x, p.z); float r = length(p.xz);
  float s1 = abs(fract(ang * 0.4775 + p.y * 1.35 - uTime * 0.12) - 0.5);
  float s2 = abs(fract(-ang * 0.4775 + p.y * 1.35 + 0.25) - 0.5);
  float ring = abs(fract(p.y * 0.9 + r * 0.8 - uTime * 0.18) - 0.5);
  float l = smoothstep(0.045, 0.02, s1) + smoothstep(0.045, 0.02, s2) * 0.8 + smoothstep(0.03, 0.012, ring) * 0.55;
  return clamp(l, 0.0, 1.0);
}
`;
// Snow lies on whatever faces up (first the flattest places, in patches), rain darkens it. Runs before lighting, so snow is lit like everything else.
const SETTLE = /* glsl */`
#ifdef USE_FOG
  float fkUp = dot(normal, viewMatrix[1].xyz), fkWet = 0.0;
  if (uSettle > 0.5 && uClime.w > 0.003) {
    vec3 wp = cameraPosition - vViewPosition * mat3(viewMatrix); float sn = max(uClime.x, smoothstep(21.5, 27.5, wp.y) * (1.0 - smoothstep(1.0, 1.35, length((wp.xz - vec2(-215.0, -85.0)) / vec2(74.0, 62.0))))) * uClime.w;
    if (sn > 0.004) { float nz = sin(wp.x * 2.3 + sin(wp.z * 1.9) * 1.4) * sin(wp.z * 2.7 + sin(wp.x * 1.3 + wp.y * 2.0) * 1.2) + 0.35 * sin(wp.x * 7.9 + wp.y * 3.0) * sin(wp.z * 8.3); float lim = mix(1.24, 0.36, sqrt(sn)), w = max(fwidth(fkUp), 0.05);
      float k = smoothstep(lim - w, lim + w, fkUp + nz * 0.10); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.72, 0.90), vec3(0.90, 0.94, 1.0), smoothstep(lim, lim + 0.22, fkUp + nz * 0.10)), k); }
    fkWet = uClime.y * uClime.w * (1.0 - sn); diffuseColor.rgb *= 1.0 - 0.22 * fkWet * smoothstep(-0.9, 0.5, fkUp);
  }
#endif
#include <lights_toon_fragment>`;
/**
 * toon({ color, map, vertexColors, emissive, emissiveIntensity, transparent, opacity, side, alphaTest, rim=1, bands=1, flat=false })
 * actor=1: people and creatures (own rim and fill light, never snowed on, never muted). settle=0: weather leaves no mark; ground, grass and water lay their own.
 * Per-material uniforms live in mat.userData.u : uSurge, uSurgeColor, uFlash, uFlashColor, uRimMul, uDissolve, uSettle
 * Extend a material's shader by passing `patch(shader)`; it runs after ours and must be paired with a unique `key`.
 */
const BARE = /^(ground|grass|water|falls|lockwater|pitch|den|crowd|cloth)/;
export function toon(o = {}) {
  const { rim = 1, bands = 1, patch = null, key = '', flat = false, actor = 0, settle = actor || BARE.test(key) ? 0 : 1, ...rest } = o;
  const mat = new THREE.MeshToonMaterial(rest); if (flat) mat.flatShading = true;
  const u = { uSurge: { value: 0 }, uSurgeColor: { value: new THREE.Color('#FFE3A0') }, uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color('#ffffff') }, uRimMul: { value: rim }, uDissolve: { value: 0 }, uBands: { value: bands }, uActor: { value: actor }, uSettle: { value: settle } };
  mat.userData.u = u; mat.userData.toon = o;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, toonGlobals, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', PARS + 'vec3 getGradientIrradiance(vec3 n, vec3 l){ float d = dot(n,l); return vec3(mix(max(d,0.0), fk_band(d), uBands)); }')
      .replace('#include <lights_toon_fragment>', SETTLE)
      .replace('#include <opaque_fragment>', /* glsl */`
        vec3 fkV = normalize(vViewPosition); float fkF = 1.0 - clamp(dot(fkV, normal), 0.0, 1.0);
        float fkSide = clamp(dot(normal, uSunDirView) * 0.6 + 0.55, 0.0, 1.0);
        outgoingLight += uRimColor * diffuseColor.rgb * smoothstep(0.62, 0.78, fkF) * fkSide * uRimStrength * uRimMul;
        if (uActor > 0.5) { float fkLitK = dot(reflectedLight.directDiffuse, vec3(0.333)) / max(dot(diffuseColor.rgb, vec3(0.333)), 0.03), fkTop = smoothstep(-0.7, 0.7, dot(normal, viewMatrix[1].xyz));
          outgoingLight += diffuseColor.rgb * uFill * (1.0 - smoothstep(0.05, 0.75, fkLitK)) * (1.15 - 0.55 * fkF);
          outgoingLight += uEdge * (diffuseColor.rgb * 0.75 + 0.25) * smoothstep(0.52, 0.94, fkF) * (0.35 + 0.65 * fkTop) * uRimMul; }
        #ifdef USE_FOG
        else { float fkL = dot(outgoingLight, vec3(0.30, 0.59, 0.11)); outgoingLight = mix(outgoingLight, vec3(0.92, 1.0, 1.10) * fkL, uClime.z);     // under a grey sky the land loses colour, the cast does not
          if (fkWet > 0.004) outgoingLight += uSkyWet * fkWet * max(fkUp, 0.0) * (0.05 + 0.30 * smoothstep(0.55, 0.95, fkF)); }
        #endif
        if (uSurge > 0.001) { float k = fk_knot(vObj * 2.2) * uSurge;
          outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.06,0.98,0.90) + vec3(0.30,0.17,0.04) * smoothstep(0.35,1.0,fkF), uSurge);
          outgoingLight += uSurgeColor * k * (1.25 + 0.35 * sin(uTime * 5.0 + vObj.y * 6.0)); }
        outgoingLight = mix(outgoingLight, uFlashColor, uFlash);
        if (uDissolve > 0.001) { float h = fk_hash(vObj * 46.0); if (h < uDissolve) discard; outgoingLight += uSurgeColor * smoothstep(0.12, 0.0, h - uDissolve) * 1.5; }
        #include <opaque_fragment>`);
    patch?.(s);
  };
  mat.customProgramCacheKey = () => 'fk-toon-3|' + key;
  return mat;
}
/**
 * glow({ color, vertexColors, strength=1.6, facet=1 }): lit from inside. Faces keep their planes (deep tint turned away, pale core facing you), veins of light drift through the
 * body, edges catch a bright rim, and only the hottest part is above 1 and blooms. facet 0 = one flat colour. Far away it settles to that colour, so distant lamps stay lamps.
 */
export function glow(o = {}) {
  const { strength = 1.6, facet = 1, ...rest } = o; const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...rest }); m.color.multiplyScalar(strength);
  const u = { uFlash: { value: 0 }, uFlashColor: { value: new THREE.Color('#ffffff') }, uSurge: { value: 0 }, uFacet: { value: facet } }; m.userData.u = u;
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = toonGlobals.uTime; Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGN, vGV;').replace('#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )', '#if 1')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGN = transformedNormal; vGV = -mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uTime, uFlash, uFacet; uniform vec3 uFlashColor; varying vec3 vGN, vGV;')
      .replace('#include <opaque_fragment>', /* glsl */`
        { float gd = length(vGV); vec3 V = vGV / max(gd, 1e-4), N = dot(vGN, vGN) > 1e-6 ? normalize(vGN) : V; N *= dot(N, V) < 0.0 ? -1.0 : 1.0; float nv = clamp(dot(N, V), 0.0, 1.0);
          vec3 wn = N * mat3(viewMatrix), wv = V * mat3(viewMatrix), wp = cameraPosition - wv * gd;
          vec3 in1 = wp - wv * 0.22 + wn * 0.05; float vein = 0.5 + 0.5 * sin(in1.y * 8.0 + sin(in1.x * 5.3 + in1.y * 2.1) * 1.3 + sin(in1.z * 4.7 - uTime * 0.5) * 1.1);   // sampled inside the body, so it slides as you pass
          float k = clamp(dot(wn, vec3(0.42, 0.66, 0.62)) * 0.5 + 0.5, 0.0, 1.0); k = 0.55 * smoothstep(0.30, 0.52, k) + 0.45 * smoothstep(0.62, 0.86, k);          // two steps from the face's direction: this is what draws the facets
          float t = clamp(0.10 + 0.40 * k + 0.32 * smoothstep(0.35, 0.95, nv) + 0.24 * vein, 0.0, 1.0), rim = smoothstep(0.62, 0.96, 1.0 - nv);
          float top = max(max(outgoingLight.r, outgoingLight.g), max(outgoingLight.b, 1e-3)); vec3 hue = outgoingLight / top, deep = hue * hue * (0.55 + 0.45 * hue) * 0.62;
          vec3 c = mix(deep * min(top, 1.15), outgoingLight * 0.80, smoothstep(0.10, 0.62, t)); c = mix(c, mix(outgoingLight, vec3(top), 0.42) * 1.12, smoothstep(0.66, 0.98, t)); c += mix(hue, vec3(1.0), 0.35) * rim * 0.42 * min(top, 1.3);
          outgoingLight = mix(outgoingLight, c, uFacet * (1.0 - 0.75 * smoothstep(22.0, 60.0, gd))); outgoingLight = mix(outgoingLight, uFlashColor, uFlash); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'fk-glow-1'; return m;
}
const outlineCache = new Map();
/** Inverted-hull ink line; width in pixels at 1080p, fades to nothing by `far` metres. */
export function outlineMaterial({ width = 2.1, color = null, dark = 0.34, vertexColors = false, map = null, far = 70, skinned = false } = {}) {
  const k = [width, color, dark, vertexColors, map?.uuid, far].join('|'); if (outlineCache.has(k)) return outlineCache.get(k);
  const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors, map, color: color ?? '#ffffff' });
  m.onBeforeCompile = (s) => {
    s.uniforms.uW = { value: width }; s.uniforms.uDark = { value: color ? 1 : dark }; s.uniforms.uFar = { value: far };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uW; uniform float uFar;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_SKINNING
          vec3 fkN = normal;
        #else
          vec3 fkN = normal;
        #endif`)
      .replace('#include <project_vertex>', `
        #ifdef USE_SKINNING
          mat4 skM = mat4(0.0); skM += skinWeight.x*boneMatX; skM += skinWeight.y*boneMatY; skM += skinWeight.z*boneMatZ; skM += skinWeight.w*boneMatW;
          fkN = (bindMatrixInverse * skM * bindMatrix * vec4(fkN, 0.0)).xyz;
        #endif
        #ifdef USE_INSTANCING
          fkN = mat3(instanceMatrix) * fkN;
        #endif
        #include <project_vertex>
        vec3 fkVN = normalize(normalMatrix * fkN); float fkD = max(-mvPosition.z, 0.1);
        float fkW = uW * (1.0 - smoothstep(uFar * 0.45, uFar, fkD)) * min(1.0, 14.0 / fkD + 0.35);
        vec2 fkO = normalize(fkVN.xy + 1e-5) * length(fkVN.xy);
        gl_Position.xy += fkO * fkW / 540.0 * gl_Position.w * vec2(projectionMatrix[0][0] / projectionMatrix[1][1], 1.0);
        gl_Position.z += 0.0006 * gl_Position.w;`);
    if (!/skinbase_vertex/.test(s.vertexShader)) console.warn('outline: no skin base');
    // MeshBasicMaterial only includes skin bases when envmap/skinning is on; make sure they exist.
    s.vertexShader = s.vertexShader.replace(/#if defined \( USE_ENVMAP \) \|\| defined \( USE_SKINNING \)/, '#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDark;')
      .replace('#include <opaque_fragment>', 'float fkL = dot(outgoingLight, vec3(0.3,0.59,0.11)); outgoingLight = max(mix(vec3(fkL), outgoingLight, 1.35), 0.0) * uDark * vec3(0.92,0.86,1.06);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'fk-outline-3'; outlineCache.set(k, m); return m;
}
/** Adds an outline sibling for a Mesh / SkinnedMesh / InstancedMesh. Returns the outline mesh. */
export function addOutline(mesh, opts = {}) {
  const m = outlineMaterial({ vertexColors: !!mesh.geometry.attributes.color, map: mesh.material.map ?? null, ...opts }); let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, m); o.bind(mesh.skeleton, mesh.bindMatrix); o.frustumCulled = mesh.frustumCulled; }
  else if (mesh.isInstancedMesh) { o = new THREE.InstancedMesh(mesh.geometry, m, mesh.count); o.instanceMatrix = mesh.instanceMatrix; o.frustumCulled = mesh.frustumCulled; }
  else o = new THREE.Mesh(mesh.geometry, m);
  o.name = 'outline'; o.castShadow = o.receiveShadow = false; o.renderOrder = -1; o.position.copy(mesh.position); o.quaternion.copy(mesh.quaternion); o.scale.copy(mesh.scale);
  if (mesh.material.userData?.u?.uSettle) mesh.material.userData.u.uSettle.value = 0;   // whatever wears an ink line is a character or something in their hands: no snow on it
  mesh.parent?.add(o); mesh.userData.outline = o; return o;
}
/** Soft contact shadow for a flat quad on the ground (renderOrder 1). Blended but drawn with the solid things, after the ground and before actors (renderOrder 2), so it never lies over their feet. */
export const contactMaterial = (map) => new THREE.MeshBasicMaterial({ map, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
/**
 * Swap GLB materials for house materials by name: 'skin' toon+outline, 'eye' toon no outline no rim, 'glow' blooming.
 * gilded=true uses COLOR_1 (attribute color_1) as the vertex colour. Returns { mats, setSurge, setFlash, setDissolve }.
 */
export function applyActorMaterials(root, { gilded = false, outline = true, outlineWidth = 2.1 } = {}) {
  const mats = []; const meshes = []; root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const m of meshes) {
    const n = m.material?.name ?? 'skin'; let g = m.geometry;
    if (gilded && g.attributes.color_1) { const k = '_gild'; if (!g.userData[k]) { const c = g.clone(); c.setAttribute('color', g.attributes.color_1); g.userData[k] = c; } g = m.geometry = g.userData[k]; }
    const vc = !!g.attributes.color;
    if (n.startsWith('glow')) m.material = glow({ vertexColors: vc, strength: 1.9 });
    else if (n.startsWith('eye')) m.material = toon({ vertexColors: vc, rim: 0, actor: 1 });
    else m.material = toon({ vertexColors: vc, actor: 1 });
    m.material.name = n; mats.push(m.material); m.frustumCulled = false; m.castShadow = !n.startsWith('glow') && !n.startsWith('eye'); m.receiveShadow = n === 'skin'; m.renderOrder = 2;   // after the contact shadow, so feet stand on it
    if (outline && n === 'skin') addOutline(m, { width: outlineWidth }).renderOrder = 2;
  }
  const set = (k, v) => { for (const m of mats) if (m.userData.u?.[k]) m.userData.u[k].value = v; };
  const outs = () => { const r = []; root.traverse((o) => { if (o.name === 'outline') r.push(o); }); return r; };
  return { mats, setSurge: (v) => set('uSurge', v), setDissolve: (v) => { set('uDissolve', v); for (const o of outs()) o.visible = v < 0.02; for (const m of mats) if (m.isMeshBasicMaterial) m.visible = v < 0.5; },
    setFlash: (v, c) => { if (c) for (const m of mats) m.userData.u?.uFlashColor?.value.set(c); set('uFlash', v); } };
}
