// render.js — draws the terraced garden itself: stepped beds, crops at
// every stage, the gardener with the watering can, pond, bees and pests.
// The beds stay the hero; everything else frames them.
import { CROPS, cropById, STAGES, LAYOUT, bedRect, bedCenter } from './config.js';
import { seasonOf } from './state.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawGarden(ctx, state) {
  const g = LAYOUT;
  const season = seasonOf(state.day).season;
  // Sky wash over the garden (warm light by season).
  const sky = ctx.createLinearGradient(0, 56, 0, 664);
  if (season.name === 'Spring') { sky.addColorStop(0, '#ffe9b8'); sky.addColorStop(1, '#e8f3c8'); }
  else if (season.name === 'Summer') { sky.addColorStop(0, '#ffd98a'); sky.addColorStop(1, '#f7e9b0'); }
  else { sky.addColorStop(0, '#f7c98a'); sky.addColorStop(1, '#efd9a0'); }
  ctx.fillStyle = sky;
  ctx.fillRect(200, 56, 876, 608);

  // Distant hills + sun.
  ctx.fillStyle = season.name === 'Autumn' ? '#d9a05b' : '#a8c686';
  ctx.beginPath(); ctx.moveTo(200, 210); ctx.quadraticCurveTo(480, 120, 760, 205); ctx.quadraticCurveTo(940, 150, 1076, 200); ctx.lineTo(1076, 56); ctx.lineTo(200, 56); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath(); ctx.arc(1010, 110, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,223,107,0.35)';
  ctx.beginPath(); ctx.arc(1010, 110, 40, 0, Math.PI * 2); ctx.fill();

  // Stone path down the right side.
  ctx.fillStyle = '#d9c9a8';
  ctx.fillRect(g.pathX, 56, g.pathW, 608);
  ctx.fillStyle = '#c4b28c';
  for (let y = 70; y < 650; y += 34) { ctx.beginPath(); ctx.ellipse(g.pathX + 22, y, 18, 9, 0, 0, Math.PI * 2); ctx.fill(); }

  // Terraces: three stepped rows with terracotta retaining walls.
  for (let r = 0; r < 3; r++) {
    const y = g.bedsY + r * (g.bedH + g.bedGapY);
    ctx.fillStyle = '#b4633a';
    ctx.fillRect(204, y + g.bedH + 2, 800, 12);
    ctx.fillStyle = '#96502e';
    for (let x = 210; x < 1000; x += 26) ctx.fillRect(x, y + g.bedH + 4, 14, 8);
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.fillRect(204, y + g.bedH + 14, 800, 6);
    ctx.fillStyle = '#8a6b46';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('TERRACE ' + (r + 1), 208, y - 6);
  }

  // Beds.
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
    drawBed(ctx, state, r, c);
  }

  drawPond(ctx, state);
  drawBees(ctx, state);
  drawGardener(ctx, state);
  drawRain(ctx, state);
  drawDroplets(ctx, state);
  drawFloats(ctx, state);
}

function drawBed(ctx, state, row, col) {
  const bed = state.beds[row * 5 + col];
  const rect = bedRect(row, col);
  const wet = bed.moisture / 100;
  // Soil: darker and richer when wet.
  const base = [122 + wet * -22, 84 + wet * -14, 52 + wet * -8];
  ctx.fillStyle = 'rgb(' + base[0] + ',' + base[1] + ',' + base[2] + ')';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10); ctx.fill();
  ctx.strokeStyle = '#5d3f27'; ctx.lineWidth = 2; ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(rect.x + 10, rect.y + (rect.h / 4) * i); ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 4) * i); ctx.stroke();
  }
  // Moisture bar under the bed.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  rr(ctx, rect.x + 8, rect.y + rect.h - 12, rect.w - 16, 6, 3); ctx.fill();
  ctx.fillStyle = wet > 0.4 ? '#4da3e8' : '#e8a34d';
  rr(ctx, rect.x + 8, rect.y + rect.h - 12, (rect.w - 16) * wet, 6, 3); ctx.fill();

  if (bed.weed) drawWeeds(ctx, rect);
  if (bed.crop) drawCrop(ctx, bed, rect);
  if (bed.aphids > 0) drawAphids(ctx, bed, rect);
  if (bed.crow) drawCrow(ctx, rect);
  if (bed.nearBee) {
    ctx.fillStyle = 'rgba(255,215,80,0.5)';
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('✿', rect.x + rect.w - 6, rect.y + 16);
  }
}

function drawWeeds(ctx, rect) {
  ctx.strokeStyle = '#4e7d32'; ctx.lineWidth = 2;
  for (const [wx, wy] of [[0.2, 0.75], [0.5, 0.8], [0.8, 0.72]]) {
    const x = rect.x + rect.w * wx, y = rect.y + rect.h * wy;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y - 14); ctx.moveTo(x, y); ctx.lineTo(x, y - 17); ctx.moveTo(x, y); ctx.lineTo(x + 5, y - 13); ctx.stroke();
  }
}

function drawCrop(ctx, bed, rect) {
  const crop = cropById(bed.crop);
  const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2 + 6;
  ctx.fillStyle = crop.color;
  ctx.strokeStyle = '#3f7a2e';
  if (bed.stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#f3e2b8';
    for (const dx of [-26, 0, 26]) { ctx.beginPath(); ctx.arc(cx + dx, cy + 8, 5, 0, Math.PI * 2); ctx.fill(); }
  } else if (bed.stage === 1) {
    // Sprout: two clear leaves.
    ctx.strokeStyle = '#4e8f3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy + 12); ctx.lineTo(cx, cy - 8); ctx.stroke();
    ctx.fillStyle = '#6fbf4a';
    ctx.beginPath(); ctx.ellipse(cx - 12, cy - 10, 12, 7, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 12, cy - 10, 12, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (bed.stage === 2) {
    drawGrowingPlant(ctx, crop, cx, cy, 1.0);
  } else if (bed.stage === 3) {
    drawGrowingPlant(ctx, crop, cx, cy, 1.3);
    drawRipeFruit(ctx, crop, cx, cy);
    // Sparkle: ripe and ready.
    ctx.fillStyle = '#fff6b0';
    for (const [sx, sy] of [[-38, -34], [36, -30], [44, 8]]) {
      ctx.beginPath(); ctx.moveTo(cx + sx, cy + sy - 6); ctx.lineTo(cx + sx + 2, cy + sy - 2); ctx.lineTo(cx + sx + 6, cy + sy); ctx.lineTo(cx + sx + 2, cy + sy + 2); ctx.lineTo(cx + sx, cy + sy + 6); ctx.lineTo(cx + sx - 2, cy + sy + 2); ctx.lineTo(cx + sx - 6, cy + sy); ctx.lineTo(cx + sx - 2, cy + sy - 2); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2e5d1f'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('RIPE!', cx, rect.y + 16);
  } else {
    // Withered: brown drooping stalks.
    ctx.strokeStyle = '#8a6b3a'; ctx.lineWidth = 3;
    for (const dx of [-20, 0, 20]) {
      ctx.beginPath(); ctx.moveTo(cx + dx, cy + 12); ctx.quadraticCurveTo(cx + dx + 6, cy - 4, cx + dx - 2, cy - 16); ctx.stroke();
    }
    ctx.fillStyle = '#8a6b3a'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('WITHERED', cx, rect.y + 16);
  }
}

function drawGrowingPlant(ctx, crop, cx, cy, scale) {
  ctx.strokeStyle = '#4e8f3a'; ctx.lineWidth = 4 * scale;
  if (crop.id === 'sunflower' || crop.id === 'corn') {
    ctx.beginPath(); ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy - 34 * scale); ctx.stroke();
    ctx.fillStyle = '#6fbf4a';
    ctx.beginPath(); ctx.ellipse(cx - 14, cy - 6, 13 * scale, 6, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 14, cy - 6, 13 * scale, 6, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = '#5da244';
    for (const dx of [-28, 0, 28]) { ctx.beginPath(); ctx.ellipse(cx + dx, cy + 2, 20 * scale, 12 * scale, 0, 0, Math.PI * 2); ctx.fill(); }
  } else {
    ctx.beginPath(); ctx.moveTo(cx, cy + 14); ctx.lineTo(cx, cy - 12 * scale); ctx.stroke();
    ctx.fillStyle = '#6fbf4a';
    for (const [dx, dy, r] of [[-16, -2, 11], [16, -2, 11], [0, -14, 12], [-8, -18, 9], [9, -16, 9]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * scale, (r * 0.7) * scale, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawRipeFruit(ctx, crop, cx, cy) {
  ctx.fillStyle = crop.color;
  if (crop.id === 'radish' || crop.id === 'carrot') {
    ctx.beginPath(); ctx.arc(cx - 16, cy + 10, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 14, cy + 10, 9, 0, Math.PI * 2); ctx.fill();
    if (crop.id === 'carrot') { ctx.fillStyle = '#ef7d2e'; ctx.beginPath(); ctx.moveTo(cx + 2, cy + 4); ctx.lineTo(cx + 12, cy + 4); ctx.lineTo(cx + 7, cy + 18); ctx.closePath(); ctx.fill(); }
  } else if (crop.id === 'pumpkin') {
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 36, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b85a1a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy - 18); ctx.lineTo(cx, cy + 26); ctx.stroke();
  } else if (crop.id === 'sunflower') {
    ctx.fillStyle = '#f7b500';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 18, cy - 40 + Math.sin(a) * 18, 8, 5, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#6b4423'; ctx.beginPath(); ctx.arc(cx, cy - 40, 13, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'corn') {
    ctx.fillStyle = '#f2c230';
    ctx.beginPath(); ctx.ellipse(cx, cy - 26, 11, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7cb342';
    ctx.beginPath(); ctx.ellipse(cx - 10, cy - 14, 6, 14, -0.4, 0, Math.PI * 2); ctx.fill();
  } else {
    // tomato / strawberry / lettuce: round fruit on the bush.
    for (const [dx, dy] of [[-18, 0], [14, -8], [0, 10], [22, 8]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 9, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawAphids(ctx, bed, rect) {
  const cx = rect.x + 26, cy = rect.y + 22;
  ctx.fillStyle = '#2f2a26';
  for (let i = 0; i < bed.aphids * 3; i++) {
    ctx.beginPath(); ctx.arc(cx + (i % 3) * 7 - 7, cy + Math.floor(i / 3) * 7 - 4, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
  rr(ctx, rect.x + 8, rect.y + 30, 92, 20, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c0392b'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('APHIDS ×' + bed.aphids, rect.x + 14, rect.y + 44);
}

function drawCrow(ctx, rect) {
  const cx = rect.x + rect.w - 34, cy = rect.y + 30;
  ctx.fillStyle = '#1d1a24';
  ctx.beginPath(); ctx.ellipse(cx, cy, 16, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 14, cy - 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b234'; ctx.beginPath(); ctx.moveTo(cx + 20, cy - 9); ctx.lineTo(cx + 28, cy - 6); ctx.lineTo(cx + 20, cy - 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 15, cy - 10, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
  rr(ctx, rect.x + rect.w - 138, rect.y + 44, 130, 20, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c0392b'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('CROW! click to shoo', rect.x + rect.w - 132, rect.y + 58);
}

function drawPond(ctx, state) {
  const p = LAYOUT.pond;
  ctx.fillStyle = '#3f8fd2';
  rr(ctx, p.x, p.y, p.w, p.h, 16); ctx.fill();
  ctx.fillStyle = '#6db3e8';
  rr(ctx, p.x + 8, p.y + 6, p.w - 16, p.h - 18, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x + 60, p.y + 26, 34, 7, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(p.x + 120, p.y + 38, 24, 5, 0, 0, Math.PI * 2); ctx.stroke();
  // Reeds.
  ctx.strokeStyle = '#4e8f3a'; ctx.lineWidth = 3;
  for (const rx of [p.x + 6, p.x + 14, p.x + p.w - 10]) {
    ctx.beginPath(); ctx.moveTo(rx, p.y + 10); ctx.lineTo(rx - 3, p.y - 14); ctx.stroke();
  }
  ctx.fillStyle = '#1d4e6b'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('POND — click to refill can', p.x + p.w / 2, p.y + p.h - 6);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('💧 ' + state.water + '/' + state.waterMax, p.x + p.w / 2, p.y + 22);
}

function drawBees(ctx, state) {
  for (const bee of state.bees) {
    ctx.fillStyle = '#f2b234';
    ctx.beginPath(); ctx.ellipse(bee.x, bee.y, 6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2f2a26'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(bee.x - 2, bee.y - 4); ctx.lineTo(bee.x - 2, bee.y + 4); ctx.moveTo(bee.x + 2, bee.y - 4); ctx.lineTo(bee.x + 2, bee.y + 4); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const flap = Math.sin(bee.wing) * 3;
    ctx.beginPath(); ctx.ellipse(bee.x - 3, bee.y - 6 - flap, 5, 3, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bee.x + 3, bee.y - 6 + flap, 5, 3, 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawGardener(ctx, state) {
  const g = state.gardener;
  const bob = g.walk ? Math.sin(g.walk) * 2 : 0;
  const x = g.x, y = g.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, g.y + 26, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#4a3226'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x - 5, y + 8); ctx.lineTo(x - 6, y + 24); ctx.moveTo(x + 5, y + 8); ctx.lineTo(x + 6, y + 24); ctx.stroke();
  // Body: apron.
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, x - 11, y - 8, 22, 18, 6); ctx.fill();
  ctx.fillStyle = '#7a9e4b';
  rr(ctx, x - 11, y + 2, 22, 9, 4); ctx.fill();
  // Arms + head.
  ctx.strokeStyle = '#e8b98a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 9, y - 4); ctx.lineTo(x - 16, y + 4); ctx.stroke();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 18, 9, 0, Math.PI * 2); ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(x, y - 22, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 24, 8, Math.PI, 0); ctx.fill();
  // The watering can, held in the right hand.
  const dir = g.facing;
  const tilt = g.watering > 0 ? -0.5 : -0.15;
  ctx.save();
  ctx.translate(x + 14 * dir, y + 2);
  ctx.rotate(tilt * dir);
  ctx.fillStyle = '#5b8c5a';
  rr(ctx, -9, -8, 18, 14, 3); ctx.fill();
  ctx.fillStyle = '#4a7a4a';
  ctx.fillRect(-2, -13, 12, 5);
  ctx.strokeStyle = '#4a7a4a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(9 * dir, -4); ctx.lineTo(20 * dir, -12); ctx.stroke();
  ctx.fillStyle = '#7fb069';
  ctx.beginPath(); ctx.arc(21 * dir, -13, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Name tag.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x - 26, y - 40, 52, 14, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MIRA', x, y - 30);
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(120,170,220,0.55)'; ctx.lineWidth = 2;
  for (const d of state.rainDrops) {
    ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4, d.y + 14); ctx.stroke();
  }
}

function drawDroplets(ctx, state) {
  ctx.fillStyle = 'rgba(110,180,240,0.9)';
  for (const d of state.droplets) {
    ctx.beginPath(); ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFloats(ctx, state) {
  ctx.textAlign = 'center';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = 'bold 16px sans-serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
