import { SAVE_VERSION, DEFAULT_SETTINGS } from './state.js';
const KEY = 'fellkin.save.v1', SET = 'fellkin.settings.v1';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
export class Save {
  constructor(G) { this.G = G; this.settings = { ...DEFAULT_SETTINGS, ...(read(SET) ?? {}) }; }
  exists() { const s = read(KEY); return !!s && s.version === SAVE_VERSION && Array.isArray(s.party); }
  peek() { return this.exists() ? read(KEY) : null; }
  /** Captures live player position first. Returns true when the write succeeded. */
  write() { const { G } = this; if (!G.state) return false; G.bus.emit('beforeSave', G.state);
    try { localStorage.setItem(KEY, JSON.stringify(G.state)); G.bus.emit('saved'); return true; } catch (e) { console.error('[save]', e); return false; } }
  load() { return this.peek(); }
  clear() { localStorage.removeItem(KEY); }
  saveSettings() { try { localStorage.setItem(SET, JSON.stringify(this.settings)); } catch {} this.G.bus.emit('settings', this.settings); }
}
