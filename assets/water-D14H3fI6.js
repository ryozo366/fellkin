import{t as e}from"./rolldown-runtime-P3Pd_6ND.js";import{Bt as k,Ct as R,F,I as i,K as a,Lt as o,M as s,O as c,Q,Rt as u,Tt as d,Vt as f,X,Z,b,bt as x,c as _,et as v,ft as j,g,h,ht as S,kt as C,nt as w,ot as T,q,rt as D,st as O,v as t,wt as A,y,zt as M}from"./index-BfujWOLs.js";import{a as N}from"./toon-BsVQmNSG.js";import{r as P,t as z}from"./textures-BnbvCH6i.js";var I={data:new Float32Array(20)},L=t;if(!L.fkAtm){L.fkAtm=`on`;let e={value:I.data};b.fog.fkAtm=e;for(let t in y)y[t].uniforms.fogColor&&(y[t].uniforms.fkAtm=e);L.fog_pars_vertex=`#ifdef USE_FOG
 varying float vFogDepth; varying vec3 vFkPos;
#endif
`,L.fog_vertex=`#ifdef USE_FOG
 vFogDepth = - mvPosition.z; vFkPos = mvPosition.xyz;
#endif
`,L.fog_pars_fragment=`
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
`,L.fog_fragment=`#ifdef USE_FOG
 { vec4 fkH = fkHaze(); gl_FragColor.rgb = mix(gl_FragColor.rgb, fkH.rgb, fkH.a); }
#endif
`,L.lights_fragment_begin=L.lights_fragment_begin.replace(`getDirectionalLightInfo( directionalLight, directLight );`,`getDirectionalLightInfo( directionalLight, directLight );
#ifdef USE_FOG
 directLight.color *= fkCloudShade();
#endif`),L.shadowmap_pars_fragment=L.shadowmap_pars_fragment.replace(`) * 0.2;`,`) * 0.2;
 vec2 fkE = abs( shadowCoord.xy - 0.5 ); shadow = mix( shadow, 1.0, smoothstep( 0.40, 0.495, max( fkE.x, fkE.y ) ) );`)}var n=(e=0,t=0,n=0)=>new u(e,t,n),r=e=>new s(e),B={uTime:{value:0},uNoise:{value:null},uZenith:{value:r(`#3F86D8`)},uMid:{value:r(`#8ABDE6`)},uHorizon:{value:r(`#CFE8F2`)},uHazeSun:{value:r(`#FFE2B0`)},uHazeSunAmt:{value:.5},uSunPos:{value:n(.4,.5,.6)},uSunCol:{value:r(`#FFE2B0`)},uSunDisc:{value:1},uMoonPos:{value:n(-.4,.5,.6)},uMoon:{value:0},uStars:{value:0},uKeyDir:{value:n(.4,.5,.6)},uCloudLit:{value:r(`#FFF6E4`)},uCloudShade:{value:r(`#A3B4DC`)},uCloudRim:{value:r(`#FFE9C4`)},uCover:{value:.75},uTower:{value:0},uDeck:{value:0},uDeckLit:{value:r(`#DCE4EA`)},uDeckShade:{value:r(`#8FA0B5`)},uDeckOff:{value:new o},uCirrus:{value:.5},uSkyFog:{value:0},uSurge:{value:0},uSpin:{value:0},uFlashA:{value:new M(0,1,0,0)},uFlashB:{value:new M(0,1,0,0)},uSpill:{value:0},uSpillCol:{value:r(`#BFD4FF`)}},V=`
uniform vec3 uZenith, uMid, uHorizon, uHazeSun, uKeyDir; uniform float uHazeSunAmt;
vec3 fkGrad(vec3 d){ float t = clamp(d.y, 0.0, 1.0); vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.26, t)); return mix(c, uZenith, smoothstep(0.12, 0.78, t)); }
vec3 fkHorizon(vec3 d){ float s = max(dot(d, uKeyDir), 0.0); s *= s; s = s * s * (0.35 + 0.65 * s * s); return mix(uHorizon, uHazeSun, s * uHazeSunAmt); }
`,H=`varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; gl_Position.z = p.w * 0.999999; }`,U=`
varying vec3 vD; ${V}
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
}`,W=8,G=1024,K=512,E=[{k:1.1,d:[[.98,.86,.34],[.74,.42,.62],[1.14,.4,.76],[1.5,.3,.42],[.42,.28,.34]]},{k:1.1,d:[[1,.88,.3],[.56,.34,.56],[.9,.36,.42],[1.34,.42,.74],[1.66,.22,.32]]},{k:1.1,d:[[1.04,.8,.28],[1.22,.42,.66],[.8,.34,.46],[1.52,.26,.4]]},{k:.78,d:[[1,.88,.2],[.56,.34,.32],[1.1,.4,.4],[1.54,.26,.26]]},{k:.86,d:[[1,.66,.22],[.88,.36,.46],[1.26,.28,.32]]},{k:.8,d:[[1.02,.8,.2],[.66,.3,.36],[1.3,.36,.46]]},{k:1.85,d:[[1,.92,.42],[.58,.42,.66],[1.08,.5,.84],[1.56,.34,.6]]},{k:1.85,d:[[1,.92,.44],[.48,.36,.76],[.98,.44,.62],[1.42,.46,.82]]}];function J(e,t){let n=h(t),r=[],{k:i,d:a}=E[e],o=(e,t)=>{let n=Math.abs(t-e[0])/e[1];return n<1?e[2]*(1-n**2.3)**.62:0},s=e=>{let t=0;for(let n of a)t=Math.max(t,o(n,e));return t},c=e=>{let t=a[0],n=-1;for(let r of a){let i=o(r,e);i>n&&(n=i,t=r)}return t},Q=(e,t,a)=>{let o=c(e);r.push(e,t,.34-t*.42+n.range(-.05,.05),a,o[0]+(e-o[0])*.25,.12+o[2]*.3,.02,i)},u=(e,t,r,a,o,s)=>{for(let c=0;c<a;c++){let a=n.range(.06,.94)*Math.PI,c=r*n.range(o,s);Q(e+Math.cos(a)*r*.8*i,t+Math.sin(a)*r*.8,c)}};for(let e=.13999999999999999,t=0;e<.95;e+=.062,t++)for(let r=.08+t%2*.05*i;r<1.92;r+=.098*i){let t=r+n.range(-.035,.035)*i,a=e+n.range(-.02,.02),o=.12+s(t)-a,c=Math.min(s(t-.12*i),s(t+.12*i))+.12-a;if(o<.03)continue;let d=Math.min(.036+.4*Math.min(o,Math.max(.02,c)+.05),.17)*n.range(.55,1.18);o>.24&&n()<.22||(Q(t,a,d),u(t,a,d,o<.2?5:2,.3,.52))}return new Float32Array(r)}var Y=[[8,1,20,6,3,.1,0],[38,1.2,17,7,5,.22,1],[66,.8,22,7,3,.15,1],[97,1,16,7,4,.3,0],[128,1.1,21,7,3,.12,0],[160,.9,18,8,2,.25,1],[192,1,22,7,3,.18,1],[224,1.1,17,7,5,.28,0],[255,.9,21,8,1,.15,0],[286,1,19,7,3,.2,1],[316,1.1,16,7,4,.3,0],[343,.9,19,8,2,.12,0],[25,4.5,46,25,0,.32,0],[82,4,40,21,1,.4,1],[140,4.5,44,24,0,.35,1],[205,4,42,22,2,.45,0],[262,4.5,47,25,1,.34,0],[322,4,42,23,0,.42,1],[2,20,22,9,4,.55,0],[56,26,26,10,5,.62,1],[112,22,24,10,2,.58,0],[176,27,25,10,5,.6,0],[236,23,24,10,4,.56,1],[296,28,27,11,5,.6,0],[334,37,24,11,4,.7,1],[90,42,26,12,5,.75,0]],p=[[0,1.5,40,38,6,0],[48,1,46,32,7,1],[92,1.5,38,36,6,1],[138,1,46,34,7,0],[184,1.5,40,38,6,0],[230,1,47,33,7,0],[276,1.5,39,37,6,1],[318,1,45,32,7,1]],ee=`
attribute vec4 iA, iB; uniform float uCover, uTower, uDrift, uSurge, uSpin; varying vec2 vUv, vCell; varying vec4 vL; varying vec3 vDir; varying vec4 vK;
void main(){
  float tower = step(1.5, iB.w); float az = iA.x + mix(uDrift * (0.7 + 0.6 * iB.z), uDrift - uSpin * 0.55 * uSurge, tower); float el = iA.y; float grow = mix(1.0, 0.55 + 0.45 * uTower, tower);
  float vis = mix(smoothstep(iB.y - 0.10, iB.y + 0.08, uCover) * (1.0 - uTower * 0.85), uTower, tower); vec3 c = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el)); vec3 r = normalize(vec3(cos(az), 0.0, sin(az))), u = normalize(cross(r, c));
  vec2 q = position.xy; float s = 0.9 + 0.1 * vis; vec3 p = c + r * q.x * iA.z * s + u * (q.y + 0.72) * iA.w * grow * s; if (vis < 0.004) p = vec3(0.0);
  float fl = mod(iB.w, 2.0) * 2.0 - 1.0; vUv = vec2(q.x * 0.5 * fl + 0.5, q.y * 0.5 + 0.5); vCell = vec2(mod(iB.x, 2.0), floor(iB.x / 2.0)); vL = vec4(fl, el, tower, vis); vDir = p; vK = vec4(r, iB.z);
  vec4 g = projectionMatrix * vec4(mat3(viewMatrix) * p, 1.0); gl_Position = g.xyww; gl_Position.z = g.w * 0.999998; }`,te=`
varying vec2 vUv, vCell; varying vec4 vL; varying vec3 vDir; varying vec4 vK; ${V}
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
}`,ne=class{constructor(e,t){B.uNoise.value=z(),this.group=new a,this.group.name=`sky`,this.drift=0;let n={depthWrite:!1,depthTest:!0,fog:!1,toneMapped:!1};this.dome=new T(new C(1,32,24),new d({uniforms:B,vertexShader:H,fragmentShader:U,side:1,...n})),this.dome.renderOrder=900,this.atlas=function(e){let t={type:q,minFilter:w,magFilter:w},n=(e,n)=>new k(e,n,{...t,depthBuffer:!1}),r=new k(G*2,K*2,t),i=n(G,K),a=n(G,K),c=n(256,128),u=n(256,128),f=new k(G*2,K*4,{minFilter:D,magFilter:w,generateMipmaps:!0,depthBuffer:!1});f.texture.anisotropy=4;let X=new j(0,2,1,0,-3,3),b=new A,x=new S(2,2),_={depthTest:!1,depthWrite:!1,vertexShader:`varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`},g=new d({vertexShader:`attribute vec4 iP, iL; varying vec2 v, vP; varying float vZ, vR; varying vec3 vL; void main(){ v = position.xy; vZ = iP.z; vR = iP.w; vL = iL.xyz; vP = iP.xy + position.xy * iP.w * vec2(iL.w, 1.0); gl_Position = projectionMatrix * vec4(vP, 0.0, 1.0); }`,fragmentShader:`varying vec2 v, vP; varying float vZ, vR; varying vec3 vL; void main(){ float r2 = dot(v, v); if (r2 > 1.0) discard; float nz = sqrt(1.0 - r2), z = vZ + nz * vR; gl_FragDepth = clamp(0.5 - z * 0.45, 0.0, 1.0); vec3 n = normalize(vec3(v, nz) * 0.60 + normalize(vec3(vP, z) - vL) * 0.50); gl_FragColor = vec4(n.xy, z + 1.0, 1.0); }`}),h=new d({..._,uniforms:{t:{value:null},d:{value:new o}},fragmentShader:`varying vec2 v; uniform sampler2D t; uniform vec2 d; void main(){ vec4 s = vec4(0.0); float k = 0.0; for (int i = -8; i <= 8; i++) { float x = float(i), w = exp(-x * x * 0.045); s += texture2D(t, v + d * x) * w; k += w; } gl_FragColor = s / k; }`}),C=new d({..._,uniforms:{t:{value:r.texture},tS:{value:a.texture},tW:{value:u.texture},uNoise:{value:z()},uCell:{value:0}},fragmentShader:`varying vec2 v; uniform sampler2D t, tS, tW, uNoise; uniform float uCell; void main(){ vec2 px = vec2(1.0 / ${G}.0, 1.0 / ${K}.0); vec4 s = vec4(0.0); vec2 o = v + (vec2(texture2D(uNoise, v * vec2(1.3, 0.7) + uCell * 0.31).r, texture2D(uNoise, v * vec2(1.3, 0.7) + uCell * 0.31 + 0.5).r) - 0.5) * vec2(0.030, 0.050);   // a loose hand: nothing inside stays a perfect circle
      for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { s += texture2D(t, o + vec2(i, j) * px * 1.6) * exp(-float(i * i + j * j) * 0.22); } vec4 b = texture2D(tS, o), w = texture2D(tW, o); float cov = texture2D(tS, mix(v, o, 0.5)).w; vec2 n = mix(b.xy / max(b.w, 0.02), s.xy / max(s.w, 0.001), step(0.02, s.w) * 0.45); n = mix(n, w.xy / max(w.w, 0.05), 0.30);
      float z = s.w > 0.02 ? s.z / s.w : b.z / max(b.w, 0.02), crease = clamp(0.5 + (z - w.z / max(w.w, 0.02)) * 2.6, 0.0, 1.0); vec2 q = v * vec2(2.2, 1.1) + uCell * 0.17; float nb = texture2D(uNoise, q).r * 0.7 + texture2D(uNoise, q * 2.7).r * 0.3;
      gl_FragColor = vec4(n * 0.5 + 0.5, crease, cov * smoothstep(0.09, 0.25, v.y + (nb - 0.5) * 0.16)); }`}),O=new T(x,C);O.frustumCulled=!1;let y=new A;y.add(O);let M=(t,n,r,i)=>{O.material=h;let a=h.uniforms.d.value;h.uniforms.t.value=t.texture,a.set(i/r.width,0),e.setRenderTarget(n),e.render(y,X),h.uniforms.t.value=n.texture,a.set(0,i/r.height),e.setRenderTarget(r),e.render(y,X)},N=e.getRenderTarget(),P=e.autoClear,I=e.getClearColor(new s),L=e.getClearAlpha();e.autoClear=!1,e.setClearColor(0,0);for(let t=0;t<W;t++){let n=J(t,100+t*7),o=new Z;o.setAttribute(`position`,x.attributes.position),o.setIndex(x.index);let s=new Q(n,8);o.setAttribute(`iP`,new v(s,4,0)),o.setAttribute(`iL`,new v(s,4,4)),o.instanceCount=n.length/8;let d=new T(o,g);d.frustumCulled=!1,b.add(d),e.setRenderTarget(r),e.clear(),e.render(b,X),b.remove(d),o.dispose(),M(r,i,a,1),M(a,c,u,1.4),M(u,c,u,1.4),O.material=C,C.uniforms.uCell.value=t,f.viewport.set(t%2*G,Math.floor(t/2)*K,G,K),f.scissor.copy(f.viewport),f.scissorTest=!0,f.texture.generateMipmaps=t===7,e.setRenderTarget(f),t===0&&(f.scissorTest=!1,e.setRenderTarget(f),e.clear(),f.scissorTest=!0,e.setRenderTarget(f)),e.render(y,X)}e.setRenderTarget(N),e.autoClear=P,e.setClearColor(I,L);for(let e of[r,i,a,c,u,g,h,C,x])e.dispose();return f}(e);let r=Y.length+p.length,i=new Float32Array(r*4),c=new Float32Array(r*4),u=Math.PI/180;p.forEach(([e,t,n,r,a,o],s)=>{i.set([e*u,t*u,Math.tan(n*u/2),Math.tan(r*u/2)],s*4),c.set([a,0,s*.11,2+o],s*4)}),Y.forEach(([e,t,n,r,a,o,s],Q)=>{let d=Q+p.length;i.set([e*u,t*u,Math.tan(n*u/2),Math.tan(r*u/2)],d*4),c.set([a,o,Q*.37%1,s],d*4)});let f=new S(2,2),b=new Z;b.index=f.index,b.setAttribute(`position`,f.attributes.position),b.setAttribute(`iA`,new X(i,4)),b.setAttribute(`iB`,new X(c,4)),b.instanceCount=r,this.cu={...B,uAtlas:{value:this.atlas.texture},uDrift:{value:0}},this.clouds=new T(b,new d({uniforms:this.cu,vertexShader:ee,fragmentShader:te,transparent:!0,side:2,...n})),this.clouds.renderOrder=-100,this.bolts=[];for(let e=0;e<2;e++){let t=new T(new S(1,1),new O({map:re(e),transparent:!0,blending:2,fog:!1,...n}));t.visible=!1,t.renderOrder=-90,t.frustumCulled=!1,t.userData.t=9,this.bolts.push(t),this.group.add(t)}for(let e of[this.dome,this.clouds])e.frustumCulled=!1,e.castShadow=e.receiveShadow=!1,e.matrixAutoUpdate=!1,this.group.add(e);t.add(this.group),this._b=0,this.fa=0,this.fb=0}flash(e,t,n,r){let i=this._b++%2;if((i?B.uFlashB.value:B.uFlashA.value).set(Math.sin(e)*Math.cos(t),Math.sin(t),-Math.cos(e)*Math.cos(t),0),i?this.fb=n:this.fa=n,r){let t=this.bolts[i];t.userData.t=0,t.userData.az=e,t.userData.p=n,t.material.color.setRGB(2.6,3,4.2),t.userData.flip=Math.sin(e*57)>0?1:-1}}update(e,t){this.drift+=e*.0011,this.cu.uDrift.value=this.drift;let n=e=>e>0?Math.max(0,e):0;this.fa=n(this.fa-e*(this.fa>.55?6:2.6)),this.fb=n(this.fb-e*(this.fb>.55?6:2.6));let r=B.uTime.value;B.uFlashA.value.w=this.fa*(.7+.3*Math.sin(r*61)),B.uFlashB.value.w=this.fb*(.7+.3*Math.sin(r*53));for(let n of this.bolts){let r=n.userData;r.t>.42?n.visible=!1:(r.t+=e,n.visible=!0,n.position.set(t.position.x+Math.sin(r.az)*780,t.position.y*.3+151.8,t.position.z-Math.cos(r.az)*780),n.scale.set(165*r.flip,330,1),n.rotation.set(0,-r.az,0),n.material.opacity=_(r.p)*(1-g(.05,.42,r.t))*(r.t>.09&&r.t<.14?.35:1),n.material.side=2)}}dispose(){this.group.removeFromParent(),this.atlas.dispose();for(let e of[this.dome,this.clouds,...this.bolts])e.geometry.dispose(),e.material.map?.dispose(),e.material.dispose()}};function re(e){let t=document.createElement(`canvas`);t.width=256,t.height=512;let n=t.getContext(`2d`),r=h(900+e*31);n.lineCap=n.lineJoin=`round`;let i=(e,t,a,o,s,c)=>{let Q=[[e,t]],u=t+a;for(;t<u;)t+=r.range(12,30),e+=r.range(-17,17)+o,Q.push([e,t]),c&&r()<.24&&i(e,t,a*r.range(.16,.34),o+r.pick([-7,7])*r.range(.7,1.3),s*.5,c-1);for(let[e,t,r]of[[s*9,.06,`120,150,255`],[s*4,.16,`150,180,255`],[s,1,`255,255,255`]])n.strokeStyle=`rgba(${r},${t})`,n.lineWidth=e,n.beginPath(),Q.forEach((e,t)=>t?n.lineTo(e[0],e[1]):n.moveTo(e[0],e[1])),n.stroke()};i(128,4,481.28,0,4,2);let a=new c(t);return a.colorSpace=R,a}var ie=e({makeWater:()=>$,waterU:()=>m}),m={uRain:{value:0},uSunCol:{value:new s(`#FFE2B0`)},uWindV:{value:new o(1,.3)},uChop:{value:.3}},l={lake:{shallow:`#7FD9C4`,mid:`#2FA3B4`,deep:`#1E63A6`,scale:[.092,.043],speed:.028,bump:.62,foam:.34,reach:3.2,clarity:.85,wave:.03},sea:{shallow:`#7ADCCB`,mid:`#2596BC`,deep:`#1B4F9C`,scale:[.075,.031],speed:.042,bump:.85,foam:.7,reach:6.5,clarity:.55,wave:.16},river:{shallow:`#86D8C2`,mid:`#3BA7B2`,deep:`#23719F`,scale:[.16,.075],speed:.1,bump:.75,foam:.24,reach:1.5,clarity:1,wave:0}},ae=`
varying vec3 vWp; ${V.replace(`uniform vec3 uZenith, uMid, uHorizon, uHazeSun, uKeyDir; uniform float uHazeSunAmt;`,`uniform vec3 uZenith, uMid, uHorizon, uKeyDir; uniform float uHazeSunAmt;`)}
uniform sampler2D uNoise, uWaves, uDepth; uniform vec4 uBounds, uW1, uW2; uniform vec3 uShallow, uMidC, uDeep, uSunCol; uniform vec2 uScale, uFlow, uWindV; uniform float uRain, uChop, uHasDepth, uTexel;
#ifdef FK_FLOW
  varying vec2 vFlow;
#endif
vec3 fkWn; float fkFoam, fkDepth, fkCrest;
float fkRings(vec2 p, float t){ vec2 i = floor(p), f = fract(p) - 0.5; float h = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5), k = fract(t * 1.1 + h); vec2 o = vec2(fract(h * 71.3), fract(h * 37.9)) * 0.5 - 0.25; float r = length(f - o); return smoothstep(0.05, 0.0, abs(r - k * 0.36)) * (1.0 - k) * step(h, 0.72); }
void fkWater(){
  vec2 P = vWp.xz; float t = uTime;
  #ifdef FK_FLOW
    vec2 fl = vFlow;
  #else
    vec2 fl = uFlow;
  #endif
  vec4 a, b;
  if (dot(fl, fl) > 0.0001) { float c = t * 0.35, p0 = fract(c), p1 = fract(c + 0.5), k = abs(p0 * 2.0 - 1.0); vec2 q = P * uScale.x; vec2 d = fl * uW1.z * 2.9; a = mix(texture2D(uWaves, q - d * p0), texture2D(uWaves, q - d * p1 + 0.37), k); b = mix(texture2D(uWaves, P.yx * uScale.y - d.yx * p0 * 0.7), texture2D(uWaves, P.yx * uScale.y - d.yx * p1 * 0.7 + 0.61), k); }
  else { a = texture2D(uWaves, P * uScale.x + uW1.xy * t * uW1.z); b = texture2D(uWaves, vec2(P.x * 0.8 - P.y * 0.6, P.x * 0.6 + P.y * 0.8) * uScale.y + uW2.xy * t * uW1.z * 0.8); }
  vec2 n = (a.xy + b.xy - 1.0) * 1.4; fkCrest = a.a * b.a;
  if (uRain > 0.01) { float d = length(vWp - cameraPosition); float rr = (fkRings(P * 1.9, t) + fkRings(P * 2.7 + 5.3, t + 0.4)) * uRain * (1.0 - smoothstep(12.0, 34.0, d)); fkCrest += rr * 1.2; n += rr * 0.6; }
  fkWn = normalize(vec3(n.x * uW1.w, 1.0, n.y * uW1.w));
  fkDepth = 5.0; float sd = 50.0;
  if (uHasDepth > 0.5) { vec2 uvd = (P - uBounds.xy) / uBounds.zw; vec2 e = vec2(uTexel) / uBounds.zw; float d0 = texture2D(uDepth, uvd).r; vec2 g = vec2(texture2D(uDepth, uvd + vec2(e.x, 0.0)).r - texture2D(uDepth, uvd - vec2(e.x, 0.0)).r, texture2D(uDepth, uvd + vec2(0.0, e.y)).r - texture2D(uDepth, uvd - vec2(0.0, e.y)).r) / (2.0 * uTexel);
    vec2 inb = step(abs(uvd - 0.5), vec2(0.5)); float k = inb.x * inb.y; fkDepth = mix(8.0, d0, k); sd = mix(50.0, d0 / clamp(length(g), 0.10, 1.2), k); }
  float w1 = texture2D(uNoise, P * 0.09 + t * 0.006).r - 0.5, w2 = texture2D(uNoise, P * 0.42 - t * 0.012).b, w3 = texture2D(uNoise, P * 0.021).a; float wob = w1 * 1.1 + (w2 - 0.5) * 0.5; float lap = 0.5 + 0.5 * sin(t * 0.9 + w3 * 14.0);
  float s = sd + wob * uW2.z * 1.3; float w = uW2.z * (0.75 + 0.5 * lap); float aa = max(fwidth(s), 0.03); float edge = 1.0 - smoothstep(w - aa, w + aa, s); float lines = 0.0;
  for (int i = 0; i < 2; i++) { float ph = fract(t * 0.085 + float(i) * 0.5 + w3 * 1.7); float at = uW2.w * (1.0 - ph) + w * 0.6; float th = uW2.z * 0.42 * ph + 0.02; float l = smoothstep(th + aa, th - aa * 0.2, abs(s - at)); lines = max(lines, l * smoothstep(0.30, 0.62, w2 + ph * 0.32) * smoothstep(0.0, 0.25, ph)); }
  fkFoam = max(edge, lines * 0.85); fkFoam *= 1.0 - smoothstep(0.62, 0.40, w2 + 0.30) * 0.65 * (1.0 - edge * 0.4);
  float cap = smoothstep(0.55, 0.9, fkCrest + (w2 - 0.5) * 0.6) * smoothstep(0.35, 0.9, uChop) * smoothstep(1.0, 3.0, fkDepth); fkFoam = max(fkFoam, cap * 0.55);
}
`;function $(e={}){let t=l[e.kind]?e.kind:`lake`,n=l[t],r=e.geometry,a=!r;if(!r){let[t,n]=Array.isArray(e.size)?e.size:[e.size??60,e.size??60],i=e=>_(Math.round(e/9),1,96);(r=new S(t,n,i(t),i(n))).rotateX(-Math.PI/2)}r.attributes.normal||r.computeVertexNormals();let c=!!r.attributes.flow,Q=e.flow??(t===`river`?[.86,.5]:[0,0]),u=e.waves??(a?n.wave:0),d=e=>({value:new s(e)}),X={...m,uZenith:B.uZenith,uMid:B.uMid,uHorizon:B.uHorizon,uKeyDir:B.uKeyDir,uHazeSunAmt:B.uHazeSunAmt,uNoise:{value:z()},uWaves:{value:P()},uDepth:{value:null},uHasDepth:{value:0},uTexel:{value:1},uBounds:{value:new M(0,0,1,1)},uShallow:d(e.shallow??n.shallow),uMidC:d(e.mid??n.mid),uDeep:d(e.deep??n.deep),uScale:{value:new o(...n.scale)},uFlow:{value:new o(Q[0],Q[1])},uW1:{value:new M(.8,.45,n.speed,n.bump)},uW2:{value:new M(-.55,.7,n.foam,n.reach)},uSwell:{value:u},uClear:{value:n.clarity}},Z=N({color:`#ffffff`,transparent:!0,rim:0,key:`water-1`+(c?`f`:``),patch:e=>{Object.assign(e.uniforms,X),c&&(e.vertexShader=`#define FK_FLOW
`+e.vertexShader,e.fragmentShader=`#define FK_FLOW
`+e.fragmentShader),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vWp; uniform float uTime, uSwell;
#ifdef FK_FLOW
 attribute vec2 flow; varying vec2 vFlow;
#endif`).replace(`#include <project_vertex>`,`vec4 fkW0 = modelMatrix * vec4(transformed, 1.0); transformed.y += uSwell * (sin(fkW0.x * 0.16 + uTime * 0.9) + sin(fkW0.z * 0.21 - uTime * 0.7 + fkW0.x * 0.05)) * 0.5; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;
#ifdef FK_FLOW
 vFlow = flow;
#endif
#include <project_vertex>`),e.fragmentShader=e.fragmentShader.replace(`void main() {`,ae+`uniform float uClear;
void main() {`).replace(`#include <map_fragment>`,`fkWater(); { float d = max(fkDepth, 0.0), k1 = 1.0 - exp(-d * 1.15), k2 = 1.0 - exp(-d * 0.30); vec3 wc = mix(uShallow, uMidC, k1); wc = mix(wc, uDeep, k2 * 0.92); wc *= 1.0 + (fkCrest - 0.12) * 0.55;
          float fkA = mix(1.0 - uClear * 0.62, 0.97, 1.0 - exp(-d * 1.5)); diffuseColor = vec4(mix(wc, vec3(0.97, 0.99, 1.0), fkFoam), max(fkA, fkFoam * 0.96)); }`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
normal = normalize((viewMatrix * vec4(normalize(vec3(fkWn.x * 0.22, 1.0, fkWn.z * 0.22)), 0.0)).xyz);`).replace(`vec3 fkV = normalize(vViewPosition);`,`{ vec3 V = normalize(cameraPosition - vWp); float far = 1.0 / (1.0 + length(vWp - cameraPosition) * 0.03); vec3 N = normalize(vec3(fkWn.x * (0.10 + 0.34 * far), 1.0, fkWn.z * (0.10 + 0.34 * far))); float cz = clamp(dot(V, N), 0.0, 1.0); float fr = 0.05 + 0.80 * pow(1.0 - cz, 4.0); vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; vec3 sk = fkGrad(normalize(R)); vec2 cq = R.xz / (R.y + 0.25); float cl = smoothstep(0.50, 0.66, texture2D(uNoise, cq * 0.16 + 0.1).g); sk = mix(sk, mix(sk, vec3(1.0), 0.5), cl * 0.5);
          outgoingLight = mix(outgoingLight, sk, fr * (1.0 - fkFoam)); vec3 Rs = reflect(-V, normalize(vec3(fkWn.x * 1.15, 1.0, fkWn.z * 1.15))); float sp = max(dot(Rs, uKeyDir), 0.0); float gl = smoothstep(0.962, 0.985, sp) * 0.55 + smoothstep(0.988, 0.996, sp) * 1.5; float sheen = pow(sp, 18.0) * 0.16; outgoingLight += uSunCol * (gl + sheen) * (1.0 - fkFoam) * (1.0 - uRain * 0.5); }
        vec3 fkV = normalize(vViewPosition);`)}});Z.userData.water=X;let b=new T(r,Z);b.name=`water:`+t,b.receiveShadow=!0,b.renderOrder=-10,b.userData.kind=t;let v=null,j=0,g=()=>{let t=e.heightAt??(typeof f.world?.heightAt==`function`?(e,t)=>f.world.heightAt(e,t):null);if(!t||!Number.isFinite(t(0,0)))return!1;b.updateWorldMatrix(!0,!1),r.computeBoundingBox();let n=r.boundingBox.clone().applyMatrix4(b.matrixWorld),a=Math.max(n.min.x-2,-470),o=Math.max(n.min.z-2,-470),s=Math.max(1,Math.min(n.max.x+2,470)-a),c=Math.max(1,Math.min(n.max.z+2,470)-o),Q=(n.min.y+n.max.y)/2,u=_(Math.ceil(s/.8),32,640),d=_(Math.ceil(c/.8),32,640),Z=new Uint16Array(u*d),j=i.toHalfFloat;for(let e=0;e<d;e++)for(let n=0;n<u;n++){let r=t(a+(n+.5)/u*s,o+(e+.5)/d*c);Z[e*u+n]=j(_(Number.isFinite(r)?Q-r:6,-8,40))}return v?.dispose(),v=new F(Z,u,d,x,q),v.minFilter=v.magFilter=w,v.needsUpdate=!0,X.uDepth.value=v,X.uHasDepth.value=1,X.uTexel.value=Math.max(s/u,c/d),X.uBounds.value.set(a,o,s,c),!0};X.uDepth.value||(v=new F(new Uint16Array([i.toHalfFloat(6)]),1,1,x,q),v.needsUpdate=!0,X.uDepth.value=v),b.onBeforeRender=()=>{j<0||(e.heightAt===null||g()||++j>600)&&(j=-1)},b.userData.rebake=g;let h=Z.dispose.bind(Z);return Z.dispose=()=>{v?.dispose(),h()},b}export{B as i,$ as makeWater,ne as n,I as r,ie as t,m as waterU};