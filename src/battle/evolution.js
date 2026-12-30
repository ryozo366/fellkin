// Evolution: a hilltop at dusk that exists only for this moment. Silhouette in chalk-light, spirals winding in, the change at the peak, then the reveal.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, lerp } from '../core/math.js';
import { tween, wait } from '../core/tween.js';
import { toon } from '../gfx/toon.js';
import { CREATURES } from '../data/creatures.js';
import { getMove } from '../data/moves.js';
import { canEvolve, evolve, nameOf, teach } from './fellkin.js';
import { Stage } from './stage.js';
import { Fx } from './movefx.js';
import { BattleCam } from './cameras.js';
import { LIGHT } from './orbthrow.js';
const V = () => new THREE.Vector3(); const { sin, cos, PI, max } = Math; const TAU = PI * 2; const sfx = (n, o) => G.audio?.sfx?.(n, o);
const GOLD = { hot: '#FFF6DC', mid: '#FFCF70', deep: '#C98A2B', bit: 'spark', lit: 1 };
const ALT = 640;                                                      // the hilltop floats far above the map, out of everything's way
const SKY = /* glsl */`varying vec3 vP; uniform float uTime, uK; float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float hill(float a, float s, float am, float b){ return b + am*(sin(a*s)*0.5 + sin(a*s*2.3+1.7)*0.3 + sin(a*s*5.1+0.4)*0.12); }
  void main(){ vec3 d = normalize(vP); float a = atan(d.x, d.z), y = d.y; vec3 c = mix(vec3(0.98,0.60,0.36), vec3(0.62,0.34,0.52), smoothstep(-0.02,0.22,y)); c = mix(c, vec3(0.20,0.18,0.42), smoothstep(0.12,0.50,y)); c = mix(c, vec3(0.07,0.08,0.22), smoothstep(0.40,0.95,y));
    vec2 g = vec2(a*38.0, y*46.0); vec2 id = floor(g); float s = step(0.955, h(id)) * smoothstep(0.24,0.6,y); float tw = 0.6+0.4*sin(uTime*2.0 + h(id+3.0)*40.0); c += s*tw*smoothstep(0.34,0.10,length(fract(g)-0.5))*vec3(1.0,0.94,0.8);
    float r = length(vec2(a*1.2, (y-0.42)*2.2)); float sp = abs(fract(atan((y-0.42)*2.2, a*1.2)/6.28318 + r*2.6 - uTime*0.05) - 0.5)*2.0; float arm = smoothstep(0.20,0.10,sp*r*1.4)*smoothstep(0.95,0.25,r)*smoothstep(0.02,0.14,r); c += arm*vec3(1.0,0.85,0.55)*(0.05 + 0.30*uK);
    float h1 = hill(a, 3.0, 0.055, 0.045), h2 = hill(a+2.0, 5.0, 0.035, 0.0); c = mix(c, vec3(0.36,0.24,0.42), smoothstep(0.004,-0.004,y-h1)); c = mix(c, vec3(0.17,0.16,0.30), smoothstep(0.004,-0.004,y-h2)); c = mix(c, c*0.75 + vec3(0.30,0.20,0.08)*uK, 0.6*uK*smoothstep(0.7,0.0,abs(y))); gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;
let running = false;
/** Plays the change and applies it (stats, moves, guide). Resolves { from, to } or null if it cannot evolve. */
export async function evolveScene(f, { embedded = false } = {}) {
  const to = f && canEvolve(f); if (!to || running) return null; running = true; const E = G.engine, from = f.id, was = nameOf(f), cam3 = E.camera; const prev = { mode: G.mode, scale: E.timeScale, preset: G.env?.preset, pos: cam3.position.clone(), q: cam3.quaternion.clone(), fov: cam3.fov, track: G.audio?.want?.music ?? null, hud: false };
  let res = null, stage = null, fx = null, offs = [], skip = 1; const own = [];
  try {
    if (prev.mode !== 'battle') G.setMode('cutscene'); G.ui?.hud?.(false); G.player?.freeze?.(); offs.push(G.input.push('battle')); for (const a of ['interact', 'jump', 'click']) offs.push(G.input.on('battle', a, (rep) => { if (!rep) skip = 3.6; })); if (G.camera?.mode !== 'free') G.camera?.script?.(() => {}, 1e9);
    await G.ui?.fade?.(1, 260, '#1B1A33'); G.env?.setPreset?.('stadium', 0); const ox = G.player?.pos?.isVector3 ? G.player.pos.x : 0, oz = G.player?.pos?.isVector3 ? G.player.pos.z : 0;
    stage = new Stage(); stage.open({ center: V().set(ox, ALT, oz), yaw: 0.6, half: 8, kind: 'evolve', floor: (x, z) => ALT - 0.012 * ((x - ox) ** 2 + (z - oz) ** 2), release() {} }); fx = new Fx(stage); const cam = new BattleCam(stage); cam.adopt(); const c = stage.c.clone();
    const dome = new THREE.Mesh(new THREE.SphereGeometry(48, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, fog: false, uniforms: { uTime: { value: 0 }, uK: { value: 0 } }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: SKY })); dome.position.copy(c); own.push(dome); stage.group.add(dome);
    const turf = new THREE.Mesh(hillGeo(), toon({ color: '#6FA650', rim: 0 })); turf.receiveShadow = true; turf.position.copy(c); own.push(turf); stage.group.add(turf);
    const [a, b] = await Promise.all([stage.creature('foe', { id: from, gilded: f.gilded }), stage.creature('foe', { id: to, gilded: f.gilded })]); await wait(50); const S = G.env?.sun, sx = S?.position?.x - S?.target?.position?.x, sz = S?.position?.z - S?.target?.position?.z; const face = Number.isFinite(sx) && Math.hypot(sx, sz) > 0.01 ? Math.atan2(sx, sz) + 0.35 : stage.yaw + PI;   // turned to the light, so the reveal is never in shade
    a.place(stage.at(0, 0), face); b.place(stage.at(0, 0), face); b.visible = false; const H0 = a.H, H1 = b.H;
    const ring = fx.decal(c, { r: max(2.6, H1 * 1.6 + 1.4), mode: 'knot', type: 'Chalk', ms: Infinity, u: { uK: 0.6, uK2: 0, uT: 0 }, seg: 96, rings: 14 });
    let t = 0; offs.push(E.add('evolution', 25, (dt) => { t += dt; E.timeScale = (G.cheats?.speed || 1) * skip; dome.material.uniforms.uTime.value = t; stage.update(dt); fx.update(dt); })); offs.push(E.add('evolution-cam', 31, (dt, raw) => cam.update(dt, raw)));
    const orbit = (h, dist, el, az0, sp) => { const s = cam.spot(c.clone().setY(c.y + h * 0.5), dist, face + az0, el, 34); s.orbit = sp; return s; }; cam.cut(orbit(H0, H0 * 3.4 + 1, 0.12, 0.42, -0.06)); G.audio?.music?.(null, { fade: 0.4 }); await wait(120); G.ui?.fade?.(0, 380); G.audio?.cry?.(from, {});
    await (G.ui?.say?.(`Hold on\u2026 something is happening to ${was}!`, { auto: 900 }) ?? wait(900));
    // light
    sfx('evolve_start'); tween(1500, (k) => { ring.u.uT.value = k; ring.u.uK2.value = k; dome.material.uniforms.uK.value = k; }); a.play('special', 1.6); await tween(900, (k) => a.mat.setFlash(k, LIGHT), 'in'); a.mat.setSurge(0);
    const spirals = []; let wind = 0, rad = 1; const mid0 = (H0 + H1) / 2, coil = { hot: '#FFFFFF', mid: '#FFF6DC', deep: '#E9D9B0' };
    for (let i = 0; i < 6; i++) { const n = 44, pts = [...Array(n)].map(V), ph = i / 6 * TAU, rc = mid0 * (0.24 + (i % 3) * 0.05); spirals.push(fx.ribbon(pts, { type: i % 2 ? 'Chalk' : coil, w: 0.018 + mid0 * 0.02, ms: 60000, draw: 0.008, width: (u) => 0.35 + 0.65 * u, move: (q) => { const an = ph + wind, R = (mid0 * 0.95 + 0.45) * rad, cx = c.x + cos(an) * R, cz = c.z + sin(an) * R, cy = c.y + mid0 * (0.55 + 0.32 * sin(wind * 0.7 + i * 2.1)); for (let j = 0; j < n; j++) { const u = j / (n - 1), a = u * TAU * 2.2 + wind * 1.6 * (i % 2 ? 1 : -1), s = rc * u * (0.5 + 0.5 * rad); q[j].set(cx - sin(an) * cos(a) * s, cy + sin(a) * s, cz + cos(an) * cos(a) * s); } } })); }
    for (let i = 0; i < 2; i++) { const n = 48, pts = [...Array(n)].map(V); spirals.push(fx.ribbon(pts, { type: GOLD, w: 0.014 + mid0 * 0.014, ms: 60000, draw: 0.008, width: (u) => sin(PI * clamp(u)) ** 0.6, move: (q) => { for (let j = 0; j < n; j++) { const u = j / (n - 1), a = i * PI + u * TAU * 1.5 - wind * 1.3, R = (mid0 * 0.62 + 0.25) * (0.35 + 0.65 * rad) * (1.1 - u * 0.4); q[j].set(c.x + cos(a) * R, c.y + 0.04 + u * mid0 * 1.35, c.z + sin(a) * R); } } })); }
    const spin = E.add('evo-spin', 24, (dt) => { wind += dt * (1.6 + 5 * (1 - rad)); }); offs.push(spin); cam.glide(Object.assign(orbit(H1, H1 * 2.7 + 1.1, 0.06, 0.15, -0.10), { push: 0.02 }), 2600); tween(3000, (k) => { rad = 1 - 0.55 * k; }, 'in');
    // the two shapes trade places, faster and faster
    let on = false; const swaps = [430, 380, 330, 270, 220, 175, 140, 110, 90, 80]; for (let i = 0; i < swaps.length; i++) { on = !on; const [s, h] = on ? [b, a] : [a, b]; s.mat.setFlash(1, LIGHT); s.visible = true; h.visible = false; const m0 = on ? lerp(H0 / H1, 1, (i + 1) / swaps.length) : lerp(1, H1 / H0, i / swaps.length * 0.7); sfx('ui_move', { pitch: 0.8 + i * 0.09, vol: 0.5 }); cam.shake(0.05 + i * 0.012, 160); fx.ring(c.clone().setY(c.y + 0.08), { type: GOLD, normal: 'up', r0: 0.3, r1: H1 * 1.2 + 0.8, ms: 360 }); await tween(swaps[i], (k) => s.scaleTo(m0 * (1 + 0.08 * sin(PI * k))), 'linear'); }
    a.visible = false; b.visible = true; b.scaleTo(1); b.mat.setFlash(1, LIGHT); await tween(260, (k) => { rad = 0.45 * (1 - k * 0.9); }, 'in'); for (const s of spirals) s.stop();
    // reveal
    E.post?.set?.({ flash: 0.9 }); sfx('evolve_done'); res = evolve(f); G.state?.guide && ((G.state.guide.seen[to] = 1), (G.state.guide.caught[to] = 1)); cam.cut(Object.assign(orbit(H1, H1 * 2.5 + 1.0, 0.03, -0.38, 0.05), { push: 0.012 })); const mid = c.clone().setY(c.y + H1 * 0.5); fx.star(mid, { size: H1 * 1.3 + 0.4, type: GOLD, spikes: 17, ms: 460, push: b.r }); for (let i = 0; i < 3; i++) fx.ring(mid, { type: GOLD, r0: 0.3, r1: H1 * 2 + 1, ms: 620, delay: i * 110 });
    fx.scatter(mid, GOLD, { n: 30, speed: 2.6 + H1 * 1.6, size: 0.1 + H1 * 0.05, ms: 1100 }); fx.swarm('petal', { n: 34, lit: 1, ms: 2600, color: ['#FFE9B0', '#FFFFFF', '#FFC25A', '#F7B8CF'], g: 0.7, drag: 1 }, (q, i, r) => { const an = r() * TAU, R = 0.6 + r() * (H1 * 1.6 + 1); q.x = c.x + cos(an) * R; q.z = c.z + sin(an) * R; q.y = c.y + H1 * (1.1 + r()); q.vy = 0.8; q.vx = cos(an) * 0.4; q.vz = sin(an) * 0.4; q.s = 0.07 + H1 * 0.035; q.wx = 4; q.wy = 3; q.delay = r() * 500; q.ms = 2000; });
    tween(700, (k) => b.mat.setFlash(1 - k, LIGHT), 'inOut'); tween(1600, (k) => { ring.u.uK2.value = 1 - k * 0.6; dome.material.uniforms.uK.value = 1 - k * 0.6; }); b.play('roar', 1.4); G.audio?.cry?.(to, {}); G.audio?.music?.('victory', { fade: 0.2 }); await wait(1250); b.play('cheer', 1.4); G.audio?.crowd?.(0.7); G.bus.emit('evolved', { fellkin: f, from }); G.bus.emit('party', G.state?.party); skip = 1;
    const name = CREATURES[to]?.name ?? to; await (G.ui?.say?.(`${was} evolved into ${name}!`, { auto: 2600 }) ?? wait(1600)); for (const m of res?.learned ?? []) await G.ui?.say?.(`${nameOf(f)} learned ${getMove(m).name}!`, { auto: 1500 });
    await G.ui?.fade?.(1, 300, '#1B1A33');
  } catch (e) { console.error('[evolution]', e); if (!res && f.id === from) res = evolve(f); if (res) G.bus.emit('evolved', { fellkin: f, from }); }
  finally {
    running = false; for (const o of offs.reverse()) try { o(); } catch {} fx?.dispose(); stage?.dispose(); for (const m of own) { m.geometry.dispose(); m.material.dispose(); } E.timeScale = prev.scale; cam3.position.copy(prev.pos); cam3.quaternion.copy(prev.q); cam3.fov = prev.fov; cam3.updateProjectionMatrix(); if (prev.preset) G.env?.setPreset?.(prev.preset, 0); G.audio?.crowd?.(0); G.player?.unfreeze?.();
    if (prev.mode !== 'battle') { G.camera?.release?.(0); if (prev.mode === 'world' || prev.mode === 'cutscene') G.setMode(prev.mode); if (prev.mode === 'world') G.ui?.hud?.(true); G.audio?.music?.(prev.track, { fade: 1 }); } if (!embedded) G.ui?.fade?.(0, 380);
  }
  const ask = async () => { for (const id of res?.learn ?? []) { const slot = (await G.menus?.learnMove?.(f, id)) ?? -1; if (Number.isInteger(slot) && slot >= 0) teach(f, id, slot); } };
  if (res?.learn?.length) { if (G.menus?.isOpen === true) setTimeout(() => ask().catch((e) => console.error('[evolution] learn', e)), 80); else await ask(); }   // the menu steps aside for this scene, so ask once it is back
  return res ? { from, to } : null;
}
function hillGeo() { const n = 26, seg = 60, p = [], idx = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const r = (j / n) ** 1.3 * 26, a = i / seg * TAU; p.push(cos(a) * r, -0.012 * r * r, sin(a) * r); if (i && j) { const k = j * (seg + 1) + i; idx.push(k - 1, k - seg - 2, k, k - seg - 2, k - seg - 1, k); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
