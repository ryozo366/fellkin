// node tests/harness/actors.mjs <file.js> [query] : runs a snippet file (async function body with { page, shot, ev }) against actors.html.
import { launch } from '../lib/browser.mjs'; import fs from 'node:fs';
const [file, query = 'manual=1&hud=0'] = process.argv.slice(2); const size = (process.env.SIZE ?? '1280x720').split('x').map(Number);
const { browser, page, errors } = await launch({ width: size[0], height: size[1] }); const t0 = Date.now();
try {
  await page.goto(`${process.env.BASE ?? 'http://localhost:5173'}/tests/harness/actors.html?${query}`); await page.waitForFunction('window.ready', null, { timeout: 50000 });
  const ev = (f, a) => page.evaluate(f, a); const shot = async (name) => { await ev(() => { if (new URLSearchParams(location.search).get('manual') === '1') window.draw(); }); await page.screenshot({ path: `compare/dev/actors/${name}.png` }); };
  await new (Object.getPrototypeOf(async function () {}).constructor)('page', 'ev', 'shot', fs.readFileSync(file, 'utf8'))(page, ev, shot);
} catch (e) { console.log('FAILED', e.message.slice(0, 1200)); process.exitCode = 1; } finally { if (errors.length) { console.log('ERRORS ' + errors.length + '\n' + [...new Set(errors)].slice(0, 10).join('\n').slice(0, 3000)); process.exitCode = 1; } console.log(`${((Date.now() - t0) / 1000).toFixed(1)} s`); await browser.close(); }
