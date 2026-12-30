import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
/** GLB cache. get('creatures/clovub') → Promise<{scene, extras}|null>; instance() → fresh clone sharing geometry. */
export class Assets {
  constructor() { this.loader = new GLTFLoader(); this.cache = new Map(); this.ready = new Map(); this.base = 'models/'; }
  get(path) {
    if (!this.cache.has(path)) this.cache.set(path, (async () => {
      try { const url = this.base + path + '.glb'; const res = await fetch(url);
        if (!res.ok || (res.headers.get('content-type') ?? '').includes('text/html')) return null;
        const g = await this.loader.parseAsync(await res.arrayBuffer(), ''); const root = g.scene; let extras = {};
        root.traverse((o) => { if (o.userData && Object.keys(o.userData).length) extras = { ...o.userData, ...extras }; });
        const a = { scene: root, extras, path }; this.ready.set(path, a); return a;
      } catch (e) { console.warn('[assets] missing', path, e.message); return null; }
    })());
    return this.cache.get(path);
  }
  async instance(path) { const a = await this.get(path); return a ? { root: skClone(a.scene), extras: a.extras } : null; }
  /** Synchronous clone when already preloaded, else null. */
  instanceSync(path) { const a = this.ready.get(path); return a ? { root: skClone(a.scene), extras: a.extras } : null; }
  preload(paths, onProgress) { let n = 0; return Promise.all(paths.map((p) => this.get(p).then((a) => { onProgress?.(++n / paths.length, p); return a; }))); }
}
