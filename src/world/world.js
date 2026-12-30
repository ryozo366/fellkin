// G.world: the land and everything standing on it. Owns spaces (overworld and interiors), queries about the ground, collision, interaction and zones.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp } from '../core/math.js';
import { tween, wait } from '../core/tween.js';
import { Terrain, BIOMES } from './terrain.js';
import { Collision } from './collision.js';
import { Grass } from './grass.js';
import { Scatter } from './scatter.js';
import { BOUNDS, BRIDGES, DENS, LANDMARKS, PRESETS, SPOTS, SUBZONES, TRAVEL, ZONES } from './layout.js';

const modules = import.meta.glob(['./settlements.js', './interiors.js', './stadium.js', './challenges.js', './dens.js']);
const waterLib = import.meta.glob('../gfx/water.js');
const LABELS = { settlements: 'Raising chimneys', interiors: 'Lighting hearths', stadium: 'Mowing the pitch', challenges: 'Clipping hedges', dens: 'Waking barrows' };
const nextFrame = () => new Promise((r) => (typeof document !== 'undefined' && document.hidden ? setTimeout(r, 16) : requestAnimationFrame(() => r())));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), HALF = 7;

export class World {
  constructor(g = G) {
    this.G = g; this.root = new THREE.Group(); this.root.name = 'world'; this.over = new THREE.Group(); this.over.name = 'overworld'; this.root.add(this.over); g.engine?.scene.add(this.root);
    this.space = 'overworld'; this.spaces = {}; this.modules = {}; this.live = []; this.bounds = BOUNDS; this.spots = Object.fromEntries(Object.entries(SPOTS).map(([k, v]) => [k, { ...v }])); this.landmarks = LANDMARKS.map((l) => ({ ...l, spot: TRAVEL[l.id] ?? null })); this.layout = null;
    this.terrain = new Terrain(); this.collision = new Collision(this.terrain); this.grass = new Grass(this.terrain); this.scatter = new Scatter(this);
    this.dens = DENS.map((d) => ({ ...d, active: false, setActive(b) { this.active = !!b; } })); this.items = new Map(); this.current = null; this.label = null; this.zone = null; this.zoneT = 0; this.sub = null; this.subT = 0; this.busy = false; this.clearing = null; this.push = Array.from({ length: 12 }, () => ({ x: 0, z: 0, r: 0 })); this.pushed = 0; this.ready = false;
  }
  async init(progress = () => {}) {
    const step = (a, b, label) => (p) => progress(a + (b - a) * clamp(p), label);
    await this.terrain.build(step(0, 0.34, 'Rolling out the downs')); this.over.add(this.terrain.group); for (const b of BRIDGES) this.collision.addDeck({ ...b, surface: b.id === 'plank_bridge' ? 'wood' : 'stone' });
    await this.waters(); progress(0.38, 'Filling the Mere');
    let n = 0; for (const [path, load] of Object.entries(modules)) { const id = path.slice(2, -3); progress(0.38 + 0.36 * (n++ / 5), LABELS[id]); await nextFrame(); await this.attach(id, load); }
    await this.scatter.build(step(0.74, 0.96, 'Planting hedgerows')); this.over.add(this.scatter.group);      // after the buildings, so nothing grows through a roof
    this.trimGrass(); this.grass.build(this.G.settings?.quality ?? 'high'); this.over.add(this.grass.group); this.off = [this.G.bus.on('settings', (s) => this.applySettings(s))]; this.applySettings(this.G.settings ?? {});
    this.show('overworld'); await this.warm(); this.ready = true; progress(1, 'Opening the gate');
  }
  /** Build every shader while the loading card is up, so the first steps never stutter. */
  async warm() { const E = this.G.engine, r = E?.renderer; if (!r?.compileAsync) return; const old = r.getRenderTarget(); let job = null; try { r.setRenderTarget(E.post?.rt ?? null); job = r.compileAsync(E.scene, E.camera); } catch (e) { console.warn('[world] warm-up', e.message); } finally { r.setRenderTarget(old); } await Promise.race([job, new Promise((f) => setTimeout(f, 9000))]); }
  /** A sibling module may return { group, update, spaces:{ id:{ group, spawn, preset, surface, stage, floor, bounds } }, stages, dens, spots }. */
  async attach(id, load) {
    let m = null; try { const lib = await load(); m = await lib.build?.(this); } catch (e) { console.error(`[world] ${id}`, e); } if (!m) return; this.modules[id] = m; if (m.update) this.live.push({ id, m, errors: 0 });
    const inside = !!m.spaces || id === 'interiors' || id === 'stadium' || id === 'challenges'; if (m.group && !m.group.parent) (inside ? this.root : this.over).add(m.group);
    for (const [k, s] of Object.entries(m.spaces ?? {})) { const was = this.spaces[k]; this.spaces[k] = was ? { ...was, ...s, groups: [...was.groups, s.group].filter(Boolean) } : { ...s, groups: [s.group].filter(Boolean) }; for (const g of this.spaces[k].groups) { if (!g.parent) this.root.add(g); g.visible = false; } }
    if (Array.isArray(m.dens)) this.dens = m.dens; Object.assign(this.spots, m.worldSpots ?? {});
  }
  async waters() {
    const T = this.terrain, S = 6, cells = { sea: [], lake: [], fell_beck: [], mere_out: [], mill_brook: [], canal: [] }, dry = (x, z) => Math.min(T.sample(T.h, x, z), T.sample(T.h, x + S, z), T.sample(T.h, x, z + S), T.sample(T.h, x + S, z + S), T.sample(T.h, x + S / 2, z + S / 2)) > 0.05;
    for (let z = -450; z < 450; z += S) for (let x = -204; x < 330; x += S) { if (dry(x, z)) continue; const o = T.cell(x + S / 2, z + S / 2); const cx = x + S / 2, cz = z + S / 2; cells[T.sdWater[o] < 8 ? 'lake' : T.sdRiver[o] < 7 && T.sc[o] > -4 ? (cz > 200 ? 'mill_brook' : cz < -200 ? 'canal' : cx > 150 ? 'mere_out' : 'fell_beck') : 'sea'].push(x, z); }
    let make = null; try { make = (await Object.values(waterLib)[0]?.())?.makeWater; } catch (e) { console.warn('[world] water', e.message); }
    const flow = (x, z) => { let best = 1e9, fx = 0, fz = 0; for (const r of T.rivers) for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], d = (x - a[0]) ** 2 + (z - a[1]) ** 2; if (d < best) { best = d; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = r.wall ? 0.12 : r.id === 'fell_beck' ? 0.9 : 0.6; fx = (b[0] - a[0]) / l * k; fz = (b[1] - a[1]) / l * k; } } return [fx, fz]; };
    this.water = []; cells.far = [0]; for (const [id, list] of Object.entries(cells)) { if (!list.length) continue; const far = id === 'far', kind = id === 'sea' || far ? 'sea' : id === 'lake' ? 'lake' : 'river'; if (far) list.length = 0; const P = [], F = [], I = [], ids = new Map(); const v = (x, z) => { const k = x * 4096 + z; let i = ids.get(k); if (i == null) { ids.set(k, (i = P.length / 3)); P.push(x, 0, z); if (kind === 'river') F.push(...flow(x, z)); } return i; };
      for (let i = 0; i < list.length; i += 2) { const x = list[i], z = list[i + 1], a = v(x, z), b = v(x + S, z), c = v(x, z + S), d = v(x + S, z + S); I.push(a, c, b, b, c, d); }
      if (far) { const R = [[330, -450, 90, 900, 6], [420, -450, 1000, 900, 125], [150, 450, 1270, 900, 150], [150, -1350, 1270, 900, 150]]; for (const [x0, z0, w, h, s] of R) { const st = s === 6 ? 30 : s, nx = Math.round(w / st), nz = Math.round(h / st), base = P.length / 3; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) P.push(x0 + i * w / nx, 0, z0 + j * h / nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = base + j * (nx + 1) + i, c = a + nx + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.filter((_, i) => i % 3 !== 1), 2)); if (kind === 'river') g.setAttribute('flow', new THREE.Float32BufferAttribute(F, 2)); g.setIndex(I); g.computeBoundingSphere();
      let m = null; try { m = make?.({ geometry: g, kind, heightAt: far ? null : (x, z) => T.ground(x, z) }); } catch (e) { console.warn('[world] makeWater', e.message); } m ??= new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#3C9DC0', transparent: true, opacity: 0.85 })); m.name = 'water_' + id; m.receiveShadow = false; this.water.push(m); this.over.add(m); }
  }
  /** No blades through floors and walls: clear the turf under everything the settlements placed. */
  trimGrass() { const T = this.terrain, seen = new Set(); for (const list of this.collision.spaces.get('overworld')?.values() ?? []) for (const c of list) { if (seen.has(c)) continue; seen.add(c); if (c.type === 'box' && Math.min(c.hx, c.hz) > 0.3) T.bare(c.x, c.z, c.hx, c.hz, c.yaw); } T.flushDensity(); }
  applySettings(s) { const q = s.quality ?? 'high'; this.nearR = { low: 70, medium: 100 }[q] ?? 130; if (q !== this.grass.quality) this.grass.build(q); this.scatter.setQuality(q); }

  // ───────── the ground ─────────
  get here() { return this.space === 'overworld' ? null : this.spaces[this.space] ?? {}; }
  heightAt(x, z) { const s = this.here; if (s) { const f = s.heightAt ?? s.floor ?? s.stage?.floor; const y = typeof f === 'function' ? f(x, z) : 0, d = this.collision.deckAt(x, z, this.space); return Math.max(Number.isFinite(y) ? y : 0, d); } return Math.max(this.terrain.ground(x, z), this.collision.deckAt(x, z)); }
  normalAt(x, z, out = new THREE.Vector3()) { if (this.here || this.collision.deckAt(x, z) > this.terrain.ground(x, z)) return out.set(0, 1, 0); const T = this.terrain, e = 0.6; return out.set(T.ground(x - e, z) - T.ground(x + e, z), 2 * e, T.ground(x, z - e) - T.ground(x, z + e)).normalize(); }
  /** Steepness as rise over run. */
  slopeAt(x, z) { const n = this.normalAt(x, z, _b); return Math.hypot(n.x, n.z) / Math.max(n.y, 1e-3); }
  waterDepth(x, z) { const s = this.here; if (s) return s.waterDepth?.(x, z) ?? 0; const g = this.terrain.ground(x, z); return g >= 0 || this.collision.deckAt(x, z) > g ? 0 : -g; }
  biomeAt(x, z) { if (this.here) return 'city'; const T = this.terrain; return T.inside(x, z) ? BIOMES[T.biome[T.cell(x, z)]] : 'meadow'; }
  surfaceAt(x, z) {
    const s = this.here; if (s) return (typeof s.surfaceAt === 'function' ? s.surfaceAt(x, z) : null) ?? s.surface ?? (this.space === 'den' || this.space.endsWith('sluice') ? 'stone' : this.space.endsWith('maze') || this.space.endsWith('pitch') ? 'grass' : 'wood');
    const T = this.terrain, g = T.ground(x, z); if (this.collision.deckAt(x, z) > g) return this.collision.deck.surface; if (g < -0.06) return 'water'; if (T.sample(T.sdCob, x, z) < 0) return 'stone'; if (T.sample(T.sdPath, x, z) < 0.1) return 'path'; const o = T.cell(x, z); if (T.snow[o] > 0.45) return 'snow'; if (T.sample(T.sand, x, z) < 0) return 'sand'; return T.stony[o] ? 'stone' : 'grass';
  }
  inTallGrass(x, z) { const T = this.terrain; return !this.here && T.inside(x, z) && T.sample(T.sdTall, x, z) < -0.15; }
  zoneAt(x, z) {
    if (this.here) { const id = this.zone ?? 'thistlecombe'; return { id, name: ZONES[id].name, sub: null, subName: null }; }      // indoors you are still in the town outside
    const d = (a, b) => Math.hypot(x - a, z - b); let id = 'wold', sub = null, subName = null;
    if (d(0, 330) < 63) id = 'thistlecombe'; else if (d(0, -250) < 110 || d(0, -330) < 64) id = 'brasswick'; else if (x > 150 && (d(235, 90) < 46 || d(225, 130) < 56 || d(274, 60) < 20)) id = 'gullhaven'; else if (z > 151 && Math.abs(x) < 90) id = 'lane';
    if (id === 'wold') for (const s of SUBZONES) if (((x - s.x) / s.rx) ** 2 + ((z - s.z) / s.rz) ** 2 < 1) { sub = s.sub; subName = s.name; break; } return { id, name: ZONES[id].name, sub, subName };
  }

  // ───────── bodies ─────────
  collide(pos, radius = 0.35, o) { return this.collision.collide(pos, radius, o, this.space, this.here?.bounds?.x0 != null ? this.here.bounds : null); }
  addCollider(def, space = 'overworld') { return this.collision.add(def, space); }
  /** Extra: a walkable platform (quay, jetty, gantry). See collision.addDeck. */
  addDeck(def, space = 'overworld') { return this.collision.addDeck(def, space); }
  rayGround(from, to) { this._floor ??= (x, z) => this.heightAt(x, z); return this.collision.ray(from, to, this.space, this._floor); }

  // ───────── things to use ─────────
  addInteractable(def, space = 'overworld') { let l = this.items.get(space); if (!l) this.items.set(space, (l = [])); const it = { radius: 2, label: 'Look', ...def }; l.push(it); return () => { const i = l.indexOf(it); if (i >= 0) l.splice(i, 1); if (this.current === it) this.pick(null); }; }
  at(it, out) { const o = it.object; if (o?.isObject3D) return o.getWorldPosition(out); const p = o?.pos ?? o?.position ?? it.pos; return p ? out.set(p.x ?? 0, p.y ?? 0, p.z ?? 0) : null; }
  pick(it) { const label = it ? (typeof it.label === 'function' ? it.label() : it.label) : null; if (it === this.current && label === this.label) return; this.current = it; this.label = label; this.G.ui?.prompt?.(label); }
  scan() {
    const g = this.G, P = this.player; if (!P || g.mode !== 'world' || this.busy || P.frozen || g.input && g.input.context !== 'world') { if (this.current) this.pick(null); return; }
    const l = this.items.get(this.space); let best = null, score = 1e9; if (l) { const fx = Math.sin(P.yaw ?? 0), fz = Math.cos(P.yaw ?? 0), p = P.pos; for (const it of l) { const q = this.at(it, _a); if (!q) continue; const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 > it.radius * it.radius || Math.abs(q.y - p.y) > 3.5) continue; const d = Math.sqrt(d2), f = d > 0.05 ? (dx * fx + dz * fz) / d : 1; if (d > 0.7 && f < -0.15) continue; const s = d - f * 0.9; if (s < score && !(typeof it.enabled === 'function' ? !it.enabled() : it.enabled === false)) { score = s; best = it; } } } this.pick(best);
  }
  /** Use whatever the prompt shows. Returns true when something happened. */
  tryInteract() { if (this.busy) return false; this.scan(); const it = this.current; if (!it) return false; this.pick(null); this.busy = true; Promise.resolve().then(() => it.onInteract?.(it)).catch((e) => console.error('[interact]', it.label, e)).finally(() => { this.busy = false; }); return true; }

  // ───────── going places ─────────
  get player() { const p = this.G.player; return p && !p.missing && p.pos?.isVector3 ? p : null; }
  /** Which space is drawn; does not move anybody. */
  show(space) { const prev = this.space; this.space = space; this.over.visible = space === 'overworld'; for (const [k, s] of Object.entries(this.spaces)) for (const g of s.groups) g.visible = false; for (const g of this.spaces[space]?.groups ?? []) g.visible = true; if (prev !== space) { this.pick(null); this.G.bus.emit('space', { id: space, prev }); } }
  preset(space) { return this.spaces[space]?.preset ?? PRESETS[space] ?? 'interior'; }
  /** goto('oak') or goto({space,x,z,yaw}, {fade}). Calls queue up, so two doors never fight. */
  goto(to, { fade = true, ms = 260 } = {}) { const run = () => this._goto(typeof to === 'string' ? this.spots[to] : to, fade, ms); const p = (this._queue ?? Promise.resolve()).then(run); this._queue = p.catch(() => {}); return p; }
  async _goto(to, fade, ms) {
    const g = this.G, P = this.player; if (!to) throw new Error('goto: unknown place'); let space = to.space ?? 'overworld'; if (space !== 'overworld' && !this.spaces[space]) { console.info('[world] no such space yet:', space); return false; }
    const home = this.spaces[space]?.spawn, x = to.x ?? home?.x ?? 0, z = to.z ?? home?.z ?? 0, yaw = to.yaw ?? home?.yaw ?? P?.yaw ?? 0; P?.freeze?.();
    try {
      if (fade) await g.ui?.fade?.(1, ms, '#1E2230'); const swap = space !== this.space; this.show(space); P?.teleport?.(x, z, yaw); g.camera?.snap?.(yaw); if (swap || fade) g.env?.setPreset?.(this.preset(space), 0); if (g.env?.focus?.isVector3 && P) g.env.focus.copy(P.pos);
      if (space === 'overworld') { const z1 = this.zoneAt(x, z); this.enter(z1, true); } if (fade) { await nextFrame(); await nextFrame(); await wait(60, { raw: true }); }
    } finally { P?.unfreeze?.(); if (fade) await g.ui?.fade?.(0, ms); }
    return true;
  }
  enter(z, now = false) { if (this.zone !== z.id) { const prev = this.zone; this.zone = z.id; this.sub = z.sub; this.G.bus.emit('zone', { id: z.id, name: z.name, prev, sub: z.sub }); } else if (now) this.sub = z.sub; }
  zones(dt) {
    const P = this.player; if (!P || this.space !== 'overworld' || this.G.mode !== 'world') return; if ((this.zoneT -= dt) > 0) return; this.zoneT = 0.25; const z = this.zoneAt(P.pos.x, P.pos.z);
    if (z.id !== this.zone) { this.enter(z); this.subT = 0; } else if (z.sub && z.sub !== this.sub) { this.subT += 0.25; if (this.subT >= 1) { this.subT = 0; const prev = this.sub; this.sub = z.sub; const t = this.heard ??= {}; const now = performance.now(); if (!(now - (t[z.sub] ?? -1e9) < 90000)) { t[z.sub] = now; this.G.bus.emit('zone', { id: z.id, name: z.subName, prev: z.id, sub: z.sub, prevSub: prev }); } } } else { this.subT = 0; if (!z.sub) this.sub = null; }
    const v = this.G.state?.visited; if (v) for (const l of this.landmarks) if (l.travel && !v[l.id] && (l.x - P.pos.x) ** 2 + (l.z - P.pos.z) ** 2 < (l.id === 'brasswick' ? 95 : 34) ** 2) v[l.id] = 1;
  }

  // ───────── somewhere to fight ─────────
  /** Built stages come from their modules; 'field' finds a flat, dry, open round near pos and lays the grass down inside it. */
  arena(kind = 'field', pos = null, yaw = 0) {
    const stage = kind === 'field' ? null : this.stage(kind); if (stage) { const back = this.space, sp = stage.space ?? (kind === 'den' ? 'den' : kind + '_pitch'), moved = this.spaces[sp] && back !== sp; if (moved) { this.show(sp); this.G.env?.setPreset?.(this.preset(sp), 0); } const free = stage.release; return { half: HALF, kind, ...stage, center: stage.center?.clone?.() ?? new THREE.Vector3(), yaw: stage.yaw ?? yaw, floor: stage.floor ?? ((x, z) => this.heightAt(x, z)), release: () => { free?.call(stage); if (moved && this.space === sp) { this.show(back); this.G.env?.setPreset?.(this.preset(back), 0); } } }; }
    const p = pos ?? this.player?.pos ?? _a.set(0, 0, 0), floor = (x, z) => this.heightAt(x, z); if (this.space !== 'overworld') { const c = new THREE.Vector3(p.x, 0, p.z); c.y = floor(c.x, c.z); return { center: c, yaw, floor, half: 5, kind: 'field', release() {} }; }
    const T = this.terrain; let best = null; for (const need of [7, 5.5, 4]) { for (let r = 0; r <= 30; r += 2.5) for (let k = 0, n = Math.max(1, Math.round(r * 2)); k < n; k++) { const a = k / n * Math.PI * 2 + r, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (T.sample(T.sdBlock, x, z) < need || T.sample(T.sdWet, x, z) < need || T.sample(T.nearLedge, x, z) < 4 || !this.collision.clear(x, z, need)) continue;
      let lo = 1e9, hi = -1e9, tilt = 0; const y = T.ground(x, z); for (let i = 0; i < 12; i++) { const b = i / 12 * Math.PI * 2, q = i % 2 ? 3 : 6.5, h = T.ground(x + Math.sin(b) * q, z + Math.cos(b) * q); lo = Math.min(lo, h); hi = Math.max(hi, h); tilt += Math.abs(h - y); } const s = (hi - lo) * 5 + tilt * 0.25 + r * 0.16; if (!best || s < best.s) best = { s, x, z, need }; } if (best) break; }
    best ??= { x: p.x, z: p.z, need: 4 }; const c = new THREE.Vector3(best.x, T.ground(best.x, best.z), best.z), u = T.uniforms.uClear.value; this.clearing?.cancel?.(); u.set(best.x, best.z, best.need + 1.8, 0); this.clearing = tween(420, (k) => { u.w = k; }, 'out'); let done = false;
    return { center: c, yaw, floor, half: HALF, kind: 'field', release: () => { if (done) return; done = true; this.clearing?.cancel?.(); const from = u.w; this.clearing = tween(700, (k) => { u.w = from * (1 - k); }, 'out'); } };
  }
  stage(kind) { for (const m of Object.values(this.modules)) { const s = m.stages?.[kind]; if (s) return s; } for (const [id, s] of Object.entries(this.spaces)) if (s.stage && (s.stage.kind === kind || id === kind || id === kind + '_pitch')) return { space: id, ...s.stage }; const s = this.spaces[kind] ?? this.spaces[kind + '_pitch']; return s ? { space: this.spaces[kind] ? kind : kind + '_pitch', center: new THREE.Vector3() } : null; }
  setCrowd(e) { for (const m of Object.values(this.modules)) m.setCrowd?.(e); }
  scoreboard(o) { for (const m of Object.values(this.modules)) m.scoreboard?.(o); }

  // ───────── frame ─────────
  lay(p, r) { const n = this.pushed, l = this.push; if (!p || n >= l.length) return; l[n].x = p.x; l[n].z = p.z; l[n].r = r; this.pushed++; }
  crowd(list, eye) { if (!Array.isArray(list)) return; for (let i = 0; i < list.length && this.pushed < this.push.length; i++) { const p = list[i].pos; if (p && (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 < 900) this.lay(p, Math.min(2.4, 0.5 + (list[i].actor?.radius ?? 0.3) * 0.9)); } }
  /** The nearest actors lay the grass over. */
  pushers() { const g = this.G, P = this.player, eye = g.engine.camera.position; this.pushed = 0; if (P) this.lay(P.pos, P.riding ? 1.15 : 0.75); this.crowd(g.roamers?.list, eye); this.crowd(g.npcs?.list, eye); this.grass.setPush(this.push, this.pushed); }
  update(dt, raw = dt) {
    if (!this.ready) return; const cam = this.G.engine.camera; if (this.space === 'overworld') { cam.updateMatrixWorld(); this.terrain.update(cam.position, this.nearR); this.scatter.update(cam); if (this.G.mode !== 'battle') this.pushers(); this.grass.update(dt, cam); }
    for (const l of this.live) { try { l.m.update(dt, raw); } catch (e) { if (l.errors++ < 4) console.error(`[world] ${l.id}`, e); } } this.zones(dt); this.scan();
  }
  dispose() { this.off?.forEach((f) => f()); this.terrain.dispose(); this.grass.dispose(); this.scatter.dispose(); for (const w of this.water ?? []) { w.geometry.dispose(); w.material.dispose(); } this.root.removeFromParent(); }
}
