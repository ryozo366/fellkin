// Serializable game state. Everything here must survive JSON round-trips.
export const SAVE_VERSION = 1;
export const DEFAULT_SETTINGS = { quality: 'high', shadows: 'high', resolution: 1, master: 0.8, music: 0.22, sfx: 0.5, steady: true, sensitivity: 1, invertY: false, textSpeed: 'normal', battleFx: true, showHints: true, muted: false };
export function newState(name = 'Wren', look = 'wren') {
  return {
    version: SAVE_VERSION,
    player: { name, look, space: 'overworld', x: 24, z: 346, yaw: 0 },
    party: [], box: [],                       // Fellkin instances (battle/fellkin.js createFellkin)
    bag: {}, money: 3000,                     // bag: { itemId: count }
    crests: [], flags: {},                    // crests: ['moss','gale'] ; flags: { bike:true, surge:true, raft:true, ... }
    guide: { seen: {}, caught: {} },          // speciesId -> 1
    visited: { thistlecombe: 1 },             // fast-travel points
    wayside: { space: 'overworld', x: 24, z: 346, yaw: 0 },
    dens: {},                                 // denId -> { species, level, stars, clearedDay }
    quest: 'start', day: 1, hour: 16.5, weather: 'sunny', playtime: 0,
  };
}
