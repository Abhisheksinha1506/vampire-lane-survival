# Game Design

## Inferred structure

Halloween-themed chapter shooter: fixed arenas, destructible
cover, weapon pickups, boss fights (Theatre phantom in Ghost town,
Vampire Master in the Church), and a finale in the Spooky farm.

## The

- **Enemy taxonomy** — shambling walkers, fast runners, flying
  witches and ring wraiths, ground spiders/snakes/knife-zombies.
- **Bosses** — Theatre (sweeping dives) and Vampire Master
  (summons the horde), chosen at random in the finale.
- **Weapons** — Gun (infinite), Knife (short-range melee arc),
  Chair (mid-range knockback), Dynamite (ground AoE), Pumpkin
  (lobbed AoE + burn), Tomahawk (piercing). Pickups drop from
  kills and auto-equip; keys 1-6 switch.
- **Ranges/piercing** — melee and thrown weapons use travel-range
  limits; Tomahawk pierces up to three targets.

## What was invented

All numbers — HP, damage, fire rates, ranges, wave sizes, drop
rates — are original tuning. Enemy behaviors beyond fly/ground/
erratic/tanky/boss flags are simplified.

## Verification

`game/tests/smoke.js` — spawn/wave flow, kill scoring, pickups,
all five chapter clears via bot including the boss, 120s soak.
