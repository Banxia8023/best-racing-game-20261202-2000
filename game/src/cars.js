// The three cars the player can pick, and the seven rivals on the grid.
// Top speed, acceleration and grip trade against each other, so the
// right car depends on whether the track is straights or switchbacks.

export const PLAYER_CARS = [
  {
    id: 'comet', name: 'Comet S', number: 7,
    blurb: 'Balanced all-rounder, kind in the corners',
    body: '#e8442e', accent: '#ffd23f', canopy: '#1c2438',
    topKmh: 238, accel: 1.0, grip: 1.0, topFactor: 1.0,
  },
  {
    id: 'viper', name: 'Viper GT', number: 3,
    blurb: 'Fastest on the straight, tail-happy in hairpins',
    body: '#7c3aed', accent: '#2ee6a8', canopy: '#141126',
    topKmh: 256, accel: 0.92, grip: 0.86, topFactor: 1.07,
  },
  {
    id: 'mule', name: 'Mule Rally', number: 21,
    blurb: 'Slow top end, launches hard and grips like glue',
    body: '#f2a007', accent: '#274b73', canopy: '#20242c',
    topKmh: 224, accel: 1.18, grip: 1.16, topFactor: 0.94,
  },
];

export const RIVALS = [
  { name: 'KAI', number: 11, body: '#2563eb', accent: '#e8f1ff', skill: 0.918 },
  { name: 'MIRA', number: 5, body: '#ec4899', accent: '#ffffff', skill: 0.902 },
  { name: 'OTTO', number: 9, body: '#16a34a', accent: '#fef08a', skill: 0.885 },
  { name: 'SABLE', number: 13, body: '#1f2937', accent: '#f97316', skill: 0.875 },
  { name: 'RUE', number: 17, body: '#f8fafc', accent: '#dc2626', skill: 0.865 },
  { name: 'JUN', number: 24, body: '#0891b2', accent: '#fde68a', skill: 0.855 },
  { name: 'PIP', number: 31, body: '#a16207', accent: '#111827', skill: 0.84 },
];
