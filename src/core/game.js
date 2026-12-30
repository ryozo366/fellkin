// The one shared context. Systems attach themselves here during boot (see main.js).
import { Bus } from './events.js';
export const G = {
  mode: 'boot',            // 'boot' | 'title' | 'world' | 'battle' | 'cutscene'
  bus: new Bus(),
  engine: null, input: null, assets: null, state: null, save: null,
  env: null, world: null, player: null, camera: null, npcs: null, roamers: null,
  battle: null, ui: null, audio: null, story: null, dev: null,
  // Dev-panel switches; read directly wherever they matter.
  cheats: { catchAlways: false, noEncounters: false, speed: 1, surgeAnywhere: false, godMode: false },
  setMode(mode) { const prev = this.mode; if (prev === mode) return; this.mode = mode; this.bus.emit('mode', { mode, prev }); },
};
if (typeof window !== 'undefined') window.G = G; // used by tests and the dev panel
