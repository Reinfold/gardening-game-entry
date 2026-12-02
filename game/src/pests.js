// pests.js — the living garden: bees that pollinate, aphids that stall
// crops, the crow that steals ripe fruit, and rain that waters the beds.
import { bedRect, bedCenter } from './config.js';
import { newBee } from './state.js';

export function updatePests(state, dt) {
  // Bees wander between beds; a bed a bee rests on grows faster.
  for (const bee of state.bees) {
    bee.t += dt;
    bee.wing += dt * 40;
    const dx = bee.tx - bee.x, dy = bee.ty - bee.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      bee.tx = 230 + Math.random() * 760;
      bee.ty = 90 + Math.random() * 460;
    } else {
      bee.x += (dx / d) * 46 * dt;
      bee.y += (dy / d) * 46 * dt;
    }
    // mark the bed under the bee as pollinated
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      const rect = bedRect(r, c);
      if (bee.x >= rect.x && bee.x <= rect.x + rect.w && bee.y >= rect.y && bee.y <= rect.y + rect.h) {
        state.beds[r * 5 + c].nearBee = true;
      }
    }
  }
  // Aphids slowly multiply on an infested bed.
  for (const bed of state.beds) {
    if (bed.aphids > 0 && bed.aphids < 3 && Math.random() < dt * 0.02) bed.aphids += 1;
  }
  // Crow hops between ripe beds while it is out.
  for (let i = 0; i < state.beds.length; i++) {
    const bed = state.beds[i];
    if (bed.crow && Math.random() < dt * 0.005) {
      const ripe = state.beds.map((b, j) => ({ b, j })).filter(({ b }) => b.crop && b.stage === 3 && !b.crow);
      if (ripe.length) {
        bed.crow = false;
        ripe[Math.floor(Math.random() * ripe.length)].b.crow = true;
      }
    }
  }
  // Rain streaks while it rains.
  if (state.weather.id === 'rain') {
    if (state.rainDrops.length < 60 && Math.random() < 0.6) {
      state.rainDrops.push({ x: 200 + Math.random() * 880, y: 56, vy: 420 + Math.random() * 160, life: 1 });
    }
  }
  for (const d of state.rainDrops) { d.y += d.vy * dt; d.life -= dt * 0.8; }
  state.rainDrops = state.rainDrops.filter((d) => d.y < 664 && d.life > 0);
  // Water droplets from the can.
  for (const d of state.droplets) {
    d.x += d.vx * dt; d.y += d.vy * dt; d.life -= dt;
  }
  state.droplets = state.droplets.filter((d) => d.life > 0);
  // Floating feedback text rises and fades.
  for (const f of state.floats) { f.y -= 22 * dt; f.life -= dt * 0.45; }
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const t of state.toasts) t.life -= dt;
  state.toasts = state.toasts.filter((t) => t.life > 0);
  // The gardener walks toward the target plot.
  const g = state.gardener;
  if (g.watering > 0) g.watering -= dt;
  if (g.busy > 0) g.busy -= dt;
  const dx = g.tx - g.x, dy = g.ty - g.y;
  const d = Math.hypot(dx, dy);
  if (d > 4) {
    const sp = 260 * dt;
    g.x += (dx / d) * Math.min(sp, d);
    g.y += (dy / d) * Math.min(sp, d);
    g.facing = dx >= 0 ? 1 : -1;
    g.walk = (g.walk || 0) + dt * 10;
  }
}
