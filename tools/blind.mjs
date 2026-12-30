// Mixes our pictures with the references under neutral names for blind critique. node tools/blind.mjs <outDir> <keyFile> <ours…>
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
const [out, key, ...ours] = process.argv.slice(2); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true }); const refs = fs.readdirSync('refs').filter((f) => f.endsWith('.png')).map((f) => 'refs/' + f);
const all = [...ours, ...refs].map((f) => [Math.random(), f]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); const map = {};
all.forEach((f, i) => { const n = `p${String(i + 1).padStart(2, '0')}.png`; map[n] = f; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', f, '-vf', 'scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720', '-map_metadata', '-1', path.join(out, n)]); });
fs.writeFileSync(key, JSON.stringify(map, null, 1)); console.log(all.length, 'pictures in', out);
