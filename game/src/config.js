// VERDANT — Seasons of the Hollow
// Every tuning number, colour and crop definition in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds between calendar day advances. One day = 80 seconds of play. */
export const DAY_SECONDS = 80;

/** Days per season. */
export const DAYS_PER_SEASON = 12;

/** The four seasons, in order. */
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** Moisture a freshly watered tile holds, and how much it loses each day while a crop grows. */
export const MOISTURE = { watered: 100, dryLossPerDay: 18 };

/** A crop needs this much moisture to grow a stage on a day advance. */
export const MOISTURE_TO_GROW = 30;

/** Tile size in logical pixels. */
export const TILE = 64;

/** Bed layout: columns x rows of plantable tiles. */
export const BEDS = { cols: 6, rows: 4, startX: 210, startY: 150, gap: 14 };

// ---------------------------------------------------------------------------
// Palette (natural, cohesive; shifts with the season).
// ---------------------------------------------------------------------------

export const PALETTE = {
  // Season skies.
  skySpring: '#bfe3fd',
  skySummer: '#7fc7ff',
  skyAutumn: '#f0c98c',
  skyWinter: '#d7e0ea',
  // Season grounds / tints.
  grassSpring: '#7cb342',
  grassSummer: '#558b2f',
  grassAutumn: '#9e9d24',
  grassWinter: '#cfd8dc',
  soil: '#8d6e63',
  soilWet: '#5d4037',
  soilDry: '#a67c52',
  path: '#efe9e0',
  panel: 'rgba(26, 32, 28, 0.72)',
  panelBorder: '#a7ad9a',
  text: '#f5f7f0',
  textMuted: '#b9c4b0',
  accent: '#d4a373',
  accentBright: '#f0c98c',
  water: '#6fa8dc',
  wateringCan: '#c0b18d',
  wateringCanMetal: '#b9b7a2',
};

export const CROP_COLORS = {
  turnip: { bulb: '#ffffff', leaf: '#66bb6a', highlight: '#fff8e1' },
  carrot: { root: '#e65100', leaf: '#43a047', highlight: '#ffcc80' },
  cabbage: { head: '#689f38', leaf: '#4caf50', highlight: '#c8e6c9' },
  pumpkin: { body: '#fb8c00', leaf: '#689f38', highlight: '#ffe082' },
};

// ---------------------------------------------------------------------------
// Crops: species, season(s) they grow in, days per growth stage, sell value,
// seed cost, and the visual "part" drawn at each stage.
// ---------------------------------------------------------------------------

export const CROPS = {
  turnip: {
    name: 'Turnip',
    seasons: ['Spring'],
    stages: 4,
    daysPerStage: 2,
    sell: 12,
    seedCost: 2,
    color: CROP_COLORS.turnip,
    parts: {
      0: { label: 'seed', size: 6 },
      1: { label: 'sprout', size: 16 },
      2: { label: 'growing', size: 26 },
      3: { label: 'mature', size: 36 },
    },
  },
  carrot: {
    name: 'Carrot',
    seasons: ['Spring', 'Summer'],
    stages: 4,
    daysPerStage: 3,
    sell: 16,
    seedCost: 3,
    color: CROP_COLORS.carrot,
    parts: {
      0: { label: 'seed', size: 6 },
      1: { label: 'sprout', size: 18 },
      2: { label: 'growing', size: 30 },
      3: { label: 'mature', size: 40 },
    },
  },
  cabbage: {
    name: 'Cabbage',
    seasons: ['Summer', 'Autumn'],
    stages: 4,
    daysPerStage: 4,
    sell: 24,
    seedCost: 5,
    color: CROP_COLORS.cabbage,
    parts: {
      0: { label: 'seed', size: 6 },
      1: { label: 'sprout', size: 18 },
      2: { label: 'growing', size: 38 },
      3: { label: 'mature', size: 50 },
    },
  },
  pumpkin: {
    name: 'Pumpkin',
    seasons: ['Autumn'],
    stages: 4,
    daysPerStage: 5,
    sell: 40,
    seedCost: 8,
    color: CROP_COLORS.pumpkin,
    parts: {
      0: { label: 'seed', size: 6 },
      1: { label: 'sprout', size: 22 },
      2: { label: 'growing', size: 44 },
      3: { label: 'mature', size: 56 },
    },
  },
};

export const CROP_NAMES = Object.keys(CROPS); // ['turnip','carrot','cabbage','pumpkin']

// ---------------------------------------------------------------------------
// Starting state.
// ---------------------------------------------------------------------------

export const START = {
  coins: 30,
  day: 1,           // 1-based day within the season
  seasonIndex: 0,   // 0 = Spring
  seeds: { turnip: 5, carrot: 3, cabbage: 0, pumpkin: 0 },
  harvest: { turnip: 0, carrot: 0, cabbage: 0, pumpkin: 0 },
  selectedCrop: 'turnip',
  waterCanCapacity: 6,
  waterCanWater: 6,
  expandedBeds: 0,  // extra rows unlocked (each unlocks one more row)
};

export const UPGRADE_WATER_CAN_COST = 25;
export const EXPAND_BEDS_COST = 40;

// Daily objectives.
export const OBJECTIVES = [
  { id: 'o1', kind: 'harvest', crop: 'turnip', need: 3, reward: { coins: 10, seeds: { turnip: 2 } } },
  { id: 'o2', kind: 'harvest', crop: 'carrot', need: 2, reward: { coins: 12, seeds: { carrot: 1 } } },
  { id: 'o3', kind: 'harvest', crop: 'cabbage', need: 1, reward: { coins: 15, seeds: { cabbage: 2 } } },
  { id: 'o4', kind: 'harvest', crop: 'pumpkin', need: 1, reward: { coins: 20, seeds: { pumpkin: 1 } } },
];

// ---------------------------------------------------------------------------
// Audio (procedural, Web Audio API). Tone definitions keyed by event.
// ---------------------------------------------------------------------------

export const AUDIO = {
  enabled: true,
  plant: { type: 'triangle', freq: 520, dur: 0.12 },
  water: { type: 'sine', freq: 330, dur: 0.09 },
  harvest: { type: 'square', freq: [660, 880], dur: 0.15 },
  till: { type: 'sawtooth', freq: 220, dur: 0.1 },
  day: { type: 'triangle', freq: [520, 660, 780], dur: 0.2 },
  season: { type: 'triangle', freq: [440, 550, 660, 880], dur: 0.4 },
  ui: { type: 'sine', freq: 700, dur: 0.06 },
  error: { type: 'sawtooth', freq: 110, dur: 0.15 },
};
