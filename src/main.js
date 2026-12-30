// Boot: loads every system (tolerating ones that are absent while the game is under construction), then hands over to the story.
import { G } from './core/game.js';
import { Engine } from './core/engine.js';
import { Input } from './core/input.js';
import { Save } from './core/save.js';
import { Assets } from './core/assets.js';
import { newState } from './core/state.js';
const files = import.meta.glob(['./gfx/environment.js', './gfx/post.js', './gfx/particles.js', './world/world.js', './actors/player.js', './actors/camera.js', './actors/npcs.js', './actors/roamers.js', './battle/battle.js', './ui/ui.js', './ui/menus.js', './ui/devpanel.js', './audio/audio.js', './story/story.js']);
const quiet = (name) => new Proxy(function () {}, { get: (_, k) => (k === 'then' ? undefined : k === 'missing' ? true : k === Symbol.toPrimitive ? () => 0 : quiet(name + '.' + String(k))), apply: () => undefined, set: () => true });
async function sys(file, cls, ...args) {
  const f = files[file]; if (!f) { console.info('[boot] not built yet:', file); return quiet(file); }
  const m = await f(); const o = new m[cls](...(args.length ? args : [G])); return o;
}
async function boot() {
  const canvas = document.getElementById('game'); const params = new URLSearchParams(location.search); G.params = params;
  G.save = new Save(G); G.settings = G.save.settings; G.state = newState(); G.input = new Input(canvas); G.assets = new Assets();
  G.engine = new Engine(canvas, G.settings);
  G.ui = await sys('./ui/ui.js', 'UI'); await G.ui.init?.(); const progress = (p, label) => G.ui.loading?.(p, label); progress(0.05, 'Waking the hills');
  G.audio = await sys('./audio/audio.js', 'AudioSystem'); await G.audio.init?.();
  G.env = await sys('./gfx/environment.js', 'Environment'); await G.env.init?.();
  if (files['./gfx/post.js']) { const { Post } = await files['./gfx/post.js'](); G.engine.post = new Post(G.engine, G.settings); G.engine.resize(); }
  G.fx = await sys('./gfx/particles.js', 'Particles'); await G.fx.init?.(); progress(0.12, 'Carving chalk');
  G.world = await sys('./world/world.js', 'World'); await G.world.init?.((p, l) => progress(0.12 + p * 0.55, l ?? 'Planting hedgerows'));
  G.camera = await sys('./actors/camera.js', 'CameraRig'); await G.camera.init?.();
  G.player = await sys('./actors/player.js', 'Player'); await G.player.init?.(); progress(0.74, 'Lacing boots');
  G.npcs = await sys('./actors/npcs.js', 'Npcs'); await G.npcs.init?.();
  G.roamers = await sys('./actors/roamers.js', 'Roamers'); await G.roamers.init?.((p) => progress(0.76 + p * 0.14, 'Calling fellkin'));
  G.battle = await sys('./battle/battle.js', 'Battle'); await G.battle.init?.();
  G.menus = await sys('./ui/menus.js', 'Menus'); await G.menus.init?.();
  G.dev = await sys('./ui/devpanel.js', 'DevPanel'); await G.dev.init?.();
  G.story = await sys('./story/story.js', 'Story'); await G.story.init?.(); progress(0.97, 'Whistle to lips');
  const E = G.engine; const up = (n, o, s) => E.add(n, o, (dt, raw) => s.update?.(dt, raw));
  up('player', 0, G.player); up('npcs', 10, G.npcs); up('roamers', 11, G.roamers); up('world', 20, G.world); up('battle', 25, G.battle); up('story', 26, G.story);
  up('camera', 30, G.camera); up('env', 40, G.env); up('fx', 41, G.fx); up('audio', 45, G.audio); up('ui', 50, G.ui); up('menus', 51, G.menus); up('dev', 52, G.dev);
  G.input.on('*', 'mute', (rep) => { if (!rep) G.audio.toggleMute?.(); });
  E.start(() => { G.input.endFrame(); if (G.mode === 'world' || G.mode === 'battle') G.state.playtime += 1 / 60; });
  progress(1, 'Kick-off'); G.ready = true; G.bus.emit('ready');
  if (!G.story.missing) await G.story.title(); else { G.ui.loadingDone?.(); G.input.setBase('world'); G.setMode('world'); }
}
boot().catch((e) => { console.error('[boot]', e); const u = document.getElementById('ui'); u.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-content:center;color:#FBF8F0;font:16px system-ui;text-align:center;pointer-events:auto"><p>FELLKIN could not start.</p><pre style="opacity:.7">${String(e?.message ?? e)}</pre></div>`; });
