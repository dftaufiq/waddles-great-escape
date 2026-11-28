// Waddles' Great Escape — the four rooms.
// One file, one job: everything a level IS — its walls, hide spots,
// hazards, pickups, farmers and dog — as plain data. The world reads this
// file and builds a live level from it; the renderer draws what is here.
// Coordinates are arena pixels: x 0..960, y 0..600.
//
// Design notes (so a later reader can check the tuning):
// - The gate only opens after all 3 golden corn are taken.
// - Every corn, feather, hat and gate is reachable on foot from the spawn
//   (validate-levels.mjs proves it with a flood fill).
// - Patrol waypoints never sit inside a wall; farmers slide along walls.
// - L1 has one farmer and no dog (learn the stealth); L4 has both farmers
//   and the dog (the finale).
function rect(x, y, w, h) {
  return { x, y, w, h };
}

const FEATHER_SPOTS_L1 = [
  [270, 110], [430, 90], [700, 210], [880, 330],
  [260, 470], [540, 330], [840, 520], [120, 300],
];
const FEATHER_SPOTS_L2 = [
  [140, 210], [430, 80], [700, 210], [870, 300],
  [130, 470], [480, 300], [700, 540], [880, 470],
];
const FEATHER_SPOTS_L3 = [
  [140, 90], [480, 90], [830, 90], [120, 300],
  [880, 300], [300, 560], [620, 560], [880, 540],
];
const FEATHER_SPOTS_L4 = [
  [150, 200], [480, 90], [820, 200], [120, 420],
  [880, 420], [300, 540], [660, 540], [480, 400],
];

export const LEVELS = [
  {
    name: 'THE FARMYARD',
    sub: 'Room 1 of 4 — learn to hide',
    palette: {
      floorA: '#79a94f', floorB: '#86b75b', wall: '#8a6b42',
      wallTop: '#a08050', accent: '#e8b23a', label: '#f4e8c8',
      hide: '#d9a441', hideLabel: '#5c3a10',
    },
    spawn: { x: 80, y: 520 },
    gate: { ...rect(896, 30, 48, 72), label: 'GATE TO THE BARN' },
    walls: [
      { ...rect(90, 80, 150, 120), kind: 'barn', label: 'BARN' },
      { ...rect(300, 150, 140, 14), kind: 'fence' },
      { ...rect(300, 400, 140, 14), kind: 'fence' },
      { ...rect(560, 250, 14, 120), kind: 'fence' },
      { ...rect(700, 120, 120, 14), kind: 'fence' },
      { ...rect(700, 430, 130, 90), kind: 'henhouse', label: 'HEN HOUSE' },
      // Mid-arena cover: the open middle read as empty checkerboard in the
      // cover shot. Off the patrol rectangle, clear of corn/feathers/hides.
      { ...rect(300, 330, 110, 14), kind: 'fence' },
    ],
    hides: [
      { ...rect(360, 220, 92, 62), kind: 'hay', label: 'HAY — HIDE HERE' },
      { ...rect(620, 440, 92, 62), kind: 'hay', label: 'HAY — HIDE HERE' },
      { ...rect(180, 330, 92, 62), kind: 'hay', label: 'HAY — HIDE HERE' },
    ],
    zones: [
      { x: 600, y: 96, label: 'PUMPKIN PATCH' },
      { x: 130, y: 260, label: 'HEN HOUSE' },
    ],
    corn: [{ x: 820, y: 120 }, { x: 420, y: 520 }, { x: 270, y: 180 }],
    feathers: FEATHER_SPOTS_L1.map(([x, y]) => ({ x, y })),
    hat: { x: 500, y: 80 },
    farmers: [
      {
        name: 'BRAM', color: '#3b6ea5', hat: '#e8c95a',
        patrol: [{ x: 200, y: 560 }, { x: 660, y: 560 }, { x: 660, y: 120 }, { x: 280, y: 120 }],
        patrolSpeed: 62, chaseSpeed: 148, coneLen: 235, coneHalf: 0.62,
      },
    ],
    dog: null,
    pumpkins: [
      { y: 300, x0: 200, x1: 760, speed: 72, phase: 0 },
      { y: 500, x0: 300, x1: 860, speed: 92, phase: 0.5 },
    ],
    pitchforks: [],
    ovens: [],
    knives: [],
    gravy: [],
  },
  {
    name: 'THE BARN',
    sub: 'Room 2 of 4 — two farmers on patrol',
    palette: {
      floorA: '#a97c50', floorB: '#b98a5e', wall: '#6e4a2a',
      wallTop: '#8a5f38', accent: '#e8b23a', label: '#ffe9b8',
      hide: '#d9a441', hideLabel: '#5c3a10',
    },
    spawn: { x: 80, y: 80 },
    gate: { ...rect(896, 500, 48, 72), label: 'GATE TO THE KITCHEN' },
    walls: [
      { ...rect(200, 120, 160, 90), kind: 'stall', label: 'STALL 1' },
      { ...rect(560, 120, 160, 90), kind: 'stall', label: 'STALL 2' },
      { ...rect(200, 380, 160, 90), kind: 'stall', label: 'STALL 3' },
      { ...rect(560, 380, 160, 90), kind: 'stall', label: 'STALL 4' },
      { ...rect(400, 260, 160, 40), kind: 'trough', label: 'FEED TROUGH' },
    ],
    hides: [
      { ...rect(430, 140, 82, 56), kind: 'hay', label: 'HAY — HIDE HERE' },
      { ...rect(430, 430, 82, 56), kind: 'hay', label: 'HAY — HIDE HERE' },
      { ...rect(120, 290, 82, 56), kind: 'hay', label: 'HAY — HIDE HERE' },
    ],
    zones: [
      { x: 480, y: 60, label: 'LOFT' },
      { x: 480, y: 560, label: 'FEED AISLE' },
    ],
    corn: [{ x: 860, y: 80 }, { x: 120, y: 520 }, { x: 480, y: 545 }],
    feathers: FEATHER_SPOTS_L2.map(([x, y]) => ({ x, y })),
    hat: { x: 880, y: 300 },
    farmers: [
      {
        name: 'BRAM', color: '#3b6ea5', hat: '#e8c95a',
        patrol: [{ x: 840, y: 60 }, { x: 760, y: 60 }, { x: 760, y: 250 }, { x: 840, y: 250 }],
        patrolSpeed: 62, chaseSpeed: 146, coneLen: 235, coneHalf: 0.62,
      },
      {
        name: 'GUS', color: '#7a4a8a', hat: '#c95a5a',
        patrol: [{ x: 120, y: 540 }, { x: 840, y: 540 }, { x: 840, y: 330 }, { x: 120, y: 330 }],
        patrolSpeed: 80, chaseSpeed: 160, coneLen: 185, coneHalf: 0.7,
      },
    ],
    dog: null,
    pumpkins: [],
    pitchforks: [
      { ...rect(384, 120, 18, 92), label: 'PITCHFORKS!' },
      { ...rect(758, 300, 18, 92), label: 'PITCHFORKS!' },
    ],
    ovens: [],
    knives: [],
    gravy: [],
  },
  {
    name: 'THE KITCHEN',
    sub: 'Room 3 of 4 — mind the oven and the knife',
    palette: {
      floorA: '#7d8aa0', floorB: '#8b98ad', wall: '#4a5468',
      wallTop: '#5d6a80', accent: '#ff9a3d', label: '#eef2f8',
      hide: '#e8e0c8', hideLabel: '#5c4a20',
    },
    spawn: { x: 80, y: 520 },
    gate: { ...rect(896, 40, 48, 72), label: 'GATE TO THE TABLE' },
    walls: [
      { ...rect(180, 140, 220, 50), kind: 'counter', label: 'COUNTER' },
      { ...rect(560, 140, 220, 50), kind: 'counter', label: 'COUNTER' },
      { ...rect(180, 420, 220, 50), kind: 'counter', label: 'COUNTER' },
      { ...rect(560, 420, 220, 50), kind: 'counter', label: 'COUNTER' },
    ],
    hides: [
      { ...rect(90, 120, 82, 56), kind: 'flour', label: 'FLOUR — HIDE' },
      { ...rect(760, 500, 82, 56), kind: 'flour', label: 'FLOUR — HIDE' },
      { ...rect(420, 490, 82, 56), kind: 'flour', label: 'FLOUR — HIDE' },
    ],
    zones: [
      // PANTRY sits below its corn (480,90): the +150 floater rises from the
      // corn and used to print straight through the label at (480,60).
      { x: 480, y: 115, label: 'PANTRY' },
      { x: 480, y: 390, label: 'OVEN ROW' },
      // DINING TABLE back on y=560: y=520 put the label on top of the oven
      // rect (dark on dark, half invisible). On the patrol row Gus walks
      // across it sometimes — floor paint, acceptable.
      { x: 700, y: 560, label: 'DINING TABLE' },
    ],
    corn: [{ x: 860, y: 300 }, { x: 120, y: 300 }, { x: 480, y: 90 }],
    feathers: FEATHER_SPOTS_L3.map(([x, y]) => ({ x, y })),
    hat: { x: 880, y: 540 },
    farmers: [
      {
        name: 'GUS', color: '#7a4a8a', hat: '#c95a5a',
        patrol: [{ x: 120, y: 560 }, { x: 840, y: 560 }, { x: 840, y: 90 }, { x: 120, y: 90 }],
        patrolSpeed: 80, chaseSpeed: 160, coneLen: 185, coneHalf: 0.7,
      },
      {
        name: 'BRAM', color: '#3b6ea5', hat: '#e8c95a',
        patrol: [{ x: 480, y: 250 }, { x: 820, y: 250 }, { x: 820, y: 380 }, { x: 480, y: 380 }],
        patrolSpeed: 58, chaseSpeed: 142, coneLen: 230, coneHalf: 0.62,
      },
    ],
    dog: {
      name: 'REX', patrol: [{ x: 300, y: 300 }, { x: 660, y: 300 }, { x: 660, y: 520 }, { x: 300, y: 520 }],
    },
    pumpkins: [],
    pitchforks: [],
    ovens: [
      { ...rect(330, 300, 92, 70), label: 'OVEN — HOT!', period: 3.0, hotFor: 1.6 },
      { ...rect(600, 480, 92, 70), label: 'OVEN — HOT!', period: 3.0, hotFor: 1.6, phase: 1.5 },
    ],
    knives: [
      // Pivot back at 480: the PANTRY label move alone clears the pile-up
      // (the corn floater only crosses the knife label for ~0.4 s as it
      // rises), and here the knife still guards the pantry corn, so the
      // KNIFE DANCER feat stays earnable on the natural route.
      { px: 480, py: 180, len: 92, arc: 0.9, speed: 1.5, phase: 0 },
      { px: 700, py: 330, len: 84, arc: 0.8, speed: 1.8, phase: 1.2 },
    ],
    gravy: [],
  },
  {
    name: 'THE THANKSGIVING TABLE',
    sub: 'Room 4 of 4 — the final sprint to Freedom Woods',
    palette: {
      floorA: '#8a4a3c', floorB: '#9c5747', wall: '#5c2f26',
      wallTop: '#754038', accent: '#ffd23d', label: '#ffe9b8',
      hide: '#e8d9a8', hideLabel: '#5c3a10',
    },
    spawn: { x: 80, y: 80 },
    gate: { ...rect(896, 500, 48, 72), label: 'FREEDOM WOODS →' },
    walls: [
      { ...rect(300, 220, 360, 140), kind: 'table', label: 'THE BIG TABLE' },
      { ...rect(80, 300, 90, 120), kind: 'sideboard', label: 'SIDEBOARD' },
      { ...rect(790, 120, 110, 60), kind: 'counter', label: 'DESSERTS' },
    ],
    hides: [
      { ...rect(150, 150, 82, 56), kind: 'napkin', label: 'NAPKIN FORT — HIDE' },
      { ...rect(760, 220, 82, 56), kind: 'napkin', label: 'NAPKIN FORT — HIDE' },
      { ...rect(500, 500, 82, 56), kind: 'napkin', label: 'NAPKIN FORT — HIDE' },
    ],
    zones: [
      { x: 480, y: 200, label: 'THE BIG TABLE' },
      { x: 480, y: 570, label: 'FREEDOM WOODS' },
    ],
    corn: [{ x: 860, y: 80 }, { x: 120, y: 520 }, { x: 480, y: 560 }],
    feathers: FEATHER_SPOTS_L4.map(([x, y]) => ({ x, y })),
    hat: { x: 880, y: 300 },
    farmers: [
      {
        name: 'BRAM', color: '#3b6ea5', hat: '#e8c95a',
        patrol: [{ x: 120, y: 120 }, { x: 700, y: 120 }, { x: 700, y: 480 }, { x: 120, y: 480 }],
        patrolSpeed: 66, chaseSpeed: 148, coneLen: 240, coneHalf: 0.62,
      },
      {
        name: 'GUS', color: '#7a4a8a', hat: '#c95a5a',
        patrol: [{ x: 120, y: 480 }, { x: 840, y: 480 }, { x: 840, y: 400 }, { x: 220, y: 420 }],
        patrolSpeed: 84, chaseSpeed: 162, coneLen: 190, coneHalf: 0.7,
      },
    ],
    dog: {
      name: 'REX', patrol: [{ x: 250, y: 180 }, { x: 700, y: 180 }, { x: 700, y: 480 }, { x: 250, y: 480 }],
    },
    pumpkins: [],
    pitchforks: [],
    ovens: [
      { ...rect(760, 420, 92, 70), label: 'OVEN — HOT!', period: 2.6, hotFor: 1.4 },
    ],
    knives: [
      { px: 480, py: 200, len: 120, arc: 1.0, speed: 1.7, phase: 0 },
    ],
    gravy: [
      { x: 200, y: 450, rx: 62, ry: 30, label: 'GRAVY — SLIPPERY!' },
      { x: 700, y: 150, rx: 66, ry: 30, label: 'GRAVY — SLIPPERY!' },
    ],
  },
];
