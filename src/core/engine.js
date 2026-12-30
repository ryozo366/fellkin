import * as THREE from 'three';
import { updateTweens } from './tween.js';
/** Renderer, main scene/camera and the ordered update loop. */
export class Engine {
  constructor(canvas, settings) {
    this.settings = settings;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;               // grading happens in gfx/post.js
    this.renderer.shadowMap.enabled = settings.shadows !== 'off';
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.info.autoReset = false;
    this.renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;   // reading shader logs blocks the first battle for up to a second
    this.auto = 1; this._slow = this._good = this._hold = this._steps = this._fps0 = this._peak = 0; this._wait = 20; this._since = 99;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 1400);
    this.systems = []; this.timeScale = 1; this.hitstop = 0; this.paused = false; this.time = 0; this.frame = 0;
    this.stats = { fps: 0, ms: 0, calls: 0, tris: 0 }; this._acc = 0; this._n = 0;
    this.post = null;                                                // gfx/post.js sets { render(dt), setSize(w,h,pr) }
    this.overlays = [];                                              // extra fns(dt) drawn after post (e.g. menu 3D preview)
    this._resize = () => this.resize(); addEventListener('resize', this._resize); this.resize();
  }
  resize() { const w = innerWidth, h = innerHeight; const pr = Math.min(devicePixelRatio || 1, 2) * (this.settings.resolution ?? 1) * this.auto;
    this.width = w; this.height = h; this.renderer.setPixelRatio(pr); this.renderer.setSize(w, h, false); this.camera.aspect = w / Math.max(1, h); this.camera.updateProjectionMatrix(); this.post?.setSize(w, h, pr); }
  /**
   * Keeps play smooth on slower machines. Called twice a second with the average rate and the longest frame (s) of that half second.
   * Two slow seconds take a small step off the drawing resolution; ten good ones give a step back, and a step back that fails doubles the wait, so it settles instead of swinging.
   * If three steps down gain nothing the processor is what is late, not the picture: the resolution is handed back and left alone for a while.
   */
  steady(fps, peak = 0) {
    const to = (v) => { v = Math.round(Math.min(1, Math.max(0.55, v)) * 100) / 100; if (v !== this.auto) { this.auto = v; this.resize(); } this._slow = this._good = 0; };
    if (this.settings.steady === false) { if (this.auto !== 1) to(1); return; } if (document.hidden || this.frame < 240 || peak > 0.25) return;   // a loading pause or a hidden tab says nothing about the machine
    this._since++; if (this._hold > 0) { this._hold--; return; }
    if (fps < 50) {
      this._good = 0; if (++this._slow < 4) return; if (this.auto >= 1) { this._steps = 0; this._fps0 = fps; } if (this._since < 24) this._wait = Math.min(240, this._wait * 2); this._since = 99;
      if (this._steps >= 3 && fps < this._fps0 * 1.12) { this._steps = 0; this._hold = 90; to(1); } else if (this.auto > 0.55) { this._steps++; to(this.auto - 0.12); }
    } else { this._slow = Math.max(0, this._slow - 1); if (fps >= 58 && this.auto < 1 && ++this._good >= this._wait) { to(this.auto + 0.12); this._since = 0; } }
  }
  /** order: 0 input/player, 10 actors, 20 world, 30 camera, 40 env/fx, 50 ui */
  add(name, order, update) { const s = { name, order, update }; this.systems.push(s); this.systems.sort((a, b) => a.order - b.order); return () => { this.systems = this.systems.filter((x) => x !== s); }; }
  freeze(ms) { this.hitstop = Math.max(this.hitstop, ms / 1000); }   // hitstop
  start(onFrameEnd) {
    let last = performance.now();
    this.renderer.setAnimationLoop((now) => {
      const raw = Math.min(0.05, Math.max(0.0001, (now - last) / 1000)); const real = (now - last) / 1000; last = now;
      this._acc += real; this._n++; this._peak = Math.max(this._peak, real); if (this._acc >= 0.5) { this.stats.fps = Math.round(this._n / this._acc); this.stats.ms = +(1000 * this._acc / this._n).toFixed(2); this._acc = 0; this._n = 0; const pk = this._peak; this._peak = 0; this.steady(this.stats.fps, pk); }
      let dt = this.paused ? 0 : raw * this.timeScale; if (this.hitstop > 0) { this.hitstop -= raw; dt = 0; }
      this.time += dt; this.frame++; this.step(dt, raw); onFrameEnd?.();
    });
  }
  step(dt, raw) {
    updateTweens(dt, raw);
    for (const s of this.systems) { try { s.update(dt, raw); } catch (e) { if (!s.err || s.err < 5) console.error(`[system:${s.name}]`, e); s.err = (s.err ?? 0) + 1; } }
    this.renderer.info.reset();
    if (this.post) this.post.render(dt); else this.renderer.render(this.scene, this.camera);
    this.stats.calls = this.renderer.info.render.calls; this.stats.tris = this.renderer.info.render.triangles;
    for (const o of this.overlays) o(raw);
  }
}
