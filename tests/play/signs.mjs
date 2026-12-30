// Can you find the shop and the places that heal? Photographs each from the street, plus the map. node tests/play/signs.mjs [outDir] [name,name]
import { mkdirSync } from 'node:fs'; import { launch } from '../lib/browser.mjs';
const [out = 'compare/signs', pick = ''] = process.argv.slice(2); mkdirSync(out, { recursive: true }); const url = process.env.URL ?? 'http://localhost:5173/';
const VIEWS = { // name: [x, z, look at x, look at z, hour, stage]
  square: [0, -182, 0, -212, 13, 'city'], behind: [44, -214, 30, -204, 13, 'city'], wayside: [12, -196, 30, -204, 13, 'city'], shop: [-12, -194, -30, -200, 13, 'city'], shop_night: [-8, -190, -30, -200, 22.5, 'city'], gull: [222, 88, 212.5, 73, 11, 'moss'],
  hut_gate: [1, 172, 9.6, 158.6, 12, 'wold'], hut_mere: [60, 108, 84.4, 90.6, 15, 'wold'], hut_far: [30, 100, 84.4, 90.6, 15, 'wold'], home: [4, 336, 24, 349, 10, 'lane'] };
const { browser, page, errors } = await launch({ width: 1600, height: 900 }); const nap = (ms) => page.waitForTimeout(ms);
await page.goto(url); await page.waitForFunction(() => window.G?.ready && G.mode === 'title', null, { timeout: 60000 }); await page.waitForSelector('.ti-menu', { state: 'attached' }); await nap(400);
await page.evaluate(() => { document.querySelector('.ti-menu')?.parentElement.remove(); G.input.stack.length = 1; G.input.setBase('world'); G.camera.release(0); G.state.player.name = 'Robin'; G.story.begun = true; G.story.quiet = 1e9; }); let at = null;
const shot = (n) => page.screenshot({ path: `${out}/${n}.png` });
for (const [name, [x, z, lx, lz, hour, stage]] of Object.entries(VIEWS)) {
  if (pick && !pick.split(',').includes(name)) continue; if (stage !== at) { await page.evaluate((s) => { G.story.jump(s); }, stage); at = stage; await nap(900); }
  await page.evaluate(([x, z, y, h]) => { G.env.autoWeather = false; G.player.teleport(x, z, y); G.camera.snap?.(y); G.env.setHour(h, 0); G.env.setWeather('sunny', 0); G.story.quiet = 1e9; }, [x, z, Math.atan2(lx - x, lz - z), hour]); await nap(2400); await shot(name); }
if (!pick || pick.includes('map')) { if (at !== 'city') { await page.evaluate(() => { G.story.jump('city'); }); await nap(900); } await page.evaluate(() => { G.player.teleport(0, -190, Math.PI); }); await nap(500); await page.evaluate(() => { G.menus.open('map'); }); await nap(6000); await shot('map_city'); await page.keyboard.press('Escape'); await nap(700); await page.evaluate(() => G.player.teleport(20, 100, 0)); await nap(500); await page.evaluate(() => { G.menus.open('map'); }); await nap(2500); await shot('map_wold'); }
console.log('errors', errors.length, [...new Set(errors)].slice(0, 6).map((e) => e.slice(0, 300)).join('\n')); await browser.close();
