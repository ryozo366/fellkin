// node tools/models.mjs creatures/clovub humans/wren ... [--shoot] [--face] [--gilded]   or:  all
// Builds each model in its own headless Blender, several at once, then photographs them in parallel.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const BL = process.env.BLENDER ?? (() => { const d = 'C:/Program Files/Blender Foundation'; const v = fs.existsSync(d) ? fs.readdirSync(d).sort().pop() : null; return v ? `${d}/${v}/blender.exe` : 'blender'; })();
const args = process.argv.slice(2); const flags = args.filter((a) => a.startsWith('--')); let ids = args.filter((a) => !a.startsWith('--'));
if (ids[0] === 'all') ids = ['creatures', 'humans', 'props'].flatMap((g) => (fs.existsSync('blender/' + g) ? fs.readdirSync('blender/' + g) : []).filter((f) => f.endsWith('.py') && !f.startsWith('_')).map((f) => `${g}/${f.slice(0, -3)}`));
const run = (cmd, a) => new Promise((res) => { const p = spawn(cmd, a, { windowsHide: true }); let o = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { o += d; }); p.on('close', (c) => res({ c, o })); p.on('error', (e) => res({ c: 1, o: String(e) })); });
const pool = async (list, n, fn) => { const q = [...list]; await Promise.all(Array.from({ length: Math.min(n, q.length) }, async () => { while (q.length) await fn(q.shift()); })); };
let bad = 0; const t0 = Date.now(); const J = Number(process.env.JOBS ?? Math.max(2, Math.floor(os.cpus().length / 4)));
await pool(ids, J, async (id) => { const r = await run(BL, ['-b', '--factory-startup', '--python', 'blender/build.py', '--', id]); const keep = r.o.split(/\r?\n/).filter((l) => /\[fellkit\]|\[propkit\]|FAILED|Error|File "|^\s{2,}\S|assert/i.test(l)).map((l) => l.replace(/ -> .*/, '')); if (r.c) bad++; console.log(keep.join('\n') || `${id} exit ${r.c}`); });
const shots = flags.filter((f) => f !== '--shoot'); if (flags.includes('--shoot')) await pool(ids.filter((i) => !i.startsWith('props')), 3, async (id) => { const r = await run('node', ['tools/shoot.mjs', id, ...shots]); console.log(r.o.trim()); });
console.log(`done ${ids.length} in ${((Date.now() - t0) / 1000).toFixed(1)}s, ${bad} failed`); process.exit(bad ? 1 : 0);
