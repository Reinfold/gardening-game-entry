// shots.js — stages the four screenshots from the real game state: the
// same state object, the same render path, no special drawing. Each shot
// is a different day and season, so growth shows between screenshots.
import { CROPS, cropById, WEATHERS, bedCenter } from './config.js';
import { seasonOf, addFloat, toast, newOrder, recomputeScore } from './state.js';
import { mulberry32, intRange } from './random.js';

function setBed(state, row, col, cropId, stage, moisture, opts) {
  const bed = state.beds[row * 5 + col];
  bed.crop = cropId;
  bed.stage = stage;
  bed.growth = stage;
  bed.moisture = moisture;
  bed.weed = !!(opts && opts.weed);
  bed.aphids = (opts && opts.aphids) || 0;
  bed.crow = !!(opts && opts.crow);
  bed.nearBee = !!(opts && opts.bee);
}

function scatter(state, rng, day) {
  // A believable mixed garden: every stage present somewhere.
  const plan = [
    ['radish', 3], ['lettuce', 2], ['carrot', 1], ['strawberry', 2], ['tomato', 3],
    ['corn', 2], ['sunflower', 1], ['pumpkin', 0], ['radish', 1], ['tomato', 2],
    ['lettuce', 3], ['carrot', 3], ['strawberry', 1], ['corn', 3], ['pumpkin', 2],
  ];
  plan.forEach(([id, stage], i) => {
    const row = Math.floor(i / 5), col = i % 5;
    const moisture = 35 + intRange(rng, 0, 60);
    setBed(state, row, col, id, stage, moisture);
  });
}

export function stageShot(state, name, seed) {
  const rng = mulberry32((seed || 1) * 7919 + name.length * 131);
  state.paused = false;
  state.overlay = null;
  if (name === 'cover') {
    // Day 16, Autumn, golden light: everything at once.
    state.day = 16;
    state.coins = 342; state.coinsEarned = 318;
    state.water = 7; state.energy = 14;
    state.weather = WEATHERS[0];
    state.forecast = [WEATHERS[2], WEATHERS[0]];
    state.seeds = { radish: 3, lettuce: 2, carrot: 4, strawberry: 1, tomato: 2, corn: 2, sunflower: 1, pumpkin: 2 };
    state.selectedSeed = 'pumpkin';
    state.tool = 'can';
    state.harvest = { tomato: 3, carrot: 2, strawberry: 1 };
    state.ordersDone = 5; state.harvestedTotal = 27;
    state.orders = [
      { id: 1, crop: 'pumpkin', qty: 2, have: 1, reward: 88, bonus: true },
      { id: 2, crop: 'tomato', qty: 4, have: 3, reward: 76, bonus: false },
      { id: 3, crop: 'corn', qty: 3, have: 0, reward: 66, bonus: false },
    ];
    scatter(state, rng, 12);
    setBed(state, 1, 2, 'tomato', 3, 88, { crow: false });
    setBed(state, 0, 4, 'strawberry', 2, 70, { aphids: 2 });
    setBed(state, 2, 0, 'pumpkin', 3, 95, {});
    setBed(state, 2, 4, 'corn', 3, 60, { crow: true });
    setBed(state, 1, 0, 'carrot', 1, 40, { bee: true });
    state.bees[0].x = 300; state.bees[0].y = 330;
    state.bees[1].x = 760; state.bees[1].y = 180;
    // Gardener in the terrace gap below the tomato bed, can tilted.
    state.gardener.x = 632; state.gardener.y = 400;
    state.gardener.tx = 632; state.gardener.ty = 400;
    state.gardener.facing = -1; state.gardener.watering = 3.0;
    for (let i = 0; i < 12; i++) state.droplets.push({ x: 600 + Math.random() * 50, y: 300 + Math.random() * 25, vx: 0, vy: 25, life: 2.0 });
    addFloat(state, 640, 300, 'Watered!', '#7ec8f7');
    addFloat(state, 900, 470, '+2 Pumpkin ★', '#ffd166');
    toast(state, 'Pumpkin is the Autumn star — worth 38c each!');
    recomputeScore(state);
  } else if (name === 'spring') {
    // Day 2, Spring morning: sprouts, planting, rain coming.
    state.day = 2;
    state.coins = 31; state.coinsEarned = 7;
    state.water = 9; state.energy = 18;
    state.weather = WEATHERS[1];
    state.forecast = [WEATHERS[2], WEATHERS[0]];
    state.seeds = { radish: 4, lettuce: 3, carrot: 2, strawberry: 2, tomato: 2, corn: 1, sunflower: 1, pumpkin: 1 };
    state.selectedSeed = 'radish';
    state.tool = 'plant';
    state.harvest = {};
    state.ordersDone = 0; state.harvestedTotal = 0;
    state.orders = [
      { id: 1, crop: 'radish', qty: 3, have: 0, reward: 18, bonus: false },
      { id: 2, crop: 'lettuce', qty: 2, have: 0, reward: 18, bonus: false },
      { id: 3, crop: 'strawberry', qty: 2, have: 0, reward: 48, bonus: true },
    ];
    setBed(state, 0, 0, 'radish', 1, 90, {});
    setBed(state, 0, 1, 'radish', 0, 85, {});
    setBed(state, 0, 2, 'lettuce', 1, 80, {});
    setBed(state, 0, 3, 'lettuce', 0, 78, {});
    setBed(state, 1, 0, 'strawberry', 0, 75, {});
    setBed(state, 1, 1, 'lettuce', 1, 82, {});
    setBed(state, 1, 3, 'carrot', 0, 60, {});
    setBed(state, 1, 4, 'carrot', 1, 66, {});
    setBed(state, 2, 0, 'radish', 1, 70, {});
    setBed(state, 2, 2, 'radish', 1, 70, { bee: true });
    setBed(state, 2, 3, 'lettuce', 2, 72, {});
    setBed(state, 0, 4, null, 0, 40, { weed: true });
    state.bees[0].x = 480; state.bees[0].y = 470;
    // Gardener in the gap below the first bed.
    state.gardener.x = 290; state.gardener.y = 215;
    state.gardener.tx = 290; state.gardener.ty = 215;
    state.gardener.facing = 1;
    addFloat(state, 290, 150, 'Radish planted', '#b5e48c');
    toast(state, 'Spring stars: Strawberry grows a day faster. Rain tomorrow!');
    recomputeScore(state);
  } else if (name === 'summer') {
    // Day 8, Summer, rain: lush beds, bees pollinating, crow shooed.
    state.day = 8;
    state.coins = 186; state.coinsEarned = 162;
    state.water = 10; state.energy = 16;
    state.weather = WEATHERS[2];
    state.forecast = [WEATHERS[0], WEATHERS[0]];
    state.seeds = { radish: 2, lettuce: 2, carrot: 3, strawberry: 1, tomato: 3, corn: 2, sunflower: 1, pumpkin: 1 };
    state.selectedSeed = 'corn';
    state.tool = 'can';
    state.harvest = { tomato: 2, lettuce: 1 };
    state.ordersDone = 3; state.harvestedTotal = 14;
    state.orders = [
      { id: 1, crop: 'corn', qty: 3, have: 2, reward: 78, bonus: true },
      { id: 2, crop: 'tomato', qty: 4, have: 1, reward: 76, bonus: false },
      { id: 3, crop: 'sunflower', qty: 2, have: 0, reward: 52, bonus: false },
    ];
    scatter(state, rng, 8);
    setBed(state, 0, 1, 'corn', 3, 100, {});
    setBed(state, 1, 3, 'tomato', 3, 100, {});
    setBed(state, 2, 2, 'sunflower', 2, 100, { bee: true });
    setBed(state, 0, 3, 'carrot', 2, 100, { aphids: 1 });
    for (let i = 0; i < 40; i++) state.rainDrops.push({ x: 220 + Math.random() * 840, y: 60 + Math.random() * 560, vy: 480, life: 1 });
    state.bees[0].x = 560; state.bees[0].y = 500;
    state.bees[1].x = 700; state.bees[1].y = 200;
    state.bees[2].x = 900; state.bees[2].y = 380;
    // Gardener in the gap below the tomato bed.
    state.gardener.x = 794; state.gardener.y = 400;
    state.gardener.tx = 794; state.gardener.ty = 400;
    state.gardener.facing = 1;
    addFloat(state, 560, 470, 'Bee pollinated! +growth', '#ffd166');
    addFloat(state, 300, 160, 'Rain watered every bed!', '#7ec8f7');
    toast(state, 'Rain today — beds water themselves. Bees are out!');
    recomputeScore(state);
  } else if (name === 'market') {
    // Day 21, Harvest Festival eve: ripe pumpkins, full basket, orders done.
    state.day = 21;
    state.coins = 512; state.coinsEarned = 488;
    state.water = 6; state.energy = 11;
    state.weather = WEATHERS[0];
    state.forecast = [WEATHERS[0], WEATHERS[1]];
    state.seeds = { radish: 1, lettuce: 1, carrot: 2, strawberry: 0, tomato: 1, corn: 1, sunflower: 1, pumpkin: 3 };
    state.selectedSeed = 'pumpkin';
    state.tool = 'harvest';
    state.harvest = { pumpkin: 4, tomato: 3, corn: 2, sunflower: 1 };
    state.ordersDone = 9; state.harvestedTotal = 41;
    state.orders = [
      { id: 1, crop: 'pumpkin', qty: 4, have: 4, reward: 164, bonus: true },
      { id: 2, crop: 'tomato', qty: 3, have: 2, reward: 57, bonus: false },
      { id: 3, crop: 'corn', qty: 2, have: 2, reward: 44, bonus: true },
    ];
    scatter(state, rng, 21);
    setBed(state, 0, 0, 'pumpkin', 3, 80, {});
    setBed(state, 0, 2, 'pumpkin', 3, 85, {});
    setBed(state, 1, 1, 'pumpkin', 3, 78, {});
    setBed(state, 2, 3, 'pumpkin', 3, 82, {});
    setBed(state, 1, 4, 'sunflower', 3, 70, {});
    setBed(state, 2, 0, 'corn', 3, 65, {});
    state.bees[0].x = 500; state.bees[0].y = 200;
    // Gardener in the gap below the pumpkin bed.
    state.gardener.x = 632; state.gardener.y = 209;
    state.gardener.tx = 632; state.gardener.ty = 209;
    state.gardener.facing = -1;
    addFloat(state, 290, 150, '+2 Pumpkin ★ season bonus!', '#ffd166');
    addFloat(state, 640, 470, 'Order done! +164c', '#ffd166');
    toast(state, 'Last day! Sell the basket and hit the 500c goal!');
    recomputeScore(state);
  }
}
