// createCreature / createHuman: a rigged, toon-shaded, animated actor. Falls back to a tidy stand-in if the GLB is absent.
import * as THREE from 'three';
import { G } from '../core/game.js';
import { Animator } from './animator.js';
import { applyActorMaterials, toon, addOutline } from '../gfx/toon.js';
let blobTex; const blob = () => { if (blobTex) return blobTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 6, 64, 64, 62); g.addColorStop(0, 'rgba(38,30,72,.62)'); g.addColorStop(0.55, 'rgba(38,30,72,.4)'); g.addColorStop(1, 'rgba(38,30,72,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); blobTex = new THREE.CanvasTexture(c); blobTex.colorSpace = THREE.SRGBColorSpace; return blobTex; };
export class Actor {
  constructor(id, kind, inst, opts) {
    this.id = id; this.kind = kind; this.root = new THREE.Group(); this.root.name = `${kind}:${id}`; this.body = new THREE.Group(); this.root.add(this.body); this.placeholder = !inst;
    let extras = inst?.extras ?? {}; if (!inst) { inst = standIn(id, kind); extras = inst.extras; }
    this.extras = extras; this.model = inst.root; this.body.add(this.model); this.height = extras.height ?? (kind === 'human' ? 1.6 : 0.8); this.radius = extras.radius ?? this.height * 0.4;
    this.mat = applyActorMaterials(this.model, { gilded: !!opts.gilded, outline: opts.outline !== false }); this.anim = new Animator(this.model, { ...(extras.rig ?? {}), height: this.height }, Math.random() * 60);
    if (opts.blob !== false) { this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.03; this.blob.scale.setScalar(this.radius * 2.6); this.blob.renderOrder = 1; this.root.add(this.blob); }
    if (opts.scale) this.setScale(opts.scale);
  }
  get position() { return this.root.position; }
  setScale(s) { this.scale = s; this.body.scale.setScalar(s); if (this.blob) this.blob.scale.setScalar(this.radius * 2.6 * s); }
  /** World position of the head (or body centre) for camera and FX targeting. */
  headPos(out = new THREE.Vector3()) { const h = this.anim.b.head ?? this.anim.b.chest ?? this.anim.b.hips; return h ? h.getWorldPosition(out) : out.copy(this.root.position).setY(this.root.position.y + this.height * (this.scale ?? 1) * 0.8); }
  centre(out = new THREE.Vector3()) { this.root.getWorldPosition(out); out.y += this.height * (this.scale ?? 1) * 0.5; return out; }
  /** 0 solid … 1 gone: thins an actor that crowds the lens. Free while nothing changes. */
  fade(v) {
    v = v < 0.04 ? 0 : v > 0.96 ? 1 : v; if (v === (this._fade ?? 0)) return; const was = this._fade ?? 0; this._fade = v; this.body.visible = v < 1; this.outs ??= []; if (!this.outs.length) this.model.traverse((o) => { if (o.name === 'outline') this.outs.push(o); });
    for (const m of this.mat.mats) { const u = m.userData.u; if (u?.uDissolve) { u.uDissolve.value = v * 0.9; if (!was) { u.keep = u.uSurgeColor.value.getHex(); u.uSurgeColor.value.setHex(0); } else if (!v) u.uSurgeColor.value.setHex(u.keep); } else m.visible = v < 0.5; }   // black edge: a fade, not a spell
    if (!v !== !was) for (const o of this.outs) o.visible = !v;
  }
  play(name, dur) { return this.anim.play(name, dur); }
  update(dt) { this.anim.update(dt); }
  dispose() { this.root.removeFromParent(); }
}
function standIn(id, kind) { // rounded, readable stand-in with the standard bone names
  const h = kind === 'human' ? 1.6 : 0.8; const root = new THREE.Group(); const hue = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7); const col = new THREE.Color().setHSL(hue / 360, 0.5, 0.6);
  const hips = new THREE.Bone(); hips.name = 'hips'; hips.position.y = h * 0.35; const head = new THREE.Bone(); head.name = 'head'; head.position.y = h * 0.35; hips.add(head); root.add(hips);
  const b = new THREE.Mesh(new THREE.CapsuleGeometry(h * 0.2, h * 0.3, 8, 20), toon({ color: col })); b.material.name = 'skin'; hips.add(b); const hd = new THREE.Mesh(new THREE.SphereGeometry(h * 0.2, 24, 18), toon({ color: col.clone().offsetHSL(0, 0, 0.12) })); hd.material.name = 'skin'; head.add(hd);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(h * 0.035, 12, 8), toon({ color: '#1E2230' })); e.material.name = 'eye'; e.position.set(s * h * 0.08, h * 0.02, h * 0.18); head.add(e); }
  return { root, extras: { height: h, radius: h * 0.3, rig: { gait: kind === 'human' ? 'human' : 'hop' } } };
}
export async function createCreature(id, opts = {}) { return new Actor(id, 'creature', await G.assets.instance('creatures/' + id), opts); }
export async function createHuman(id, opts = {}) { return new Actor(id, 'human', await G.assets.instance('humans/' + id), opts); }
/** Sync variants for hot paths; use after G.assets.preload. */
export const creatureSync = (id, opts = {}) => new Actor(id, 'creature', G.assets.instanceSync('creatures/' + id), opts);
export const humanSync = (id, opts = {}) => new Actor(id, 'human', G.assets.instanceSync('humans/' + id), opts);
