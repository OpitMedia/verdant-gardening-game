# VERDANT — Seasons of the Hollow

A premium atmospheric gardening game for the make.fun Best Gardening Game bounty. Play offline in a desktop browser: till beds, plant seeds, water crops, watch them grow through the seasons, and harvest.

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/OpitMedia/verdant-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/OpitMedia/verdant-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

## Gameplay

- **Till** garden beds to prepare the soil
- **Plant** seeds — turnips, carrots, cabbages, pumpkins — each with seasonal preferences
- **Water** crops with your watering can to keep soil moist
- **Harvest** mature crops for coins and seed rewards
- Follow the **season calendar** — Spring, Summer, Autumn, Winter
- Complete **garden orders** for bonus rewards
- **Upgrade** your watering can and **expand** your garden

## Controls

- Arrow keys / WASD — move
- **T** — till soil
- **P** — plant selected seed
- **W** — water crops
- **H** — harvest mature crops
- **1-4** — select seed type
- **U** — upgrade watering can
- **X** — expand garden beds
- **S** — save / **L** — load / **R** — reset
- **M** — toggle audio

## Repository structure

```
main.ts              # Entry point: writes game/, screenshots/, dossier.json to /output
vendor/makefun-game.ts  # Vendored make.fun dossier library (unchanged from kit)
game/index.html      # Game entry point
game/src/            # Game source: config, input, world, render, audio
screenshots/         # 4 authentic gameplay screenshots
LICENSE              # MIT license
serve.ts             # Local development server
```

## License

MIT License
