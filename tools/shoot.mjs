// node tools/shoot.mjs creatures/clovub [humans/wren ...] [--gilded] [--face] [--back] → compare/models/<id>[_gilded][_face|_back].png contact sheets, in the real game shader.
// The close-up cameras read the head out of the GLB itself, so they frame a snail, a horse and a person equally well.
import { launch } from '../tests/lib/browser.mjs'; import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import os from 'node:os';
const args = process.argv.slice(2); const flags = new Set(args.filter((a) => a.startsWith('--'))); const ids = args.filter((a) => !a.startsWith('--')); const base = process.env.BASE ?? 'http://localhost:5173';
const g = flags.has('--gilded'), kind = flags.has('--face') ? 'face' : flags.has('--back') ? 'back' : '', CELL = 420, BIG = kind ? 1500 : CELL;
const { browser, page, errors } = await launch({ width: BIG, height: BIG });
const FAR = 4.7;   // an attack lunges half a body length or more: step back so it stays in frame
const body = [[{ yaw: 0, pitch: 4 }, { yaw: 35, pitch: 12 }, { yaw: 90, pitch: 4 }, { yaw: 180, pitch: 8 }], [{ yaw: 50, speed: 1, phase: .2 }, { yaw: 60, speed: 6, run: 1, phase: .1 }, { yaw: 65, action: 'attack', at: .45, dist: FAR }, { yaw: 40, action: 'special', at: .62, dist: 3.6 }], [{ yaw: 40, action: 'hit', at: .4 }, { yaw: 40, action: 'faint', at: 1 }, { yaw: 20, action: 'cheer', at: .3, dist: 3.6 }, { yaw: 25, surge: 1, pitch: -6 }]];
const face = [[{ yaw: 0 }, { yaw: 30 }, { yaw: 75 }, { yaw: 180 }]].map((r) => r.map((o) => ({ pitch: 4, wide: 1.25, ...o })));
const back = [[{ yaw: 180, wide: 1.5 }, { yaw: 148, wide: 1.5 }, { yaw: 200, pitch: 24, wide: 1.5 }, { yaw: 180, pitch: 16, wide: 5, drop: 1.5 }], [{ yaw: 180, wide: 2.6, drop: 1.3 }, { yaw: 145, wide: 2.6, drop: 1.3 }, { yaw: 215, wide: 2.6, drop: 1.3 }, { yaw: 170, speed: 6, run: 1, phase: .1, pitch: 14, wide: 5, drop: 1.5 }]].map((r) => r.map((o) => ({ pitch: 8, ...o })));
/** Centre and radius of the head at rest, from the vertices that follow the head bone. */
function headOf(id) {
  const b = fs.readFileSync(`public/models/${id}.glb`), jl = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + jl)), bin = 28 + jl, joints = j.skins[0].joints.map((n) => j.nodes[n].name), head = joints.indexOf('head'); const ax = [[], [], []];
  const at = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return [bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count, a.componentType]; };
  for (const p of j.meshes[0].primitives) { const [P, n] = at(p.attributes.POSITION), [J] = at(p.attributes.JOINTS_0), [W] = at(p.attributes.WEIGHTS_0); for (let i = 0; i < n; i++) if (b[J + i * 4] === head && b.readFloatLE(W + i * 16) > .6) for (let k = 0; k < 3; k++) ax[k].push(b.readFloatLE(P + i * 12 + k * 4)); }
  const q = ax.map((v) => { v.sort((x, y) => x - y); return [v[Math.floor(v.length * .06)], v[Math.floor(v.length * .94)]]; }); return { c: q.map(([a, z]) => (a + z) / 2), r: Math.max(...q.map(([a, z]) => (z - a) / 2)) };
}
/** Square of the picture around a point, for the harness camera (28° lens, aimed at the body's axis). */
function clipFor(o, H, h) {
  const y = o.yaw * Math.PI / 180, p = (o.pitch ?? 10) * Math.PI / 180, d = H * 3.1 * (o.dist ? o.dist / 3.1 : 1), q = [h.c[0], h.c[1] - (o.drop ?? 0) * h.r - H * .52, h.c[2]]; const f = [-Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p)], r = [Math.cos(y), 0, -Math.sin(y)], u = [f[2] * r[1] - f[1] * r[2], f[0] * r[2] - f[2] * r[0], f[1] * r[0] - f[0] * r[1]].map((v) => -v); const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const s = (BIG / 2) / Math.tan(14 * Math.PI / 180) / (d + dot(q, f)), w = Math.min(BIG, 2 * h.r * o.wide * s), up = u[1] < 0 ? -1 : 1; const x = BIG / 2 + dot(q, r) * s - w / 2, t = BIG / 2 - dot(q, u) * up * s - w / 2; const lim = (v) => Math.max(0, Math.min(BIG - w, v)); return { x: lim(x), y: lim(t), width: w, height: w };
}
for (const id of ids) {
  await page.goto(`${base}/tests/harness/model.html?id=${id}${g ? '&gilded=1' : ''}`); await page.waitForFunction('window.ready', null, { timeout: 30000 }); const info = await page.evaluate('window.info');
  if (info.placeholder) { console.log(id, 'NO MODEL (placeholder shown)'); continue; }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shoot-')), rows = { face, back }[kind] ?? body, h = kind && headOf(id); let n = 0;
  for (const r of rows) for (const o of r) { await page.evaluate((x) => window.snap(x), o); await page.screenshot({ path: path.join(tmp, `${String(n++).padStart(2, '0')}.png`), ...(kind ? { clip: clipFor(o, info.height, h) } : {}) }); }
  const out = `compare/models/${id.split('/')[1]}${g ? '_gilded' : ''}${kind && '_' + kind}.png`; fs.mkdirSync('compare/models', { recursive: true }); const f = Array.from({ length: n }, (_, i) => path.join(tmp, `${String(i).padStart(2, '0')}.png`));
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...f.flatMap((p) => ['-i', p]), '-filter_complex', f.map((_, i) => `[${i}:v]scale=${CELL}:${CELL}:flags=lanczos,setsar=1[v${i}]`).join(';') + ';' + f.map((_, i) => `[v${i}]`).join('') + `xstack=inputs=${n}:layout=${f.map((_, i) => `${(i % 4) * CELL}_${Math.floor(i / 4) * CELL}`).join('|')}[o]`, '-map', '[o]', '-frames:v', '1', '-update', '1', out]); fs.rmSync(tmp, { recursive: true, force: true }); console.log(id, '→', out, `h=${info.height} bones=${info.bones.length}`);
}
if (errors.length) console.log('ERRORS\n' + [...new Set(errors)].slice(0, 8).join('\n')); await browser.close();
