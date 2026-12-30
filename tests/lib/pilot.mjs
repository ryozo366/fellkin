// A small robot player: real key presses and mouse only. Reads the game's state to decide, never writes to it (except through the F2 panel's own buttons).
const KEY = { up: 'w', left: 'a', down: 's', right: 'd' };
export function pilot(page, { log = () => {} } = {}) {
  const ev = (f, a) => page.evaluate(f, a), nap = (ms) => page.waitForTimeout(ms);
  const held = new Set(); const hold = async (k, on) => { if (on === held.has(k)) return; if (on) { held.add(k); await page.keyboard.down(k); } else { held.delete(k); await page.keyboard.up(k); } };
  const release = async () => { for (const k of [...held]) await hold(k, false); };
  const tap = async (k, ms = 45) => { await page.keyboard.down(k); await nap(ms); await page.keyboard.up(k); };
  const look = () => ev(() => {
    const B = G.ui.battle, d = (s) => { const e = document.querySelector(s); return !!e && !e.classList.contains('hide') && e.offsetParent !== null; };
    const p = G.player.pos, f = G.engine.camera.matrixWorld.elements; const c = B?.c, mv = c && !c.dead && B.el?.dataset.view === 'fight' ? [...document.querySelectorAll('.fan .tk')].map((e, i) => { const o = G.battle.core?.options?.().moves?.[i] ?? {}; return { index: i, ok: o.ok !== false && e.getAttribute('aria-disabled') !== 'true', power: +(e.querySelector('.tk-meta b')?.textContent ?? 0), eff: o.eff ?? 1 }; }) : null;
    return { mode: G.mode, ctx: G.input.context, scene: G.story.scene?.name ?? null, quest: G.state.quest, space: G.world.space, busy: !!G.world.busy, x: p.x, y: p.y, z: p.z, fx: -f[8], fz: -f[10], view: B?.el?.dataset.view ?? null, fighting: G.battle.active === true, canSurge: !!c?.canSurge, surge: !!c?.surge, phase: c?.phase ?? null, moves: mv && mv.map((m) => ({ i: m.index, ok: m.ok !== false && m.pp !== 0, pow: (m.power ?? 0) * (m.eff ?? 1) || (m.power ? 0 : 1) })), results: d('.rs'), starter: d('.sp'), name: d('.ng'), title: d('.ttl'), hp: G.state.party[0]?.hp ?? 0, party: G.state.party.length, lv: G.state.party.map((q) => q.level) };
  });
  /** Turn camera-relative keys towards a point. */
  async function steer(s, x, z) { const dx = x - s.x, dz = z - s.z, l = Math.hypot(dx, dz) || 1, fl = Math.hypot(s.fx, s.fz) || 1, fx = s.fx / fl, fz = s.fz / fl; const f = (dx * fx + dz * fz) / l, r = (dx * -fz + dz * fx) / l; await hold(KEY.up, f > 0.38); await hold(KEY.down, f < -0.38); await hold(KEY.right, r > 0.38); await hold(KEY.left, r < -0.38); return l; }
  /** Walk there. Stops early when a scene, a battle or `until` takes over. */
  async function walk(x, z, { near = 1.2, sprint = true, ms = 25000, until = null } = {}) {
    const t0 = Date.now(); let best = 1e9, stuck = 0; await hold('Shift', sprint);
    try { while (Date.now() - t0 < ms) { const s = await look(); if (s.scene || s.fighting || s.mode !== 'world') return 'interrupted'; if (until && await until(s)) return 'until'; const d = await steer(s, x, z); if (d < near) return 'there'; if (d > best - 0.05) { if (++stuck === 14) { await tap('Space'); } if (stuck > 24) { await hold(KEY.left, true); await nap(420); await hold(KEY.left, false); stuck = 8; best = d; } } else { best = d; stuck = 0; } await nap(70); } return 'timeout'; } finally { await release(); }
  }
  /** One decision in a battle. plan: 'fight' | 'catch'. */
  async function fightStep(s, { plan = 'fight', surge = true, onSurge = null } = {}) {
    if (s.view === 'root') { if (s.phase === 'catch' || plan === 'catch') return tap('t'); if (surge && s.canSurge) { await onSurge?.(); return tap('r'); } return tap('1'); }
    if (s.view === 'orbs') return tap('t');
    if (s.view === 'fight') { const m = (s.moves ?? []).filter((q) => q.ok).sort((a, b) => b.pow - a.pow)[0]; return tap(String((s.moves ?? []).indexOf(m) + 1 || 1)); }
    if (s.view === 'team' || s.view === 'bag') return tap('e');
    return tap('e');
  }
  /** Keep playing whatever is on screen until done(state) is true. */
  async function until(done, { ms = 120000, every = 170, plan = 'fight', surge = true, onSurge, label = '', seen } = {}) {
    const t0 = Date.now(); let last = '', menus = 0;
    while (Date.now() - t0 < ms) {
      const s = await look(); if (await done(s)) return s; const k = [s.mode, s.ctx, s.scene, s.view, s.quest, s.starter, s.results, s.surge, s.phase].join('|'); if (k !== last) { last = k; await seen?.(s); }
      if (s.results || s.starter || s.ctx === 'dialog' || (s.ctx === 'menu' && (s.fighting || s.mode !== 'world' || s.scene || ++menus > 6))) await tap(s.name ? 'Enter' : 'e'); else if (s.fighting) await fightStep(s, { plan, surge, onSurge }); else if (s.ctx === 'title') await tap('e'); else if (s.scene || s.mode === 'cutscene') await tap('e');
      await nap(every);
    }
    throw new Error(`Gave up waiting (${label}): ` + JSON.stringify(await look()));
  }
  /* F2 panel, by clicking its own buttons */
  const dev = {
    open: async () => { if (await ev(() => G.dev.on !== true)) await tap('F2'); await nap(120); }, close: async () => { if (await ev(() => G.dev.on === true)) await tap('F2'); await nap(120); },
    async click(text, want = null) { await dev.open(); const b = page.locator('.fkd .d-b', { hasText: new RegExp('^' + text.replace(/[.*+?^${}()|[\]\\×]/g, (c) => (c === '×' ? '.' : '\\' + c)) + '$') }).first(); await b.scrollIntoViewIfNeeded(); await b.click(); await nap(140); const foot = () => page.locator('.fkd footer').innerText(); for (let i = 0; want && i < 60 && !want.test(await foot()); i++) await nap(120); return foot(); },
    async pick(label, value) { await dev.open(); await page.locator('.fkd label.d-r', { hasText: label }).first().locator('select').selectOption(value); await nap(80); },
    async type(section, label, v) { await dev.open(); const i = page.locator('.fkd section', { has: page.locator('h4', { hasText: section }) }).locator('label.d-r', { hasText: label }).first().locator('input'); await i.fill(String(v)); await i.press('Enter'); await i.evaluate((n) => n.blur()); await nap(80); },
  };
  /** Talk through whatever is on until the player has the controls back, and keeps them for a moment. */
  const free = async (ms = 60000) => { const t0 = Date.now(); let calm = 0; while (Date.now() - t0 < ms) { const s = await look(), ok = s.mode === 'world' && s.ctx === 'world' && !s.scene && !s.busy && !s.fighting; if (ok) { if (++calm > 5) return s; } else { calm = 0; if (s.fighting) await fightStep(s); else if (s.scene || s.ctx === 'dialog' || s.results) await tap('e'); } await nap(170); } throw new Error('never got the controls back: ' + JSON.stringify(await look())); };
  /* frame times */
  const perf = { async start() { await ev(() => { const P = window.__perf = { t: [], on: true, calls: 0, tris: 0 }; let last = performance.now(); const f = (t) => { if (!P.on) return; P.t.push(t - last); last = t; const s = G.engine.stats; P.calls = Math.max(P.calls, s.calls); P.tris = Math.max(P.tris, s.tris); requestAnimationFrame(f); }; requestAnimationFrame(f); }); }, async stop(label) { const r = await ev(() => { const P = window.__perf; P.on = false; const a = P.t.slice(2).sort((x, y) => x - y), sum = a.reduce((x, y) => x + y, 0), q = (p) => a[Math.min(a.length - 1, Math.floor(a.length * p))] ?? 0; return { frames: a.length, fps: +(a.length * 1000 / sum).toFixed(1), p99: +q(0.99).toFixed(1), worst: +(a.at(-1) ?? 0).toFixed(1), over33: a.filter((x) => x > 33.4).length, calls: P.calls, tris: P.tris }; }); log(`perf ${label}`, JSON.stringify(r)); return { label, ...r }; } };
  /* ── the season player: finds its own way round and fights with a plan ── */
  /** Way points to (x, z) round everything solid, over the same ground rules the player's feet obey. Prefers roads. Read only. */
  const route = (x, z, tol = 0.6) => ev(([gx, gz, tol]) => {
    const W = G.world, p = G.player.pos, over = W.space === 'overworld', q = { x: 0, y: 0, z: 0 }, R = over ? 0.46 : 0.4, S = over ? 1 : 0.4, raft = G.player.afloat;
    const rollers = W.space === 'mossgate_maze' ? W.modules.challenges.challenges.mossgate_maze.rollers.map((r) => r.pos) : [], folk = G.npcs.list.filter((n) => n.shown).map((n) => n.pos), big = over ? G.roamers.list.filter((r) => r.giant && r.actor).map((r) => r.pos) : [], memo = new Map();
    const free = (a, b) => { const k = a * 4096 + b, m = memo.get(k); if (m !== undefined) return m; const X = a * S, Z = b * S; q.x = X; q.z = Z; q.y = W.heightAt(X, Z); const r = W.collide(q, R, { water: raft }); let y = r.ledge || Math.hypot(q.x - X, q.z - Z) > 0.03 ? NaN : W.heightAt(X, Z); for (const o of rollers) if (Math.abs(X - o.x) < 1.6 && Math.abs(Z - o.z) < 1.6) y = NaN; for (const o of folk) if ((X - o.x) ** 2 + (Z - o.z) ** 2 < 0.6) y = NaN; memo.set(k, y); return y; };
    const a0 = Math.round(p.x / S), b0 = Math.round(p.z / S), a1 = Math.round(gx / S), b1 = Math.round(gz / S), key = (a, b) => (a + 2048) * 4096 + b + 2048, open = [], came = new Map(), cost = new Map(); const push = (n) => { let i = open.push(n) - 1; while (i) { const j = (i - 1) >> 1; if (open[j].f <= n.f) break; open[i] = open[j]; i = j; } open[i] = n; }; const pop = () => { const t = open[0], e = open.pop(); if (open.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1].f < open[c].f) c++; if (open[c].f >= e.f) break; open[i] = open[c]; i = c; } open[i] = e; } return t; };
    cost.set(key(a0, b0), 0); push({ a: a0, b: b0, f: 0, g: 0 }); let best = null, bd = 1e9, n = 0; const h = (a, b) => Math.hypot(a - a1, b - b1);
    while (open.length && n++ < 260000) { const c = pop(), kc = key(c.a, c.b); if (c.g > cost.get(kc) + 1e-6) continue; const d = h(c.a, c.b); if (d < bd) { bd = d; best = c; } if (d * S <= tol) break; let y0 = free(c.a, c.b); if (!(y0 === y0)) y0 = W.heightAt(c.a * S, c.b * S);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if (!i && !j) continue; const a = c.a + i, b = c.b + j, y = free(a, b); if (!(y === y)) continue; const l = Math.hypot(i, j); if (Math.abs(y - y0) > 0.3 + l * S * 1.1) continue; if (i && j && (!(free(c.a + i, c.b) === free(c.a + i, c.b)) || !(free(c.a, c.b + j) === free(c.a, c.b + j)))) continue; let w = l; if (over) { const s = W.surfaceAt(a * S, b * S); w *= s === 'path' || s === 'stone' || s === 'wood' ? 1 : W.inTallGrass(a * S, b * S) ? 1.9 : 1.35; for (const o of big) if ((a * S - o.x) ** 2 + (b * S - o.z) ** 2 < 500) w += 12; } const g = c.g + w, k = key(a, b); if (g < (cost.get(k) ?? 1e9) - 1e-6) { cost.set(k, g); came.set(k, c); push({ a, b, g, f: g + h(a, b) }); } } }
    const pts = []; for (let c = best; c; c = came.get(key(c.a, c.b))) pts.push([c.a, c.b]); pts.reverse(); const clear = (u, v) => { const n = Math.ceil(Math.hypot(u[0] - v[0], u[1] - v[1]) * 2); for (let i = 1; i < n; i++) if (!(free(Math.round(u[0] + (v[0] - u[0]) * i / n), Math.round(u[1] + (v[1] - u[1]) * i / n)) > -1e9)) return false; return true; };
    const out = []; for (let i = 0; i < pts.length - 1;) { let j = Math.min(pts.length - 1, i + (over ? 14 : 20)); while (j > i + 1 && !clear(pts[i], pts[j])) j--; out.push([pts[j][0] * S, pts[j][1] * S]); i = j; } return { pts: out, short: +(bd * S).toFixed(2), nodes: n };
  }, [x, z, tol]);
  /** Walk there the way a person would. until(s) and scenes, spotted trainers and wild fellkin all stop it. → 'there' 'until' 'interrupted' 'stuck' 'timeout' */
  async function go(x, z, { near = 0.9, ms = 30000, sprint = true, until = null, tol = 0.6 } = {}) {
    const t0 = Date.now(); let tries = 0;
    while (Date.now() - t0 < ms) {
      const r = await route(x, z, tol); if (r.short > Math.max(near, tol) + 1.2 && ++tries > 2) return 'stuck'; const pts = r.pts; let i = 0, best = 1e9, idle = Date.now(), hop = 0;
      try { while (Date.now() - t0 < ms) {
        const s = await look(); if (s.scene || s.fighting || s.mode !== 'world' || s.ctx !== 'world') return 'interrupted'; if (until && await until(s)) return 'until'; if (Math.hypot(x - s.x, z - s.z) < near) return 'there'; if (i >= pts.length) { if (++tries > 5) return 'stuck'; break; }
        const last = i === pts.length - 1, d = Math.hypot(pts[i][0] - s.x, pts[i][1] - s.z); if (d < (last ? Math.min(0.5, near) : s.space === 'overworld' ? 1.3 : 0.5)) { i++; best = 1e9; idle = Date.now(); continue; } await hold('Shift', sprint && d > (s.space === 'overworld' ? 3.5 : 2.5)); await steer(s, pts[i][0], pts[i][1]);
        if (d < best - 0.1) { best = d; idle = Date.now(); } else if (Date.now() - idle > 900) { idle = Date.now(); best = 1e9; if (++hop === 1) await tap('Space'); else { await release(); const k = 'wasd'[(hop * 7 + Date.now()) % 4]; await hold(k, true); await nap(260); await hold(k, false); if (hop > 3) break; } } await nap(16);
      } } finally { await release(); }
    } return 'timeout';
  }
  /** What the world would let you press E on: [{label, x, z, r, d}] nearest first. */
  const things = (re = null) => ev((src) => { const p = G.player.pos, re = src && new RegExp(src, 'i'), out = []; for (const it of G.world.items.get(G.world.space) ?? []) { const q = it.object?.position ?? it.pos, label = typeof it.label === 'function' ? it.label() : it.label; if (!q || (re && !re.test(label)) || (it.enabled && typeof it.enabled === 'function' && !it.enabled())) continue; out.push({ label, x: q.x, z: q.z, r: it.radius ?? 2, d: Math.hypot(q.x - p.x, q.z - p.z) }); } return out.sort((a, b) => a.d - b.d); }, re?.source ?? null);
  const prompt = () => ev(() => { const e = document.querySelector('.hud-prompt'); return e && !e.classList.contains('off') && !e.classList.contains('mute') ? e.querySelector('span').textContent : null; });
  const wrong = [];
  /** Walk up to a thing, make sure the prompt names it, press E. Notes every time another prompt was showing instead. */
  async function use(re, { ms = 30000, from = null, at = null } = {}) {
    const t0 = Date.now(); for (let n = 0; n < 6 && Date.now() - t0 < ms; n++) {
      const all = await things(re), t = at ? all.sort((a, b) => Math.hypot(a.x - at[0], a.z - at[1]) - Math.hypot(b.x - at[0], b.z - at[1]))[0] : all[0]; if (!t) return 'missing'; const s = await look(); let tx = t.x, tz = t.z; if (from) { tx += from[0]; tz += from[1]; } const near = from ? 0.35 : Math.max(0.55, t.r * 0.62 - n * 0.15); const r = Math.hypot(tx - s.x, tz - s.z) < near ? 'there' : await go(tx, tz, { near, ms: ms - (Date.now() - t0) }); if (r === 'interrupted') return r;
      const q = await look(); await steer(q, t.x, t.z); await nap(60); await release(); await nap(90); const p = await prompt(); if (p && re.test(p)) { await tap('e'); return 'used'; } if (p) { wrong.push({ want: re.source, got: p, at: [+q.x.toFixed(1), +q.z.toFixed(1)] }); log('PROMPT', `wanted /${re.source}/ but E says "${p}"`); }
    } return 'no prompt';
  }
  /** The match as the player reads it off the screen. */
  const match = () => ev(() => { const c = G.battle.core; if (!c?.me?.f || !c.foe?.f) return null; const o = c.actions(), s = c.state, me = s.me, foe = s.foe, mine = me.types ?? []; const cards = [...document.querySelectorAll('.fan .tk')].map((e, i) => { const m = o.moves[i] ?? {}; return { i, ok: m.ok !== false && e.getAttribute('aria-disabled') !== 'true', pow: +(e.querySelector('.tk-meta b')?.textContent ?? 0) || 0, eff: m.eff ?? 1, stab: mine.some((t) => (e.textContent ?? '').includes(t)) ? 1.5 : 1 }; });
    return { kind: c.kind, phase: o.phase, canSurge: o.canSurge, canItem: o.canItem, canOrb: o.canOrb, me: { id: me.f?.id, hp: me.hp, max: me.max, pct: me.hp / me.max, surge: me.surge > 0, lv: me.f?.level }, foe: { id: foe.f?.id, pct: foe.hp / foe.max, surge: foe.surge > 0, lv: foe.f?.level, left: c.foes.filter((f) => f.hp > 0).length }, fit: c.party.filter((f) => f.hp > 0).length, turn: s.turn, cards, bag: { ...G.state.bag }, orbs: Object.entries(G.state.bag).filter(([k, n]) => k.startsWith('orb_') && n > 0).reduce((a, [, n]) => a + n, 0) }; });
  const click = async (sel, n = 0) => { const l = page.locator(sel).nth(n); if (!(await l.count())) return false; await l.click({ timeout: 1500 }).catch(() => {}); return true; };
  let healing = false;
  /** One sensible decision: hardest hit off the cards, a tonic when low, an orb once it is worn down, the Surge for the ace. plan: 'fight' | 'catch' */
  async function brain(s, { plan = 'fight', onSurge = null } = {}) {
    if (!s.view || s.view === 'watch') return tap('e', 25); const m = await match(); if (!m) return tap('e', 25); const tonic = ['strong_tonic', 'tonic', 'full_tonic'].filter((k) => m.bag[k] > 0).sort((a, b) => (m.me.max > 90 ? 0 : (a === 'tonic' ? -1 : 1)))[0];
    if (s.view === 'root') { healing = false; if (m.phase === 'catch') return tap('t'); if (plan === 'catch' && m.canOrb && m.orbs > 0 && (m.foe.pct < 0.5 || m.foe.lv < m.me.lv - 5)) return tap('t'); if (m.canItem && tonic && !m.me.surge && m.me.pct < 0.36 && m.foe.pct > 0.2) { healing = true; return tap('3'); } if (m.canSurge && (m.foe.surge || m.foe.left === 1 || m.fit === 1)) { await onSurge?.(m); return tap('r'); } return tap('1'); }
    if (s.view === 'orbs') return tap('t'); if (s.view === 'bag') { if (!healing) return tap('q'); const name = { tonic: /^\s*Tonic/, strong_tonic: /Strong Tonic/, full_tonic: /Full Tonic/ }[tonic]; const row = page.locator('.cmd-bag .row', { hasText: name }).first(); if (await row.count()) await row.click({ timeout: 1200 }).catch(() => {}); else { healing = false; await tap('q'); } return; }
    if (s.view === 'team') { if (healing) { healing = false; if (!(await click('.squad .mate.here:not([aria-disabled=true])'))) await tap('q'); return; } const best = await ev(() => { const P = G.state.party, foe = G.battle.core.state.foe.f, rows = [...document.querySelectorAll('.squad .mate')]; let b = -1, v = -1; rows.forEach((e, i) => { if (e.getAttribute('aria-disabled') === 'true') return; const f = P[i], k = f.level * (0.4 + 0.6 * f.hp / f.stats.hp) * (window.__eff ? window.__eff(f.id, foe.id) : 1); if (k > v) { v = k; b = i; } }); return b; }); return best >= 0 ? click('.squad .mate', best) : tap('q'); }
    if (s.view === 'fight') { const ok = m.cards.filter((q) => q.ok); if (!ok.length) return tap('1'); const v = (q) => q.pow * q.eff * q.stab; let pick = [...ok].sort((a, b) => v(b) - v(a))[0]; if (plan === 'catch' && m.foe.lv < m.me.lv + 2) pick = ok.filter((q) => q.pow > 0).sort((a, b) => v(a) - v(b))[0] ?? pick; return tap(String(pick.i + 1)); }
    return tap('e');
  }
  return { look, walk, until, fightStep, tap, hold, release, nap, ev, dev, free, perf, steer, route, go, things, prompt, use, match, brain, click, wrong };
}
