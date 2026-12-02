// VERDANT — Seasons of the Hollow
// Garden simulation: beds, tiles, soil moisture, crops, seasons, calendar,
// weather, seed and harvest stores, coins, the Ledger's orders and upgrades.
// Pure logic, no rendering.

import {
  DAY_SECONDS, DAYS_PER_SEASON, SEASONS, SEASON_WEATHER, MOISTURE, MOISTURE_TO_GROW,
  TILE, GAP, BEDS, CROPS, CROP_NAMES, START, UPGRADES, MAX_BED_ROWS, LEDGER,
} from './config.js';

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Turn the soil' },
  { id: 'seed', name: 'Seed', key: '2', hint: 'Sow the chosen seed' },
  { id: 'can', name: 'Can', key: '3', hint: 'Water the soil' },
  { id: 'basket', name: 'Basket', key: '4', hint: 'Gather ripe crops' },
];

export function createWorld() {
  const state = {
    coins: START.coins,
    totalDays: 1,
    day: 1,
    seasonIndex: 0,
    season: SEASONS[0],
    weather: 'Clear',
    seeds: { ...START.seeds },
    harvest: { ...START.harvest },
    selectedCrop: START.selectedCrop,
    selectedTool: START.selectedTool,
    waterCanCapacity: START.waterCanCapacity,
    waterCanWater: START.waterCanWater,
    expandedBeds: START.expandedBeds,
    growthBoost: START.growthBoost,
    coldFrame: START.coldFrame,
    owned: { can: false, soil: false, beds: false, frame: false },
    message: 'Welcome to your garden, Hollow-keeper.',
    messageTimer: 160,
    sinceLastDay: 0,
    ledger: LEDGER.map((l) => ({ ...l, done: false, progress: 0, claimed: false })),
    ledgerIndex: 0,
    player: { x: 800, y: 706, dir: 'up', walking: 0, watering: false, tool: 'hoe' },
    flash: null,
    lastAction: null,
    stats: { planted: 0, harvested: 0, earned: 0, watered: 0, daysPlayed: 0 },
  };

  // Each tile of a bed: { tilled, crop, stage, daysInStage, moisture, plantedDay }
  const beds = [];
  for (let r = 0; r < BEDS.rows; r++) beds.push(makeRow(r));

  function makeRow(r) {
    const row = [];
    for (let c = 0; c < BEDS.cols; c++) {
      row.push({
        x: BEDS.startX + c * (TILE + GAP),
        y: BEDS.startY + r * (TILE + GAP),
        col: c, row: r,
        tilled: false, crop: null, stage: 0, daysInStage: 0,
        moisture: 0, plantedDay: 0, ripe: false,
      });
    }
    return row;
  }

  const dayInSeason = (totalDays) => ((totalDays - 1) % DAYS_PER_SEASON) + 1;
  const seasonIndexOf = (totalDays) => Math.floor((totalDays - 1) / DAYS_PER_SEASON) % SEASONS.length;

  function inSeason(cropKey, seasonIndex) {
    const crop = CROPS[cropKey];
    return !!crop && crop.seasons.includes(SEASONS[seasonIndex]);
  }

  /**
   * How fast a crop grows on a given day. In its own season it grows at full
   * speed; out of season it crawls; the Glass Frame removes the penalty.
   */
  function growthRate(cropKey, seasonIndex) {
    if (state.coldFrame) return 1;
    if (inSeason(cropKey, seasonIndex)) return 1;
    if (SEASONS[seasonIndex] === 'Winter') return 0.25;
    return 0.5;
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

  function setMessage(text, timer = 130) {
    state.message = text;
    state.messageTimer = timer;
  }

  function flash(text, color = '#ffe9a0') {
    state.flash = { text, color, life: 70 };
  }

  // --- days, seasons, weather ---------------------------------------------

  function rollWeather(seasonIndex) {
    const pool = SEASON_WEATHER[SEASONS[seasonIndex]];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function advanceDay() {
    state.totalDays += 1;
    state.day = dayInSeason(state.totalDays);
    const newSeasonIndex = seasonIndexOf(state.totalDays);
    const changed = newSeasonIndex !== state.seasonIndex;
    state.seasonIndex = newSeasonIndex;
    state.season = SEASONS[newSeasonIndex];
    state.sinceLastDay = 0;
    state.stats.daysPlayed += 1;

    const previousWeather = state.weather;
    state.weather = rollWeather(newSeasonIndex);
    const rain = state.weather === 'Rain';

    let grewAny = false;
    for (const row of beds) {
      for (const t of row) {
        if (!t.tilled) continue;
        if (rain) t.moisture = Math.min(100, t.moisture + 34);
        else t.moisture = Math.max(0, t.moisture - MOISTURE.dryLossPerDay);
        if (t.crop && t.stage < t.crop.stages - 1) {
          const crop = CROPS[t.crop.key];
          const need = Math.max(8, MOISTURE_TO_GROW - state.growthBoost * 6);
          if (t.moisture >= need) {
            const per = Math.max(1, crop.daysPerStage - state.growthBoost);
            t.daysInStage += growthRate(t.crop.key, newSeasonIndex);
            if (t.daysInStage >= per) {
              t.stage += 1;
              t.daysInStage = Math.max(0, t.daysInStage - per);
              grewAny = true;
              if (t.stage === t.crop.stages - 1) t.ripe = true;
            }
          }
        }
      }
    }

    updateLedgerProgress();

    if (changed) {
      setMessage(`${state.season} arrives in the Hollow.`, 190);
      state.onSeasonChange?.(state.season);
    } else if (grewAny) {
      setMessage('Your crops grew overnight.', 150);
    } else if (rain) {
      setMessage('Rain waters the garden for you.', 150);
    } else if (previousWeather !== state.weather) {
      setMessage(`The day breaks ${state.weather.toLowerCase()}.`, 140);
    } else {
      setMessage('A new day dawns in the Hollow.', 130);
    }
  }

  // --- actions -------------------------------------------------------------

  function till(t) {
    if (!t) return false;
    if (t.tilled) { setMessage('That bed is already turned.', 90); return false; }
    t.tilled = true;
    t.moisture = 0;
    t.crop = null; t.stage = 0; t.daysInStage = 0; t.ripe = false;
    state.lastAction = 'till';
    setMessage('Soil turned and ready for seed.', 100);
    return true;
  }

  function plant(t) {
    if (!t) return false;
    if (!t.tilled) { setMessage('Turn the soil with the hoe first.', 110); return false; }
    if (t.crop) { setMessage('Something already grows there.', 100); return false; }
    const key = state.selectedCrop;
    if ((state.seeds[key] ?? 0) <= 0) { setMessage(`No ${CROPS[key].name} seed left.`, 110); return false; }
    state.seeds[key] -= 1;
    t.crop = { ...CROPS[key], key };
    t.stage = 0; t.daysInStage = 0; t.ripe = false;
    t.moisture = Math.max(0, t.moisture - 4);
    t.plantedDay = state.day;
    state.stats.planted += 1;
    state.lastAction = 'plant';
    setMessage(inSeason(key, state.seasonIndex)
      ? `Sowed ${CROPS[key].name}.`
      : `Sowed ${CROPS[key].name} — it grows slowly out of season.`, 120);
    return true;
  }

  function water(t) {
    if (!t) return false;
    if (!t.tilled) { setMessage('Nothing to water in bare soil.', 100); return false; }
    if (!t.crop) { setMessage('Sow a seed before watering it.', 100); return false; }
    if (state.waterCanWater <= 0) { setMessage('The can is empty — refill at the well.', 130); return false; }
    if (t.moisture >= 99) { setMessage('That soil is already soaked.', 100); return false; }
    state.waterCanWater -= 1;
    t.moisture = Math.min(100, t.moisture + MOISTURE.perPour);
    state.stats.watered += 1;
    state.lastAction = 'water';
    state.player.watering = true;
    setMessage(`Watered the ${CROPS[t.crop.key].name}.`, 100);
    return true;
  }

  function harvest(t) {
    if (!t) return false;
    if (!t.crop || t.stage < t.crop.stages - 1) {
      setMessage('Nothing ripe here yet.', 100);
      return false;
    }
    const key = t.crop.key;
    state.harvest[key] = (state.harvest[key] ?? 0) + 1;
    t.crop = null; t.stage = 0; t.daysInStage = 0; t.ripe = false;
    t.moisture = Math.max(0, t.moisture - 10);
    state.stats.harvested += 1;
    state.lastAction = 'harvest';
    flash(`+1 ${CROPS[key].name}`);
    setMessage(`Harvested ${CROPS[key].name} — sell it at the market.`, 130);
    updateLedgerProgress();
    return true;
  }

  /** One click does the sensible thing for the tile under the cursor. */
  function interact(t) {
    if (!t) return false;
    if (!t.tilled) return till(t);
    if (!t.crop) return plant(t);
    if (t.stage === t.crop.stages - 1) return harvest(t);
    return water(t);
  }

  function useTool(tool, t) {
    switch (tool) {
      case 'hoe': return till(t);
      case 'seed': return plant(t);
      case 'can': return water(t);
      case 'basket': return harvest(t);
      default: return interact(t);
    }
  }

  function refillCan() {
    state.waterCanWater = state.waterCanCapacity;
    setMessage('The can is filled at the well.', 110);
  }

  // --- economy -------------------------------------------------------------

  function sellAll() {
    let total = 0;
    let count = 0;
    for (const key of CROP_NAMES) {
      const n = state.harvest[key] ?? 0;
      if (n > 0) {
        total += n * CROPS[key].sell;
        count += n;
        state.harvest[key] = 0;
      }
    }
    if (count === 0) { setMessage('Your basket is empty.', 100); return 0; }
    state.coins += total;
    state.stats.earned += total;
    flash(`+${total} coins`, '#ffe08a');
    setMessage(`Sold ${count} crop${count > 1 ? 's' : ''} for ${total} coins.`, 150);
    return total;
  }

  /**
   * What a packet of this seed costs today. The market sells every seed all
   * year, but a seed of an out-of-season crop costs more: it will grow slowly.
   */
  function seedPrice(cropKey, seasonIndex = state.seasonIndex) {
    const crop = CROPS[cropKey];
    if (!crop) return Infinity;
    return inSeason(cropKey, seasonIndex) ? crop.seedCost : Math.ceil(crop.seedCost * 1.5);
  }

  function buySeed(key) {
    const crop = CROPS[key];
    if (!crop) return false;
    const price = seedPrice(key);
    if (state.coins < price) {
      setMessage(`Not enough coins for ${crop.name} seed.`, 110);
      return false;
    }
    state.coins -= price;
    state.seeds[key] = (state.seeds[key] ?? 0) + 1;
    setMessage(inSeason(key, state.seasonIndex)
      ? `Bought ${crop.name} seed for ${price} coins.`
      : `Bought ${crop.name} seed for ${price} coins — it grows slowly out of season.`, 130);
    return true;
  }

  function buyUpgrade(id) {
    const up = UPGRADES[id];
    if (!up) return false;
    if (state.owned[id]) { setMessage('Already owned.', 90); return false; }
    if (state.coins < up.cost) { setMessage(`${up.name} costs ${up.cost} coins.`, 110); return false; }
    state.coins -= up.cost;
    state.owned[id] = true;
    if (id === 'can') { state.waterCanCapacity += up.gain; state.waterCanWater = state.waterCanCapacity; }
    if (id === 'soil') state.growthBoost += up.gain;
    if (id === 'frame') state.coldFrame = true;
    if (id === 'beds') {
      if (beds.length >= MAX_BED_ROWS) { setMessage('The garden is full.', 110); return false; }
      state.expandedBeds += 1;
      beds.push(makeRow(beds.length));
    }
    flash(`${up.name} acquired`, '#b9e6a0');
    setMessage(`${up.name} — ${up.desc}`, 160);
    return true;
  }

  // --- the Ledger ----------------------------------------------------------

  function currentOrder() {
    return state.ledger[state.ledgerIndex] ?? null;
  }

  function updateLedgerProgress() {
    for (const order of state.ledger) {
      if (order.done) continue;
      const have = state.harvest[order.crop] ?? 0;
      order.progress = Math.min(have, order.need);
      if (order.progress >= order.need) order.done = true;
    }
    let next = state.ledgerIndex;
    while (next < state.ledger.length && state.ledger[next].done && state.ledger[next].claimed) next += 1;
    if (next < state.ledger.length) state.ledgerIndex = next;
  }

  function claimOrder() {
    const order = currentOrder();
    if (!order) return false;
    if (!order.done) { setMessage('The Ledger order is not filled yet.', 110); return false; }
    state.harvest[order.crop] = Math.max(0, (state.harvest[order.crop] ?? 0) - order.need);
    state.coins += order.reward.coins;
    for (const [key, n] of Object.entries(order.reward.seeds ?? {})) {
      state.seeds[key] = (state.seeds[key] ?? 0) + n;
    }
    order.claimed = true;
    const nextIdx = state.ledger.findIndex((o) => !o.done);
    state.ledgerIndex = nextIdx >= 0 ? nextIdx : state.ledgerIndex + 1;
    flash(`Order filled +${order.reward.coins}`, '#b9e6a0');
    setMessage(`The Ledger pays ${order.reward.coins} coins.`, 160);
    updateLedgerProgress();
    return true;
  }

  // --- time and persistence ------------------------------------------------

  function update(dt) {
    state.sinceLastDay += dt;
    while (state.sinceLastDay >= DAY_SECONDS) {
      state.sinceLastDay -= DAY_SECONDS;
      advanceDay();
    }
    if (state.messageTimer > 0) state.messageTimer -= 1;
    if (state.flash) { state.flash.life -= 1; if (state.flash.life <= 0) state.flash = null; }
    if (state.player.watering) state.player.watering = Math.max(0, state.player.watering - 1) > 0;
  }

  function save() {
    const payload = {
      version: 3,
      state: { ...state, onSeasonChange: undefined, flash: undefined },
      beds: beds.map((row) => row.map((t) => ({
        tilled: t.tilled, crop: t.crop ? t.crop.key : null, stage: t.stage,
        daysInStage: t.daysInStage, moisture: t.moisture, plantedDay: t.plantedDay,
      }))),
    };
    try {
      localStorage.setItem('verdant.save', JSON.stringify(payload));
      setMessage('Garden saved.', 100);
      return true;
    } catch {
      setMessage('Save failed (storage full).', 100);
      return false;
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem('verdant.save');
      if (!raw) { setMessage('No saved garden found.', 100); return false; }
      const payload = JSON.parse(raw);
      if (!payload || payload.version !== 3) { setMessage('That save is from another version.', 100); return false; }
      const keepMsg = state.message;
      Object.assign(state, payload.state, { message: keepMsg });
      state.season = SEASONS[state.seasonIndex % SEASONS.length];
      state.day = dayInSeason(state.totalDays);
      state.flash = null;
      state.player = { ...state.player, watering: false };
      for (let r = 0; r < beds.length; r++) {
        for (let c = 0; c < BEDS.cols; c++) {
          const t = beds[r][c];
          const s = payload.beds[r][c];
          if (!s) continue;
          t.tilled = !!s.tilled;
          t.crop = s.crop ? { ...CROPS[s.crop], key: s.crop } : null;
          t.stage = s.stage; t.daysInStage = s.daysInStage;
          t.moisture = s.moisture; t.plantedDay = s.plantedDay;
          t.ripe = !!(t.crop && t.stage === t.crop.stages - 1);
        }
      }
      while (beds.length > BEDS.rows + state.expandedBeds) beds.pop();
      setMessage('Garden loaded.', 100);
      updateLedgerProgress();
      return true;
    } catch {
      setMessage('Save could not be read.', 100);
      return false;
    }
  }

  function reset() {
    Object.assign(state, {
      coins: START.coins, totalDays: 1, day: 1, seasonIndex: 0, season: SEASONS[0],
      weather: 'Clear', seeds: { ...START.seeds }, harvest: { ...START.harvest },
      selectedCrop: START.selectedCrop, selectedTool: START.selectedTool,
      waterCanCapacity: START.waterCanCapacity, waterCanWater: START.waterCanCapacity,
      expandedBeds: 0, growthBoost: 0, coldFrame: false,
      owned: { can: false, soil: false, beds: false, frame: false },
      sinceLastDay: 0, flash: null,
      ledger: LEDGER.map((l) => ({ ...l, done: false, progress: 0, claimed: false })),
      ledgerIndex: 0,
      player: { x: 800, y: 706, dir: 'up', walking: 0, watering: false, tool: 'hoe' },
      stats: { planted: 0, harvested: 0, earned: 0, watered: 0, daysPlayed: 0 },
    });
    for (const row of beds) {
      for (const t of row) {
        t.tilled = false; t.crop = null; t.stage = 0; t.daysInStage = 0;
        t.moisture = 0; t.plantedDay = 0; t.ripe = false;
      }
    }
    while (beds.length > BEDS.rows) beds.pop();
    setMessage('The garden is fresh again.', 120);
    updateLedgerProgress();
  }

  updateLedgerProgress();
  return {
    state, beds,
    tileAt, tileAtGrid,
    till, plant, water, harvest, interact, useTool,
    refillCan, sellAll, buySeed, buyUpgrade, claimOrder,
    currentOrder, updateLedgerProgress, inSeason, growthRate, seedPrice,
    advanceDay, save, load, reset, update,
    get plantableRows() { return beds.length; },
  };
}
