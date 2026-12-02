# VERDANT — Seasons of the Hollow

A hand-painted gardening game for the make.fun *Make the best gardening game* bounty. It runs offline in a desktop
browser from its own static files: no build step, no library, no network request, no image or audio assets — every
crop, prop and sound is drawn or synthesised in the browser.

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/OpitMedia/verdant-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/OpitMedia/verdant-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

## The game

You keep the **Hollow**'s kitchen garden. Turn the soil, sow a packet of seed, water it, and wait while the season
turns. Eight crops — turnip, radish, pea, tomato, sunflower, pumpkin, beetroot and kale — each ripen through four
visible stages from sprout to harvest.

- **The beds** — six by four raised beds of dark turned earth, each with its own moisture, furrows and ripe markers.
- **The watering can** — always in the keeper's right hand. It holds twelve pours (twenty after the Copper Can) and
  is refilled at the well by the beds.
- **The seed satchel** — eight packets along the bottom of the screen, with the count of each seed you hold and the
  market price. Click a price to buy one.
- **The harvest basket** — what you have gathered, ready to sell at the market stall.
- **The Hollow Calendar** — the season, the day of the season, the weather, and the year's turn.
- **The Hollow Ledger** — a standing order from the village: deliver so much produce, get coins and seed back.

Crops grow at full speed in their own season and at half speed out of it (a quarter in winter), so a pumpkin sown in
Spring is an autumn crop. The **Glass Frame** lifts that penalty; **Rich Soil** ripens everything a day sooner; the
**Copper Can** holds more water; a **New Bed Row** opens more ground. Weather matters: rain waters the beds for you,
frost slows the tender crops, snow rests the soil.

## Controls

| Input | Action |
| --- | --- |
| Arrow keys / WASD | walk the keeper |
| Click a bed | work it with the held tool |
| `1` `2` `3` `4` | hoe, seed, watering can, harvest basket |
| `Q` / `E` | choose the seed to sow |
| `Z` | rest until dawn |
| `R` | refill the can at the well |
| `S` / `L` / `M` | save, load, mute |

## Running it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Open <http://localhost:8080> in a desktop browser (Chrome, Firefox or Safari) and press **Begin**.

To hand the entry in — write `game/`, the screenshots and `dossier.json` into an output directory:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Repository structure

```
main.ts                 # entrypoint: copies game/ and screenshots/, writes dossier.json
serve.ts                # local static server for play-testing
vendor/makefun-game.ts  # the kit's dossier library, unchanged
game/index.html         # the page a browser opens
game/src/config.js      # every tuning number, crop, palette and order
game/src/world.js       # the simulation: beds, moisture, growth, seasons, economy
game/src/render.js      # the world renderer: sky, hills, beds, crops, keeper, weather
game/src/art.js         # the hand-drawn sprites: crops, keeper, cottage, pond, props
game/src/seasons.js     # the seasonal and weather effects layer
game/src/ui.js          # the canvas HUD: calendar, ledger, purse, satchel, basket, tools
game/src/main.js        # the loop, the scenes and the input routing
game/src/input.js       # keyboard and mouse
game/src/audio.js       # procedural Web Audio sound
screenshots/            # authentic gameplay captures of this game
LICENSE                 # MIT
```

## License

MIT License — see [LICENSE](LICENSE).
<!-- end of README.md -->
