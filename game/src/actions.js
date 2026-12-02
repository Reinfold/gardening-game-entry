// actions.js — what the gardener does: plant, water, harvest, shovel,
// spray, refill, sell and end the day. Every action answers at once.
import { CROPS, cropById, LAYOUT, bedRect, bedCenter, GOAL_COINS } from './config.js';
import { addFloat, toast, endDay, recomputeScore, newOrder, seasonOf } from './state.js';
import { sfx } from './audio.js';

export function spendEnergy(state, n) {
  if (state.energy < n) { toast(state, 'Out of energy for today — End Day to rest.'); sfx.error(); return false; }
  state.energy -= n;
  return true;
}

export function plantSeed(state, row, col) {
  const bed = state.beds[row * 5 + col];
  const crop = cropById(state.selectedSeed);
  if (bed.crop) { toast(state, 'That bed is already planted.'); sfx.error(); return false; }
  if (bed.weed) { toast(state, 'Pull the weeds first (shovel).'); sfx.error(); return false; }
  if ((state.seeds[crop.id] || 0) <= 0) { toast(state, 'No ' + crop.name + ' seeds left — buy more at the stall.'); sfx.error(); return false; }
  if (!spendEnergy(state, 1)) return false;
  state.seeds[crop.id] -= 1;
  bed.crop = crop.id; bed.stage = 0; bed.growth = 0; bed.moisture = Math.max(bed.moisture, 45);
  const p = bedCenter(row, col);
  addFloat(state, p.x, p.y - 30, crop.name + ' planted', '#b5e48c');
  sfx.plant();
  toast(state, crop.name + ' planted — water it to help it grow.');
  return true;
}

export function waterBed(state, row, col) {
  const bed = state.beds[row * 5 + col];
  if (state.water <= 0) { toast(state, 'The can is empty — click the pond to refill.'); sfx.error(); return false; }
  if (bed.moisture >= 95) { toast(state, 'That bed is already soaked.'); sfx.error(); return false; }
  if (!spendEnergy(state, 1)) return false;
  state.water -= 1;
  bed.moisture = 100;
  const p = bedCenter(row, col);
  state.gardener.watering = 0.6;
  for (let i = 0; i < 14; i++) {
    state.droplets.push({ x: p.x - 20 + Math.random() * 40, y: p.y - 44, vx: (Math.random() - 0.5) * 30, vy: 60 + Math.random() * 60, life: 0.7 });
  }
  addFloat(state, p.x, p.y - 30, 'Watered!', '#7ec8f7');
  sfx.water();
  return true;
}

export function harvestBed(state, row, col) {
  const bed = state.beds[row * 5 + col];
  if (!bed.crop || bed.stage !== 3) { toast(state, 'Nothing ripe here yet.'); sfx.error(); return false; }
  if (!spendEnergy(state, 1)) return false;
  const crop = cropById(bed.crop);
  const seasonBonus = crop.season === seasonOf(state.day).index;
  const qty = seasonBonus ? 2 : 1;
  state.harvest[crop.id] = (state.harvest[crop.id] || 0) + qty;
  state.harvestedTotal += qty;
  const p = bedCenter(row, col);
  addFloat(state, p.x, p.y - 30, '+' + qty + ' ' + crop.name + (seasonBonus ? ' ★ season bonus!' : ''), '#ffd166');
  bed.crop = null; bed.stage = 0; bed.growth = 0; bed.aphids = 0; bed.crow = false;
  sfx.harvest();
  fillOrders(state, crop.id);
  recomputeScore(state);
  return true;
}

export function shovelBed(state, row, col) {
  const bed = state.beds[row * 5 + col];
  if (!bed.weed && bed.stage !== 4 && !bed.crop) { toast(state, 'Nothing to clear here.'); sfx.error(); return false; }
  if (!spendEnergy(state, 1)) return false;
  if (bed.weed) { bed.weed = false; addFloat(state, bedCenter(row, col).x, bedCenter(row, col).y - 30, 'Weeds pulled', '#b5e48c'); }
  else { bed.crop = null; bed.stage = 0; bed.growth = 0; bed.aphids = 0; addFloat(state, bedCenter(row, col).x, bedCenter(row, col).y - 30, 'Bed cleared', '#b5e48c'); }
  sfx.shovel();
  return true;
}

export function sprayBed(state, row, col) {
  const bed = state.beds[row * 5 + col];
  if (bed.aphids <= 0) { toast(state, 'No aphids on this bed.'); sfx.error(); return false; }
  if (!spendEnergy(state, 1)) return false;
  bed.aphids -= 1;
  const p = bedCenter(row, col);
  addFloat(state, p.x, p.y - 30, bed.aphids > 0 ? 'Aphids ' + bed.aphids + ' left!' : 'Aphids cleared!', '#f78fb3');
  sfx.spray();
  return true;
}

export function shooCrow(state, row, col) {
  const bed = state.beds[row * 5 + col];
  if (!bed.crow) return false;
  bed.crow = false;
  const p = bedCenter(row, col);
  addFloat(state, p.x, p.y - 40, 'Shooed! Crop saved', '#ffd166');
  sfx.shoo();
  return true;
}

export function refillCan(state) {
  if (state.water >= state.waterMax) { toast(state, 'The can is already full.'); return false; }
  state.water = state.waterMax;
  addFloat(state, LAYOUT.pond.x + 84, LAYOUT.pond.y - 8, 'Can refilled!', '#7ec8f7');
  sfx.refill();
  toast(state, 'Watering can refilled at the pond.');
  return true;
}

export function buySeeds(state, cropId) {
  const crop = cropById(cropId);
  if (state.coins < crop.seedCost) { toast(state, 'Not enough coins for ' + crop.name + ' seeds.'); sfx.error(); return false; }
  state.coins -= crop.seedCost;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 1;
  sfx.coin();
  toast(state, 'Bought 1 ' + crop.name + ' seed (' + crop.seedCost + 'c).');
  return true;
}

export function sellHarvest(state, cropId) {
  const n = state.harvest[cropId] || 0;
  if (n <= 0) return false;
  const crop = cropById(cropId);
  const value = crop.sell * n;
  state.coins += value;
  state.coinsEarned += value;
  state.harvest[cropId] = 0;
  addFloat(state, 640, 690, '+' + value + 'c sold ' + crop.name, '#ffd166');
  sfx.coin();
  fillOrders(state, cropId);
  recomputeScore(state);
  return true;
}

// Market orders fill automatically from the harvest basket.
export function fillOrders(state, cropId) {
  let changed = false;
  for (const order of state.orders) {
    if (order.crop !== cropId) continue;
    const have = state.harvest[cropId] || 0;
    const need = order.qty - order.have;
    const take = Math.min(need, have);
    if (take > 0) {
      order.have += take;
      state.harvest[cropId] -= take;
      changed = true;
      if (order.have >= order.qty) {
        state.coins += order.reward;
        state.coinsEarned += order.reward;
        state.ordersDone += 1;
        addFloat(state, 640, 660, 'Order done! +' + order.reward + 'c', '#ffd166');
        sfx.coin();
        const idx = state.orders.indexOf(order);
        state.orders.splice(idx, 1);
        state.orders.push(newOrder(state, state.rng));
      }
    }
  }
  if (changed) recomputeScore(state);
}

export function doEndDay(state) {
  if (state.overlay) return 'overlay';
  const result = endDay(state);
  if (result === 'festival') { sfx.festival(); state.overlay = 'festival'; }
  else if (result === 'season') { sfx.season(); }
  else { sfx.dayEnd(); toast(state, 'Day ' + state.day + ' — ' + seasonOf(state.day).season.name + ', ' + state.weather.name.toLowerCase() + '.'); }
  recomputeScore(state);
  return result;
}

export function goalText(state) {
  return 'Goal ' + state.coinsEarned + '/' + GOAL_COINS + 'c by Day 21';
}
