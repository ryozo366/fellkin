// Who lives where. ENCOUNTERS[biome] = [{ id, min, max, w, time?, weather?, giant? }]
//   time: 'day' | 'night' (absent = any hour) · weather: one weather name, only then · giant: far above the local level, one at a time, visible from afar, best left alone
import { makeRng } from '../core/math.js';
const e = (s, giant) => s.split(',').map((x) => { const [id, lv, w, ...when] = x.trim().split(' '); const [min, max] = lv.split('-').map(Number); const o = { id, min, max, w: +w };
  for (const k of when) { if (k === 'day' || k === 'night') o.time = k; else o.weather = k; } if (giant) o.giant = true; return o; });
export const ENCOUNTERS = {
  lane: e('wagfinch 3-6 34, bumbell 3-6 24 day, cottagail 4-7 14, tupstone 4-7 12, conkit 4-7 8 day, grimlet 5-7 12 night, selkit 4-7 18 rain'),
  meadow: [...e('wagfinch 8-12 26, bumbell 8-12 20 day, levervolt 9-14 12, tupstone 8-13 12, conkit 9-13 8 day, jackolume 10-14 14 night, grimlet 10-14 12 night, vanewing 14-16 3, morrisbee 15-16 2 day, levervolt 11-15 20 storm, cottagail 9-13 20 rain, bumbell 9-13 8 sunny'), ...e('conkeror 36-38 1', true)],
  lakeshore: [...e('selkit 9-14 24, tarnlet 10-14 8, kettlaw 10-15 16, wagfinch 9-13 14, jackolume 11-15 18 night, cottagail 10-14 10, tarnlet 10-15 20 rain, lochorn 16-18 3, levervolt 13-16 16 storm, jackolume 12-16 16 fog'), ...e('tarnabull 40-42 1', true)],
  wood: [...e('conkit 11-16 24 day, clovub 11-15 8, cottagail 11-15 14, bumbell 11-15 12 day, grimlet 12-17 20 night, jackolume 12-17 14 night, sootlet 11-15 7, brambrock 17-20 5, maylord 18-20 1 day, maylord 18-20 2 sunny, grimlet 13-18 16 fog'), ...e('thornbarrow 41-43 1', true)],
  ruins: [...e('grimlet 14-19 14, grimlet 14-20 26 night, jackolume 14-19 20 night, vanewing 16-20 14 day, cottagail 14-18 18, wagfinch 13-16 10 day, jackolume 15-20 20 fog, sootlet 14-18 8'), ...e('barghast 42-44 1', true)],
  quarry: [...e('tupstone 15-21 30, cottagail 15-20 14, levervolt 16-21 12, kettlaw 16-20 8, vanewing 17-22 10 day, sootlet 16-20 8, grimlet 16-21 12 night, levervolt 17-23 20 storm, flumarten 20-23 4'), ...e('slateram 42-44 1', true)],
  coast: [...e('selkit 18-24 26, kettlaw 18-24 24, vanewing 19-25 14, wagfinch 17-20 10 day, lochorn 20-25 8, morrisbee 20-24 8 day, jackolume 20-24 14 night, selkora 26-28 3, levervolt 21-26 18 storm, selkora 26-28 8 night'), ...e('tarnabull 43-45 1 storm', true)],
  snow: [...e('ptarmigale 21-27 34, tupstone 21-26 14, grimlet 21-25 12 night, vanewing 22-27 10 day, cottagail 21-25 8, ptarmigale 22-28 20 snow, slateram 26-29 4, rimehart 27-30 2, rimehart 27-30 6 snow'), ...e('rimehart 44-46 1 snow', true)],
  water: e('selkit 10-16 24, tarnlet 11-16 16, lochorn 17-22 10, selkit 12-18 16 rain, selkora 25-28 2 night, kettlaw 12-17 8'),
  village: [], city: [],
};
const fits = (x, night, weather) => (!x.time || x.time === (night ? 'night' : 'day')) && (!x.weather || x.weather === weather);
/** The entries that can appear right now. { night, weather, giants } */
export const encountersFor = (biome, { night = false, weather = 'sunny', giants = true } = {}) => (ENCOUNTERS[biome] ?? []).filter((x) => fits(x, night, weather) && (giants || !x.giant));
/** Wild fellkin keep pace with a Warden's crests, a little. */
export const levelBoost = (crests = 0) => [0, 3, 6][Math.min(2, crests)];
export const GILDED_ODDS = 1 / 180;
/** Rolls one meeting → { id, level, giant, gilded } or null when nothing lives here. */
export function rollEncounter(biome, { night, weather, crests = 0, giants = false, rng = makeRng() } = {}) {
  const list = encountersFor(biome, { night, weather, giants }); if (!list.length) return null;
  const x = rng.weighted(list); return { id: x.id, level: Math.min(60, rng.int(x.min, x.max) + (x.giant ? 0 : levelBoost(crests))), giant: !!x.giant, gilded: rng() < GILDED_ODDS };
}
/**
 * Barrow dens by star rating. The boss has 4x HP; `shields` is the number of chalk segments, raised each time its HP passes one of `shieldAt`.
 * catchBonus multiplies the single tethering attempt at the end. rewards are handed over by BattleCore's `reward` event (pass `stars`).
 */
const den = (stars, level, shields, shieldAt, species, rewards, money, catchBonus) => ({ stars, level, hp: 4, turns: 10, shields, shieldAt, species: species.split(',').map((s) => { const [id, w] = s.trim().split(' '); return { id, w: +w }; }), rewards, money, catchBonus });
export const DENS = {
  1: den(1, [9, 12], 3, [0.5], 'bumbell 20, wagfinch 14, tupstone 20, conkit 20, selkit 16, grimlet 10', { xp_s: 3, tonic: 2, orb_copper: 3 }, 0, 6),
  2: den(2, [16, 20], 3, [0.55], 'cottagail 18, levervolt 18, jackolume 16, kettlaw 18, ptarmigale 14, grimlet 16', { xp_s: 5, xp_m: 1, strong_tonic: 1, orb_silver: 2 }, 0, 6),
  3: den(3, [25, 29], 4, [0.6], 'vanewing 18, morrisbee 18, brambrock 12, flumarten 12, lochorn 12, barghast 8, conkeror 14', { xp_m: 4, strong_tonic: 2, orb_silver: 3, orb_dusk: 1 }, 0, 6),
  4: den(4, [34, 38], 4, [0.65, 0.3], 'barghast 16, slateram 16, conkeror 16, selkora 16, maylord 14, rimehart 6', { xp_m: 4, xp_l: 2, orb_gilt: 2, elixir: 1 }, 0, 7),
  5: den(5, [42, 45], 5, [0.65, 0.3], 'thornbarrow 10, chimneral 10, tarnabull 10, slateram 12, rimehart 12, maelmare 3, chalkanoth 3', { xp_l: 4, orb_gilt: 3, full_tonic: 2, revive_bell: 1 }, 0, 8),
};
/** The two old barrows and what sleeps in them (5 stars, after the Cup Final). */
export const LEGENDS = { den_mere: { id: 'maelmare', level: 45, stars: 5, weather: 'storm' }, den_hare: { id: 'chalkanoth', level: 45, stars: 5, weather: 'fog' } };
/** Rolls a den → { id, level, stars }. */
export function rollDen(stars, rng = makeRng()) { const d = DENS[stars] ?? DENS[1]; return { id: rng.weighted(d.species.filter((s) => s.id !== 'maelmare' && s.id !== 'chalkanoth')).id, level: rng.int(...d.level), stars: d.stars }; }
export default ENCOUNTERS;
