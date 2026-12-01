// SUNPATCH configuration: canvas, layout, crops, seasons, weather, market.
// One clear job: every number the rest of the game shares lives here.

export const VIEW = { width: 960, height: 600 };

export const GRID = { cols: 6, rows: 4 };
export const PLOT = { w: 86, h: 98, gap: 8 };
export const GARDEN = { x: 24, y: 62 };

export const SIDEBAR = { x: 600, y: 56, w: 336, h: 528 };
export const TOPBAR = { h: 48 };

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fce6e', sky: '#bfe8c9', days: 7 },
  { id: 'summer', name: 'Summer', color: '#f2c14e', sky: '#ffe9a8', days: 7 },
  { id: 'autumn', name: 'Autumn', color: '#e08a4e', sky: '#f6d3a8', days: 7 },
  { id: 'winter', name: 'Winter', color: '#8fb8d8', sky: '#d6e8f2', days: 7 },
];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

export const WEATHERS = {
  sunny: { name: 'Sunny', icon: '☀', water: 0, dry: 0.25, growth: 1.15 },
  cloudy: { name: 'Cloudy', icon: '☁', water: 0, dry: 0.15, growth: 1.0 },
  rain: { name: 'Rain', icon: '🌧', water: 1, dry: 0, growth: 1.1 },
  drought: { name: 'Drought', icon: '🏜', water: 0, dry: 0.55, growth: 0.85 },
};

// Six crops. growDays = days of watered growth to maturity. water = moisture a
// watering adds (1.0 = full). price = coins a harvested crop sells for.
// seasons lists the seasons a crop can be planted in.
export const CROPS = [
  {
    id: 'turnip', name: 'Turnip', seedCost: 4, sellPrice: 9, growDays: 3,
    waterNeed: 0.5, seasons: ['spring', 'autumn'],
    leaf: '#5da24a', fruit: '#f2e8f5', accent: '#c98ad6',
    blurb: 'Quick and hardy, loves cool soil.',
  },
  {
    id: 'carrot', name: 'Carrot', seedCost: 5, sellPrice: 13, growDays: 4,
    waterNeed: 0.6, seasons: ['spring', 'summer', 'autumn', 'winter'],
    leaf: '#4c9a3f', fruit: '#f08a2e', accent: '#d96f1e',
    blurb: 'Grows anywhere, all year round.',
  },
  {
    id: 'tomato', name: 'Tomato', seedCost: 8, sellPrice: 20, growDays: 5,
    waterNeed: 0.7, seasons: ['summer'],
    leaf: '#3f8a37', fruit: '#e23b2e', accent: '#ff7a5c',
    blurb: 'Sun-hungry summer favourite.',
  },
  {
    id: 'sunflower', name: 'Sunflower', seedCost: 7, sellPrice: 16, growDays: 4,
    waterNeed: 0.55, seasons: ['summer'],
    leaf: '#4c8a3f', fruit: '#f7c948', accent: '#8a5a2b',
    blurb: 'Tall, bright, and cheerful.',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', seedCost: 12, sellPrice: 32, growDays: 6,
    waterNeed: 0.8, seasons: ['autumn'],
    leaf: '#3d7a33', fruit: '#ef8f2a', accent: '#c96a12',
    blurb: 'Slow, heavy, worth the wait.',
  },
  {
    id: 'melon', name: 'Melon', seedCost: 15, sellPrice: 42, growDays: 7,
    waterNeed: 0.85, seasons: ['summer'],
    leaf: '#2f7a2e', fruit: '#7dc383', accent: '#2e5d33',
    blurb: 'The pride of a summer patch.',
  },
];

export const UPGRADES = [
  {
    id: 'bigcan', name: 'Big Watering Can', cost: 60,
    blurb: 'Waters a whole row at once.',
  },
  {
    id: 'fertilizer', name: 'Fertilizer Sack', cost: 25,
    blurb: 'Feed one bed: it grows twice as fast.',
  },
  {
    id: 'scarecrow', name: 'Scarecrow', cost: 45,
    blurb: 'Pests visit half as often.',
  },
];

export const START = {
  coins: 40,
  seeds: { turnip: 3, carrot: 3, tomato: 0, sunflower: 0, pumpkin: 0, melon: 0 },
};

export const PEST = { eatDays: 2, baseChance: 0.16 };

// The three tools on keys 1/2/3: seeds plant, the can waters, hands harvest.
export const TOOLS = [
  { id: 'seeds', key: '1', name: 'Seeds', icon: '🌱' },
  { id: 'can', key: '2', name: 'Watering Can', icon: '🚿' },
  { id: 'hands', key: '3', name: 'Harvest Hands', icon: '✋' },
];

export const RANKS = [
  { min: 0, name: 'Sprout' },
  { min: 150, name: 'Seedling' },
  { min: 350, name: 'Tender' },
  { min: 650, name: 'Grower' },
  { min: 1000, name: 'Master Gardener' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) ?? null;
}

export function seasonForDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function daysLeftInSeason(day) {
  return DAYS_PER_SEASON - dayInSeason(day);
}

export function rankForCoins(coins) {
  let rank = RANKS[0];
  for (const r of RANKS) if (coins >= r.min) rank = r;
  return rank;
}
