// state.js — the garden's state: beds, soil, weather, seasons, market
// orders, pests and the day loop. Water and soil carry between days.
import { CROPS, SEASONS, TOTAL_DAYS, WEATHERS, GOAL_COINS } from './config.js';
import { mulberry32, pick, roll, intRange } from './random.js';

export function emptyBed() {
  return { crop: null, stage: 0, growth: 0, moisture: 55, weed: false, aphids: 0, crow: false };
}

export function newGame(seed) {
  const rng = mulberry32(seed || 20261202);
  const beds = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) beds.push(emptyBed());
  const state = {
    seed: seed || 20261202,
    day: 1,
    coins: 24,
    water: 10, waterMax: 10,
    energy: 20, energyMax: 20,
    seeds: { radish: 4, lettuce: 3, carrot: 2, strawberry: 2, tomato: 2, corn: 1, sunflower: 1, pumpkin: 1 },
    harvest: {},
    beds,
    tool: 'can',
    selectedSeed: 'radish',
    weather: WEATHERS[0],
    forecast: [WEATHERS[1], WEATHERS[0]],
    orders: [],
    ordersDone: 0,
    harvestedTotal: 0,
    coinsEarned: 0,
    score: 0,
    bees: [],
    floats: [],
    toasts: [],
    gardener: { x: 1046, y: 560, tx: 1046, ty: 560, facing: -1, watering: 0, busy: 0 },
    droplets: [],
    rainDrops: [],
    paused: false,
    overlay: null, // 'season' | 'festival' | null
    seasonStats: null,
    festival: false,
    message: 'Welcome to Dewfall Terraces! Pick a seed, plant it, water it.',
    rng,
  };
  for (let i = 0; i < 3; i++) state.bees.push(newBee(state, rng));
  state.orders = [newOrder(state, rng), newOrder(state, rng), newOrder(state, rng)];
  return state;
}

export function seasonOf(day) {
  const idx = Math.min(SEASONS.length - 1, Math.floor((day - 1) / 7));
  return { season: SEASONS[idx], index: idx, dayInSeason: ((day - 1) % 7) + 1 };
}
export function seasonName(day) { return seasonOf(day).season.name; }

export function newBee(state, rng) {
  return {
    x: 260 + rng() * 700, y: 100 + rng() * 420,
    tx: 260 + rng() * 700, ty: 100 + rng() * 420,
    t: 0, wing: rng() * 6,
  };
}

export function newOrder(state, rng) {
  const crop = pick(rng, CROPS);
  const qty = 2 + intRange(rng, 0, 3);
  const bonus = crop.season === seasonOf(state.day).index;
  const reward = crop.sell * qty + (bonus ? 12 : 0);
  return { id: Math.floor(rng() * 1e9), crop: crop.id, qty, have: 0, reward, bonus };
}

export function rollWeather(state) {
  const rng = state.rng;
  const table = ['sunny', 'sunny', 'cloudy', 'sunny', 'rain', 'cloudy', 'dry'];
  const id = pick(rng, table);
  state.weather = WEATHERS.find((w) => w.id === id);
  state.forecast = [0, 1].map(() => {
    const fid = pick(rng, table);
    return WEATHERS.find((w) => w.id === fid);
  });
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#fff', life: 2.2 });
}
export function toast(state, text) {
  state.toasts.push({ text, life: 3.2 });
  if (state.toasts.length > 3) state.toasts.shift();
  state.message = text;
}

export function recomputeScore(state) {
  const harvestValue = Object.entries(state.harvest)
    .reduce((sum, [id, n]) => {
      const c = CROPS.find((x) => x.id === id);
      return sum + (c ? c.sell * n : 0);
    }, 0);
  state.score = state.coinsEarned + state.ordersDone * 15 + harvestValue;
}

// Advance one day: growth, moisture, pests, weather, season change.
export function endDay(state) {
  const before = seasonOf(state.day);
  const seasonHarvest = state.harvestedTotal;
  const seasonCoins = state.coinsEarned;
  state.day += 1;
  state.energy = state.energyMax;
  if (state.day > TOTAL_DAYS) { state.festival = true; return 'festival'; }
  const after = seasonOf(state.day);
  const rain = state.weather.id === 'rain';
  const dry = state.weather.id === 'dry';
  for (const bed of state.beds) {
    if (bed.crop) {
      const crop = CROPS.find((c) => c.id === bed.crop);
      let gain = 0;
      if (bed.moisture >= 40) gain += 1;
      if (crop.season === after.index) gain += 1; // season star: extra growth
      if (bed.nearBee) gain += 1;
      if (bed.aphids > 0) gain = 0; // aphids stall growth
      bed.growth += gain;
      if (bed.growth >= crop.days && bed.stage < 3) { bed.stage = 3; }
      else if (bed.growth >= 1 && bed.stage === 0) bed.stage = 1;
      else if (bed.growth >= Math.max(1, Math.floor(crop.days / 2)) && bed.stage === 1) bed.stage = 2;
      if (bed.aphids >= 3) { bed.stage = 4; bed.crop = bed.crop; } // withered by aphids
      if (bed.stage === 4) { /* stays withered until shovelled */ }
    }
    bed.moisture = rain ? 100 : Math.max(0, bed.moisture - (dry ? 45 : 30));
    bed.crow = false;
    if (!bed.crop && roll(state.rng, 0.12)) bed.weed = true;
    bed.nearBee = false;
  }
  // Pests arrive overnight
  const planted = state.beds.map((b, i) => ({ b, i })).filter(({ b }) => b.crop && b.stage < 4);
  if (planted.length && roll(state.rng, 0.55)) {
    const target = pick(state.rng, planted);
    target.b.aphids = Math.min(3, target.b.aphids + 1);
  }
  const ripe = state.beds.map((b, i) => ({ b, i })).filter(({ b }) => b.crop && b.stage === 3);
  if (ripe.length && roll(state.rng, 0.45)) {
    pick(state.rng, ripe).b.crow = true;
  }
  rollWeather(state);
  if (state.weather.id === 'rain') {
    for (const bed of state.beds) bed.moisture = 100;
    toast(state, 'Rain fell overnight — every bed is watered!');
  }
  if (state.orders.length < 3) state.orders.push(newOrder(state, state.rng));
  if (after.index !== before.index) {
    state.seasonStats = {
      season: before.season.name,
      harvested: state.harvestedTotal - seasonHarvest,
      coins: state.coinsEarned - seasonCoins,
    };
    state.overlay = 'season';
    return 'season';
  }
  return 'day';
}

export function maybeFestival(state) {
  return state.day > TOTAL_DAYS;
}
export function goalReached(state) { return state.coinsEarned >= GOAL_COINS; }
