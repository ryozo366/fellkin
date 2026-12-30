export class Bus {
  #m = new Map();
  on(type, fn) { (this.#m.get(type) ?? this.#m.set(type, new Set()).get(type)).add(fn); return () => this.off(type, fn); }
  once(type, fn) { const off = this.on(type, (p) => { off(); fn(p); }); return off; }
  off(type, fn) { this.#m.get(type)?.delete(fn); }
  emit(type, payload) { for (const fn of [...(this.#m.get(type) ?? [])]) { try { fn(payload); } catch (e) { console.error(`[bus:${type}]`, e); } } }
  wait(type) { return new Promise((r) => this.once(type, r)); }
}
