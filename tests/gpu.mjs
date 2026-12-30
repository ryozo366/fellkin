import { launch } from './lib/browser.mjs';
const { browser, page } = await launch();
await page.goto('about:blank');
console.log(await page.evaluate(async () => {
  const c = document.createElement('canvas'); const gl = c.getContext('webgl2');
  const e = gl.getExtension('WEBGL_debug_renderer_info');
  let n = 0; const t0 = performance.now();
  await new Promise(r => { const f = () => { n++; performance.now() - t0 > 1000 ? r() : requestAnimationFrame(f); }; f(); });
  return { r: gl.getParameter(e.UNMASKED_RENDERER_WEBGL), samples: gl.getParameter(gl.MAX_SAMPLES), rafHz: n };
}));
await browser.close();
