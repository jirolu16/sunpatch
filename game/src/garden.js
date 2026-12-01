// The garden beds for SUNPATCH: a 6 by 4 grid of plots and every action on
// them: planting, watering, harvesting, pests, and the overnight step.

import { GRID, PEST, cropById } from './config.js';
import { growOneDay, isMature } from './crops.js';
import { makeRng, randChance } from './random.js';
import { watersBeds } from './weather.js';

/** A fresh empty plot. */
export function emptyPlot() {
  return {
    crop: null, progress: 0, water: 0.25,
    pest: false, pestDays: 0, fertilized: false,
  };
}

/** A fresh garden: GRID.cols by GRID.rows empty plots. */
export function createGarden() {
  const plots = [];
  for (let i = 0; i < GRID.cols * GRID.rows; i += 1) plots.push(emptyPlot());
  return plots;
}

export function plotAt(plots, col, row) {
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return null;
  return plots[row * GRID.cols + col];
}

export function plotIndex(col, row) {
  return row * GRID.cols + col;
}

/** Plant `cropId` on `plot` when it is empty. Returns 'ok' or a reason. */
export function plantSeed(plot, cropId) {
  if (!plot) return 'no-plot';
  if (plot.crop) return 'occupied';
  if (!cropById(cropId)) return 'no-crop';
  plot.crop = cropId;
  plot.progress = 0;
  plot.water = Math.max(plot.water, 0.3);
  plot.pest = false;
  plot.pestDays = 0;
  return 'ok';
}

/**
 * Water `plot` (or its whole row when `bigCan` is on). Returns how many plots
 * were watered. A dry bed gains 0.55 moisture; rain already did the job.
 */
export function waterPlot(plots, col, row, bigCan) {
  let watered = 0;
  const targets = [];
  if (bigCan) {
    for (let c = 0; c < GRID.cols; c += 1) targets.push([c, row]);
  } else {
    targets.push([col, row]);
  }
  for (const [c, r] of targets) {
    const plot = plotAt(plots, c, r);
    if (!plot) continue;
    plot.water = Math.min(1, plot.water + 0.55);
    watered += 1;
  }
  return watered;
}

/** Harvest a mature crop from `plot` into `basket`. Returns the crop id or null. */
export function harvestPlot(plot, basket) {
  if (!plot || !plot.crop || !isMature(plot.progress)) return null;
  const id = plot.crop;
  basket[id] = (basket[id] ?? 0) + 1;
  plot.crop = null;
  plot.progress = 0;
  plot.water = 0.25;
  plot.pest = false;
  plot.pestDays = 0;
  plot.fertilized = false;
  return id;
}

/** Shoo the pest off `plot`. Returns true when a pest was there. */
export function shooPest(plot) {
  if (!plot || !plot.pest) return false;
  plot.pest = false;
  plot.pestDays = 0;
  return true;
}

/** Feed `plot` with fertilizer: it grows twice as fast until mature. */
export function fertilizePlot(plot) {
  if (!plot || !plot.crop || plot.fertilized) return false;
  plot.fertilized = true;
  return true;
}

/** Count of plots holding a crop at `stage` (0..3). */
export function countAtStage(plots, stage) {
  let n = 0;
  for (const p of plots) {
    if (!p.crop) continue;
    const s = p.progress >= 1 ? 3 : Math.min(3, Math.floor(p.progress * 4));
    if (s === stage) n += 1;
  }
  return n;
}

/** Count of mature crops waiting to be harvested. */
export function countMature(plots) {
  return plots.filter((p) => p.crop && isMature(p.progress)).length;
}

/**
 * Advance the garden one night: rain waters everything, every crop grows (or
 * stalls dry), pests arrive and nibble. Returns a summary of what happened:
 * { grew, matured, pests, eaten }.
 */
export function advanceGarden(plots, weatherEntry, day, scarecrow) {
  const summary = { grew: 0, matured: 0, pests: 0, eaten: 0 };
  if (watersBeds(weatherEntry)) {
    for (const p of plots) p.water = 1;
  }
  for (const plot of plots) {
    if (!plot.crop) continue;
    const before = plot.progress;
    growOneDay(plot, weatherEntry);
    if (plot.progress > before) summary.grew += 1;
    if (before < 1 && plot.progress >= 1) summary.matured += 1;
  }
  // Pests: one roll per planted bed, halved by the scarecrow.
  const rng = makeRng(day * 7919 + 13);
  const chance = PEST.baseChance * (scarecrow ? 0.5 : 1);
  for (const plot of plots) {
    if (!plot.crop || plot.pest) continue;
    if (randChance(rng, chance)) {
      plot.pest = true;
      plot.pestDays = 0;
      summary.pests += 1;
    }
  }
  // Pests left alone eat the crop after PEST.eatDays days.
  for (const plot of plots) {
    if (!plot.pest || !plot.crop) continue;
    plot.pestDays += 1;
    if (plot.pestDays >= PEST.eatDays) {
      plot.crop = null;
      plot.progress = 0;
      plot.pest = false;
      plot.pestDays = 0;
      summary.eaten += 1;
    }
  }
  return summary;
}
