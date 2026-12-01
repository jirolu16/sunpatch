// SUNPATCH: the game loop and all the play. Owns the state, walks the gardener,
// applies tools to beds, runs the market, sleeps the day away and ends the year.

import {
  VIEW, GRID, GARDEN, PLOT, CROPS, START, UPGRADES,
  cropById, seasonForDay, rankForCoins,
} from './config.js';
import { createGarden, plantSeed, waterPlot, harvestPlot, shooPest, fertilizePlot, advanceGarden, plotAt } from './garden.js';
import { canPlantInSeason, isMature } from './crops.js';
import { makeForecast, weatherForDay } from './weather.js';
import { buySeed, buyUpgrade, sellAll, marketRows, basketValue, basketCount } from './market.js';
import { draw, plotAtPoint, BUTTONS } from './render.js';
import { createInput, consumeAny, consumeClick, endFrame, heldAny, KEYS } from './input.js';
import {
  unlockSound, playPlant, playWater, playHarvest, playCoin, playShoo,
  playDeny, playSleep, playMorning, startRain, stopRain, toggleMuted, isMuted,
} from './sound.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '7', 10) || 7;

const input = createInput(canvas);

function createState(seedValue) {
  const forecast = makeForecast(seedValue);
  const state = {
    seed: seedValue,
    screen: 'title',
    day: 1,
    coins: START.coins,
    seeds: { ...START.seeds },
    basket: { turnip: 0, carrot: 0, tomato: 0, sunflower: 0, pumpkin: 0, melon: 0 },
    plots: createGarden(),
    upgrades: { bigcan: false, scarecrow: false },
    fertilizer: 0,
    forecast,
    weatherToday: weatherForDay(forecast, 1),
    player: {
      x: GARDEN.x + 2 * (PLOT.w + PLOT.gap) + PLOT.w / 2,
      y: GARDEN.y + 3 * (PLOT.h + PLOT.gap) + PLOT.h / 2 + 40,
      tool: 'can', facing: 'right', moving: false, watering: 0,
    },
    selectedSeed: 'turnip',
    morning: null,
    stats: { earned: 0, spent: 0, sold: 0, perCrop: {} },
    floaters: [],
    message: '',
    messageT: 0,
    hover: null,
    mouse: { x: 0, y: 0 },
    marketRows: [],
    marketHit: [],
    sellHit: null,
    closeHit: null,
    morningHit: null,
    yearHit: null,
    helpHit: null,
    rained: false,
  };
  return state;
}

let state = createState(seed);
window.__game = state;

function say(text) {
  state.message = text;
  state.messageT = 3;
  if (statusEl) statusEl.textContent = text;
}

function floater(x, y, label, color) {
  state.floaters.push({ x, y, label, color, age: 0, life: 1.8 });
}

function plotCenter(col, row) {
  return {
    x: GARDEN.x + col * (PLOT.w + PLOT.gap) + PLOT.w / 2,
    y: GARDEN.y + row * (PLOT.h + PLOT.gap) + PLOT.h / 2,
  };
}

/** The plot the gardener stands nearest to, within reach. */
function nearestPlot() {
  let best = null;
  let bestD = 90;
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const c = plotCenter(col, row);
      const d = Math.hypot(c.x - state.player.x, c.y - state.player.y);
      if (d < bestD) {
        bestD = d;
        best = { col, row };
      }
    }
  }
  return best;
}

function useToolOn(col, row) {
  const plot = plotAt(state.plots, col, row);
  if (!plot) return;
  const centre = plotCenter(col, row);
  // A pest always goes first: click it off before anything else.
  if (plot.pest) {
    shooPest(plot);
    playShoo();
    floater(centre.x, centre.y - 20, 'Shooed!', '#8a5a2b');
    return;
  }
  const tool = state.player.tool;
  if (tool === 'seeds') {
    const crop = cropById(state.selectedSeed);
    if (!crop) return;
    if (!canPlantInSeason(crop.id, state.day)) {
      say(`${crop.name} only grows in ${crop.seasons.join(' / ')} — not ${seasonForDay(state.day).name}.`);
      playDeny();
      return;
    }
    if ((state.seeds[crop.id] ?? 0) <= 0) {
      say(`No ${crop.name} seeds left — buy more at the market (M).`);
      playDeny();
      return;
    }
    if (plantSeed(plot, crop.id) !== 'ok') {
      say('That bed is already planted.');
      playDeny();
      return;
    }
    state.seeds[crop.id] -= 1;
    playPlant();
    floater(centre.x, centre.y - 20, `Planted ${crop.name}`, '#3a6b2f');
  } else if (tool === 'can') {
    const n = waterPlot(state.plots, col, row, state.upgrades.bigcan);
    state.player.watering = 0.6;
    playWater();
    floater(centre.x, centre.y - 20, state.upgrades.bigcan ? `Watered a row (${n})` : 'Watered', '#2f6db0');
  } else {
    const got = harvestPlot(plot, state.basket);
    if (!got) {
      say(plot.crop ? 'Not ripe yet — keep it watered.' : 'Nothing to harvest here.');
      playDeny();
      return;
    }
    const crop = cropById(got);
    state.stats.perCrop[got] = (state.stats.perCrop[got] ?? 0) + 1;
    playHarvest();
    floater(centre.x, centre.y - 20, `+1 ${crop.name}`, crop.fruit);
  }
}

function cycleSeed(dir) {
  const ids = CROPS.map((c) => c.id);
  let i = ids.indexOf(state.selectedSeed);
  i = (i + dir + ids.length) % ids.length;
  state.selectedSeed = ids[i];
  const crop = cropById(ids[i]);
  say(`Planting: ${crop.name} — ${crop.seasons.join('/')} · ${crop.sellPrice}c each`);
}

function openMarket() {
  state.marketRows = marketRows(state);
  state.screen = 'market';
}

function sleepDay() {
  playSleep();
  const weather = weatherForDay(state.forecast, state.day);
  const summary = advanceGarden(state.plots, weather, state.day, state.upgrades.scarecrow);
  state.day += 1;
  if (state.day > 28) {
    state.screen = 'yearend';
    stopRain();
    return;
  }
  state.weatherToday = weatherForDay(state.forecast, state.day);
  state.morning = summary;
  state.screen = 'morning';
  playMorning();
  syncRain();
}

function syncRain() {
  if (state.weatherToday.weather === 'rain' && state.screen !== 'title') startRain();
  else stopRain();
}

function startNewYear() {
  const nextSeed = (state.seed + 101) % 2147483647;
  state = createState(nextSeed);
  window.__game = state;
  state.screen = 'play';
  syncRain();
}

function inRect(p, r) {
  return r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function handleClick(p) {
  unlockSound();
  if (state.screen === 'title') {
    state.screen = 'play';
    syncRain();
    return;
  }
  if (state.screen === 'market') {
    for (const hit of state.marketHit) {
      if (inRect(p, hit)) {
        const result = hit.row.kind === 'seed'
          ? buySeed(state, hit.row.id)
          : buyUpgrade(state, hit.row.id);
        if (result === 'ok') {
          playCoin();
          say(`Bought ${hit.row.name}.`);
          state.marketRows = marketRows(state);
        } else if (result === 'owned') {
          say('You already own that upgrade.');
          playDeny();
        } else {
          say('Not enough coins.');
          playDeny();
        }
        return;
      }
    }
    if (inRect(p, state.sellHit)) {
      if (basketCount(state) === 0) {
        say('The basket is empty — harvest something first.');
        playDeny();
        return;
      }
      const { earned, sold } = sellAll(state);
      playCoin();
      say(`Sold ${sold} crops for ${earned} coins!`);
      floater(480, 300, `+${earned}c`, '#8a6a1e');
      state.marketRows = marketRows(state);
      return;
    }
    if (inRect(p, state.closeHit)) {
      state.screen = 'play';
      return;
    }
    return;
  }
  if (state.screen === 'morning') {
    if (inRect(p, state.morningHit)) state.screen = 'play';
    return;
  }
  if (state.screen === 'yearend') {
    if (inRect(p, state.yearHit)) startNewYear();
    return;
  }
  if (state.screen === 'help') {
    if (inRect(p, state.helpHit)) state.screen = 'play';
    return;
  }
  // Play screen: top bar buttons first.
  for (const b of Object.values(BUTTONS)) {
    if (inRect(p, b)) {
      if (b === BUTTONS.market) openMarket();
      else if (b === BUTTONS.sleep) sleepDay();
      else if (b === BUTTONS.sound) {
        toggleMuted();
        say(isMuted() ? 'Sound off.' : 'Sound on.');
      } else if (b === BUTTONS.help) state.screen = 'help';
      return;
    }
  }
  // Hut and stall.
  if (p.x >= 30 && p.x <= 130 && p.y >= 480 && p.y <= 560) {
    sleepDay();
    return;
  }
  if (p.x >= 410 && p.x <= 550 && p.y >= 480 && p.y <= 560) {
    openMarket();
    return;
  }
  const hit = plotAtPoint(p.x, p.y);
  if (hit) useToolOn(hit.col, hit.row);
}

function update(dt) {
  state.mouse.x = input.mouse.x;
  state.mouse.y = input.mouse.y;
  state.hover = plotAtPoint(input.mouse.x, input.mouse.y);
  if (state.messageT > 0) state.messageT -= dt;
  if (state.player.watering > 0) state.player.watering -= dt;
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < f.life);

  // Drain the click queue each frame, so fast successive clicks all land.
  // Keys are handled first below (tools, market, sleep) so a click in the
  // same frame already uses the tool the key just selected.
  const drainClicks = () => {
    let click;
    while ((click = consumeClick(input)) !== null) handleClick(click);
  };

  if (state.screen === 'title') {
    drainClicks();
    if (consumeAny(input, ['Enter', ' '])) {
      unlockSound();
      state.screen = 'play';
      syncRain();
    }
    endFrame(input);
    return;
  }
  if (state.screen !== 'play') {
    // Modals: keyboard shortcuts still work.
    if (state.screen === 'market' && consumeAny(input, KEYS.market)) state.screen = 'play';
    if (state.screen === 'morning' && consumeAny(input, ['Enter', ' '])) state.screen = 'play';
    if (state.screen === 'yearend' && consumeAny(input, ['Enter', ' '])) startNewYear();
    if (state.screen === 'help' && (consumeAny(input, KEYS.help) || consumeAny(input, KEYS.close))) state.screen = 'play';
    drainClicks();
    endFrame(input);
    return;
  }

  // Tools.
  if (consumeAny(input, KEYS.toolSeeds)) { state.player.tool = 'seeds'; say('Seeds — pick a crop with Q/E, then click a bed.'); }
  if (consumeAny(input, KEYS.toolCan)) { state.player.tool = 'can'; say('Watering can — click a bed to water it.'); }
  if (consumeAny(input, KEYS.toolHands)) { state.player.tool = 'hands'; say('Harvest hands — click a ripe crop to pick it.'); }
  const cycled = consumeAny(input, KEYS.cycleSeed);
  if (cycled) cycleSeed(cycled === 'e' || cycled === 'E' ? 1 : -1);
  if (consumeAny(input, KEYS.market)) openMarket();
  if (consumeAny(input, KEYS.sleep)) sleepDay();
  if (consumeAny(input, KEYS.help)) state.screen = 'help';
  if (consumeAny(input, KEYS.sound)) {
    toggleMuted();
    say(isMuted() ? 'Sound off.' : 'Sound on.');
  }
  if (consumeAny(input, KEYS.use)) {
    const near = nearestPlot();
    if (near) useToolOn(near.col, near.row);
  }
  // Fertilizer: F feeds the nearest planted bed.
  if (consumeAny(input, ['f', 'F'])) {
    const near = nearestPlot();
    const plot = near ? plotAt(state.plots, near.col, near.row) : null;
    if (state.fertilizer <= 0) {
      say('No fertilizer — buy a sack at the market.');
      playDeny();
    } else if (!plot || !plot.crop) {
      say('Stand by a planted bed to fertilize it.');
      playDeny();
    } else if (fertilizePlot(plot)) {
      state.fertilizer -= 1;
      playPlant();
      say('Fertilized! This bed grows twice as fast.');
    } else {
      say('That bed is already fertilized.');
      playDeny();
    }
  }

  // Clicks land after the keys above, so they use the freshly chosen tool.
  drainClicks();

  // Walking.
  const speed = 230;
  let dx = 0;
  let dy = 0;
  if (heldAny(input, KEYS.left)) dx -= 1;
  if (heldAny(input, KEYS.right)) dx += 1;
  if (heldAny(input, KEYS.up)) dy -= 1;
  if (heldAny(input, KEYS.down)) dy += 1;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    state.player.x += (dx / len) * speed * dt;
    state.player.y += (dy / len) * speed * dt;
    state.player.x = Math.max(24, Math.min(580, state.player.x));
    state.player.y = Math.max(66, Math.min(545, state.player.y));
    state.player.facing = dx < 0 ? 'left' : dx > 0 ? 'right' : state.player.facing;
    state.player.moving = true;
  } else {
    state.player.moving = false;
  }

  endFrame(input);
}

let last = performance.now();
let started = performance.now();
let ready = false;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = (now - started) / 1000;
  update(dt);
  draw(ctx, state, t);
  if (!ready) {
    ready = true;
    window.__ready = true;
  }
  requestAnimationFrame(frame);
}

// Screenshot staging runs the real rules before the first frame.
if (shotName) {
  state.screen = 'play';
  stageShot(shotName, state);
  syncRain();
}

requestAnimationFrame(frame);
