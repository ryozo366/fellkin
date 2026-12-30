// Shared Playwright launcher: headless Chrome on the real GPU.
import { chromium } from 'playwright-core';
export async function launch({ width = 1280, height = 720, headless = true, recordDir = null } = {}) {
  const browser = await chromium.launch({
    channel: 'chrome', headless,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-gpu-rasterization',
      '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
  });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1,
    ...(recordDir ? { recordVideo: { dir: recordDir, size: { width, height } } } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /THREE|WebGL|shader/i.test(m.text()))) errors.push(`[${m.type()}] ${m.text()}`); });
  page.on('pageerror', e => errors.push(`[pageerror] ${e.message}\n${e.stack || ''}`));
  page.on('requestfailed', r => errors.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`));
  return { browser, context, page, errors };
}
