// Full fights played end to end by a bot, then the world is checked for anything left behind.
// node tests/harness/battle.mjs [flow ...]   flows: wild run lose catch slip trainer stadium raid raidcatch evolve items box nofx skip all
import { launch } from '../lib/browser.mjs';
const FLOWS = {
  wild: { q: '', js: `setParty([['clovub',14],['tarnlet',12]]); bot.always=['slot1','slot2']; go('wild',{foes:[['wagfinch',7]]})`, out: ['win'] },
  run: { q: 'weather=rain', js: `setParty([['clovub',30]]); bot.always=['back','interact']; go('wild',{foes:[['wagfinch',4]]})`, out: ['run'] },
  lose: { q: '', js: `setParty([['wagfinch',3],['wagfinch',2]]); bot.always=['slot1','slot1']; go('wild',{foes:[['barghast',30]]})`, out: ['lose'] },
  catch: { q: 'hour=20', js: `G.cheats.catchAlways=true; bot.always=['slot2','interact']; go('wild',{foes:[['tarnlet',12]]})`, out: ['caught'], check: `G.state.party.length===4 && G.state.guide.caught.tarnlet===1 && G.state.bag.orb_copper===9` },
  slip: { q: '', js: `setParty([['clovub',12]]); G.state.bag={orb_copper:2}; bot.plan=[['slot2','interact'],['slot2','interact']]; bot.always=['slot1','slot2']; go('wild',{foes:[['barghast',9]]})`, out: ['win', 'lose', 'caught'] },
  trainer: { q: '', js: `setParty([['clovub',14],['grimlet',14]]); bot.always=['slot1','slot2']; go('trainer',{trainer:'lane_kit'})`, out: ['win'], check: `G.state.money===3240 && G.state.bag.orb_copper===12` },
  stadium: { q: 'arena=pitch', js: `setParty([['lochorn',24],['brambrock',24],['vanewing',24]]); bot.plan=[['surge','interact']]; bot.always=['slot1','slot2']; go('trainer',{trainer:'fern',arena:'mossgate'})`, out: ['win', 'lose'] },
  raid: { q: 'arena=pitch', js: `setParty([['lochorn',30],['brambrock',30],['vanewing',30]]); bot.plan=[['surge','interact']]; bot.always=['slot1','slot1']; go('raid',{arena:'den',foes:[['bumbell',12]],stars:1})`, out: ['win', 'caught', 'lose'] },
  raidcatch: { q: 'arena=pitch', js: `setParty([['tarnabull',55],['conkeror',55]]); G.cheats.catchAlways=true; bot.always=['slot1','slot1','slot2','interact']; go('raid',{arena:'den',foes:[['conkit',10]],stars:1})`, out: ['caught'], check: `G.state.party.some(f=>f.id==='conkit')` },
  evolve: { q: '', js: `setParty([['clovub',15]]); G.state.party[0].xp=fk.xpFor(16,'steady')-3; bot.always=['slot1','slot2']; go('wild',{foes:[['wagfinch',9]]})`, out: ['win'], check: `G.state.party[0].id==='brambrock'` },
  items: { q: '', js: `setParty([['clovub',12],['tarnlet',12]]); G.state.party[0].hp=9; bot.plan=[['slot3','interact','interact'],['slot4','interact']]; bot.always=['slot1','slot2']; go('wild',{foes:[['selkit',9]]})`, out: ['win', 'lose'] },
  box: { q: '', js: `setParty([1,2,3,4,5,6].map(()=>['clovub',12])); G.cheats.catchAlways=true; bot.always=['slot2','interact']; go('wild',{foes:[['conkit',10]]})`, out: ['caught'], check: `G.state.party.length===6 && G.state.box.length===1` },
  nofx: { q: 'fx=0&arena=pitch', js: `setParty([['lochorn',30],['brambrock',30]]); bot.plan=[['surge','interact']]; bot.always=['slot1','slot2']; G.cheats.surgeAnywhere=true; go('trainer',{trainer:'fern',arena:'mossgate'})`, out: ['win', 'lose'] },
  world: { q: 'world=1', js: `G.player.teleport(20,60,0); setParty([['clovub',20]]); bot.always=['slot1','slot2']; go('wild',{foes:[['levervolt',10]],pos:[20,G.world.heightAt(20,64),64]})`, out: ['win'], check: `G.camera.mode==='follow' && G.player.pos.distanceTo(new THREE.Vector3(20,G.player.pos.y,60))<0.5` },
  broken: { q: 'weather=fog', err: true, js: `const c=G.ui.battle.command.bind(G.ui.battle); G.ui.battle.command=()=>{ G.ui.battle.command=c; throw new Error('injected'); }; go('wild',{foes:[['wagfinch',7]]})`, out: ['run'] },
  skip: { q: 'arena=pitch', js: `setParty([['lochorn',30]]); G.cheats.surgeAnywhere=true; bot.plan=[['surge','interact']]; bot.always=['slot1','slot2']; bot.mash=true; go('wild',{foes:[['barghast',24]]})`, out: ['win', 'lose'] },
};
const want = process.argv.slice(2); const names = !want.length || want[0] === 'all' ? Object.keys(FLOWS) : want; let bad = 0;
const { browser, page, errors } = await launch({ width: 960, height: 540 });
try {
  for (const n of names) {
    const f = FLOWS[n], t0 = Date.now(), e0 = errors.length; await page.goto(`http://localhost:5173/tests/harness/battle.html?${f.q}`); await page.waitForFunction('window.ready', null, { timeout: 45000 }); await page.waitForTimeout(400);
    const a = await page.evaluate('probe()'); await page.evaluate(`G.cheats.speed=${process.env.SPEED ?? 6}; bot.on=true; bot.quick=true; ${f.js}`); let end = null; try { await page.waitForFunction('!window.running', null, { timeout: +(process.env.LIMIT ?? 50000) }); } catch { end = 'TIMEOUT'; }
    await page.waitForTimeout(500); const z = await page.evaluate('probe()'); const log = await page.evaluate('window.evlog'); const prob = []; if (end) prob.push(end + ' ' + JSON.stringify(z.ev)); if (!f.out.includes(z.last?.outcome)) prob.push('outcome ' + JSON.stringify(z.last)); if (f.check && !(await page.evaluate(f.check))) prob.push('check failed: ' + f.check); if (z.mode !== 'world' || z.active) prob.push('mode ' + z.mode); if (z.stack !== 'world') prob.push('input ' + z.stack); if (z.frozen) prob.push('player frozen ' + z.frozen); if (z.scale !== 1) prob.push('timeScale ' + z.scale); if (z.scene > a.scene) prob.push(`scene ${a.scene}→${z.scene}`); const w = await page.evaluate('G.env.weather+"|"+(G.env.surgeLevel??0).toFixed(2)'); if (!w.startsWith(f.q.match(/weather=(\w+)/)?.[1] ?? 'sunny')) prob.push('weather ' + w);
    const errs = [...new Set(errors.slice(e0))]; if (errs.length && !f.err) prob.push(errs.length + ' console errors: ' + errs.slice(0, 3).join(' | ').slice(0, 900)); if (prob.length) bad++; console.log(`${prob.length ? 'FAIL' : 'ok  '} ${n.padEnd(9)} ${z.last?.outcome} ${((Date.now() - t0) / 1000).toFixed(1)}s turns=${log?.turns ?? '?'} geos ${a.geos}→${z.geos} progs ${z.progs}` + (prob.length ? '\n     ' + prob.join('\n     ') : ''));
  }
} finally { await browser.close(); } process.exit(bad ? 1 : 0);
