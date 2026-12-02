// main.js — the game loop and input: mouse clicks and keyboard drive the
// gardener, who walks to a bed and does the work at once.
import { VIEW_W, VIEW_H, CROPS, bedCenter } from './config.js';
import { newGame } from './state.js';
import { plantSeed, waterBed, harvestBed, shovelBed, sprayBed, shooCrow, refillCan, buySeeds, sellHarvest, doEndDay } from './actions.js';
import { updatePests } from './pests.js';
import { drawGarden } from './render.js';
import { drawHud, hitTest } from './hud.js';
import { ensureAudio, toggleMute, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '20261202', 10);
const state = newGame(seed);
const statusEl = document.getElementById('status');

if (params.get('shot')) {
  stageShot(state, params.get('shot'), seed);
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', resize);
resize();

function toLogical(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (VIEW_W / rect.width),
    y: (e.clientY - rect.top) * (VIEW_H / rect.height),
  };
}

function sendGardener(row, col) {
  const p = bedCenter(row, col);
  // Stand in the terrace gap just below the bed, facing it — never on a bed.
  state.gardener.tx = p.x;
  state.gardener.ty = p.y + 82;
  state.gardener.busy = 0.5;
}

function applyBedAction(row, col) {
  const bed = state.beds[row * 5 + col];
  if (bed.crow) { shooCrow(state, row, col); return; }
  if (state.tool === 'can') waterBed(state, row, col);
  else if (state.tool === 'harvest') harvestBed(state, row, col);
  else if (state.tool === 'shovel') shovelBed(state, row, col);
  else if (state.tool === 'spray') sprayBed(state, row, col);
  else plantSeed(state, row, col);
}

function handleHit(hit) {
  if (!hit || hit.kind === 'none') return;
  ensureAudio();
  if (hit.kind === 'overlay') return;
  if (hit.kind === 'overlay-continue') {
    state.overlay = null;
    if (state.festival) state.festival = false;
    return;
  }
  if (state.paused) return;
  if (hit.kind === 'seed') {
    state.selectedSeed = hit.crop;
    state.tool = 'plant';
    sfx.plant();
  } else if (hit.kind === 'buy') {
    buySeeds(state, hit.crop);
  } else if (hit.kind === 'tool') {
    state.tool = hit.tool;
  } else if (hit.kind === 'pond') {
    refillCan(state);
  } else if (hit.kind === 'bed') {
    sendGardener(hit.row, hit.col);
    applyBedAction(hit.row, hit.col);
  } else if (hit.kind === 'sell') {
    sellHarvest(state, hit.crop);
  } else if (hit.kind === 'endday') {
    doEndDay(state);
  }
}

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toLogical(e);
  handleHit(hitTest(state, p.x, p.y));
});

window.addEventListener('keydown', (e) => {
  ensureAudio();
  if (e.key >= '1' && e.key <= '8') {
    state.selectedSeed = CROPS[parseInt(e.key, 10) - 1].id;
    state.tool = 'plant';
  } else if (e.key === 'c' || e.key === 'C') state.tool = 'can';
  else if (e.key === 'h' || e.key === 'H') state.tool = 'harvest';
  else if (e.key === 'b' || e.key === 'B') state.tool = 'shovel';
  else if (e.key === 'x' || e.key === 'X') state.tool = 'spray';
  else if (e.key === 'r' || e.key === 'R') refillCan(state);
  else if (e.key === 'm' || e.key === 'M') toggleMute();
  else if (e.key === 'p' || e.key === 'P') state.paused = !state.paused;
  else if ((e.key === ' ' || e.key === 'Enter') && !state.overlay) { e.preventDefault(); doEndDay(state); }
  else if ((e.key === ' ' || e.key === 'Enter') && state.overlay) { state.overlay = null; }
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused && !state.overlay) updatePests(state, dt);
  else if (state.overlay) { /* frozen behind the overlay */ }
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawGarden(ctx, state);
  drawHud(ctx, state);
  statusEl.textContent = 'Day ' + state.day + ', ' + state.coins + ' coins, score ' + state.score + '. ' + state.message;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for play-tests: the driver reads window.__game.
window.__game = state;
