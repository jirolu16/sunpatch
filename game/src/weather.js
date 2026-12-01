// Weather and the year for SUNPATCH: a seeded 28-day forecast, one weather per
// day, weighted by season, plus the season and calendar helpers the HUD reads.

import { TOTAL_DAYS, WEATHERS, seasonForDay } from './config.js';
import { makeRng, randPick } from './random.js';

// Base weights per season: spring is changeable, summer is dry, autumn is
// rainy, winter is mostly cloudy with a little rain.
const SEASON_WEIGHTS = {
  spring: { sunny: 0.34, cloudy: 0.32, rain: 0.28, drought: 0.06 },
  summer: { sunny: 0.42, cloudy: 0.24, rain: 0.16, drought: 0.18 },
  autumn: { sunny: 0.26, cloudy: 0.3, rain: 0.36, drought: 0.08 },
  winter: { sunny: 0.22, cloudy: 0.44, rain: 0.26, drought: 0.08 },
};

function pickWeather(rng, seasonId) {
  const weights = SEASON_WEIGHTS[seasonId] ?? SEASON_WEIGHTS.spring;
  const bag = [];
  for (const [id, w] of Object.entries(weights)) {
    const count = Math.round(w * 100);
    for (let i = 0; i < count; i += 1) bag.push(id);
  }
  return randPick(rng, bag);
}

/**
 * The full 28-day forecast for one year, from a seed. Each entry is
 * { day, season, weather } where weather is a WEATHERS entry with its id.
 * The same seed always gives the same year, so screenshots are stable.
 */
export function makeForecast(seed) {
  const rng = makeRng(seed);
  const forecast = [];
  let droughtRun = 0;
  for (let day = 1; day <= TOTAL_DAYS; day += 1) {
    const season = seasonForDay(day);
    let id = pickWeather(rng, season.id);
    // Never more than two drought days in a row: a longer dry spell would
    // stall every bed at once and stop being a choice.
    if (id === 'drought') {
      droughtRun += 1;
      if (droughtRun > 2) {
        const milder = ['sunny', 'cloudy', 'rain'];
        id = milder[Math.floor(rng() * milder.length)];
        droughtRun = 0;
      }
    } else {
      droughtRun = 0;
    }
    forecast.push({ day, season: season.id, weather: id, ...WEATHERS[id] });
  }
  return forecast;
}

/** The forecast entry for `day` (1-based). */
export function weatherForDay(forecast, day) {
  return forecast[Math.min(forecast.length - 1, Math.max(0, day - 1))];
}

/** The next `count` forecast entries starting at `day`, for the calendar. */
export function forecastFrom(forecast, day, count) {
  return forecast.slice(day - 1, day - 1 + count);
}

/** True when today's weather waters every bed (rain). */
export function watersBeds(entry) {
  return entry.weather === 'rain';
}
