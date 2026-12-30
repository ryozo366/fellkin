// Places that do something for you: where fellkin are healed and where things are sold. One symbol and one colour each, the same in the street, on the compass and on the map.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { clamp, damp, lerp } from '../core/math.js';

/** path: drawn in a 24 x 24 box. fill = the symbol is solid rather than an outline. */
export const SERVICE = {
  heal: { word: 'Healing', color: '#B3264A', fill: true, path: 'M12 20.500C5 15.500 2.800 12 2.800 8.700 2.800 5.900 4.900 4 7.300 4c2 0 3.700 1.100 4.700 3 1-1.900 2.700-3 4.700-3 2.400 0 4.500 1.900 4.500 4.700 0 3.300-2.200 6.800-9.200 11.800z', note: 'Heals your fellkin for free' },
  shop: { word: 'Shop', color: '#1A8F90', fill: false, path: 'M5 9h14l-1 11H6zM8.500 12V7.500a3.500 3.500 0 0 1 7 0V12', note: 'Orbs, tonics and supplies' },
};
const CHALK = '#FBF8F0', INK = '#1E2230';
/** Adds a place. s: { id, kind, name, x, z, y (ground), low (height of the badge up close), high (and from afar), when } */
export function addService(world, s) { (world.services ??= []).push({ low: 4, high: 6, y: world.heightAt?.(s.x, s.z) ?? 0, ...s }); }
export const services = () => (G.world?.services ?? []).filter((s) => !s.when || s.when());

const texes = new Map();
/** A round badge on a pointer, its name on a plate below. */
function badge(kind) {
  if (texes.has(kind)) return texes.get(kind); const K = SERVICE[kind], c = document.createElement('canvas'); c.width = 384; c.height = 384; const x = c.getContext('2d'); x.lineJoin = x.lineCap = 'round';
  const drop = (r, tip) => { x.beginPath(); x.arc(192, 128, r, Math.PI * 0.84, Math.PI * 2.16); x.lineTo(192, tip); x.closePath(); };
  drop(116, 268); x.fillStyle = INK; x.fill(); drop(106, 256); x.fillStyle = CHALK; x.fill(); drop(90, 234); x.fillStyle = K.color; x.fill();
  x.save(); x.translate(192, 124); x.scale(5.5, 5.5); x.translate(-12, -12.5); const p = new Path2D(K.path); x.fillStyle = x.strokeStyle = CHALK; if (K.fill) x.fill(p); else { x.lineWidth = 2.6; x.stroke(p); } x.restore();
  x.fillStyle = INK; x.beginPath(); x.moveTo(52, 284); x.lineTo(348, 284); x.lineTo(332, 372); x.lineTo(36, 372); x.closePath(); x.fill(); x.fillStyle = '#FFB627'; x.beginPath(); x.moveTo(37.500, 364); x.lineTo(333.500, 364); x.lineTo(332, 372); x.lineTo(36, 372); x.closePath(); x.fill();
  x.fillStyle = CHALK; x.font = '700 64px "Bahnschrift","Avenir Next Condensed","Arial Narrow",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(K.word.toUpperCase(), 192, 326, 270);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texes.set(kind, t); return t;
}
const FAR = 130;
/** The badges that float over the doors: over the roof from down the road, at the door once you are close, gone when you stand under them. */
export class Beacons {
  constructor(world) { this.world = world; this.group = new THREE.Group(); this.group.name = 'beacons'; this.list = []; this.t = 0; }
  update(dt) {
    const L = this.world.services ?? []; this.t += dt; while (this.list.length < L.length) { const s = L[this.list.length], o = new THREE.Sprite(new THREE.SpriteMaterial({ map: badge(s.kind), transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0 })); o.center.set(0.5, 0); o.renderOrder = 19; o.visible = false; this.group.add(o); this.list.push({ s, o, a: 0 }); }
    const cam = G.engine.camera.position, P = G.player?.pos?.isVector3 ? G.player.pos : cam, out = (this.world.space ?? 'overworld') === 'overworld' && G.mode === 'world' && !G.story?.scene;
    for (const b of this.list) {
      const { s, o } = b, d = Math.hypot(cam.x - s.x, cam.z - s.z), me = Math.hypot(P.x - s.x, P.z - s.z), want = out && d < FAR && (!s.when || s.when()) ? clamp((FAR - d) / 25) * clamp((me - 2.2) / 2.2) : 0; b.a = damp(b.a, want, 7, dt); o.visible = b.a > 0.02; if (!o.visible) continue;
      const k = clamp((d - 14) / 30), size = 1.9 * clamp(d / 17, 0.85, 3.4), top = lerp(s.low, s.high, k * k * (3 - 2 * k)), sky = cam.y + d * 0.07 - size - s.y; /* never up behind the compass */ o.material.opacity = b.a; o.scale.set(size, size, 1); const near = Math.min(2.4, d * 0.2) / (d || 1); /* clear of awnings and porches */ o.position.set(s.x + (cam.x - s.x) * near, s.y + Math.max(2.2, Math.min(top, sky)) + Math.sin(this.t * 1.8 + s.x) * 0.07, s.z + (cam.z - s.z) * near);
    }
  }
}
