// VERDANT — Seasons of the Hollow
// Every tuning number, colour, crop and prop definition in one place.
// The playfield is a fixed 1600x900 logical area; the renderer scales it to the window.

export const FIELD = { width: 1600, height: 900 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds of play in one calendar day (daylight arc). */
export const DAY_SECONDS = 110;

/** Days per season. */
export const DAYS_PER_SEASON = 10;

/** The four seasons, in order. */
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** Moisture a freshly watered tile holds, and how much it loses each day. */
export const MOISTURE = { watered: 100, dryLossPerDay: 14, perPour: 50 };

/** A crop needs this much moisture to grow a stage on a day advance. */
export const MOISTURE_TO_GROW = 28;

/** Tile size in logical pixels, and the gap of path between tiles. */
export const TILE = 100;
export const GAP = 16;

/** Bed layout: columns x rows of plantable tiles, centred in the garden clearing. */
export const BEDS = { cols: 6, rows: 4, startX: 460, startY: 200 };

/** The horizon: sky above, meadow below. */
export const HORIZON = 168;

// ---------------------------------------------------------------------------
// Season palettes. Every large surface reads from these, so a season change
// repaints the whole world at once.
// ---------------------------------------------------------------------------

export const SEASON_LOOK = {
  Spring: {
    skyTop: '#7fb8e8', skyLow: '#d8eef7', haze: '#e9f4ef',
    hillFar: '#8fb98a', hillNear: '#6ea361',
    grassTop: '#7fb84c', grassLow: '#5d9b39', grassLight: '#9ccb63',
    canopy: '#6aa84f', canopyLight: '#8fc766', canopyDark: '#4d7d38',
    path: '#d8c9a8', soil: '#7a5741', soilWet: '#4e3526', soilDry: '#a8835c',
    water: '#79b9d8', sun: '#ffe9a8', sunGlow: 'rgba(255,231,150,0.35)',
    blossom: '#f3b8cf', leaf: '#4f9137', firefly: false, snow: 0,
    tint: 'rgba(190,225,255,0.06)', ambient: 'rgba(255,240,200,0.07)',
  },
  Summer: {
    skyTop: '#4fa3e0', skyLow: '#bfe3f6', haze: '#eaf5ef',
    hillFar: '#7fae6f', hillNear: '#5d9450',
    grassTop: '#79b83c', grassLow: '#4f8c2d', grassLight: '#a3d25c',
    canopy: '#568f3d', canopyLight: '#7db94f', canopyDark: '#3c6b2a',
    path: '#e0d0ad', soil: '#7d5942', soilWet: '#503628', soilDry: '#ab8459',
    water: '#6fc0da', sun: '#fff3c0', sunGlow: 'rgba(255,240,170,0.42)',
    blossom: '#ffd166', leaf: '#3f7d2c', firefly: false, snow: 0,
    tint: 'rgba(255,220,140,0.07)', ambient: 'rgba(255,246,190,0.09)',
  },
  Autumn: {
    skyTop: '#8ba9c6', skyLow: '#f0d6a8', haze: '#f3e6cc',
    hillFar: '#b09263', hillNear: '#8d7048',
    grassTop: '#b49b47', grassLow: '#8f7a35', grassLight: '#c8b163',
    canopy: '#c8762e', canopyLight: '#e09b3d', canopyDark: '#94551f',
    path: '#d9c49c', soil: '#6f4d38', soilWet: '#463023', soilDry: '#9d7952',
    water: '#7a9fb0', sun: '#ffd79a', sunGlow: 'rgba(255,200,120,0.32)',
    blossom: '#e08a3c', leaf: '#b5732c', firefly: false, snow: 0,
    tint: 'rgba(230,170,90,0.10)', ambient: 'rgba(255,215,160,0.08)',
  },
  Winter: {
    skyTop: '#7e93ad', skyLow: '#dbe6ef', haze: '#eef4f8',
    hillFar: '#9fb0bf', hillNear: '#8095a6',
    grassTop: '#c9d6dc', grassLow: '#a8bac4', grassLight: '#e6eef2',
    canopy: '#4d6f5c', canopyLight: '#6b8f77', canopyDark: '#38544a',
    path: '#d5dbdc', soil: '#5f4a3c', soilWet: '#3b2c23', soilDry: '#836a55',
    water: '#8fb6c8', sun: '#e8f0ff', sunGlow: 'rgba(210,228,255,0.30)',
    blossom: '#c9d6e2', leaf: '#4a6b58', firefly: false, snow: 1,
    tint: 'rgba(200,220,245,0.12)', ambient: 'rgba(220,235,255,0.10)',
  },
};

/** Weather kinds a day can hold. */
export const WEATHER = {
  Clear: { label: 'Clear', icon: 'sun' },
  Cloudy: { label: 'Cloudy', icon: 'cloud' },
  Rain: { label: 'Rain', icon: 'rain' },
  Breeze: { label: 'Breeze', icon: 'wind' },
  Frost: { label: 'Frost', icon: 'frost' },
  Snow: { label: 'Snow', icon: 'snow' },
};

/** Which weather each season can draw. */
export const SEASON_WEATHER = {
  Spring: ['Clear', 'Clear', 'Breeze', 'Rain', 'Cloudy'],
  Summer: ['Clear', 'Clear', 'Clear', 'Cloudy', 'Breeze'],
  Autumn: ['Clear', 'Cloudy', 'Breeze', 'Rain', 'Frost'],
  Winter: ['Clear', 'Frost', 'Frost', 'Cloudy', 'Snow'],
};

// ---------------------------------------------------------------------------
// Crops: species, season(s), days per growth stage, sell value, seed cost and
// the colours their artwork is drawn from.
// ---------------------------------------------------------------------------

export const CROPS = {
  turnip: {
    name: 'Turnip', seasons: ['Spring'], stages: 4, daysPerStage: 2,
    sell: 14, seedCost: 3, unlockAt: 0,
    tint: { main: '#f2e9e2', accent: '#b96fa8', leaf: '#4f9137', leafDark: '#3a6b28' },
    note: 'A pale root with a purple crown.',
  },
  radish: {
    name: 'Radish', seasons: ['Spring'], stages: 4, daysPerStage: 2,
    sell: 11, seedCost: 2, unlockAt: 0,
    tint: { main: '#e8526a', accent: '#f6f1e6', leaf: '#5aa845', leafDark: '#3d7a2f' },
    note: 'Quick, peppery and eager to sprout.',
  },
  pea: {
    name: 'Pea', seasons: ['Spring', 'Summer'], stages: 4, daysPerStage: 2,
    sell: 18, seedCost: 4, unlockAt: 0,
    tint: { main: '#7fbd4a', accent: '#a8d86a', leaf: '#5da23c', leafDark: '#3f7a2b' },
    note: 'Climbs a twine trellis for sweet pods.',
  },
  tomato: {
    name: 'Tomato', seasons: ['Summer'], stages: 4, daysPerStage: 2,
    sell: 26, seedCost: 6, unlockAt: 0,
    tint: { main: '#e0483c', accent: '#ff8a6a', leaf: '#4e8a35', leafDark: '#376427' },
    note: 'Needs sun, stakes and a careful hand.',
  },
  sunflower: {
    name: 'Sunflower', seasons: ['Summer'], stages: 4, daysPerStage: 2,
    sell: 34, seedCost: 8, unlockAt: 0,
    tint: { main: '#f5c33a', accent: '#8a5a24', leaf: '#5a9b3c', leafDark: '#3f7129' },
    note: 'Turns its face to follow the sun.',
  },
  pumpkin: {
    name: 'Pumpkin', seasons: ['Autumn'], stages: 4, daysPerStage: 2,
    sell: 52, seedCost: 10, unlockAt: 0,
    tint: { main: '#ef8420', accent: '#c35d10', leaf: '#5b8f37', leafDark: '#3f6828' },
    note: 'Heavy, golden and worth the wait.',
  },
  beetroot: {
    name: 'Beetroot', seasons: ['Autumn'], stages: 4, daysPerStage: 2,
    sell: 28, seedCost: 7, unlockAt: 0,
    tint: { main: '#8e2f4c', accent: '#c04a63', leaf: '#7a3a63', leafDark: '#552544' },
    note: 'Deep crimson roots under bronze leaves.',
  },
  kale: {
    name: 'Kale', seasons: ['Winter'], stages: 4, daysPerStage: 2,
    sell: 30, seedCost: 8, unlockAt: 0,
    tint: { main: '#3f7a63', accent: '#6ba88c', leaf: '#39705a', leafDark: '#274c3e' },
    note: 'Frost sweetens it. Grows all winter.',
  },
};

export const CROP_NAMES = Object.keys(CROPS);

/** Stage labels, shown in the seed packet tooltip. */
export const STAGE_LABEL = ['Seed', 'Sprout', 'Growing', 'Ripe'];

// ---------------------------------------------------------------------------
// Starting state.
// ---------------------------------------------------------------------------

export const START = {
  coins: 120,
  totalDays: 1,
  seasonIndex: 0,
  seeds: { turnip: 8, radish: 8, pea: 7, tomato: 5, sunflower: 4, pumpkin: 4, beetroot: 4, kale: 4 },
  harvest: { turnip: 0, radish: 0, pea: 0, tomato: 0, sunflower: 0, pumpkin: 0, beetroot: 0, kale: 0 },
  selectedCrop: 'turnip',
  selectedTool: 'hoe',
  waterCanCapacity: 12,
  waterCanWater: 12,
  expandedBeds: 0,
  growthBoost: 0,   // from the Rich Soil upgrade
  coldFrame: false,  // from the Greenhouse Frame upgrade
};

/** Upgrade costs. */
export const UPGRADES = {
  can: { cost: 55, gain: 8, name: 'Copper Can', short: 'eight more pours', desc: 'A larger can, eight extra pours.' },
  soil: { cost: 70, gain: 1, name: 'Rich Soil', short: 'ripen sooner', desc: 'Crops ripen one day sooner.' },
  beds: { cost: 95, gain: 1, name: 'New Bed Row', short: 'four more beds', desc: 'Open another row of raised beds.' },
  frame: { cost: 85, gain: 1, name: 'Glass Frame', short: 'year-round speed', desc: 'Crops grow at full speed in every season.' },
};

export const MAX_BED_ROWS = BEDS.rows + 3;

/** Orders from the Hollow Ledger: deliver produce for coin and seeds. */
export const LEDGER = [
  { id: 'l1', crop: 'turnip', need: 3, reward: { coins: 18, seeds: { radish: 2 } } },
  { id: 'l2', crop: 'radish', need: 4, reward: { coins: 16, seeds: { turnip: 2 } } },
  { id: 'l3', crop: 'pea', need: 3, reward: { coins: 24, seeds: { pea: 2 } } },
  { id: 'l4', crop: 'tomato', need: 3, reward: { coins: 34, seeds: { tomato: 1 } } },
  { id: 'l5', crop: 'sunflower', need: 2, reward: { coins: 38, seeds: { sunflower: 1 } } },
  { id: 'l6', crop: 'pumpkin', need: 2, reward: { coins: 55, seeds: { pumpkin: 1 } } },
  { id: 'l7', crop: 'beetroot', need: 3, reward: { coins: 40, seeds: { beetroot: 1 } } },
  { id: 'l8', crop: 'kale', need: 3, reward: { coins: 44, seeds: { kale: 1 } } },
];

// ---------------------------------------------------------------------------
// Audio (procedural, Web Audio API).
// ---------------------------------------------------------------------------

export const AUDIO = {
  plant: { type: 'triangle', freq: 520, dur: 0.12 },
  water: { type: 'sine', freq: 330, dur: 0.09 },
  harvest: { type: 'square', freq: [660, 880], dur: 0.15 },
  till: { type: 'sawtooth', freq: 220, dur: 0.1 },
  coin: { type: 'triangle', freq: [880, 1180], dur: 0.18 },
  day: { type: 'triangle', freq: [520, 660, 780], dur: 0.2 },
  season: { type: 'triangle', freq: [440, 550, 660, 880], dur: 0.4 },
  ui: { type: 'sine', freq: 700, dur: 0.06 },
  error: { type: 'sawtooth', freq: 110, dur: 0.15 },
};
