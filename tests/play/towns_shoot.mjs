// node tests/play/towns_shoot.mjs <set> [query] : photographs the towns harness. Sets live in towns_views.json next to this file.
import { launch } from '../lib/browser.mjs'; import fs from 'node:fs';
const [set = 'rooms', query = ''] = process.argv.slice(2); const V = JSON.parse(fs.readFileSync(new URL('./towns_views.json', import.meta.url)))[set]; const { browser, page, errors } = await launch({ width: 1280, height: 720 }); page.on('console', (m) => { if (/^\[(towns|settle|props|env)/.test(m.text())) console.log(m.text()); });
try { await page.goto('http://localhost:5173/tests/harness/towns.html?' + query); await page.waitForFunction(() => window.ready || window.failed, null, { timeout: 50000 }); fs.mkdirSync('compare/dev', { recursive: true });
  for (const [name, o] of Object.entries(V)) { const i = await page.evaluate((o) => window.shot(o), o); await page.screenshot({ path: `compare/dev/${set}_${name}.png` }); console.log(name, JSON.stringify(i)); } } catch (e) { console.log('FAIL', e.message); }
console.log(errors.length ? 'ERRORS\n' + [...new Set(errors)].slice(0, 12).join('\n') : 'clean'); await browser.close();
