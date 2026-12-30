// Audio: score and synthesis checks in Node, then real renders and the live gesture path in Chrome (skipped when the dev server is down).
import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, TRACKS, LEITMOTIF } from '../../src/audio/songs.js';
import { melody, chords, keyOf, chordAt, lead } from '../../src/audio/score.js';
import { compile, songSeconds } from '../../src/audio/music.js';
import { PITCHED, DRUMS, mtof, SR, sampleKeys, renderSample } from '../../src/audio/synth.js';
import { voiceOf, renderCry, CRY_SHAPES } from '../../src/audio/cry.js';
import { SFX_NAMES } from '../../src/audio/sfx.js';
import { AudioSystem } from '../../src/audio/audio.js';
import { Bus } from '../../src/core/events.js';
const TRACK_LIST = 'title village lane wold wold_night city interior battle_wild battle_trainer battle_gym battle_surge raid victory final sorrow'.split(' ');
const SFX_LIST = `ui_move ui_ok ui_back ui_open ui_error text_blip step_grass step_path step_stone step_wood step_snow step_water jump land bike_bell bike_roll door hit hit_strong hit_weak crit faint throw orb_open orb_wobble orb_click capture escape heal level xp evolve_start evolve_done surge_start surge_end surge_hit shield_break
beam fire water leaf zap ice rock wind shadow fairy punch metal roar thunder rain splash whistle crowd_cheer crowd_gasp crest item money save pickup rustle alert`.split(/\s+/);
const SPECIES = 'clovub brambrock thornbarrow sootlet flumarten chimneral tarnlet lochorn tarnabull wagfinch vanewing bumbell morrisbee cottagail grimlet barghast jackolume tupstone slateram selkit selkora levervolt rimehart ptarmigale conkit conkeror kettlaw maylord maelmare chalkanoth'.split(' ');
const mod = (x, n = 12) => ((x % n) + n) % n;

test('every contract track and effect exists', () => {
  for (const t of TRACK_LIST) assert.ok(TRACKS.includes(t), t); for (const s of SFX_LIST) assert.ok(SFX_NAMES.includes(s), s);
});
test('every bar of every line adds up and every track is a 16+ bar form with contrast', () => {
  for (const [name, s] of Object.entries(SONGS)) {
    for (const [k, sec] of Object.entries(s.sec)) { const n = sec.ch.split('|').length, key = keyOf(sec.key ?? s.key); chords(sec.ch, s.meter);
      for (const l of ['mel', 'ctr', 'riff']) if (sec[l]) { const m = melody(sec[l], key); assert.equal(m.bars.length, n, `${name}.${k}.${l} bar count`); m.bars.forEach((b, i) => assert.ok(Math.abs(b - s.meter) < 1e-6, `${name}.${k}.${l} bar ${i + 1} holds ${b}`)); } }
    const c = compile(name); assert.ok(c.bars.length >= 16, name); assert.ok(new Set(s.form.map((f) => f.s)).size >= 2, name + ' has one section only'); assert.ok(songSeconds(name) > 50, name + ' loops too soon');
    for (const b of c.bars) for (const e of b.ev) { assert.ok(e.u >= 0 && e.u < s.meter + 1e-6 && e.v > 0, name); if (e.i) assert.ok(Number.isFinite(e.m) && e.m > 20 && e.m < 110, `${name} ${e.r} ${e.m}`); }
  }
});
test('melodies sit on their harmony', () => {
  let on = 0, all = 0;
  for (const [name, s] of Object.entries(SONGS)) for (const [k, sec] of Object.entries(s.sec)) { const key = keyOf(sec.key ?? s.key), cs = chords(sec.ch, s.meter);
    for (const n of melody(sec.mel, key).notes) { const c = chordAt(cs, n.u); all += n.d; if (c.pcs.includes(mod(n.m))) on += n.d; else if (n.d >= 3) assert.ok(!c.pcs.some((p) => mod(p + 1) === mod(n.m)), `${name}.${k} holds a clash at unit ${n.u} over ${c.name}`); } }
  assert.ok(on / all > 0.8, `chord tones ${(on / all).toFixed(2)}`);
});
test('the leitmotif opens title, victory and the final chorus, and nothing else shares a key and tempo', () => {
  const open = (song, sec) => { const s = SONGS[song], key = keyOf(s.sec[sec].key ?? s.key); return melody(s.sec[sec].mel, key).notes.slice(0, 5).map((n) => mod(n.m - key.major)); };
  const want = LEITMOTIF.semis.slice(0, 5).map((x) => mod(x)); for (const [s, k] of [['title', 'A'], ['victory', 'A'], ['final', 'C']]) assert.deepEqual(open(s, k), want, s);
  assert.equal(new Set(Object.values(SONGS).map((s) => s.key + s.bpm)).size, TRACKS.length); assert.equal(new Set(Object.values(SONGS).map((s) => s.key)).size, TRACKS.length, 'each track has its own key');
});
test('pads move by small steps', () => { let p = null; for (const c of chords('D | G | A | Bm | G | A | D', 8)) { const v = lead(c, p); if (p) assert.ok(v.reduce((a, x, i) => a + Math.abs(x - p[i]), 0) <= 14); p = v; } });
test('strings and bells are in tune, samples are clean and start and end at rest', () => {
  const cents = (y, f) => { const N = Math.min(8192, y.length >> 2), hop = Math.min(512, Math.floor(SR / f * 4)), ph = (o) => { let re = 0, im = 0; for (let i = 0; i < N; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N), a = 2 * Math.PI * f * (o + i) / SR; re += y[o + i] * h * Math.cos(a); im -= y[o + i] * h * Math.sin(a); } return Math.atan2(im, re); }; const d = mod(ph(3000 + hop) - ph(3000) + Math.PI, 2 * Math.PI) - Math.PI; return 1200 * Math.log2(1 + d / (2 * Math.PI * hop / SR) / f); };
  for (const n of ['harp', 'guitar', 'bass', 'glock']) for (let m = PITCHED[n].lo; m <= PITCHED[n].hi; m += PITCHED[n].step * 3) { const c = cents(PITCHED[n].make(m), mtof(m)); assert.ok(Math.abs(c) < 3, `${n} ${m} is ${c.toFixed(1)} cents out`); }
  for (const k of sampleKeys().filter((x) => /drum:\w+0|harp6|crowd/.test(x))) { const { data } = renderSample(k); let p = 0; for (const v of data) { assert.ok(Number.isFinite(v), k); p = Math.max(p, Math.abs(v)); } assert.ok(p > 0.2 && p <= 1, `${k} peak ${p}`); if (!k.startsWith('crowd')) assert.ok(Math.abs(data[data.length - 1]) < 0.01, k); }
  assert.equal(Object.keys(DRUMS).length, 14);
});
test('every species has its own repeatable voice; data wins over casting; odd data is tolerated', () => {
  const feat = SPECIES.map((id) => { const v = voiceOf(id), y = renderCry(v); let z = 0, e = 0; for (let i = 1; i < y.length; i++) { assert.ok(Number.isFinite(y[i])); if (y[i] * y[i - 1] < 0) z++; e += y[i] * y[i]; } assert.ok(e > 20, id); return { id, f: [Math.log2(v.f0) * 2, y.length / SR * 3, v.sylls.length, Math.log2(z / y.length * SR) * 2, CRY_SHAPES.indexOf(v.shape) * 0.5] }; });
  for (let i = 0; i < feat.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(...feat[i].f.map((x, k) => x - feat[j].f[k])) > 0.45, `${feat[i].id} sounds like ${feat[j].id}`);
  assert.deepEqual(renderCry(voiceOf('selkit')), renderCry(voiceOf('selkit'))); assert.equal(voiceOf('selkit', { cry: { pitch: 1, shape: 'roar' } }).shape, 'roar'); assert.equal(voiceOf('selkit', { cry: { pitch: 300, shape: 'yappy' } }).f0, 300); assert.ok(CRY_SHAPES.includes(voiceOf('nobody', { cry: { shape: 'zzz', pitch: 'x' } }).shape));
});
test('without WebAudio every call is harmless and mute still persists', () => {
  const toasts = []; let saves = 0; const G = { bus: new Bus(), settings: { master: 0.8, music: 0.22, sfx: 0.5, muted: false }, save: { saveSettings() { saves++; } }, ui: { toast: (t) => toasts.push(t) } }, a = new AudioSystem(G);
  a.init(); a.music('title'); a.music('nope'); a.sfx('hit'); a.sfx('nope'); a.cry('clovub'); a.ambience('birds'); a.crowd(0.5); a.sting('victory'); a.update(0.016); G.bus.emit('step', { surface: 'grass', run: true });
  assert.equal(a.toggleMute(), true); assert.equal(G.settings.muted, true); assert.equal(a.toggleMute(), false); assert.equal(saves, 2); assert.deepEqual(toasts, ['Sound off', 'Sound on']); assert.deepEqual(a.volumes({ music: 0.4, sfx: 9 }), { master: 0.8, music: 0.4, sfx: 1 }); a.dispose();
});

const URL_ = 'http://localhost:5173/tests/harness/audio.html', up = await fetch(URL_).then((r) => r.ok, () => false);
test('Chrome: renders and live path', { skip: !up && 'dev server not running', timeout: 170000 }, async (t) => {
  const { launch } = await import('../lib/browser.mjs'); const { browser, page, errors } = await launch({ width: 900, height: 600 }); const warnings = []; page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') warnings.push(m.text()); });
  const ok = (n, m) => { assert.equal(m.bad, 0, n + ' has NaN'); assert.ok(m.peak < -0.2, `${n} peaks at ${m.peak} dBFS`); assert.ok(Math.abs(m.dc) < 0.01, n + ' has DC'); };
  const many = (fn, list, ...a) => page.evaluate(async ([fn, list, a]) => { const out = {}, q = [...list]; await Promise.all([1, 2, 3, 4].map(async () => { while (q.length) { const n = q.shift(); out[n] = await window[fn](n, ...a); } })); return out; }, [fn, list, a]);
  try {
    await page.goto(URL_); await page.waitForFunction('window.ready');
    await t.test('nothing is created before a gesture; the first key starts the remembered track', async () => {
      assert.equal(await page.evaluate(() => { audio.music('title'); audio.sfx('hit'); return audio.ctx; }), null); await page.keyboard.press('e'); await page.waitForFunction("audio.ctx?.state==='running'");
      await page.evaluate(() => { const an = audio.ctx.createAnalyser(); an.fftSize = 8192; audio.mix.out.connect(an); window.level = () => { const d = new Float32Array(8192); an.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((s, v) => s + v * v, 0) / d.length); }; });
      await page.waitForFunction('level() > 0.0005', null, { timeout: 8000 }); assert.equal(await page.evaluate('audio.track'), 'title');
    });
    await t.test('crossfade, surge beat-lock, resume, mute, settings and voice cap', async () => {
      const r = await page.evaluate(async () => { const s = (ms) => new Promise((r) => setTimeout(r, ms)), hush = async () => { for (let i = 0; i < 40 && level() > 1e-4; i++) await s(100); return level(); }, o = {}; audio.music('battle_gym'); await s(1500); const gym = audio.player.cur; audio.music('battle_surge'); const su = audio.player.cur; o.surge = su.name; const k = (su.t - gym.t) / gym.beatLen; o.beat = Math.abs(k - Math.round(k)); o.tempo = Math.abs(su.beatLen - gym.beatLen); o.wait = su.t - audio.ctx.currentTime; const at = gym.bi;
        await s(900); o.dying = audio.player.dying.length; audio.music('battle_gym'); o.resumed = audio.player.cur.bi >= at; for (let i = 0; i < 160; i++) audio.sfx(SFX_NAMES[i % SFX_NAMES.length]); o.voices = audio.fx.live.length; await s(300); o.busy = level();
        audio.toggleMute(); o.muted = await hush(); o.toast = toasts.at(-1); o.saves = window.saves; o.set = G.settings.muted; audio.toggleMute(); G.settings.master = 0; G.bus.emit('settings', G.settings); o.zero = await hush(); G.settings.master = 0.8; G.bus.emit('settings', G.settings); const e = performance.now(); while (performance.now() - e < 1200); await s(700); o.after = level(); audio.music(null, { fade: 0.2 }); await s(500); o.left = audio.player.dying.length; o.track = audio.track; return o; });
      assert.equal(r.surge, 'battle_surge'); assert.ok(r.beat < 0.01, 'surge enters on the beat'); assert.ok(r.tempo < 1e-6); assert.ok(r.wait < 0.6, `surge waits ${r.wait}s`); assert.ok(r.dying <= 2); assert.ok(r.resumed); assert.ok(r.voices <= 28 && r.voices > 10, `voices ${r.voices}`); assert.ok(r.busy > 0.005);
      assert.ok(r.muted < 1e-4, `muted level ${r.muted}`); assert.equal(r.toast, 'Sound off'); assert.ok(r.saves >= 1); assert.equal(r.set, true); assert.ok(r.zero < 1e-4); assert.ok(r.after > 0.0005, 'music survives a stalled page'); assert.equal(r.left, 0); assert.equal(r.track, null);
    });
    await t.test('free roam picks its own ambience; explicit calls and loose names are honoured', async () => {
      const r = await page.evaluate(async () => { const o = {}, look = () => { for (let i = 0; i < 2; i++) { audio.placeAt = 0; audio.tick(); } return audio.amb.name; }, go = () => { G.bus.emit('zone', {}); return look(); }; G.mode = 'title'; audio.ambience('wold'); o.title = audio.amb.name; let biome = 'coast'; G.world = { space: 'overworld', biomeAt: () => biome }; G.player = { pos: { x: 0, z: 0 } }; G.env = { hour: 12, weather: 'sunny' }; G.mode = 'world'; o.coast = go(); G.env.hour = 22; biome = 'meadow'; o.night = go(); G.env.weather = 'storm'; o.storm = go(); G.world.space = 'den'; o.den = go(); audio.ambience('birds'); o.held = look(); G.world.space = 'barn'; o.barn = go();
        await new Promise((r) => setTimeout(r, 200)); audio.fx.live.length = 0; G.bus.emit('step', { surface: 'sand' }); audio.sfx('step_path'); o.steps = audio.fx.live.length; audio.sting('reveal'); audio.sfx('levelup'); audio.sfx('no_such_sound'); o.cues = audio.fx.live.length; G.mode = 'boot'; return o; });
      assert.deepEqual(r, { title: 'birds', coast: 'sea', night: 'night', storm: 'rain', den: 'cave', held: 'birds', barn: null, steps: 1, cues: 3 });
    });
    const def = {}, sfx = {};
    await t.test('every track', async () => { Object.assign(def, await many('track', TRACK_LIST, 7)); for (const [n, m] of Object.entries(def)) { ok(n, m); assert.ok(m.rms > -48, `${n} is nearly silent (${m.rms})`); assert.ok(m.live > 5, n); } const hot = await many('track', ['final', 'battle_surge', 'raid'], 7, { settings: { master: 1, music: 1, sfx: 1 } }); for (const [n, m] of Object.entries(hot)) ok(n + ' at full volume', m); });
    await t.test('every effect', async () => { Object.assign(sfx, await many('effect', SFX_NAMES, 2.8)); for (const [n, m] of Object.entries(sfx)) { ok(n, m); assert.ok(m.peak > -42, `${n} is inaudible (${m.peak})`); } const hot = await many('effect', ['surge_hit', 'surge_start', 'hit_strong', 'crest'], 2.8, { unity: true }); for (const [n, m] of Object.entries(hot)) ok(n + ' at full volume', m); });
    await t.test('cries, places and crowds', async () => { for (const [n, m] of Object.entries(await many('voice', SPECIES))) { ok(n, m); assert.ok(m.peak > -30, n); } for (const [n, m] of Object.entries(await many('place', ['birds', 'wind', 'rain', 'night', 'sea', 'city', 'stadium', 'cave'], 6))) { ok(n, m); assert.ok(m.rms > -70 && m.rms < -24, `${n} ${m.rms}`); }
      const c = await many('stand', [0.2, 0.6, 1], 4); for (const [n, m] of Object.entries(c)) ok('crowd ' + n, m); assert.ok(c[1].rms > c[0.2].rms + 4, 'a full stand is louder than a quiet one'); });
    await t.test('music is quiet beside the effects at default settings', () => { const med = (a) => a.sort((x, y) => x - y)[a.length >> 1], m = med(Object.values(def).map((x) => x.rms)), fx = ['hit', 'hit_strong', 'crit', 'capture', 'level', 'beam', 'roar', 'surge_hit', 'metal', 'zap'].map((n) => sfx[n]); t.diagnostic(`music median RMS ${m} dBFS; effect median peak ${med(fx.map((x) => x.peak))}, loud part ${med(fx.map((x) => x.loud))}`); assert.ok(m < -28 && Math.max(...Object.values(def).map((x) => x.rms)) < -26); assert.ok(med(fx.map((x) => x.loud)) > m + 3); assert.ok(med(fx.map((x) => x.peak)) > med(Object.values(def).map((x) => x.peak)) + 4); });
    assert.deepEqual(errors, []); assert.deepEqual(warnings, []);
  } finally { await browser.close(); }
});
