// Game constants, upgrades and mission data.

export const WORLD_W = 3200;
// Three depth lanes: far (0), middle (1), near (2). s = size scale, y = feet line.
export const LANES = [
  { s: 0.6, y: 660 },
  { s: 0.8, y: 735 },
  { s: 1.0, y: 815 },
];
export const LANE_DIST = [300, 225, 180]; // metres (before mission rangeMul)

export const UPGRADES = {
  zoom:       { name: 'Scope Zoom',    desc: 'Max zoom +1x',            max: 4, cost: l => 250 * (l + 1) },
  steady:     { name: 'Steady Breath', desc: 'Hold breath +0.8s',       max: 5, cost: l => 200 * (l + 1) },
  mag:        { name: 'Magazine',      desc: '+1 round per magazine',   max: 3, cost: l => 300 * (l + 1) },
  reload:     { name: 'Bolt & Reload', desc: 'Faster reload',           max: 4, cost: l => 220 * (l + 1) },
  suppressor: { name: 'Suppressor',    desc: 'Shots are heard less far', max: 2, cost: l => 500 * (l + 1) },
};

export function calcStats(up) {
  return {
    maxZoom: 6 + up.zoom,
    breath: 3.2 + 0.8 * up.steady,
    mag: 3 + up.mag,
    reload: 2.4 - 0.3 * up.reload,
    witnessR: [1100, 700, 400][up.suppressor],
    noiseR: [520, 260, 0][up.suppressor],
    suppressed: up.suppressor > 0,
  };
}

const P = (t, lane, x, path, o = {}) => ({ t, lane, x, path, ...o });
const C = (type, lane, x, o = {}) => ({ type, lane, x, ...o });

export const MISSIONS = [
  {
    id: 1, name: 'First Contact', theme: 'day', seed: 11, wind: 0, rangeMul: 1,
    time: 150, ammo: 5, par: 2, parTime: 90, reward: 400, noCivilian: false,
    brief: 'A courier carries stolen files. He wears a dark suit, a red tie and a hat. One clean shot, then disappear.',
    people: [
      P('target', 1, 1000, [900, 1500], { speed: 38 }),
      P('civilian', 2, 500, [300, 800]),
      P('civilian', 2, 2000, [1800, 2300]),
      P('civilian', 0, 2100, [1900, 2400]),
      P('civilian', 1, 1900, [1700, 2100]),
    ],
    covers: [
      C('car', 1, 1250, { front: true, color: '#b23a3a' }),
      C('van', 2, 760, { front: true, color: '#d9d9d2' }),
      C('crate', 2, 1500, { front: true }),
      C('wall', 0, 1200),
    ],
  },
  {
    id: 2, name: 'Embassy Row', theme: 'dusk', seed: 22, wind: 1.5, rangeMul: 1.1,
    time: 150, ammo: 6, par: 3, parTime: 100, reward: 650, noCivilian: true,
    brief: 'An arms broker meets his bodyguards at the embassy. Guards will raise the alarm if they see a kill. No civilian casualties.',
    people: [
      P('target', 0, 1700, [1500, 1900], { speed: 30 }),
      P('guard', 0, 1450, null),
      P('guard', 1, 1800, [1700, 1950], { speed: 30 }),
      P('civilian', 2, 700, [500, 1000]),
      P('civilian', 2, 1700, [1500, 2000]),
      P('civilian', 1, 900, [700, 1200]),
    ],
    covers: [
      C('van', 0, 1650, { front: true, color: '#3b5b8c' }),
      C('car', 1, 1300, { front: true, color: '#d4b14a' }),
      C('wall', 2, 2500),
      C('crate', 1, 2000, { front: true }),
    ],
  },
  {
    id: 3, name: 'Night Market', theme: 'night', seed: 33, wind: 2, rangeMul: 1.2,
    time: 180, ammo: 8, par: 4, parTime: 130, reward: 900, noCivilian: true,
    brief: 'Two smugglers move through the night market. An armoured guard needs two body hits or one to the head.',
    people: [
      P('target', 1, 800, [700, 1000], { speed: 28 }),
      P('target', 0, 2300, [2200, 2500], { speed: 26 }),
      P('heavy', 1, 2200, null),
      P('guard', 2, 1500, [1300, 1700], { speed: 30 }),
      P('guard', 0, 1000, null),
      P('civilian', 2, 600, [400, 900]),
      P('civilian', 2, 2300, [2100, 2600]),
      P('civilian', 1, 1500, [1400, 1900]),
      P('civilian', 0, 1700, [1600, 2000]),
    ],
    covers: [
      C('van', 1, 900, { front: true, color: '#7a7a82' }),
      C('car', 0, 2350, { front: true, color: '#8a2d2d' }),
      C('dumpster', 2, 1100, { front: true }),
      C('crate', 1, 2000, { front: true }),
      C('wall', 0, 1500),
    ],
  },
  {
    id: 4, name: 'Harbor Exchange', theme: 'day', seed: 44, wind: 3, rangeMul: 1.7,
    time: 180, ammo: 7, par: 4, parTime: 140, reward: 1200, noCivilian: false,
    brief: 'Long range, strong wind. Three buyers close a deal on the docks. Compensate for the wind and watch your breath.',
    people: [
      P('target', 0, 700, [600, 900], { speed: 24 }),
      P('target', 0, 1700, [1550, 1850], { speed: 24 }),
      P('target', 1, 2500, [2400, 2700], { speed: 26 }),
      P('guard', 0, 1900, null),
      P('guard', 1, 900, [800, 1100], { speed: 28 }),
      P('civilian', 2, 1300, [1100, 1600]),
      P('civilian', 1, 1500, [1300, 1800]),
    ],
    covers: [
      C('van', 0, 800, { front: true, color: '#c9b36a' }),
      C('crate', 0, 1700, { front: true }),
      C('crate', 1, 2550, { front: true }),
      C('wall', 1, 1200),
    ],
  },
  {
    id: 5, name: 'Final Contract', theme: 'night', seed: 55, wind: -3, rangeMul: 1.5,
    time: 200, ammo: 8, par: 5, parTime: 150, reward: 2000, noCivilian: true,
    brief: 'The kingpin and his armoured guards. Eliminate all marked men. Raise the alarm and he will run.',
    people: [
      P('target', 0, 1600, [1450, 1800], { speed: 22 }),
      P('heavy', 0, 1350, null, { obj: true }),
      P('heavy', 1, 2000, [1900, 2150], { speed: 26, obj: true }),
      P('heavy', 1, 1000, null, { obj: true }),
      P('guard', 2, 600, [400, 900], { speed: 30 }),
      P('civilian', 2, 1700, [1500, 2000]),
      P('civilian', 1, 1500, [1400, 1700]),
    ],
    covers: [
      C('van', 0, 1500, { front: true, color: '#26262c' }),
      C('car', 1, 2050, { front: true, color: '#5b2d8a' }),
      C('dumpster', 1, 1050, { front: true }),
      C('wall', 2, 2400),
    ],
  },
];

export const defaultSave = () => ({
  money: 0,
  stars: {},
  up: { zoom: 0, steady: 0, mag: 0, reload: 0, suppressor: 0 },
});
