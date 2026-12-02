// config.js — every number that defines Dewfall Terraces: crops, seasons,
// weather, prices, layout. One place to tune the game.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const SEASONS = [
  { name: 'Spring', days: 7, color: '#7ec850', light: '#8fd45e' },
  { name: 'Summer', days: 7, color: '#f2b234', light: '#ffc94d' },
  { name: 'Autumn', days: 7, color: '#e07b39', light: '#f08c4a' },
];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 21;
export const GOAL_COINS = 500;

export const CROPS = [
  { id: 'radish',     name: 'Radish',     days: 1, seedCost: 2,  sell: 6,  color: '#e14b5a', season: 0, blurb: 'Fast cash' },
  { id: 'lettuce',    name: 'Lettuce',    days: 2, seedCost: 3,  sell: 9,  color: '#69b34c', season: 0, blurb: 'Leafy & quick' },
  { id: 'carrot',     name: 'Carrot',     days: 2, seedCost: 4,  sell: 11, color: '#ef7d2e', season: 1, blurb: 'Sweet roots' },
  { id: 'strawberry', name: 'Strawberry', days: 3, seedCost: 6,  sell: 18, color: '#e83e6b', season: 0, blurb: 'Spring star' },
  { id: 'tomato',     name: 'Tomato',     days: 3, seedCost: 6,  sell: 19, color: '#d9392b', season: 1, blurb: 'Summer staple' },
  { id: 'corn',       name: 'Corn',       days: 3, seedCost: 7,  sell: 22, color: '#f2c230', season: 1, blurb: 'Summer star' },
  { id: 'sunflower',  name: 'Sunflower',  days: 4, seedCost: 8,  sell: 26, color: '#f7b500', season: 1, blurb: 'Tall & sunny' },
  { id: 'pumpkin',    name: 'Pumpkin',    days: 5, seedCost: 10, sell: 38, color: '#e8722a', season: 2, blurb: 'Autumn star' },
];
export const cropById = (id) => CROPS.find((c) => c.id === id);

export const STAGES = ['seed', 'sprout', 'growing', 'ripe', 'withered'];

export const WEATHERS = [
  { id: 'sunny',  name: 'Sunny',     icon: '☀', rain: false, dry: false },
  { id: 'cloudy', name: 'Cloudy',    icon: '☁', rain: false, dry: false },
  { id: 'rain',   name: 'Rain',      icon: '☂', rain: true,  dry: false },
  { id: 'dry',    name: 'Dry spell', icon: '≋', rain: false, dry: true },
];

// Garden geometry (logical 1280x720 canvas)
export const LAYOUT = {
  hudH: 56,
  leftW: 200,
  rightX: 1076,
  bottomY: 664,
  bedsX: 216,
  bedsY: 72,
  bedW: 148,
  bedH: 118,
  bedGapX: 14,
  bedGapY: 68,
  cols: 5,
  rows: 3,
  pathX: 1024,
  pathW: 44,
  pond: { x: 216, y: 592, w: 168, h: 56 },
};
export function bedRect(row, col) {
  return {
    x: LAYOUT.bedsX + col * (LAYOUT.bedW + LAYOUT.bedGapX),
    y: LAYOUT.bedsY + row * (LAYOUT.bedH + LAYOUT.bedGapY),
    w: LAYOUT.bedW,
    h: LAYOUT.bedH,
  };
}
export function bedCenter(row, col) {
  const r = bedRect(row, col);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}
