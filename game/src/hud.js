// hud.js — the interface around the beds: top bar, seed + tool panel,
// season calendar, weather forecast, market orders and the harvest bar.
// It also owns hit-testing, so a click lands on exactly one control.
import { CROPS, cropById, SEASONS, TOTAL_DAYS, GOAL_COINS, LAYOUT, bedRect } from './config.js';
import { seasonOf } from './state.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = '#f7efdc';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = '#c9b48c'; ctx.lineWidth = 2; ctx.stroke();
}
function heading(ctx, x, y, text) {
  ctx.fillStyle = '#6b4a2b'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(text, x, y);
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawSeedPanel(ctx, state);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.overlay === 'season') drawSeasonOverlay(ctx, state);
  if (state.overlay === 'festival') drawFestivalOverlay(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(20,20,30,0.55)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P', 640, 360);
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#5d3f27';
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = '#ffdf6b'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🌻 DEWFALL TERRACES', 14, 35);
  const s = seasonOf(state.day);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px sans-serif';
  ctx.fillText('Day ' + state.day + ' / ' + TOTAL_DAYS + '  ·  ' + s.season.name + ' (day ' + s.dayInSeason + '/7)', 320, 35);
  ctx.fillStyle = '#ffd166'; ctx.fillText('🪙 ' + state.coins + 'c', 600, 35);
  ctx.fillStyle = '#7ec8f7'; ctx.fillText('💧 ' + state.water + '/' + state.waterMax, 700, 35);
  ctx.fillStyle = '#ffb347'; ctx.fillText('⚡ ' + state.energy + '/' + state.energyMax, 800, 35);
  ctx.fillStyle = '#b5e48c'; ctx.fillText('★ ' + state.score, 900, 35);
  // Goal progress.
  const pct = Math.min(1, state.coinsEarned / GOAL_COINS);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 1000, 20, 150, 14, 7); ctx.fill();
  ctx.fillStyle = '#ffd166';
  rr(ctx, 1000, 20, 150 * pct, 14, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Goal ' + state.coinsEarned + '/' + GOAL_COINS + 'c', 1160, 32);
}

export function seedRowRect(i) { return { x: 8, y: 84 + i * 46, w: 184, h: 42 }; }
export function toolRect(i) { return { x: 8 + i * 46, y: 480, w: 42, h: 42 }; }

function drawSeedPanel(ctx, state) {
  panel(ctx, 0, 56, 200, 608);
  heading(ctx, 10, 76, 'SEEDS — click to pick');
  CROPS.forEach((crop, i) => {
    const r = seedRowRect(i);
    const owned = state.seeds[crop.id] || 0;
    const sel = state.selectedSeed === crop.id;
    ctx.fillStyle = sel ? '#ffe9a8' : '#fffdf4';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = sel ? '#e8a34d' : '#d9c9a8'; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
    // Crop dot.
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(r.x + 16, r.y + 21, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f7a2e';
    ctx.beginPath(); ctx.ellipse(r.x + 16, r.y + 8, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 30, r.y + 15);
    // Season star, top right — never over the BUY button below it.
    if (crop.season === seasonOf(state.day).index) {
      ctx.fillStyle = '#e8a34d'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('★ ' + SEASONS[crop.season].name, r.x + r.w - 8, r.y + 15);
    }
    ctx.fillStyle = '#7a6a55'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(crop.days + 'd · ' + crop.seedCost + 'c · ×' + owned, r.x + 30, r.y + 33);
    // Buy button, bottom right.
    ctx.fillStyle = '#7a9e4b';
    rr(ctx, r.x + r.w - 30, r.y + 22, 24, 16, 4); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('BUY', r.x + r.w - 18, r.y + 34);
  });
  heading(ctx, 10, 472, 'TOOLS — C can · H harvest');
  const tools = [
    { id: 'can', label: 'CAN', name: 'Can' },
    { id: 'harvest', label: 'PICK', name: 'Pick' },
    { id: 'shovel', label: 'DIG', name: 'Dig' },
    { id: 'spray', label: 'SPRAY', name: 'Spray' },
  ];
  tools.forEach((t, i) => {
    const r = toolRect(i);
    const sel = state.tool === t.id;
    ctx.fillStyle = sel ? '#ffe9a8' : '#fffdf4';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = sel ? '#e8a34d' : '#d9c9a8'; ctx.lineWidth = sel ? 3 : 1.5; ctx.stroke();
    ctx.fillStyle = '#3a2a1a'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(t.label, r.x + 21, r.y + 26);
  });
  ctx.fillStyle = '#7a6a55'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Click a bed to use the tool.', 10, 540);
  ctx.fillText('1–8 seeds · R refill · Space End Day', 10, 558);
  ctx.fillText('P pause · M sound', 10, 576);
  // Tip box.
  ctx.fillStyle = '#eef3d8';
  rr(ctx, 8, 590, 184, 64, 8); ctx.fill();
  ctx.fillStyle = '#4a6b2f'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('GARDENER’S TIP', 16, 608);
  ctx.fillStyle = '#3a2a1a'; ctx.font = '12px sans-serif';
  const tip = tipFor(state);
  wrapText(ctx, tip, 16, 624, 168, 15);
}

function tipFor(state) {
  const s = seasonOf(state.day);
  const star = CROPS.filter((c) => c.season === s.index).map((c) => c.name).join(', ');
  if (state.water <= 2) return 'Can nearly empty — refill at the pond!';
  if (state.weather.id === 'rain') return 'Rain today! Beds water themselves.';
  if (state.weather.id === 'dry') return 'Dry spell — water everything twice.';
  return s.season.name + ' stars: ' + star + ' grow a day faster.';
}
function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW) { ctx.fillText(line, x, y); y += lh; line = ''; }
    line += w + ' ';
  }
  ctx.fillText(line, x, y);
}

function drawRightPanel(ctx, state) {
  panel(ctx, 1076, 56, 204, 608);
  heading(ctx, 1086, 76, 'SEASON CALENDAR');
  // 3 rows x 7 cols calendar.
  const s = seasonOf(state.day);
  SEASONS.forEach((season, si) => {
    ctx.fillStyle = season.color;
    rr(ctx, 1086, 84 + si * 52, 184, 46, 6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(season.name.toUpperCase(), 1092, 98 + si * 52);
    for (let d = 0; d < 7; d++) {
      const day = si * 7 + d + 1;
      const x = 1092 + d * 25, y = 102 + si * 52;
      const isToday = day === state.day;
      const isPast = day < state.day;
      ctx.fillStyle = isToday ? '#fff' : isPast ? 'rgba(255,255,255,0.45)' : 'rgba(255,255,255,0.75)';
      rr(ctx, x, y, 22, 20, 4); ctx.fill();
      if (isToday) { ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.fillStyle = isToday ? '#c0392b' : '#3a2a1a'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(day), x + 11, y + 14);
    }
  });
  // Season star crops.
  ctx.fillStyle = '#6b4a2b'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('★ ' + s.season.name + ' stars grow +1/day:', 1086, 248);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillText(CROPS.filter((c) => c.season === s.index).map((c) => c.name).join(' · '), 1086, 264);

  heading(ctx, 1086, 290, 'WEATHER');
  const w = state.weather;
  ctx.fillStyle = '#e8f0f7';
  rr(ctx, 1086, 296, 184, 40, 8); ctx.fill();
  ctx.fillStyle = '#1d4e6b'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(w.icon + '  Today: ' + w.name, 1096, 312);
  ctx.fillStyle = '#5a6a7a'; ctx.font = '12px sans-serif';
  ctx.fillText(w.id === 'rain' ? 'Beds water themselves' : w.id === 'dry' ? 'Moisture drains fast' : 'Water as usual', 1096, 328);
  ctx.fillStyle = '#5a6a7a'; ctx.font = '12px sans-serif';
  ctx.fillText('Next: ' + state.forecast.map((f) => f.icon + ' ' + f.name).join('  ·  '), 1086, 354);

  heading(ctx, 1086, 382, 'MARKET ORDERS');
  state.orders.forEach((order, i) => {
    const y = 390 + i * 56;
    const crop = cropById(order.crop);
    ctx.fillStyle = '#fffdf4';
    rr(ctx, 1086, y, 184, 50, 8); ctx.fill();
    ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(1102, y + 18, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a1a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(order.qty + '× ' + crop.name, 1116, y + 16);
    ctx.fillStyle = '#7a6a55'; ctx.font = '12px sans-serif';
    ctx.fillText('have ' + order.have + '/' + order.qty, 1116, y + 32);
    ctx.fillStyle = '#b8860b'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText((order.bonus ? '★ ' : '') + '+' + order.reward + 'c', 1262, y + 30);
    // Progress bar.
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    rr(ctx, 1094, y + 40, 168, 5, 2); ctx.fill();
    ctx.fillStyle = '#7a9e4b';
    rr(ctx, 1094, y + 40, 168 * (order.have / order.qty), 5, 2); ctx.fill();
  });
  ctx.fillStyle = '#7a6a55'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('Orders fill from your harvest.', 1086, 568);
  ctx.fillText('Orders done: ' + state.ordersDone, 1086, 586);
  ctx.fillText('Harvested: ' + state.harvestedTotal + ' crops', 1086, 604);
  ctx.fillText('Coins earned: ' + state.coinsEarned + 'c', 1086, 622);
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#5d3f27';
  ctx.fillRect(0, 664, 1280, 56);
  ctx.fillStyle = '#ffdf6b'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('🧺 HARVEST BASKET — click a crop to sell', 12, 684);
  let x = 12;
  CROPS.forEach((crop) => {
    const n = state.harvest[crop.id] || 0;
    ctx.fillStyle = n > 0 ? '#fffdf4' : 'rgba(255,255,255,0.25)';
    rr(ctx, x, 690, 100, 24, 6); ctx.fill();
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(x + 11, 702, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = n > 0 ? '#3a2a1a' : '#d9c9a8'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(crop.name, x + 21, 700);
    ctx.fillStyle = '#b8860b'; ctx.font = '11px sans-serif';
    ctx.fillText('×' + n + ' · ' + crop.sell + 'c', x + 21, 712);
    x += 104;
  });
  // Message line lives in the toasts above the bar (drawn below).
  // End Day button.
  ctx.fillStyle = '#e8a34d';
  rr(ctx, 1064, 672, 200, 40, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('END DAY  ⏎', 1164, 698);
  // Toasts above the bottom bar.
  let ty = 656;
  for (const t of state.toasts.slice(-2)) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
    ctx.fillStyle = 'rgba(30,30,20,0.8)';
    const w = ctx.measureText(t.text).width + 20;
    rr(ctx, 640 - w / 2, ty - 18, w, 22, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(t.text, 640, ty - 2);
    ctx.globalAlpha = 1;
    ty -= 26;
  }
}

function drawSeasonOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20,20,30,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = '#f7efdc';
  rr(ctx, 390, 200, 500, 300, 16); ctx.fill();
  ctx.strokeStyle = '#c9b48c'; ctx.lineWidth = 3; ctx.stroke();
  const st = state.seasonStats || { season: '?', harvested: 0, coins: 0 };
  ctx.fillStyle = '#6b4a2b'; ctx.font = 'bold 30px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(st.season + ' has ended!', 640, 260);
  ctx.fillStyle = '#3a2a1a'; ctx.font = '18px sans-serif';
  ctx.fillText('You harvested ' + st.harvested + ' crops and earned ' + st.coins + 'c.', 640, 310);
  ctx.fillText('A new season begins — ' + seasonOf(state.day).season.name + ' stars grow faster.', 640, 340);
  ctx.fillStyle = '#e8a34d';
  rr(ctx, 540, 390, 200, 48, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Keep gardening →', 640, 421);
}

function drawFestivalOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20,20,30,0.65)';
  ctx.fillRect(0, 0, 1280, 720);
  // Bunting.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = ['#e14b5a', '#f2b234', '#69b34c', '#4da3e8'][i % 4];
    const x = 140 + i * 90;
    ctx.beginPath(); ctx.moveTo(x, 90); ctx.lineTo(x + 44, 90); ctx.lineTo(x + 22, 122); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#f7efdc';
  rr(ctx, 340, 150, 600, 400, 16); ctx.fill();
  ctx.strokeStyle = '#c9b48c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#6b4a2b'; ctx.font = 'bold 36px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('🎉 HARVEST FESTIVAL! 🎉', 640, 220);
  ctx.fillStyle = '#3a2a1a'; ctx.font = '19px sans-serif';
  ctx.fillText('21 days of Dewfall Terraces are done.', 640, 270);
  ctx.fillText('Coins earned: ' + state.coinsEarned + 'c  ·  Orders done: ' + state.ordersDone, 640, 305);
  ctx.fillText('Crops harvested: ' + state.harvestedTotal + '  ·  Score: ' + state.score, 640, 335);
  ctx.fillStyle = state.coinsEarned >= GOAL_COINS ? '#4a7a2f' : '#b8860b';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(state.coinsEarned >= GOAL_COINS ? '★ GOAL REACHED — the terraces bloom for you!' : 'Goal was ' + GOAL_COINS + 'c — so close! Keep gardening below.', 640, 385);
  ctx.fillStyle = '#e8a34d';
  rr(ctx, 520, 430, 240, 52, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Keep gardening →', 640, 463);
}

// ---- hit-testing: returns {kind, ...} or null ----
export function hitTest(state, x, y) {
  if (state.overlay) {
    if (x >= 520 && x <= 760 && y >= 390 && y <= 480) return { kind: 'overlay-continue' };
    if (state.overlay === 'festival' && x >= 520 && x <= 760 && y >= 430 && y <= 482) return { kind: 'overlay-continue' };
    return { kind: 'overlay' };
  }
  if (y >= 664) {
    if (x >= 1064 && x <= 1264 && y >= 672 && y <= 712) return { kind: 'endday' };
    // Harvest basket sell.
    let bx = 12;
    for (const crop of CROPS) {
      if (x >= bx && x <= bx + 100 && y >= 690 && y <= 714) return { kind: 'sell', crop: crop.id };
      bx += 104;
    }
    return { kind: 'none' };
  }
  if (x < 200) {
    for (let i = 0; i < CROPS.length; i++) {
      const r = seedRowRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        if (x >= r.x + r.w - 30 && y >= r.y + 22 && y <= r.y + 38) return { kind: 'buy', crop: CROPS[i].id };
        return { kind: 'seed', crop: CROPS[i].id };
      }
    }
    for (let i = 0; i < 4; i++) {
      const r = toolRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return { kind: 'tool', tool: ['can', 'harvest', 'shovel', 'spray'][i] };
      }
    }
    return { kind: 'none' };
  }
  if (x >= 1076) return { kind: 'none' };
  // Pond.
  const p = LAYOUT.pond;
  if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return { kind: 'pond' };
  // Beds.
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    const rect = bedRect(r, c);
    if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
      return { kind: 'bed', row: r, col: c };
    }
  }
  return { kind: 'none' };
}
