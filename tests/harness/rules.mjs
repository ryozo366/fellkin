// node tests/harness/rules.mjs → loads the rules and data in a real browser, plays 300 matches there and photographs the data book.
import { launch } from '../lib/browser.mjs';
const { browser, page, errors } = await launch({ width: 1500, height: 1000 });
try { for (const [n, q] of [['kin_a', 'v=kin&from=0'], ['kin_b', 'v=kin&from=9'], ['kin_c', 'v=kin&from=18'], ['kin_d', 'v=kin&from=27'], ['moves', 'v=moves'], ['match', 'v=match']]) { await page.goto('http://localhost:5173/tests/harness/rules.html?' + q); await page.waitForFunction(() => window.done, null, { timeout: 20000 }); await page.screenshot({ path: `compare/dev/rules_${n}.png`, fullPage: true }); console.log(n, JSON.stringify(await page.evaluate(() => window.done))); } } finally { await browser.close(); }
console.log(errors.length ? errors.join('\n') : 'no console errors');
