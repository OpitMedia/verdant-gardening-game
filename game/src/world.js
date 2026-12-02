// VERDANT — Seasons of the Hollow
// Garden simulation: beds, tiles, soil moisture, crops, seasons, calendar,
// inventories, coins, objectives and upgrades. Pure logic, no rendering.

import {
  STEP, DAY_SECONDS, DAYS_PER_SEASON, SEASONS, MOISTURE, MOISTURE_TO_GROW,
  TILE, BEDS, CROPS, CROP_NAMES, START, UPGRADE_WATER_CAN_COST, EXPAND_BEDS_COST,
  OBJECTIVES,
} from './config.js';

const MAX_ROWS = BEDS.rows + 3; // absolute cap on plantable rows

export function createWorld() {
  // Deep-clone the starting state.
  const state = {
    coins: START.coins,
    day: START.day,
    seasonIndex: START.seasonIndex,
    season: SEASONS[START.seasonIndex],
    seeds: { ...START.seeds },
    harvest: { ...START.harvest },
    selectedCrop: START.selectedCrop,
    waterCanCapacity: START.waterCanCapacity,
    waterCanWater: START.waterCanWater,
    expandedBeds: START.expandedBeds,
    totalDays: 1,       // lifetime day counter (season-relative day shown in calendar)
    sinceLastDay: 0,    // seconds since the last day advance
    message: 'Welcome to your garden, Hollow-keeper.',
    messageTimer: 0,
    objectives: OBJECTIVES.map((o) => ({ ...o, done: false, progress: 0 })),
    activeObjectiveIndex: 0,
  };

  // Each tile of a bed: { tilled, crop, stage, daysInStage, moisture, plantedDay }
  const beds = [];
  const plantableRows = BEDS.rows + state.expandedBeds;
  for (let r = 0; r < plantableRows; r++) {
    const row = [];
    for (let c = 0; c < BEDS.cols; c++) {
      row.push({
        x: BEDS.startX + c * (TILE + BEDS.gap),
        y: BEDS.startY + r * (TILE + BEDS.gap),
        col: c,
        row: r,
        tilled: false,
        crop: null,
        stage: 0,
        daysInStage: 0,
        moisture: 0,
        plantedDay: 0,
      });
    }
    beds.push(row);
  }

  function seasonFor(index) {
    return SEASONS[index % SEASONS.length];
  }

  function seasonName(index) {
    return SEASONS[index % SEASONS.length];
  }

  function dayInSeason(totalDays) {
    // Day 1 of season 1. Wrap within the season.
    return ((totalDays - 1) % DAYS_PER_SEASON) + 1;
  }

  function seasonIndexOf(totalDays) {
    return Math.floor((totalDays - 1) / DAYS_PER_SEASON) % SEASONS.length;
  }

  function canGrowHere(cropKey, seasonIndex) {
    const crop = CROPS[cropKey];
    return crop.seasons.includes(SEASONS[seasonIndex]);
  }

  function tileAt(x, y) {
    for (const row of beds) {
      for (const t of row) {
        if (x >= t.x && x < t.x + TILE && y >= t.y && y < t.y + TILE) return t;
      }
    }
    return null;
  }

  function tileAtGrid(col, row) {
    if (row < 0 || row >= beds.length || col < 0 || col >= BEDS.cols) return null;
    return beds[row][col];
  }

  function setMessage(text, timer = 120) {
    state.message = text;
    state.messageTimer = timer;
  }

  function advanceDay() {
    state.totalDays += 1;
    state.day = dayInSeason(state.totalDays);
    state.seasonIndex = seasonIndexOf(state.totalDays);
    state.season = seasonName(state.seasonIndex);
    state.sinceLastDay = 0;
    state.seasonJustChanged = state.day === 1;

    // Dry out soil, mature check, growth.
    let grewAny = false;
    let harvestedReady = 0;
    for (const row of beds) {
      for (const t of row) {
        if (!t.tilled) continue;
        t.moisture = Math.max(0, t.moisture - MOISTURE.dryLossPerDay);
        if (t.crop && t.stage < t.crop.stages - 1) {
          const crop = CROPS[t.crop.key];
          if (canGrowHere(t.crop.key, state.seasonIndex) && t.moisture >= MOISTURE_TO_GROW) {
            t.daysInStage += 1;
            if (t.daysInStage >= crop.daysPerStage) {
              t.stage += 1;
              t.daysInStage = 0;
              grewAny = true;
            }
          }
        }
      }
    }

    // Objectives progress (count mature-ready harvestable crops).
    updateObjectiveProgress();

    if (state.day === 1) {
      setMessage(`A new season begins: ${state.season}!`, 150);
      playSeasonalCue();
    } else if (grewAny) {
      setMessage('Your crops grew overnight.', 100);
    } else {
      setMessage('A new day dawns in the garden.', 80);
    }
  }

  function playSeasonalCue() {
    // Hook for audio; world stays silent, audio module listens via onSeasonChange.
    if (state.onSeasonChange) state.onSeasonChange(state.season);
  }

  function till(t) {
    if (t.tilled) { setMessage('Already tilled.', 60); return false; }
    t.tilled = true;
    t.moisture = 0;
    setMessage('Soil turned and ready.', 60);
    return true;
  }

  function plant(t) {
    if (!t.tilled) { setMessage('Till the soil first.', 60); return false; }
    if (t.crop) { setMessage('Something is already growing.', 60); return false; }
    const key = state.selectedCrop;
    if ((state.seeds[key] ?? 0) <= 0) { setMessage(`No ${CROPS[key].name} seeds.`, 60); return false; }
    if (!canGrowHere(key, state.seasonIndex)) {
      setMessage(`${CROPS[key].name} does not grow in ${state.season}.`, 80);
      return false;
    }
    state.seeds[key] -= 1;
    const crop = { ...CROPS[key], key };
    t.crop = crop;
    t.stage = 0;
    t.daysInStage = 0;
    t.moisture = Math.max(0, t.moisture - 5);
    t.plantedDay = state.day;
    setMessage(`Planted ${CROPS[key].name}.`, 60);
    updateObjectiveProgress();
    return true;
  }

  function water(t) {
    if (!t.tilled || !t.crop) { setMessage('Nothing to water here.', 60); return false; }
    if (state.waterCanWater <= 0) { setMessage('Watering can is empty.', 60); return false; }
    if (t.moisture >= 100) { setMessage('Soil is already soaked.', 60); return false; }
    state.waterCanWater -= 1;
    t.moisture = Math.min(100, t.moisture + 40);
    setMessage('Watered the soil.', 60);
    return true;
  }

  function harvest(t) {
    if (!t.crop || t.stage < t.crop.stages - 1) {
      setMessage('Nothing ripe to harvest.', 60);
      return false;
    }
    const key = t.crop.key;
    const value = CROPS[key].sell;
    state.harvest[key] = (state.harvest[key] ?? 0) + 1;
    state.coins += value;
    t.crop = null;
    t.stage = 0;
    t.daysInStage = 0;
    t.moisture = 0;
    setMessage(`Harvested ${CROPS[key].name}! +${value} coins.`, 80);
    updateObjectiveProgress();
    return true;
  }

  function interact(t) {
    if (!t) return false;
    if (!t.tilled) return till(t);
    if (!t.crop) return plant(t);
    if (t.stage === t.crop.stages - 1) return harvest(t);
    // Growing but not ripe: water it.
    return water(t);
  }

  function waterCanRefill() {
    state.waterCanWater = state.waterCanCapacity;
    setMessage('Watering can refilled at the well.', 80);
  }

  function upgradeWaterCan() {
    if (state.coins < UPGRADE_WATER_CAN_COST) {
      setMessage('Not enough coins for a better can.', 80);
      return false;
    }
    state.coins -= UPGRADE_WATER_CAN_COST;
    state.waterCanCapacity += 3;
    state.waterCanWater = state.waterCanCapacity;
    setMessage('Watering can upgraded!', 100);
    return true;
  }

  function expandBeds() {
    if (state.expandedBeds >= 3) { setMessage('The garden is already full.', 80); return false; }
    if (state.coins < EXPAND_BEDS_COST) { setMessage('Not enough coins to expand.', 80); return false; }
    state.coins -= EXPAND_BEDS_COST;
    state.expandedBeds += 1;
    const newRow = [];
    const r = beds.length;
    for (let c = 0; c < BEDS.cols; c++) {
      newRow.push({
        x: BEDS.startX + c * (TILE + BEDS.gap),
        y: BEDS.startY + r * (TILE + BEDS.gap),
        col: c,
        row: r,
        tilled: false,
        crop: null,
        stage: 0,
        daysInStage: 0,
        moisture: 0,
        plantedDay: 0,
      });
    }
    beds.push(newRow);
    setMessage('Garden expanded with a new bed row.', 100);
    return true;
  }

  function save() {
    const payload = {
      version: 1,
      state,
      beds: beds.map((row) => row.map((t) => ({
        tilled: t.tilled,
        crop: t.crop ? t.crop.key : null,
        stage: t.stage,
        daysInStage: t.daysInStage,
        moisture: t.moisture,
        plantedDay: t.plantedDay,
      }))),
    };
    try {
      localStorage.setItem('verdant.save', JSON.stringify(payload));
      setMessage('Garden saved.', 80);
    } catch (e) {
      setMessage('Save failed (storage full).', 80);
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem('verdant.save');
      if (!raw) { setMessage('No saved garden found.', 80); return false; }
      const payload = JSON.parse(raw);
      if (!payload || payload.version !== 1) { setMessage('Old save cannot load.', 80); return false; }
      Object.assign(state, payload.state);
      state.season = SEASONS[state.seasonIndex % SEASONS.length];
      state.day = dayInSeason(state.totalDays);
      for (let r = 0; r < beds.length; r++) {
        for (let c = 0; c < BEDS.cols; c++) {
          const t = beds[r][c];
          const s = payload.beds[r][c];
          t.tilled = !!s.tilled;
          t.crop = s.crop ? { ...CROPS[s.crop], key: s.crop } : null;
          t.stage = s.stage;
          t.daysInStage = s.daysInStage;
          t.moisture = s.moisture;
          t.plantedDay = s.plantedDay;
        }
      }
      setMessage('Garden loaded.', 80);
      updateObjectiveProgress();
      return true;
    } catch (e) {
      setMessage('Save could not be read.', 80);
      return false;
    }
  }

  function reset() {
    Object.assign(state, {
      coins: START.coins, day: START.day, seasonIndex: START.seasonIndex,
      season: START.season, seeds: { ...START.seeds }, harvest: { ...START.harvest },
      selectedCrop: START.selectedCrop, waterCanCapacity: START.waterCanCapacity,
      waterCanWater: START.waterCanWater, expandedBeds: START.expandedBeds,
      totalDays: 1, sinceLastDay: 0,
    });
    state.objectives = OBJECTIVES.map((o) => ({ ...o, done: false, progress: 0 }));
    for (const row of beds) {
      for (const t of row) {
        t.tilled = false; t.crop = null; t.stage = 0; t.daysInStage = 0;
        t.moisture = 0; t.plantedDay = 0;
      }
    }
    // Trim beds back to starting rows.
    while (beds.length > BEDS.rows) beds.pop();
    setMessage('Garden reset.', 80);
    updateObjectiveProgress();
  }

  function updateObjectiveProgress() {
    for (const obj of state.objectives) {
      if (obj.done) continue;
      let have = 0;
      if (obj.kind === 'harvest') have = state.harvest[obj.crop] ?? 0;
      obj.progress = Math.min(have, obj.need);
      if (obj.progress >= obj.need) obj.done = true;
    }
    // Advance to the next undone objective.
    let next = state.activeObjectiveIndex;
    while (next < state.objectives.length && state.objectives[next].done) next += 1;
    if (next < state.objectives.length) state.activeObjectiveIndex = next;
  }

  function update(dt) {
    state.sinceLastDay += dt;
    while (state.sinceLastDay >= DAY_SECONDS) {
      state.sinceLastDay -= DAY_SECONDS;
      advanceDay();
    }
    if (state.messageTimer > 0) state.messageTimer -= 1;
  }

  return {
    state,
    beds,
    tileAt, tileAtGrid,
    till, plant, water, harvest, interact,
    waterCanRefill, upgradeWaterCan, expandBeds,
    save, load, reset,
    update,
    get plantableRows() { return beds.length; },
    get totalDays() { return state.totalDays; },
    get day() { return state.day; },
    get season() { return state.season; },
    get seasonIndex() { return state.seasonIndex; },
  };
}
