// The market stall for SUNPATCH: buying seeds and upgrades, selling the
// harvest, and the running totals the year-end summary reports.

import { CROPS, UPGRADES, cropById, seasonForDay } from './config.js';
import { sellPriceOf, seedCostOf } from './crops.js';

/** Buy one seed of `cropId`. Returns 'ok' or a reason. */
export function buySeed(state, cropId) {
  const crop = cropById(cropId);
  if (!crop) return 'no-crop';
  const cost = seedCostOf(cropId);
  if (state.coins < cost) return 'no-coins';
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  state.stats.spent += cost;
  return 'ok';
}

/** Buy one upgrade by id. Returns 'ok', 'owned' or a reason. */
export function buyUpgrade(state, upgradeId) {
  const upgrade = UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade) return 'no-upgrade';
  if (upgradeId === 'fertilizer') {
    if (state.coins < upgrade.cost) return 'no-coins';
    state.coins -= upgrade.cost;
    state.fertilizer += 1;
    state.stats.spent += upgrade.cost;
    return 'ok';
  }
  if (state.upgrades[upgradeId]) return 'owned';
  if (state.coins < upgrade.cost) return 'no-coins';
  state.coins -= upgrade.cost;
  state.upgrades[upgradeId] = true;
  state.stats.spent += upgrade.cost;
  return 'ok';
}

/** Sell every harvested crop in the basket. Returns coins earned. */
export function sellAll(state) {
  let earned = 0;
  let sold = 0;
  for (const crop of CROPS) {
    const n = state.basket[crop.id] ?? 0;
    if (n <= 0) continue;
    earned += n * sellPriceOf(crop.id);
    sold += n;
    state.basket[crop.id] = 0;
  }
  state.coins += earned;
  state.stats.earned += earned;
  state.stats.sold += sold;
  return { earned, sold };
}

/** Coins the whole basket would sell for right now. */
export function basketValue(state) {
  let value = 0;
  for (const crop of CROPS) {
    value += (state.basket[crop.id] ?? 0) * sellPriceOf(crop.id);
  }
  return value;
}

/** Seeds in the pouch, total count. */
export function seedCount(state) {
  return Object.values(state.seeds).reduce((a, b) => a + b, 0);
}

/** Harvested crops in the basket, total count. */
export function basketCount(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}

/** Market rows for the stall panel: seeds in season now first, then upgrades. */
export function marketRows(state) {
  const season = seasonForDay(state.day).id;
  const rows = [];
  const inSeason = CROPS.filter((c) => c.seasons.includes(season));
  const outOfSeason = CROPS.filter((c) => !c.seasons.includes(season));
  for (const crop of [...inSeason, ...outOfSeason]) {
    rows.push({
      kind: 'seed', id: crop.id, name: crop.name,
      cost: crop.seedCost, inSeason: crop.seasons.includes(season),
      owned: state.seeds[crop.id] ?? 0, blurb: crop.blurb,
    });
  }
  for (const upgrade of UPGRADES) {
    const owned = upgrade.id === 'fertilizer'
      ? state.fertilizer
      : (state.upgrades[upgrade.id] ? 1 : 0);
    rows.push({
      kind: 'upgrade', id: upgrade.id, name: upgrade.name,
      cost: upgrade.cost, inSeason: true, owned, blurb: upgrade.blurb,
    });
  }
  return rows;
}
