// The map of Albarrow as plain data. Metres; +x east, +z SOUTH, y up; every stretch of water lies at y = 0.
// yaw 0 faces +z (south), yaw PI faces north. terrain.js turns this into ground, scatter.js into planting, collision.js into walls.
const PI = Math.PI;

/** Playable limits; a natural barrier stands well inside them except at sea. */
export const BOUNDS = { x0: -300, x1: 300, z0: -400, z1: 400 };
/** Baked height grid (1 m cells). Beyond it only the coarse backdrop exists. */
export const GRID = { x0: -350, z0: -450, w: 701, h: 901 };

// ───────── level ground under buildings: h is blended to y inside r, back to the natural hill over `fall` metres ─────────
export const PADS = [
  { id: 'thistlecombe', x: 0, z: 330, r: 59, y: 1.7, fall: 26 },
  { id: 'brasswick', x: 0, z: -250, r: 101, y: 1.7, fall: 14 },
  { id: 'mossgate', x: 0, z: -330, r: 53, y: 1.7, fall: 14 },
  { id: 'gullhaven', x: 230, z: 88, r: 30, y: 1.7, fall: 20 },
  { id: 'gullhaven_ground', x: 225, z: 130, r: 42, y: 1.7, fall: 14 },
  { id: 'lighthouse', x: 275, z: 60, r: 8, y: 7.2, fall: 9 },
  { id: 'abbey', x: -205, z: 85, r: 25, y: 10.4, fall: 20 },
  { id: 'oak', x: -80, z: 30, r: 12, y: 9.6, fall: 26 },
  { id: 'gate_wold', x: 0, z: 151, r: 7, y: 15.6, fall: 14 },
  { id: 'gate_city', x: 0, z: -138, r: 9, y: 1.8, fall: 12 },
];

/** Barrow dens. yaw is the way the mouth looks. */
export const DENS = [
  { id: 'den_downs', x: -40, z: 110, yaw: 0.9, stars: 1 }, { id: 'den_mere', x: 70, z: 95, yaw: PI + 0.35, stars: 5 },
  { id: 'den_hollow', x: -150, z: 20, yaw: 0.6, stars: 2 }, { id: 'den_west', x: -230, z: -20, yaw: 1.5, stars: 3 },
  { id: 'den_shore', x: 150, z: 75, yaw: PI - 0.3, stars: 2 }, { id: 'den_hare', x: 40, z: -90, yaw: 0.35, stars: 5 },
  { id: 'den_cliff', x: 235, z: -60, yaw: -0.5, stars: 4 }, { id: 'den_fell', x: -100, z: -105, yaw: 0.2, stars: 3 },
];

// ───────── water ─────────
export const LAKE = { x: 110, z: 10, rx: 74, rz: 52, deep: 4.5, island: { x: 112, z: 7, r: 11, y: 2.1 }, spit: { a: [186, 40, 5], b: [156, 32, 4.2], y: 0.9 } };
/** Channels: w = half width of the water, deep = depth, wall = true for a straight masonry edge. */
export const RIVERS = [
  { id: 'fell_beck', kind: 'river', w: 4.4, deep: 1.7, pts: [[-157, -121], [-150, -103], [-138, -80], [-120, -60], [-84, -46], [-42, -38], [-4, -28], [30, -20], [58, -8]] },
  { id: 'mere_out', kind: 'river', w: 4.6, deep: 1.7, pts: [[168, 14], [192, 8], [214, 2], [236, 5], [262, 2], [282, 4]] },
  { id: 'mill_brook', kind: 'river', w: 1.9, deep: 0.9, pts: [[60, 262], [53, 280], [49, 300], [47, 320], [51, 342], [62, 362], [78, 378], [98, 386], [112, 388]] },
  { id: 'canal', kind: 'canal', w: 4, deep: 1.8, wall: true, pts: [[-108, -262], [108, -262], [150, -261], [205, -262], [290, -262]] },
];
/** Shore line, north to south: land lies to its west. */
export const COAST = [[262, -470], [256, -400], [258, -330], [263, -275], [264, -248], [266, -200], [269, -152], [263, -122], [265, -84], [260, -52], [256, -24], [252, 0], [260, 9], [269, 17], [269, 27], [272, 40], [284, 48], [291, 60], [285, 73], [268, 79], [253, 81], [252, 103], [258, 111], [272, 120], [277, 138], [269, 164], [264, 200], [262, 262], [268, 330], [262, 400], [264, 470]];
/** How cliff-like the coast is, by z: [z, 0 beach … 1 cliff]. */
export const CLIFFS = [[-470, 1], [-280, 1], [-262, 0.5], [-245, 1], [-60, 1], [-36, 0], [28, 0], [44, 0.8], [74, 0.8], [80, 0], [106, 0], [116, 0.25], [160, 0.3], [180, 1], [470, 1]];

/** Bridge sites. Models face along local z; deck height and rails come from here, so anything standing there agrees with the picture. */
export const BRIDGES = [
  { id: 'stone_bridge', prop: 'stone_bridge', x: 30, z: -20, y: 1.25, yaw: PI - 0.24, length: 24, width: 5, rise: 1.4 },
  { id: 'plank_bridge', prop: 'plank_bridge', x: -120, z: -60, y: 1.05, yaw: -0.62, length: 18, width: 2.6, rise: 0.6 },
  { id: 'iron_footbridge', prop: 'iron_footbridge', x: 0, z: -262, y: 1.72, yaw: 0, length: 12, width: 2.4, rise: 0.7 },
];

// ───────── ways ─────────  w = half width; a third number in a point fixes the height there
export const PATHS = [
  { id: 'lane', kind: 'path', w: 2.3, pts: [[0, 318], [1, 296], [0, 270, 2.2], [12, 250, 4.6], [28, 230, 6.8], [14, 214, 8.6], [-10, 203, 10.2], [-24, 190, 12.0], [-20, 174, 13.8], [-6, 162, 15.1], [0, 150, 15.6]] },
  { id: 'high_road', kind: 'path', w: 2.4, pts: [[0, 150, 15.6], [-3, 132, 13.6], [2, 112, 10.2], [7, 86, 6.0], [2, 60], [2, 36], [12, 12], [24.5, 2, 1.7], [27.1, -8.3, 1.3], [32.9, -31.7, 1.3], [35, -42, 1.8], [30, -66], [18, -92], [6, -116], [0, -138, 1.8]] },
  { id: 'mere_road', kind: 'path', w: 2.0, pts: [[4, 104], [34, 106], [62, 108], [92, 92], [120, 84], [150, 88], [178, 84], [204, 86], [226, 88]] },
  { id: 'oak_walk', kind: 'path', w: 1.6, pts: [[4, 62], [-22, 56], [-48, 48], [-68, 42], [-92, 46], [-122, 58], [-152, 74], [-176, 85], [-188, 85], [-197, 85]] },
  { id: 'hob_track', kind: 'path', w: 1.3, pts: [[-3, 128], [-30, 124], [-58, 122], [-92, 124], [-124, 116], [-152, 120], [-180, 108], [-196, 96]] },
  { id: 'north_road', kind: 'path', w: 1.8, pts: [[30, -64], [58, -76], [92, -88], [128, -98], [160, -98], [192, -94]] },
  { id: 'fell_track', kind: 'path', w: 1.6, pts: [[14, -100], [-20, -104], [-56, -98], [-86, -88], [-108, -76], [-114.8, -67.3, 1.1], [-125.2, -52.7, 1.1], [-134, -38, 3.0], [-138, -16], [-132, 6], [-118, 30], [-108, 50]] },
  { id: 'rime_climb', kind: 'path', w: 1.6, pts: [[-136, -30, 4.2], [-156, -20, 7.0], [-178, -17, 10.5], [-200, -24, 14.5], [-207, -35, 17.5], [-196, -40, 20], [-181, -45, 23.2], [-167, -55, 26.6], [-161, -70, 30], [-167, -85, 32.8], [-186, -91, 34], [-215, -85, 34]] },
  { id: 'west_track', kind: 'path', w: 1.3, pts: [[-198, -21], [-214, -10], [-226, -10], [-236, 10], [-232, 40], [-216, 66], [-206, 74]] },
  { id: 'quay_road', kind: 'cobble', w: 2.4, pts: [[214, 87], [232, 88], [246, 90]] },
  { id: 'light_track', kind: 'path', w: 1.3, pts: [[240, 82], [250, 72, 3.0], [261, 65.4, 5.6], [269.6, 63.4, 7.2]] },
  // spurs to the barrows
  { id: 'd1', kind: 'path', w: 1.1, pts: [[-30, 124], [-35, 118.4], [-37.8, 114.4]] }, { id: 'd2', kind: 'path', w: 1.1, pts: [[62, 108], [61, 100], [62.6, 92], [67.8, 88.6]] },
  { id: 'd3', kind: 'path', w: 1.1, pts: [[-132, 6], [-141, 12], [-148, 18]] }, { id: 'd5', kind: 'path', w: 1.1, pts: [[152, 88], [157, 82], [157.4, 74], [151.6, 69]] },
  { id: 'd6', kind: 'path', w: 1.1, pts: [[20, -88], [30, -87], [38, -89]] }, { id: 'd7', kind: 'path', w: 1.1, pts: [[192, -94], [212, -78], [224, -66], [233, -61]] }, { id: 'd8', kind: 'path', w: 1.1, pts: [[-86, -88], [-94, -96], [-99, -103]] },
  // Thistlecombe
  { id: 'v_ring', kind: 'path', w: 1.7, closed: true, pts: [[0, 306], [17, 312], [23, 328], [17, 345], [0, 351], [-17, 346], [-24, 330], [-18, 313]] },
  { id: 'v_barn', kind: 'path', w: 1.4, pts: [[-19, 316], [-30, 320], [-38, 321]] }, { id: 'v_home', kind: 'path', w: 1.3, pts: [[17, 345], [22, 347], [24, 349]] }, { id: 'v_mill', kind: 'path', w: 1.3, pts: [[22, 322], [32, 319], [40, 318]] },
  // Brasswick
  { id: 'c_main', kind: 'cobble', w: 4.6, pts: [[0, -136], [0, -190], [0, -240], [0, -288]] },
  { id: 'c_tow_s', kind: 'cobble', w: 2.2, pts: [[-96, -254.6], [96, -254.6]] }, { id: 'c_tow_n', kind: 'cobble', w: 2.2, pts: [[-94, -269.4], [94, -269.4]] },
  { id: 'c_cross', kind: 'cobble', w: 3.2, pts: [[-80.4, -212], [-40, -212], [0, -212], [40, -212], [80.4, -212]] }, { id: 'c_south', kind: 'cobble', w: 2.8, pts: [[-58, -178], [0, -178], [58, -178]] },
  { id: 'c_west', kind: 'cobble', w: 2.8, pts: [[-58, -178], [-62, -212], [-62, -254]] }, { id: 'c_east', kind: 'cobble', w: 2.8, pts: [[58, -178], [62, -212], [62, -254]] },
  { id: 'c_ring', kind: 'cobble', w: 2.6, closed: true, pts: [[0, -278], [30, -286], [48, -308], [52, -332], [44, -358], [24, -376], [0, -381], [-24, -376], [-44, -358], [-52, -332], [-48, -308], [-30, -286]] },
];
/** Paved rounds: market place, stadium forecourts, quay. */
export const PLAZAS = [
  { x: 0, z: -212, r: 25 }, { x: 0, z: -284, r: 17 }, { x: -40, z: -226, r: 11 }, { x: 225, z: 91, r: 13 }, { x: 244, z: 92, r: 11 }, { x: 0, z: -146, r: 8 },
];

/** One-way banks on the lane. Walk north round the end, hop down going south. The low side is to the left of travel along pts. */
export const LEDGES = [
  { id: 'l1', h: 1.25, pts: [[31, 189], [18, 187.5], [5, 189], [-6, 191.5], [-13, 193.5]] },
  { id: 'l2', h: 1.25, pts: [[15, 226.5], [5, 224], [-8, 223.5], [-20, 225], [-34, 224]] },
  { id: 'l3', h: 1.2, pts: [[5, 246.5], [-6, 245], [-18, 246], [-34, 248]] },
];

// ───────── where you can walk: the union of these is open country, beyond it the land closes in ─────────
export const PLAY = [
  { t: 'c', x: 0, z: 330, r: 64 }, { t: 'cap', a: [2, 278, 33], b: [4, 240, 35] }, { t: 'cap', a: [4, 240, 35], b: [-4, 196, 35] }, { t: 'cap', a: [-4, 196, 35], b: [0, 176, 26] }, { t: 'cap', a: [0, 170, 14], b: [0, 134, 14] }, { t: 'c', x: -37, z: 209, r: 10 }, { t: 'c', x: 26, z: 177, r: 11 },
  { t: 'poly', pts: [[-274, 122], [-250, 134], [-206, 146], [-150, 152], [-92, 148], [-46, 142], [-14, 143], [14, 143], [52, 142], [112, 130], [168, 124], [186, 150], [232, 178], [306, 168], [306, -122], [262, -134], [246, -146], [222, -178], [178, -202], [132, -204], [104, -194], [86, -170], [74, -140], [50, -129], [0, -127], [-60, -129], [-112, -136], [-160, -131], [-206, -136], [-256, -126], [-276, -96], [-280, -40], [-276, 30], [-282, 90]] },
  { t: 'cap', a: [0, -122, 9], b: [0, -152, 9] }, { t: 'c', x: 0, z: -250, r: 106 }, { t: 'c', x: 0, z: -330, r: 58 },
  { t: 'c', x: 225, z: 130, r: 47 }, { t: 'box', x0: 256, x1: 298, z0: -396, z1: 396 }, { t: 'cap', a: [100, -262, 6], b: [262, -262, 6] },
];
/** How the edge of the open country is made, by nearest rule: rise = metres of scarp, hills = height of the land behind. */
export const EDGES = [
  { x: 0, z: 330, r: 95, rise: 0.8, hills: 15 }, { x: 0, z: 225, r: 80, rise: 0.9, hills: 13 }, { x: 0, z: 158, r: 40, rise: 1.0, hills: 6 },
  { x: 0, z: -140, r: 80, rise: 1.6, hills: 2 }, { x: 0, z: -260, r: 125, rise: 3.0, hills: 20 }, { x: 0, z: -340, r: 80, rise: 3.0, hills: 22 }, { x: 140, z: -214, r: 72, rise: 0, hills: 4 },
];

// ───────── hills with a job ─────────
/** The chalk figure is drawn in (x, height) on this south-facing slope, so it reads undistorted from the Wold gate. */
export const HARE = { x: 122, z: -150, y: 17.6, w: 92, h: 42, foot: { z: -119, y: 4.6 }, grade: 0.80, crest: [[60, 2], [69, 4], [77, 22], [84, 33], [92, 40], [102, 45.5], [116, 47.5], [150, 47], [168, 42], [186, 30], [206, 24], [230, 23], [262, 14]] };
export const RIMEFELL = { x: -215, z: -85, rx: 58, rz: 45, y: 34, shelf: 15, peak: { x: -244, z: -112, y: 6, r: 26 } };
export const QUARRY = { x: 216, z: -94, rx: 27, rz: 20, y: 4.2, step: 4.2, tread: 6.5, open: -1.3 };

// ───────── planting ─────────
/** Encounter grass: ellipses [x, z, rx, rz, turn]. kind sets its colour. */
export const TALL = [
  { id: 't_lane1', kind: 'meadow', e: [37, 243, 11, 9, 0.5] }, { id: 't_lane2', kind: 'meadow', e: [-30, 212, 9, 8, 0.2] }, { id: 't_lane3', kind: 'meadow', e: [19, 177, 10, 6, 0] },
  { id: 't1', kind: 'meadow', e: [-30, 90, 15, 9, 0.35] }, { id: 't2', kind: 'meadow', e: [30, 70, 12, 8, -0.3] }, { id: 't3', kind: 'meadow', e: [-46, 14, 14, 9, 0.6] }, { id: 't4', kind: 'meadow', e: [-104, 14, 11, 8, 0.2] },
  { id: 't5', kind: 'meadow', e: [-160, 52, 13, 9, 0.7] }, { id: 't6', kind: 'wood', e: [-116, 136, 11, 7, 0] }, { id: 't7', kind: 'wood', e: [-166, 136, 11, 7, 0.2] }, { id: 't8', kind: 'heath', e: [-234, 62, 11, 9, 0.3] },
  { id: 't9', kind: 'heath', e: [-256, 10, 11, 12, 0] }, { id: 't10', kind: 'heath', e: [-180, 10, 12, 8, 0.4] }, { id: 't11', kind: 'meadow', e: [-56, -74, 14, 8, 0.1] }, { id: 't12', kind: 'meadow', e: [-20, -82, 12, 8, -0.2] },
  { id: 't13', kind: 'meadow', e: [66, -112, 11, 8, 0.2] }, { id: 't14', kind: 'meadow', e: [92, -66, 15, 7, 0.35] }, { id: 't15', kind: 'heath', e: [166, -70, 13, 8, -0.1] }, { id: 't16', kind: 'heath', e: [206, -48, 11, 8, 0.3] },
  { id: 't17', kind: 'meadow', e: [212, 34, 11, 9, 0] }, { id: 't18', kind: 'meadow', e: [112, 104, 15, 8, -0.2] }, { id: 't19', kind: 'meadow', e: [184, 106, 9, 8, 0] }, { id: 't20', kind: 'frost', e: [-226, -66, 12, 8, 0.2] },
  { id: 't21', kind: 'frost', e: [-200, -104, 12, 7, -0.2] }, { id: 't22', kind: 'frost', e: [-250, -92, 8, 9, 0] }, { id: 't23', kind: 'heath', e: [242, -24, 9, 9, 0] }, { id: 't24', kind: 'reed', e: [44, 42, 9, 6, -0.7] },
  { id: 't25', kind: 'reed', e: [152, -44, 12, 5, 0.5] }, { id: 't26', kind: 'reed', e: [172, 48, 9, 6, -0.7] }, { id: 't27', kind: 'reed', e: [-64, -30, 11, 5, 0.25] }, { id: 't28', kind: 'heath', e: [150, -186, 14, 7, 0] },
];

/** Tree groups: ellipse, count, spacing and species weights. Placed as composed masses that leave the views from the gate open. */
export const WOODS = [
  { id: 'hob_w', x: -196, z: 132, rx: 26, rz: 11, n: 15, gap: 6.4, mix: { oak: 5, birch: 2, scots: 1 } }, { id: 'hob_c', x: -146, z: 136, rx: 30, rz: 12, n: 18, gap: 6.2, mix: { oak: 5, birch: 2 } }, { id: 'hob_e', x: -96, z: 138, rx: 24, rz: 8, n: 11, gap: 6.2, mix: { oak: 4, birch: 3 } },
  { id: 'hob_n', x: -142, z: 100, rx: 30, rz: 11, n: 17, gap: 6.2, mix: { oak: 4, birch: 4 } }, { id: 'hob_nw', x: -188, z: 114, rx: 14, rz: 8, n: 7, gap: 6.2, mix: { birch: 4, oak: 2 } }, { id: 'hob_ne', x: -88, z: 106, rx: 17, rz: 8, n: 8, gap: 6.4, mix: { oak: 3, birch: 2 } },
  { id: 'gate_l', x: -26, z: 134, rx: 9, rz: 5, n: 4, gap: 5.6, mix: { oak: 1, hawthorn: 1 } }, { id: 'gate_r', x: 44, z: 133, rx: 10, rz: 5, n: 4, gap: 6, mix: { oak: 1, hawthorn: 1 } },
  { id: 'abbey_yews', x: -222, z: 108, rx: 16, rz: 7, n: 6, gap: 6, mix: { oak: 2, scots: 1 } }, { id: 'west_scots', x: -262, z: 44, rx: 8, rz: 16, n: 8, gap: 5.6, mix: { scots: 1 } }, { id: 'west_birch', x: -200, z: 34, rx: 12, rz: 8, n: 7, gap: 5, mix: { birch: 1 } },
  { id: 'hollow', x: -166, z: 34, rx: 10, rz: 6, n: 5, gap: 5, mix: { hawthorn: 3, birch: 1 } }, { id: 'beck_willow', x: -88, z: -58, rx: 14, rz: 4, n: 5, gap: 6.5, mix: { willow: 1 } }, { id: 'beck_willow2', x: -44, z: -28, rx: 12, rz: 3, n: 3, gap: 8, mix: { willow: 1 } },
  { id: 'north_copse', x: -72, z: -112, rx: 18, rz: 8, n: 11, gap: 5.6, mix: { birch: 3, scots: 2 } }, { id: 'fell_pines', x: -136, z: -112, rx: 12, rz: 12, n: 9, gap: 5, mix: { spruce: 1 } }, { id: 'road_clump', x: 58, z: -52, rx: 9, rz: 6, n: 5, gap: 6, mix: { oak: 2, birch: 1 } },
  { id: 'mere_north', x: 122, z: -62, rx: 14, rz: 4, n: 5, gap: 7, mix: { willow: 2, birch: 1 } }, { id: 'mere_east', x: 192, z: 30, rx: 7, rz: 10, n: 5, gap: 6.4, mix: { willow: 1, birch: 1 } }, { id: 'mere_south', x: 90, z: 74, rx: 12, rz: 4, n: 4, gap: 7.5, mix: { willow: 1 } },
  { id: 'isle', x: 115, z: 3, rx: 5, rz: 4, n: 3, gap: 4.6, mix: { birch: 1, willow: 1 } }, { id: 'south_oaks', x: 128, z: 116, rx: 22, rz: 6, n: 8, gap: 7, mix: { oak: 3, birch: 1 } }, { id: 'gull_scots', x: 194, z: 128, rx: 7, rz: 14, n: 7, gap: 5.4, mix: { scots: 1 } },
  { id: 'coast_scots', x: 236, z: 40, rx: 9, rz: 7, n: 5, gap: 5.6, mix: { scots: 1 } }, { id: 'quarry_birch', x: 178, z: -118, rx: 10, rz: 6, n: 7, gap: 4.6, mix: { birch: 1 } }, { id: 'hare_top', x: 160, z: -196, rx: 14, rz: 4, n: 6, gap: 5, mix: { hawthorn: 2, scots: 1 } },
  { id: 'rime_a', x: -238, z: -54, rx: 13, rz: 8, n: 10, gap: 4.8, mix: { spruce: 1 }, snow: true }, { id: 'rime_b', x: -178, z: -98, rx: 9, rz: 11, n: 9, gap: 4.8, mix: { spruce: 1 }, snow: true }, { id: 'rime_c', x: -226, z: -118, rx: 20, rz: 6, n: 10, gap: 5, mix: { spruce: 1 }, snow: true },
  { id: 'rime_foot', x: -176, z: -36, rx: 9, rz: 5, n: 6, gap: 5, mix: { spruce: 1 } }, { id: 'wold_mid', x: -58, z: 74, rx: 9, rz: 6, n: 4, gap: 6.5, mix: { hawthorn: 2, oak: 1 } }, { id: 'wold_thorn', x: -14, z: 6, rx: 8, rz: 9, n: 3, gap: 7, mix: { hawthorn: 1 } },
  { id: 'lane_w', x: -30, z: 262, rx: 5, rz: 9, n: 4, gap: 6, mix: { oak: 2, apple: 1 } }, { id: 'lane_e', x: 40, z: 212, rx: 4, rz: 10, n: 4, gap: 6, mix: { oak: 1, birch: 1 } }, { id: 'lane_n', x: -34, z: 186, rx: 4, rz: 7, n: 2, gap: 6, mix: { oak: 1 } },
  { id: 'v_s', x: -6, z: 385, rx: 26, rz: 5, n: 7, gap: 7, mix: { oak: 2, apple: 2 } }, { id: 'v_w', x: -56, z: 338, rx: 4, rz: 14, n: 4, gap: 7, mix: { oak: 1 } }, { id: 'brook_end', x: 110, z: 388, rx: 13, rz: 11, n: 9, gap: 5, mix: { willow: 2, oak: 2 } }, { id: 'v_brook', x: 57, z: 326, rx: 3, rz: 12, n: 3, gap: 8, mix: { willow: 1 } },
];
/** Single trees that hold a view together. */
export const TREES = [
  ['oak', 13, 292, 1.05], ['oak', -30, 288, 1.15], ['oak', -19.4, 163.6, 0.95], ['hawthorn', 24, 160, 1], ['oak', -44, 60, 1.1], ['hawthorn', 22, 96, 1], ['willow', 56, 62, 1.1], ['willow', 40, -34, 1.05], ['birch', 104, -108, 1], ['hawthorn', 66, -96, 1], ['hawthorn', -6, -62, 1.1], ['scots', 212, 58, 1.1], ['hawthorn', 226, -38, 0.9], ['oak', -120, 84, 1.1], ['oak', -188, 60, 1.15],
];
/** Drystone walls and hedges inside the open country (its own edge is planted automatically). */
export const WALLS = [
  { id: 'gate_w', pts: [[-3.6, 151], [-14, 151.6], [-26, 150]] }, { id: 'gate_e', pts: [[3.6, 151], [14, 151.6], [27, 150.5]] },
  { id: 'lane1', pts: [[-6, 264], [2, 254], [10, 243], [19, 234]] }, { id: 'lane2', pts: [[-2, 208.500], [-14, 199.5], [-20, 197]] }, { id: 'lane3', pts: [[-30, 180], [-27, 170], [-16, 161]] },
  { id: 'wold1', pts: [[-52, 100], [-70, 92], [-80, 80], [-82, 66]] }, { id: 'wold2', pts: [[-6, 48], [-22, 38], [-28, 22]] }, { id: 'north1', pts: [[-6, -66], [-24, -60], [-44, -58]] }, { id: 'north2', pts: [[50, -98], [66, -92], [80, -94]] },
  { id: 'abbey1', pts: [[-176, 98], [-180, 112], [-196, 118]] }, { id: 'west1', pts: [[-206, 6], [-196, 12], [-192, 22]] }, { id: 'gull1', pts: [[190, 90], [206, 93], [211, 98]] }, { id: 'fell1', pts: [[-116, -88], [-126, -96], [-128, -108]] },
];
export const HEDGES = [
  { id: 'h_lane1', pts: [[8, 276], [17, 262], [30, 254], [44, 254]] }, { id: 'h_lane2', pts: [[-12, 276], [-22, 268]] }, { id: 'h_lane3', pts: [[27, 219], [20, 207], [6, 201], [-2, 199]] }, { id: 'h_lane4', pts: [[-10, 184], [-8, 174], [4, 167]] },
  { id: 'h_wold1', pts: [[34, 118], [52, 116], [60, 120]] }, { id: 'h_wold2', pts: [[-20, 66], [-36, 66], [-44, 72]] }, { id: 'h_mere', pts: [[104, 94], [132, 92], [142, 96]] },
];
/** Boulder groups: [x, z, spread, count, scale, kind] */
export const ROCKS = [
  [198, -120, 9, 7, 1.3, 'slate'], [236, -110, 7, 6, 1.4, 'slate'], [188, -80, 6, 4, 1.0, 'slate'], [212, -72, 4, 3, 0.8, 'slate'], [240, -84, 5, 4, 1.2, 'slate'],
  [-158, -124, 8, 7, 1.4, 'fell'], [-168, -44, 6, 5, 1.2, 'fell'], [-206, -30, 5, 4, 1.0, 'fell'], [-184, -66, 4, 3, 1.1, 'fell'], [-250, -112, 9, 6, 1.7, 'fell'], [-232, -96, 4, 3, 0.9, 'fell'], [-146, -92, 5, 4, 0.9, 'fell'],
  [-100, 32, 6, 3, 1.0, 'chalk'], [-238, -34, 6, 5, 1.1, 'fell'], [-262, -16, 6, 4, 1.3, 'fell'], [76, -122, 5, 4, 0.9, 'chalk'], [66, -127, 5, 6, 1.0, 'chalk'], [70, -121, 5, 5, 0.8, 'chalk'], [252, -40, 6, 5, 1.1, 'chalk'], [258, 18, 5, 4, 0.9, 'chalk'], [282, 60, 6, 6, 1.0, 'chalk'],
  [38, 26, 3, 3, 0.8, 'chalk'], [136, -46, 4, 3, 0.8, 'chalk'], [106, 12, 4, 3, 0.7, 'chalk'], [-30, -46, 3, 3, 0.7, 'chalk'], [-76, -36, 3, 3, 0.8, 'chalk'],
];
/** Things set down by hand: [prop, x, z, yaw?, scale?] */
export const DRESS = [
  ['hay_bale', 48, 262, 0.4], ['hay_bale', 45, 259.5, 1.9], ['hay_bale', -38, 240, 0.9], ['hay_bale', 26, 122, 0.3], ['hay_bale', 29, 119.6, 1.4], ['hay_bale', 60, 122, 2.2], ['hay_bale', -72, 104, 0.6], ['hay_bale', -69, 101, 1.8],
  ['log', -130, 109, 0.5, 1.15], ['log', -172, 126, 2.4, 1.2], ['log', -112, 128, 1.1], ['log', -80, -104, 0.8, 1.1], ['log', 62, -46, 2.0], ['mushroom', -131.6, 110.6], ['mushroom', -128, 107.6, null, 1.2], ['mushroom', -173, 128, null, 1.3], ['mushroom', -111, 129.8], ['mushroom', -150, 113, null, 1.4], ['mushroom', -184, 116], ['mushroom', -79, -102.4],
  ['bench', 122, -199, 0, 1], ['bench', 70, 72.5, 2.6, 1], ['bench', -11, 138, 2.7, 1], ['bench', 262, 55, 1.4, 1], ['bench', -186, -92, 1.3, 1],
  ['standing_stone_a', 140, -193, 0.4, 1.1], ['standing_stone_b', 146, -195.5, 1.1, 1.1], ['standing_stone_a', 151, -192, 2.0, 0.9], ['standing_stone_b', 148.5, -187.5, 3.0, 1.0], ['standing_stone_a', 142, -188, 4.0, 1.0], ['standing_stone_a', -146, 80, 0.3, 0.9], ['standing_stone_b', -24, 60, 1.0, 0.8],
];
/** The Rimefell cascade: from the lip (a) to the head of the beck (b), w metres wide. */
export const FALLS = { a: [-172, -121.5], b: [-160, -121], w: 3.4 };
/** Where feet go when nobody is looking: turf worn thin, the snow trodden. Lines [x,z]… or rings; w = half width, k = how bare (1 = earth showing). */
export const WORN = [
  // Thistlecombe: the dance ring round the maypole and the short cuts to it, a doorstep each
  { ring: [0.5, 330.5, 4.5], w: 1.15, k: 1 }, { pts: [[0, 318], [0.3, 322], [0.5, 326]], w: 0.7, k: 0.8 }, { pts: [[-17, 314.5], [-10, 317.6], [-4.4, 324], [-1.8, 327.4]], w: 0.6, k: 0.7 }, { pts: [[3.8, 333.4], [10.6, 337.4], [18, 343.5]], w: 0.6, k: 0.7 }, { pts: [[-3.2, 333.6], [-8, 340.6], [-14.6, 345.4]], w: 0.55, k: 0.65 },
  { pts: [[2.4, 355], [1, 351]], w: 0.7, k: 1 }, { pts: [[-20.6, 347.8], [-17, 345.6]], w: 0.7, k: 1 }, { pts: [[-30.4, 336], [-24, 333]], w: 0.7, k: 1 }, { pts: [[28.6, 332.2], [22.8, 330]], w: 0.7, k: 1 }, { pts: [[18.4, 306], [16.6, 311.4]], w: 0.7, k: 1 }, { pts: [[-17.6, 305], [-17.4, 312.4]], w: 0.7, k: 1 },
  // the lane: everybody hops down the banks on the way home
  { pts: [[0.6, 267], [-2.6, 256], [-5, 247], [-4.6, 238], [-2.4, 227], [-1.6, 219], [0.4, 208], [3.2, 197], [3.6, 188], [1.6, 176], [-1, 166]], w: 0.62, k: 0.85 }, { pts: [[27, 233], [33, 238], [40, 246]], w: 0.5, k: 0.5 }, { pts: [[-20, 197], [-26, 205], [-33, 214]], w: 0.5, k: 0.5 },
  // the Wold: sheep tracks that cut the corners
  { pts: [[-2, 126], [-20, 105], [-38, 80], [-54, 60], [-66, 47]], w: 0.55, k: 0.7 }, { pts: [[7, 98], [28, 84], [50, 66], [64, 50]], w: 0.55, k: 0.7 }, { pts: [[2, 46], [18, 38], [34, 24]], w: 0.5, k: 0.6 }, { ring: [-80, 30, 7.6], w: 1.5, k: 0.85 }, { pts: [[-72, 26], [-52, 14], [-28, 6], [0, 14], [10, 14]], w: 0.5, k: 0.6 },
  { pts: [[-92, 46], [-104, 34], [-116, 30]], w: 0.5, k: 0.6 }, { pts: [[92, -88], [96, -104], [92, -120]], w: 0.6, k: 0.8 }, { pts: [[126, -98], [124, -110], [120, -122]], w: 0.5, k: 0.7 }, { pts: [[62, 108], [66, 86], [70, 73]], w: 0.55, k: 0.7 }, { pts: [[92, 92], [94, 80], [96, 68]], w: 0.55, k: 0.7 },
  { pts: [[-196, 88], [-202, 98], [-206, 106]], w: 0.55, k: 0.7 }, { pts: [[204, 86], [206, 70], [210, 60]], w: 0.5, k: 0.6 }, { pts: [[30, -64], [44, -56], [58, -58]], w: 0.5, k: 0.6 },
  // Rimefell: boots and hooves through the snow
  { pts: [[-215, -85], [-226, -90], [-236, -101], [-243, -110]], w: 0.75, k: 1 }, { pts: [[-167, -85], [-178, -78], [-190, -68], [-203, -72], [-215, -85]], w: 0.6, k: 0.9 }, { pts: [[-215, -85], [-224, -76], [-228, -66]], w: 0.5, k: 0.8 }, { pts: [[-196, -90], [-200, -99], [-208, -108]], w: 0.45, k: 0.8 },
];
/** Drifts of one flower each: [x, z, rx, rz, kind] kind ∈ daisy buttercup poppy bluebell heather campion */
export const FLOWERS = [
  [-14, 262, 12, 9, 'daisy'], [22, 268, 8, 6, 'buttercup'], [44, 226, 6, 9, 'poppy'], [-14, 236, 14, 5, 'buttercup'], [2, 180, 9, 5, 'daisy'], [-34, 170, 6, 7, 'campion'], [-28, 344, 10, 12, 'daisy'], [30, 366, 13, 8, 'buttercup'], [8, 333, 9, 9, 'daisy'],
  [16, 124, 12, 7, 'daisy'], [-16, 112, 9, 7, 'buttercup'], [40, 88, 11, 8, 'poppy'], [-62, 56, 12, 9, 'buttercup'], [-96, 60, 11, 8, 'daisy'], [-68, 14, 9, 7, 'campion'], [-128, 124, 18, 9, 'bluebell'], [-168, 122, 16, 8, 'bluebell'], [-150, 106, 16, 6, 'bluebell'], [-200, 64, 12, 7, 'campion'],
  [-222, 30, 13, 11, 'heather'], [-190, -6, 14, 8, 'heather'], [-250, -40, 12, 14, 'heather'], [-24, -66, 10, 6, 'daisy'], [-80, -82, 10, 6, 'buttercup'], [46, -70, 9, 6, 'campion'], [84, -104, 14, 6, 'buttercup'], [140, -108, 14, 5, 'daisy'], [186, -52, 12, 8, 'heather'], [240, -44, 10, 7, 'heather'],
  [134, 98, 14, 6, 'poppy'], [72, 78, 9, 5, 'buttercup'], [206, 60, 11, 9, 'campion'], [232, 24, 9, 7, 'daisy'], [130, -190, 18, 7, 'daisy'], [176, -186, 12, 7, 'heather'],
];

// ───────── names ─────────
export const ZONES = {
  thistlecombe: { name: 'Thistlecombe', sub: 'Mill village' }, lane: { name: 'Larkrise Lane', sub: 'The road north' }, wold: { name: 'The Wide Wold', sub: 'Open country' },
  brasswick: { name: 'Brasswick', sub: 'Iron and terraces' }, gullhaven: { name: 'Gullhaven', sub: 'Harbour hamlet' },
};
/** Sub-areas of the Wold, first hit wins. */
export const SUBZONES = [
  { sub: 'rimefell', name: 'Rimefell', x: -215, z: -85, rx: 74, rz: 62 }, { sub: 'slateteeth', name: 'Slate Teeth', x: 214, z: -96, rx: 56, rz: 44 }, { sub: 'hobwood', name: 'Hobwood', x: -146, z: 122, rx: 78, rz: 34 },
  { sub: 'abbey', name: 'Cairnwatch Abbey', x: -205, z: 82, rx: 42, rz: 36 }, { sub: 'mastoak', name: 'The Mast Oak', x: -80, z: 30, rx: 46, rz: 40 }, { sub: 'mereside', name: 'Merewater', x: 110, z: 10, rx: 104, rz: 82 },
];

/** Places to arrive at. */
export const SPOTS = {
  village: { space: 'overworld', x: 0, z: 340, yaw: PI, label: 'Thistlecombe' }, home: { space: 'overworld', x: 24, z: 344, yaw: PI, label: 'Home' }, barn: { space: 'overworld', x: -38, z: 324, yaw: PI, label: 'Observatory Barn' },
  lane: { space: 'overworld', x: 2, z: 266, yaw: PI, label: 'Larkrise Lane' }, wold: { space: 'overworld', x: 0, z: 146, yaw: PI, label: 'Wold Gate' }, oak: { space: 'overworld', x: -62, z: 45, yaw: -2.0, label: 'The Mast Oak' },
  abbey: { space: 'overworld', x: -188, z: 89, yaw: -1.6, label: 'Cairnwatch Abbey' }, hobwood: { space: 'overworld', x: -124, z: 118, yaw: -1.5, label: 'Hobwood' }, mere: { space: 'overworld', x: 92, z: 88, yaw: 2.9, label: 'Merewater' },
  quarry: { space: 'overworld', x: 184, z: -94, yaw: 1.57, label: 'Slate Teeth' }, rimefell: { space: 'overworld', x: -204, z: -84, yaw: 1.2, label: 'Rimefell' }, hare: { space: 'overworld', x: 100, z: -94, yaw: 2.9, label: 'The Long Hare' }, den: { space: 'overworld', x: -34, z: 117, yaw: -2.3, label: 'Humming Barrow' },
  city: { space: 'overworld', x: 0, z: -148, yaw: PI, label: 'Brasswick' }, wayside_brasswick: { space: 'overworld', x: 30, z: -197, yaw: PI, label: 'Brasswick Wayside' }, gym1: { space: 'overworld', x: 0, z: -277, yaw: PI, label: 'Mossgate Ground' },
  gullhaven: { space: 'overworld', x: 214, z: 87, yaw: 1.57, label: 'Gullhaven' }, wayside_gullhaven: { space: 'overworld', x: 236, z: 86, yaw: 1.2, label: 'Gullhaven Wayside' }, gym2: { space: 'overworld', x: 225, z: 86, yaw: 0, label: 'Gullhaven Ground' }, lighthouse: { space: 'overworld', x: 266, z: 63, yaw: 1.57, label: 'Gull Light' },
};
export const LANDMARKS = [
  { id: 'thistlecombe', name: 'Thistlecombe', x: 0, z: 330, icon: 'home', travel: true }, { id: 'wold', name: 'Wold Gate', x: 0, z: 150, icon: 'gate', travel: true }, { id: 'oak', name: 'The Mast Oak', x: -80, z: 30, icon: 'tree', travel: true },
  { id: 'abbey', name: 'Cairnwatch Abbey', x: -205, z: 85, icon: 'ruin', travel: true }, { id: 'brasswick', name: 'Brasswick', x: 0, z: -230, icon: 'city', travel: true }, { id: 'mossgate', name: 'Mossgate Ground', x: 0, z: -330, icon: 'stadium', travel: false },
  { id: 'gullhaven', name: 'Gullhaven', x: 235, z: 90, icon: 'harbour', travel: true }, { id: 'gullground', name: 'Gullhaven Ground', x: 225, z: 130, icon: 'stadium', travel: false }, { id: 'mere', name: 'Merewater', x: 110, z: 10, icon: 'water', travel: false },
  { id: 'hobwood', name: 'Hobwood', x: -146, z: 122, icon: 'tree', travel: false }, { id: 'quarry', name: 'Slate Teeth', x: 215, z: -95, icon: 'quarry', travel: false }, { id: 'rimefell', name: 'Rimefell', x: -215, z: -85, icon: 'peak', travel: false }, { id: 'hare', name: 'The Long Hare', x: 122, z: -150, icon: 'chalk', travel: false }, { id: 'light', name: 'Gull Light', x: 275, z: 60, icon: 'light', travel: false },
];
/** Spot used when fast-travelling to a landmark. */
export const TRAVEL = { thistlecombe: 'village', wold: 'wold', oak: 'oak', abbey: 'abbey', brasswick: 'city', gullhaven: 'gullhaven' };
/** Environment preset per space; anything not listed is an interior. */
export const PRESETS = { overworld: 'outdoor', mossgate_pitch: 'stadium', gullhaven_pitch: 'stadium', den: 'den' };
