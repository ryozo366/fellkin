// First-boot smoke test: loads the real game, waits for the title, reports errors, timings and a screenshot.
import { launch } from '../lib/browser.mjs';
const url = process.argv[2] ?? 'http://localhost:5173/';
const { browser, page, errors } = await launch({ width: 1600, height: 900 });
const logs = []; page.on('console', (m) => { if (/\[boot\]|not built/.test(m.text())) logs.push(m.text()); });
const t0 = Date.now(); await page.goto(url);
await page.waitForFunction(() => window.G?.ready, null, { timeout: 90000 }).catch((e) => errors.push('never ready: ' + e.message));
const ready = Date.now() - t0; await page.waitForTimeout(5000);
await page.screenshot({ path: 'compare/dev/boot/title.png' });
const fps = await page.evaluate(() => new Promise((ok) => { let n = 0, worst = 0, last = performance.now(); const s = last; const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - s > 3000) ok({ fps: +(n * 1000 / (t - s)).toFixed(1), worst: +worst.toFixed(1), calls: window.G.engine.renderer.info.render.calls, tris: window.G.engine.renderer.info.render.triangles, mode: window.G.mode }); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
console.log(JSON.stringify({ ready, fps, logs, errors: errors.slice(0, 20) }, null, 1));
await browser.close();
