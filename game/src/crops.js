// Crop rules for SUNPATCH: what a crop is, how it grows, and when it may be
// planted. Growth is a 0..1 progress; the visible stage is progress times 4.

import { CROPS, cropById, seasonForDay } from './config.js';

export const STAGE_COUNT = 4;
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature'];

/** Visible growth stage (0..3) of a plot from its progress 0..1. */
export function stageOf(progress) {
  if (progress >= 1) return 3;
  return Math.min(3, Math.floor(progress * STAGE_COUNT));
}

export function stageName(progress) {
  return STAGE_NAMES[stageOf(progress)];
}

/** True when the crop is fully grown and ready to harvest. */
export function isMature(progress) {
  return progress >= 1;
}

/** True when `cropId` may be planted on `day` (season lock). */
export function canPlantInSeason(cropId, day) {
  const crop = cropById(cropId);
  if (!crop) return false;
  return crop.seasons.includes(seasonForDay(day).id);
}

/** Crops the player may plant on `day`, in catalogue order. */
export function plantableCrops(day) {
  return CROPS.filter((c) => canPlantInSeason(c.id, day));
}

/**
 * One day of growth for a plot. `weather` is the day's weather entry from
 * weather.js. Returns how much progress the crop gained (0 when dry).
 * A dry bed stalls; a watered bed grows by 1/growDays times weather and
 * fertilizer. Moisture falls by the day's drying rate.
 */
export function growOneDay(plot, weather) {
  if (!plot.crop) return 0;
  const crop = cropById(plot.crop);
  if (!crop) return 0;
  const wasWet = plot.water >= crop.waterNeed * 0.5;
  let gained = 0;
  if (wasWet) {
    gained = (1 / crop.growDays) * weather.growth;
    if (plot.fertilized) gained *= 2;
    plot.progress = Math.min(1, plot.progress + gained);
  }
  plot.water = Math.max(0, plot.water - weather.dry);
  if (plot.fertilized && plot.progress >= 1) plot.fertilized = false;
  return gained;
}

/**
 * Whole watered days left before `plot`'s crop ripens (0 when it is ripe).
 * Nominal: it assumes the bed stays watered, so a dry bed takes longer.
 */
export function daysLeftToMature(plot) {
  if (!plot.crop || plot.progress >= 1) return 0;
  const crop = cropById(plot.crop);
  if (!crop) return 0;
  return Math.max(1, Math.ceil((1 - plot.progress) * crop.growDays));
}

/** Coins one harvested crop of `cropId` sells for. */
export function sellPriceOf(cropId) {
  const crop = cropById(cropId);
  return crop ? crop.sellPrice : 0;
}

/** Seeds of `cropId` cost this many coins each. */
export function seedCostOf(cropId) {
  const crop = cropById(cropId);
  return crop ? crop.seedCost : 0;
}
