# SUNPATCH — a season in the garden

[![Best Gardening Game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Rank](https://make.fun/bounty/best-gardening-game-20261201-2200/jirolu16/sunpatch/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Reward](https://make.fun/bounty/best-gardening-game-20261201-2200/jirolu16/sunpatch/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A cozy season-long gardening game. You are Pip, the gardener of a little patch
of earth: plant seeds, keep the beds watered, shoo the pests, harvest what
ripens and sell it at the market stall — through four seasons and 28 days,
until winter closes the year.

## What's inside

6 crops, 4 growth stages, 4 seasons, 28 days, 4 weathers, 3 upgrades.

- **6 crops** (turnip, carrot, tomato, sunflower, pumpkin, melon), each with its
  own grow time, water need and sell price, and some locked to one season.
- **4 growth stages** per crop, drawn from seed to ripe.
- **4 seasons of 7 days** (28 days), with a day that advances when you sleep
  at the hut or press N, and a morning summary of what grew overnight.
- **4 weathers** (sunny, cloudy, rain that waters everything, drought that
  dries beds fast) from a seeded forecast shown on the calendar.
- **3 upgrades** at the market: a big watering can that waters a whole row,
  fertilizer that doubles one bed's growth, and a scarecrow that halves pests.
- Pests that move in overnight and must be clicked off before they eat a crop,
  a seed pouch and harvest basket for inventory, coins, and a year-end summary
  with a gardener rank.

## How to play

Open `game/index.html` in desktop Chrome, or run `node serve.ts` and open
http://localhost:8080.

- Walk with WASD or the arrow keys.
- `1` seeds, `2` watering can, `3` harvest hands. `Q`/`E` picks which seed.
- Click a bed to use the tool on it, or stand beside a bed and press Space.
- `F` feeds the nearest planted bed with fertilizer (buy a sack first).
- `M` opens the market stall: buy seeds and upgrades, sell your harvest.
- `N` sleeps: the day ends, crops grow or stall, pests arrive, and morning
  brings a summary. `H` shows help, `U` toggles sound.
- Goal: earn as many coins as you can before the 28th day ends.

## Development

- `node smoke.mjs` plays the real game headless (plant, water, sleep, harvest,
  buy, sell) and fails on any page error.
- `node capture.mjs` renders the four staged scenes from `shots.json` into
  `screenshots/` as 960x600 JPEGs (ffmpeg `-q:v 3`, each under 256 KiB).
- `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` builds the dossier;
  run it twice and the dossier bytes must be identical.

## How it is put together

Plain ES modules under `game/src/`, one clear job each: `config` (numbers and
catalogues), `random` (seeded RNG), `input` (keyboard and mouse), `sound`
(synthesized WebAudio), `crops` (growth rules), `weather` (seeded forecast),
`garden` (beds, pests, overnight step), `market` (buying and selling),
`render` (all canvas drawing), `shots` (staged screenshot scenes) and `main`
(the loop and the play). No libraries, no network requests, no build step.
`main.ts` hands the game in with the vendored make.fun library, `serve.ts` is
a tiny static server for local play, and `shots.json` lists the four staged
screenshots in `screenshots/`.

Built by [@j12o](https://make.fun/@j12o) for the [best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200). Referral code: [77d34c9m](https://make.fun/r/77d34c9m).
