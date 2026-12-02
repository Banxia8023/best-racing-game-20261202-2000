// Track recipes and road building for Aurora Apex.
// A track is a list of road sections: [enter, hold, leave, curve, hill].
// Curve eases in and out so corners reward braking before the apex, and
// hill is the total climb of the section (the sections sum back to zero).

export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const ROAD_WIDTH = 2100;
export const CAMERA_HEIGHT = 1050;
export const CAMERA_DEPTH = 0.84;
export const DRAW_DISTANCE = 190;
export const FOG_DENSITY = 4.2;
export const MAX_SPEED = SEGMENT_LENGTH * 60;

const COAST = {
  skyTop: '#1b2a6b', skyMid: '#7a3f8c', skyLow: '#ff9a5c', sun: '#ffd98a',
  far: '#3a2d63', near: '#241d47', groundA: '#2e7d6b', groundB: '#2a7263',
  roadA: '#3c3f4a', roadB: '#363945', rumbleA: '#e8e4da', rumbleB: '#d84a5a',
  lane: '#f5f2e8', fog: 'rgba(255,154,92,', aurora: true, sea: '#1d5f7a',
};
const PINECREST = {
  skyTop: '#2f6fb4', skyMid: '#7db8dd', skyLow: '#dff2f2', sun: '#fff3c4',
  far: '#5d84a6', near: '#33526e', groundA: '#4d8f57', groundB: '#46854f',
  roadA: '#43464e', roadB: '#3d4048', rumbleA: '#f2efe6', rumbleB: '#c9403d',
  lane: '#ffffff', fog: 'rgba(200,228,240,', aurora: false, sea: null,
};
const HARBOR = {
  skyTop: '#05081f', skyMid: '#12204d', skyLow: '#274b73', sun: '#e8f1ff',
  far: '#101a38', near: '#0a1128', groundA: '#1d2b3a', groundB: '#1a2735',
  roadA: '#2c303c', roadB: '#272b36', rumbleA: '#cfd6e4', rumbleB: '#31559e',
  lane: '#bfe3ff', fog: 'rgba(18,32,77,', aurora: false, sea: '#0d2c4a',
};

export const TRACKS = [
  {
    id: 'aurora-coast',
    name: 'Aurora Coast',
    tagline: 'Sunset cliffs, sea spray and a lighthouse hairpin',
    laps: 3,
    scenery: 'coast',
    palette: COAST,
    map: [[0.18, 0.78], [0.10, 0.52], [0.16, 0.28], [0.38, 0.12], [0.62, 0.16],
      [0.80, 0.34], [0.72, 0.52], [0.86, 0.68], [0.70, 0.86], [0.42, 0.90], [0.24, 0.86]],
    sections: [
      [40, 60, 40, 0, 0], [50, 70, 50, 2, 12], [40, 50, 40, 0, -6],
      [60, 80, 60, -4, 18], [30, 40, 30, 0, 0], [70, 90, 70, 5, -22],
      [50, 60, 50, -2, 8], [40, 60, 40, 0, 14], [80, 70, 80, -6, -10],
      [40, 50, 40, 3, 0], [50, 80, 50, 0, -14], [60, 60, 60, 4, 6],
      [40, 40, 40, -3, 0], [50, 70, 50, 0, 0],
    ],
  },
  {
    id: 'pinecrest-pass',
    name: 'Pinecrest Pass',
    tagline: 'A mountain climb through pine forest switchbacks',
    laps: 3,
    scenery: 'pine',
    palette: PINECREST,
    map: [[0.30, 0.88], [0.16, 0.66], [0.34, 0.50], [0.18, 0.30], [0.42, 0.14],
      [0.68, 0.22], [0.58, 0.42], [0.82, 0.52], [0.74, 0.76], [0.52, 0.88]],
    sections: [
      [40, 50, 40, 0, 20], [60, 60, 60, -5, 26], [40, 40, 40, 4, 10],
      [70, 80, 70, 6, -18], [40, 60, 40, 0, -24], [60, 70, 60, -4, 16],
      [50, 50, 50, 3, 22], [80, 60, 80, -6, -30], [40, 50, 40, 0, -12],
      [50, 70, 50, 5, 8], [40, 60, 40, -2, -18], [50, 60, 50, 0, 0],
    ],
  },
  {
    id: 'neon-harbor',
    name: 'Neon Harbor',
    tagline: 'Night docks, lit bridges and fast harbour straights',
    laps: 3,
    scenery: 'harbor',
    palette: HARBOR,
    map: [[0.14, 0.70], [0.14, 0.34], [0.40, 0.16], [0.66, 0.24], [0.86, 0.18],
      [0.88, 0.48], [0.64, 0.58], [0.70, 0.82], [0.40, 0.88], [0.20, 0.84]],
    sections: [
      [50, 90, 50, 0, 0], [50, 60, 50, 3, 6], [40, 70, 40, 0, -6],
      [60, 60, 60, -5, 10], [40, 50, 40, 2, 0], [70, 100, 70, 0, -10],
      [60, 70, 60, 5, 14], [40, 40, 40, -3, -8], [50, 60, 50, 0, 4],
      [70, 80, 70, -4, -10], [40, 60, 40, 2, 0], [50, 70, 50, 0, 0],
    ],
  },
];

function easeIn(a, b, t) { return a + (b - a) * t * t; }
function easeInOut(a, b, t) { return a + (b - a) * (-Math.cos(t * Math.PI) / 2 + 0.5); }
function percentRemaining(n, total) { return (n % total) / total; }

// Deterministic scatter so every load of a track looks the same.
function scatter(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SCENERY_KINDS = {
  coast: ['palm', 'palm', 'rock', 'sign', 'lamp'],
  pine: ['pine', 'pine', 'pine', 'rock', 'sign'],
  harbor: ['lamp', 'building', 'lamp', 'crate', 'sign'],
};
const BILLBOARDS = ['AURORA APEX', 'DRIFT!', 'NEON COAST GP', 'APEX OIL', 'LAP 3?', 'BOOST'];

export function buildTrack(track) {
  const segments = [];
  const rand = scatter(track.id.length * 7919 + 13);
  let lastY = 0;

  function addSegment(curve, y) {
    const n = segments.length;
    segments.push({
      index: n,
      curve,
      p1: { world: { x: 0, y: lastY, z: n * SEGMENT_LENGTH }, camera: {}, screen: {} },
      p2: { world: { x: 0, y, z: (n + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      fog: 0,
      clip: 0,
      looped: false,
      shade: Math.floor(n / RUMBLE_LENGTH) % 2,
    });
    lastY = y;
  }

  function addRoad(enter, hold, leave, curve, hill) {
    const startY = lastY;
    const endY = startY + hill * SEGMENT_LENGTH;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) {
      addSegment(easeIn(0, curve, n / enter),
        easeInOut(startY, endY, n / total));
    }
    for (let n = 0; n < hold; n++) {
      addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    }
    for (let n = 0; n < leave; n++) {
      addSegment(easeInOut(curve, 0, n / leave),
        easeInOut(startY, endY, (enter + hold + n) / total));
    }
  }

  for (const [enter, hold, leave, curve, hill] of track.sections) {
    addRoad(enter, hold, leave, curve, hill);
  }

  const kinds = SCENERY_KINDS[track.scenery];
  for (let n = 8; n < segments.length; n++) {
    const seg = segments[n];
    if (n % 2 === 0) {
      seg.sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: -(1.9 + rand() * 2.6) });
    }
    if (n % 3 === 0) {
      seg.sprites.push({ kind: kinds[Math.floor(rand() * kinds.length)], offset: 1.9 + rand() * 2.6 });
    }
    if (n % 47 === 20) {
      seg.sprites.push({ kind: 'billboard', offset: rand() < 0.5 ? -3.2 : 3.2, text: BILLBOARDS[Math.floor(rand() * BILLBOARDS.length)] });
    }
    if (n % 89 === 40 && track.scenery === 'coast') {
      seg.sprites.push({ kind: 'lighthouse', offset: -5.2 });
    }
  }
  // Grandstands and the start gantry frame the finish line.
  for (let n = 18; n < 46; n += 5) {
    segments[n].sprites.push({ kind: 'grandstand', offset: 6.5 });
    segments[n + 2].sprites.push({ kind: 'grandstand', offset: -6.5 });
  }
  segments[20].sprites.push({ kind: 'gantry', offset: 0 });

  return { track, segments, length: segments.length * SEGMENT_LENGTH };
}

export function findSegment(built, z) {
  const n = built.segments.length;
  const idx = Math.floor(z / SEGMENT_LENGTH) % n;
  return built.segments[(idx + n) % n];
}

export function wrapProgress(built, progress) {
  const len = built.length;
  return ((progress % len) + len) % len;
}

export { percentRemaining };
