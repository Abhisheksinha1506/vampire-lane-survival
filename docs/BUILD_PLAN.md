# Build Plan — Vampire Lane Survival

## Architecture

Vanilla JS static site.

- `js/data.js` — 5 chapters, 6 weapons, 9 enemy types, palettes
- `js/sim.js` — wave director, enemy AI, ranged/melee/AoE/pierce
  projectiles, pickups, boss patterns, win/lose
- `js/render.js` — canvas renderer, zombie/witch/spider/snake
  silhouettes, per-chapter palettes
- `js/game.js` — mouse/keyboard shell
- `tests/smoke.js` — headless Node test

## Design decisions

- Weapon `range` + `pierce` fields added vs. the sibling to support
  knife/chair melee arcs and tomahawk piercing.
- Boss selection randomized between Theatre and Vampire Master.
- All stats invented.

## Verification

`node game/tests/smoke.js` — spawn flow, kills, pickups, all five
chapter clears incl. boss, 120s soak.
