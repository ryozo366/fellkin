// Contact sheet: node tools/sheet.mjs out.png cols cellWidth a.png b.png …  (ffmpeg)
import { spawnSync } from 'node:child_process'; const [out, cols, w, ...f] = process.argv.slice(2); const c = +cols, r = Math.ceil(f.length / c);
const inp = f.flatMap((p) => ['-i', p]); const sc = f.map((_, i) => `[${i}:v]scale=${w}:-2,setsar=1,pad=iw+6:ih+6:3:3:black[v${i}]`).join(';'); const cells = f.map((_, i) => `[v${i}]`).join('');
const layout = f.map((_, i) => { const x = i % c, y = Math.floor(i / c); return `${x ? Array.from({ length: x }, (_, k) => `w${k}`).join('+') : 0}_${y ? Array.from({ length: y }, (_, k) => `h${k * c}`).join('+') : 0}`; }).join('|');
const s = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inp, '-filter_complex', f.length > 1 ? `${sc};${cells}xstack=inputs=${f.length}:layout=${layout}:fill=black[o]` : `${sc};[v0]null[o]`, '-map', '[o]', '-frames:v', '1', out], { stdio: 'inherit' }); process.exit(s.status);
