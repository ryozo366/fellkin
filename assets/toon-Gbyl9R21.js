import{$ as e,Dt as t,M as n,Rt as r,lt as i,ot as a,st as o,zt as s}from"./index-D95gjN4X.js";var c={uTime:{value:0},uRimColor:{value:new n(`#FFE9C4`)},uRimStrength:{value:.35},uSunDirView:{value:new r(.4,.8,.4)},uWind:{value:new r(1,.3,.5)},uHazeSun:{value:new n(`#FFE2B0`)},uHazeAmount:{value:.35},uSnow:{value:0},uWet:{value:0},uClime:{value:new s},uSkyWet:{value:new n(`#CFE6F0`)},uEdge:{value:new n(.1,.1,.1)},uFill:{value:new n(.1,.1,.1)}},l=`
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
`,u=`
#ifdef USE_FOG
  float fkUp = dot(normal, viewMatrix[1].xyz), fkWet = 0.0;
  if (uSettle > 0.5 && uClime.w > 0.003) {
    vec3 wp = cameraPosition - vViewPosition * mat3(viewMatrix); float sn = max(uClime.x, smoothstep(21.5, 27.5, wp.y) * (1.0 - smoothstep(1.0, 1.35, length((wp.xz - vec2(-215.0, -85.0)) / vec2(74.0, 62.0))))) * uClime.w;
    if (sn > 0.004) { float nz = sin(wp.x * 2.3 + sin(wp.z * 1.9) * 1.4) * sin(wp.z * 2.7 + sin(wp.x * 1.3 + wp.y * 2.0) * 1.2) + 0.35 * sin(wp.x * 7.9 + wp.y * 3.0) * sin(wp.z * 8.3); float lim = mix(1.24, 0.36, sqrt(sn)), w = max(fwidth(fkUp), 0.05);
      float k = smoothstep(lim - w, lim + w, fkUp + nz * 0.10); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.62, 0.72, 0.90), vec3(0.90, 0.94, 1.0), smoothstep(lim, lim + 0.22, fkUp + nz * 0.10)), k); }
    fkWet = uClime.y * uClime.w * (1.0 - sn); diffuseColor.rgb *= 1.0 - 0.22 * fkWet * smoothstep(-0.9, 0.5, fkUp);
  }
#endif
#include <lights_toon_fragment>`,d=/^(ground|grass|water|falls|lockwater|pitch|den|crowd|cloth)/;function f(e={}){let{rim:t=1,bands:r=1,patch:a=null,key:o=``,flat:s=!1,actor:f=0,settle:p=f||d.test(o)?0:1,...m}=e,h=new i(m);s&&(h.flatShading=!0);let g={uSurge:{value:0},uSurgeColor:{value:new n(`#FFE3A0`)},uFlash:{value:0},uFlashColor:{value:new n(`#ffffff`)},uRimMul:{value:t},uDissolve:{value:0},uBands:{value:r},uActor:{value:f},uSettle:{value:p}};return h.userData.u=g,h.userData.toon=e,h.onBeforeCompile=e=>{Object.assign(e.uniforms,c,g),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vObj;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vObj = position;`),e.fragmentShader=e.fragmentShader.replace(`#include <gradientmap_pars_fragment>`,l+`vec3 getGradientIrradiance(vec3 n, vec3 l){ float d = dot(n,l); return vec3(mix(max(d,0.0), fk_band(d), uBands)); }`).replace(`#include <lights_toon_fragment>`,u).replace(`#include <opaque_fragment>`,`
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
        #include <opaque_fragment>`),a?.(e)},h.customProgramCacheKey=()=>`fk-toon-3|`+o,h}function p(e={}){let{strength:t=1.6,facet:r=1,...i}=e,a=new o({toneMapped:!1,...i});a.color.multiplyScalar(t);let s={uFlash:{value:0},uFlashColor:{value:new n(`#ffffff`)},uSurge:{value:0},uFacet:{value:r}};return a.userData.u=s,a.onBeforeCompile=e=>{e.uniforms.uTime=c.uTime,Object.assign(e.uniforms,s),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vGN, vGV;`).replace(`#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )`,`#if 1`).replace(`#include <project_vertex>`,`#include <project_vertex>
vGN = transformedNormal; vGV = -mvPosition.xyz;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uTime, uFlash, uFacet; uniform vec3 uFlashColor; varying vec3 vGN, vGV;`).replace(`#include <opaque_fragment>`,`
        { float gd = length(vGV); vec3 V = vGV / max(gd, 1e-4), N = dot(vGN, vGN) > 1e-6 ? normalize(vGN) : V; N *= dot(N, V) < 0.0 ? -1.0 : 1.0; float nv = clamp(dot(N, V), 0.0, 1.0);
          vec3 wn = N * mat3(viewMatrix), wv = V * mat3(viewMatrix), wp = cameraPosition - wv * gd;
          vec3 in1 = wp - wv * 0.22 + wn * 0.05; float vein = 0.5 + 0.5 * sin(in1.y * 8.0 + sin(in1.x * 5.3 + in1.y * 2.1) * 1.3 + sin(in1.z * 4.7 - uTime * 0.5) * 1.1);   // sampled inside the body, so it slides as you pass
          float k = clamp(dot(wn, vec3(0.42, 0.66, 0.62)) * 0.5 + 0.5, 0.0, 1.0); k = 0.55 * smoothstep(0.30, 0.52, k) + 0.45 * smoothstep(0.62, 0.86, k);          // two steps from the face's direction: this is what draws the facets
          float t = clamp(0.10 + 0.40 * k + 0.32 * smoothstep(0.35, 0.95, nv) + 0.24 * vein, 0.0, 1.0), rim = smoothstep(0.62, 0.96, 1.0 - nv);
          float top = max(max(outgoingLight.r, outgoingLight.g), max(outgoingLight.b, 1e-3)); vec3 hue = outgoingLight / top, deep = hue * hue * (0.55 + 0.45 * hue) * 0.62;
          vec3 c = mix(deep * min(top, 1.15), outgoingLight * 0.80, smoothstep(0.10, 0.62, t)); c = mix(c, mix(outgoingLight, vec3(top), 0.42) * 1.12, smoothstep(0.66, 0.98, t)); c += mix(hue, vec3(1.0), 0.35) * rim * 0.42 * min(top, 1.3);
          outgoingLight = mix(outgoingLight, c, uFacet * (1.0 - 0.75 * smoothstep(22.0, 60.0, gd))); outgoingLight = mix(outgoingLight, uFlashColor, uFlash); }
        #include <opaque_fragment>`)},a.customProgramCacheKey=()=>`fk-glow-1`,a}var m=new Map;function h({width:e=2.1,color:t=null,dark:n=.34,vertexColors:r=!1,map:i=null,far:a=70,skinned:s=!1}={}){let c=[e,t,n,r,i?.uuid,a].join(`|`);if(m.has(c))return m.get(c);let l=new o({side:1,vertexColors:r,map:i,color:t??`#ffffff`});return l.onBeforeCompile=r=>{r.uniforms.uW={value:e},r.uniforms.uDark={value:t?1:n},r.uniforms.uFar={value:a},r.vertexShader=r.vertexShader.replace(`#include <common>`,`#include <common>
uniform float uW; uniform float uFar;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        #ifdef USE_SKINNING
          vec3 fkN = normal;
        #else
          vec3 fkN = normal;
        #endif`).replace(`#include <project_vertex>`,`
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
        gl_Position.z += 0.0006 * gl_Position.w;`),/skinbase_vertex/.test(r.vertexShader)||console.warn(`outline: no skin base`),r.vertexShader=r.vertexShader.replace(/#if defined \( USE_ENVMAP \) \|\| defined \( USE_SKINNING \)/,`#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )`),r.fragmentShader=r.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uDark;`).replace(`#include <opaque_fragment>`,`float fkL = dot(outgoingLight, vec3(0.3,0.59,0.11)); outgoingLight = max(mix(vec3(fkL), outgoingLight, 1.35), 0.0) * uDark * vec3(0.92,0.86,1.06);
#include <opaque_fragment>`)},l.customProgramCacheKey=()=>`fk-outline-3`,m.set(c,l),l}function g(n,r={}){let i=h({vertexColors:!!n.geometry.attributes.color,map:n.material.map??null,...r}),o;return n.isSkinnedMesh?((o=new t(n.geometry,i)).bind(n.skeleton,n.bindMatrix),o.frustumCulled=n.frustumCulled):n.isInstancedMesh?(o=new e(n.geometry,i,n.count),o.instanceMatrix=n.instanceMatrix,o.frustumCulled=n.frustumCulled):o=new a(n.geometry,i),o.name=`outline`,o.castShadow=o.receiveShadow=!1,o.renderOrder=-1,o.position.copy(n.position),o.quaternion.copy(n.quaternion),o.scale.copy(n.scale),n.material.userData?.u?.uSettle&&(n.material.userData.u.uSettle.value=0),n.parent?.add(o),n.userData.outline=o,o}function _(e,{gilded:t=!1,outline:n=!0,outlineWidth:r=2.1}={}){let i=[],a=[];e.traverse(e=>{e.isMesh&&a.push(e)});for(let e of a){let a=e.material?.name??`skin`,o=e.geometry;if(t&&o.attributes.color_1){let t=`_gild`;if(!o.userData[t]){let e=o.clone();e.setAttribute(`color`,o.attributes.color_1),o.userData[t]=e}o=e.geometry=o.userData[t]}let s=!!o.attributes.color;e.material=a.startsWith(`glow`)?p({vertexColors:s,strength:1.9}):a.startsWith(`eye`)?f({vertexColors:s,rim:0,actor:1}):f({vertexColors:s,actor:1}),e.material.name=a,i.push(e.material),e.frustumCulled=!1,e.castShadow=!a.startsWith(`glow`)&&!a.startsWith(`eye`),e.receiveShadow=a===`skin`,e.renderOrder=2,n&&a===`skin`&&(g(e,{width:r}).renderOrder=2)}let o=(e,t)=>{for(let n of i)n.userData.u?.[e]&&(n.userData.u[e].value=t)},s=()=>{let t=[];return e.traverse(e=>{e.name===`outline`&&t.push(e)}),t};return{mats:i,setSurge:e=>o(`uSurge`,e),setDissolve:e=>{o(`uDissolve`,e);for(let t of s())t.visible=e<.02;for(let t of i)t.isMeshBasicMaterial&&(t.visible=e<.5)},setFlash:(e,t)=>{if(t)for(let e of i)e.userData.u?.uFlashColor?.value.set(t);o(`uFlash`,e)}}}export{f as a,h as i,_ as n,c as o,p as r,g as t};