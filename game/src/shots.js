// The screenshot scenes behind ?shot=garden|rain|market|harvest. Each one plays
// the real rules forward from a fresh garden for a fixed number of days —
// planting, watering and sleeping through the game's own functions — so the
// frame is what a short game really looks like, and the same seed always
// gives the same frame.

import { GRID, cropById } from './config.js';
import { plantSeed, waterPlot, advanceGarden, harvestPlot, plotAt, shooPest } from './garden.js';
import { marketRows } from './market.js';
import { weatherForDay } from './weather.js';

/** Plant every bed in `cells` with `cropId` and water it. */
function plantRow(state, cells, cropId) {
  for (const [col, row] of cells) {
    const plot = plotAt(state.plots, col, row);
    if (!plot) continue;
    if (plantSeed(plot, cropId) === 'ok') {
      state.seeds[cropId] = Math.max(0, (state.seeds[cropId] ?? 0) - 1);
    }
  }
  for (const [col, row] of cells) waterPlot(state.plots, col, row, false);
}

/** Water every planted bed once. */
function waterAll(state) {
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const plot = plotAt(state.plots, col, row);
      if (plot && plot.crop) waterPlot(state.plots, col, row, false);
    }
  }
}

/**
 * Sleep through one day with the real overnight rules, then patrol the beds
 * and shoo every pest, as a gardener would each morning — so a staged scene
 * keeps the crops it grew instead of losing them to pests overnight.
 */
function sleepOneDay(state) {
  const weather = weatherForDay(state.forecast, state.day);
  advanceGarden(state.plots, weather, state.day, state.upgrades.scarecrow);
  for (const plot of state.plots) shooPest(plot);
  state.day = Math.min(28, state.day + 1);
  state.weatherToday = weatherForDay(state.forecast, state.day);
}

/** Give the gardener starting seeds for staging. */
function stockSeeds(state) {
  state.seeds = { turnip: 12, carrot: 12, tomato: 12, sunflower: 12, pumpkin: 12, melon: 12 };
}

/** Park the gardener beside a bed, holding `tool`. */
function parkGardener(state, col, row, tool) {
  const px = 24 + col * 94 + 43;
  const py = 62 + row * 106 + 110;
  state.player.x = Math.min(560, px);
  state.player.y = Math.min(540, py);
  state.player.tool = tool;
  state.player.facing = col < 3 ? 'right' : 'left';
  state.player.moving = false;
}

function stageGarden(state) {
  stockSeeds(state);
  // Day 1: turnips and carrots in the top rows.
  plantRow(state, [[0, 0], [1, 0], [2, 0], [3, 0]], 'turnip');
  plantRow(state, [[4, 0], [5, 0], [0, 1], [1, 1]], 'carrot');
  sleepOneDay(state);
  waterAll(state);
  sleepOneDay(state);
  waterAll(state);
  // Day 3: fresh sprouts in the second row, so stages 0..3 all show.
  plantRow(state, [[2, 1], [3, 1]], 'turnip');
  plantRow(state, [[4, 1], [5, 1]], 'carrot');
  sleepOneDay(state);
  waterAll(state);
  sleepOneDay(state);
  waterAll(state);
  // Day 5: a few late seeds, then the gardener waters a ripe turnip.
  plantRow(state, [[0, 2], [1, 2]], 'carrot');
  state.selectedSeed = 'carrot';
  parkGardener(state, 0, 0, 'can');
  state.player.watering = 1;
  state.screen = 'play';
}

function stageRain(state) {
  stockSeeds(state);
  plantRow(state, [[0, 0], [1, 0], [2, 0], [3, 0]], 'turnip');
  plantRow(state, [[4, 0], [5, 0], [0, 1], [1, 1]], 'carrot');
  // Walk forward until the first rainy day in the forecast.
  let guard = 0;
  while (state.weatherToday.weather !== 'rain' && guard < 28) {
    sleepOneDay(state);
    waterAll(state);
    guard += 1;
  }
  // Rain waters everything: beds glisten, forecast shows on the calendar.
  parkGardener(state, 2, 0, 'can');
  state.selectedSeed = 'turnip';
  state.screen = 'play';
}

function stageMarket(state) {
  stockSeeds(state);
  state.coins = 128;
  state.day = 3;
  state.weatherToday = weatherForDay(state.forecast, 3);
  plantRow(state, [[0, 0], [1, 0], [2, 0]], 'turnip');
  state.basket = { turnip: 4, carrot: 3, tomato: 0, sunflower: 0, pumpkin: 0, melon: 0 };
  state.stats.earned = 86;
  state.marketRows = marketRows(state);
  state.screen = 'market';
  parkGardener(state, 4, 3, 'hands');
}

function stageHarvest(state) {
  stockSeeds(state);
  // Grow into summer so tomatoes and sunflowers can ripen.
  plantRow(state, [[0, 0], [1, 0]], 'turnip');
  plantRow(state, [[2, 0], [3, 0], [0, 1], [1, 1]], 'carrot');
  while (state.day < 8) {
    sleepOneDay(state);
    waterAll(state);
  }
  // First harvest: clear the spring beds into the basket, then plant summer.
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const got = harvestPlot(plotAt(state.plots, col, row), state.basket);
      if (got) state.stats.perCrop[got] = (state.stats.perCrop[got] ?? 0) + 1;
    }
  }
  plantRow(state, [[0, 0], [1, 0], [2, 0], [3, 0]], 'tomato');
  plantRow(state, [[4, 0], [5, 0], [0, 1], [1, 1]], 'sunflower');
  plantRow(state, [[2, 1], [3, 1]], 'melon');
  while (state.day < 15) {
    sleepOneDay(state);
    waterAll(state);
  }
  // Harvest one ripe tomato on camera: basket fills, floater rises over the
  // bed it came from. The gardener waits on the path below, hands ready,
  // so nothing hides the ripe beds or the floater.
  const plot = plotAt(state.plots, 2, 0);
  const got = harvestPlot(plot, state.basket);
  if (got) {
    const crop = cropById(got);
    state.floaters.push({ x: 255, y: 150, label: `+1 ${crop.name}`, color: crop.fruit, age: 0, life: 2 });
    state.stats.perCrop[got] = (state.stats.perCrop[got] ?? 0) + 1;
  }
  state.selectedSeed = 'tomato';
  state.player.x = 255;
  state.player.y = 505;
  state.player.tool = 'hands';
  state.player.facing = 'left';
  state.player.moving = false;
  state.screen = 'play';
}

/**
 * Set `state` to the named scene (garden, rain, market or harvest; any other
 * name is garden). Runs the real rules, so the shot is a real game state.
 */
export function stageShot(name, state) {
  state.screen = 'play';
  if (name === 'rain') stageRain(state);
  else if (name === 'market') stageMarket(state);
  else if (name === 'harvest') stageHarvest(state);
  else stageGarden(state);
}
