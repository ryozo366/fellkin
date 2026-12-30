// Where a body may stand. Trees, walls and houses live in a spatial hash; hillsides, water and the edge of the map come from baked distance fields,
// so movement slides along a bank or a shore instead of catching on it.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { BOUNDS } from './layout.js';
const CELL = 8, key = (i, j) => (i + 4096) * 8192 + (j + 4096);
const NONE = [];

export class Collision {
  constructor(terrain) { this.terrain = terrain; this.spaces = new Map(); this.decks = []; this.res = { hit: false, ledge: null }; this.stamp = 0; }
  grid(space) { let g = this.spaces.get(space); if (!g) this.spaces.set(space, (g = new Map())); return g; }
  /** {type:'circle',x,z,r} | {type:'box',x,z,hx,hz,yaw}; optional h = height for the camera, y = foot. Returns remove(). */
  add(def, space = 'overworld') {
    const c = { type: def.type ?? (def.r != null ? 'circle' : 'box'), x: def.x, z: def.z, r: def.r ?? 0, hx: def.hx ?? 0.5, hz: def.hz ?? 0.5, yaw: def.yaw ?? 0, h: def.h ?? (def.type === 'circle' ? 2 : 4), y: def.y ?? null, solid: def.camera ?? def.type !== 'circle', seen: 0, def };
    c.cos = Math.cos(c.yaw); c.sin = Math.sin(c.yaw); const g = this.grid(space), R = c.type === 'circle' ? c.r : null, ex = R ?? Math.abs(c.cos) * c.hx + Math.abs(c.sin) * c.hz, ez = R ?? Math.abs(c.sin) * c.hx + Math.abs(c.cos) * c.hz, keys = [];
    for (let i = Math.floor((c.x - ex - 1.5) / CELL); i <= Math.floor((c.x + ex + 1.5) / CELL); i++) for (let j = Math.floor((c.z - ez - 1.5) / CELL); j <= Math.floor((c.z + ez + 1.5) / CELL); j++) { const k = key(i, j); keys.push(k); (g.get(k) ?? g.set(k, []).get(k)).push(c); }
    return () => { for (const k of keys) { const a = g.get(k), i = a ? a.indexOf(c) : -1; if (i >= 0) a.splice(i, 1); } };
  }
  at(x, z, space) { return this.spaces.get(space)?.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? NONE; }
  /** A walkable platform over water or a drop: length runs along local z. Adds its own side rails unless rails:false. */
  addDeck({ x, z, yaw = 0, length, width, y, rise = 0, rails = true, surface = 'stone' }, space = 'overworld') {
    const d = { x, z, cos: Math.cos(yaw), sin: Math.sin(yaw), hl: length / 2, hw: width / 2, y, rise, surface, space }; this.decks.push(d); const off = [];
    if (rails) for (const s of [-1, 1]) { const lx = s * (d.hw - 0.06); off.push(this.add({ type: 'box', x: x + lx * d.cos, z: z - lx * d.sin, hx: 0.14, hz: d.hl - 1.2, yaw, h: 1, camera: false }, space)); }
    return () => { off.forEach((f) => f()); const i = this.decks.indexOf(d); if (i >= 0) this.decks.splice(i, 1); };
  }
  /** Height of the deck here, or -Infinity. The deck object is left in this.deck. */
  deckAt(x, z, space = 'overworld') { let best = -Infinity; this.deck = null; for (const d of this.decks) { if (d.space !== space) continue; const dx = x - d.x, dz = z - d.z, lz = dx * d.sin + dz * d.cos; if (Math.abs(lz) > d.hl) continue; const lx = dx * d.cos - dz * d.sin; if (Math.abs(lx) > d.hw) continue; const t = lz / d.hl, y = d.y + d.rise * (1 - t * t); if (y > best) { best = y; this.deck = d; } } return best; }

  /**
   * Moves pos (x,z) to the nearest legal place for a body of this radius. water:true lets it float.
   * The returned object is reused by the next call; ledge.to is a fresh vector.
   */
  collide(pos, radius = 0.35, { water = false } = {}, space = 'overworld', bounds = null) {
    const out = this.res; out.hit = false; out.ledge = null; const x0 = pos.x, z0 = pos.z, over = space === 'overworld', T = this.terrain;
    for (let pass = 0; pass < 3; pass++) { const px = pos.x, pz = pos.z;
      const list = this.at(pos.x, pos.z, space); for (let i = 0; i < list.length; i++) push(list[i], pos, radius);
      if (over) {
        const deck = this.deckAt(pos.x, pos.z) > T.ground(pos.x, pos.z) - 0.6 ? this.deck : null;
        if (deck && water) { const dx = pos.x - deck.x, dz = pos.z - deck.z, lx = dx * deck.cos - dz * deck.sin, k = (Math.sign(lx) || 1) * (deck.hw + radius) - lx; pos.x += k * deck.cos; pos.z -= k * deck.sin; }
        else if (!deck) { this.field(T.sdBlock, pos, 0.3 + radius * 0.5); if (!water) this.field(T.sdWet, pos, 0.12 + radius * 0.3); }
        if (!out.ledge) this.ledge(pos, radius, out);
        pos.x = clamp(pos.x, BOUNDS.x0, BOUNDS.x1); pos.z = clamp(pos.z, BOUNDS.z0, BOUNDS.z1);
      } else if (bounds) { pos.x = clamp(pos.x, bounds.x0 + radius, bounds.x1 - radius); pos.z = clamp(pos.z, bounds.z0 + radius, bounds.z1 - radius); }
      if (Math.abs(pos.x - px) + Math.abs(pos.z - pz) < 1e-4) break; }
    out.hit = Math.abs(pos.x - x0) + Math.abs(pos.z - z0) > 1e-4; return out;
  }
  /** Slide out of a baked distance field until `want` metres clear. */
  field(f, pos, want) { const T = this.terrain; for (let i = 0; i < 4; i++) { const d = T.sample(f, pos.x, pos.z); if (d >= want) return; const gx = T.sample(f, pos.x + 1, pos.z) - T.sample(f, pos.x - 1, pos.z), gz = T.sample(f, pos.x, pos.z + 1) - T.sample(f, pos.x, pos.z - 1), l = Math.hypot(gx, gz); if (l < 1e-3) { this.crest(f, pos, d); continue; } const k = Math.min(want - d, 1.5) / l; pos.x += gx * k; pos.z += gz * k; } }
  /** Dead centre of a channel or a block no way is downhill: take one step towards whichever side is nearest. */
  crest(f, pos, d) { let bx = 0, bz = 0, best = d; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.sin(a) * 1.5, z = Math.cos(a) * 1.5, v = this.terrain.sample(f, pos.x + x, pos.z + z); if (v > best) { best = v; bx = x; bz = z; } } pos.x += bx; pos.z += bz; }
  /** One-way banks: solid from below, a hop from above. */
  ledge(pos, radius, out) {
    for (const l of this.terrain.ledges) { if (!l.box) { const p = l.pts; l.box = [Math.min(...p.map((q) => q[0])) - 2, Math.max(...p.map((q) => q[0])) + 2, Math.min(...p.map((q) => q[1])) - 2, Math.max(...p.map((q) => q[1])) + 2]; }
      if (pos.x < l.box[0] || pos.x > l.box[1] || pos.z < l.box[2] || pos.z > l.box[3]) continue; let best = 9, bx = 0, bz = 0, nx = 0, nz = 0;
      for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], b = l.pts[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, t = clamp(((pos.x - a[0]) * dx + (pos.z - a[1]) * dz) / (L * L)), qx = a[0] + dx * t, qz = a[1] + dz * t, d = Math.hypot(pos.x - qx, pos.z - qz); if (d < best) { best = d; bx = qx; bz = qz; nx = -dz / L; nz = dx / L; } }
      if (best > radius + 0.6) continue; const T = this.terrain; if (T.ground(bx + nx * 0.8, bz + nz * 0.8) - T.ground(bx - nx * 0.8, bz - nz * 0.8) < 0.6) continue;   // n points uphill
      const s = (pos.x - bx) * nx + (pos.z - bz) * nz, down = -(radius + 0.5);
      if (s > -0.12) { if (s < 0.2) { const k = 1.75 + radius; out.ledge = { to: new THREE.Vector3(bx - nx * k, 0, bz - nz * k) }; out.ledge.to.y = T.ground(out.ledge.to.x, out.ledge.to.z); pos.x += nx * (0.2 - s); pos.z += nz * (0.2 - s); } } else if (s > down) { pos.x += nx * (down - s); pos.z += nz * (down - s); } }
  }
  /** First hit of a camera segment against ground, walls and houses: 0..1 (1 = clear). */
  ray(from, to, space, floor) {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, L = Math.hypot(dx, dy, dz); if (L < 1e-3) return 1; const n = Math.min(80, Math.ceil(L / 0.35));
    for (let i = 1; i <= n; i++) { const t = i / n, x = from.x + dx * t, y = from.y + dy * t, z = from.z + dz * t, g = floor(x, z); if (y < g + 0.22) return Math.max(0, (i - 1) / n);
      const list = this.at(x, z, space); for (let k = 0; k < list.length; k++) { const c = list[k]; if (!c.solid || y > (c.y ?? g) + c.h) continue; const ex = x - c.x, ez = z - c.z; if (c.type === 'circle' ? ex * ex + ez * ez < c.r * c.r : Math.abs(ex * c.cos - ez * c.sin) < c.hx + 0.1 && Math.abs(ex * c.sin + ez * c.cos) < c.hz + 0.1) return Math.max(0, (i - 1) / n); } }
    return 1;
  }
  /** Is a circle of this size free of props? */
  clear(x, z, r, space = 'overworld') { const g = this.spaces.get(space); if (!g) return true; for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const c of g.get(key(i, j)) ?? NONE) { const dx = x - c.x, dz = z - c.z; if (c.type === 'circle') { if (Math.hypot(dx, dz) < r + c.r) return false; } else { const lx = Math.max(0, Math.abs(dx * c.cos - dz * c.sin) - c.hx), lz = Math.max(0, Math.abs(dx * c.sin + dz * c.cos) - c.hz); if (Math.hypot(lx, lz) < r) return false; } } return true; }
}
function push(c, pos, r) {
  const dx = pos.x - c.x, dz = pos.z - c.z;
  if (c.type === 'circle') { const m = c.r + r, d2 = dx * dx + dz * dz; if (d2 >= m * m) return; const d = Math.sqrt(d2); if (d < 1e-4) { pos.x += m; return; } const k = m / d; pos.x = c.x + dx * k; pos.z = c.z + dz * k; return; }
  const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos, qx = clamp(lx, -c.hx, c.hx), qz = clamp(lz, -c.hz, c.hz); let ox = lx - qx, oz = lz - qz, nx, nz; const d2 = ox * ox + oz * oz; if (d2 >= r * r) return;
  if (d2 > 1e-8) { const d = Math.sqrt(d2), k = r / d; nx = qx + ox * k; nz = qz + oz * k; } else { const ax = c.hx - Math.abs(lx), az = c.hz - Math.abs(lz); if (ax < az) { nx = (lx < 0 ? -1 : 1) * (c.hx + r); nz = lz; } else { nx = lx; nz = (lz < 0 ? -1 : 1) * (c.hz + r); } }
  pos.x = c.x + nx * c.cos + nz * c.sin; pos.z = c.z - nx * c.sin + nz * c.cos;
}
