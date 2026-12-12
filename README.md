# Vampire Lane Survival

![Concept art: On Halloween night a hunter hurls a flaming pumpkin at zombies outside a crooked church, a witch overhead.](docs/concept-art.svg)

Five Halloween chapters of monsters, six improvised weapons and a vampire at the end.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://vampire-lane-survival.vercel.app

## Features

- **Five chapters** — Tutorial, Forest, Ghost town, Church, and
  Spooky farm, each with its own palette and wave table.
- **Six weapons** — Gun (infinite), Knife (short-range arc), Chair
  (mid-range), Dynamite (ground AoE), Pumpkin (lobbed AoE + burn),
  Tomahawk (piercing). Pickups drop from kills and auto-equip;
  keys 1-6 switch.
- **Boss finale** — Spooky farm spawns the Theatre phantom
  (sweeping dives) or the Vampire Master (summons adds).
- **Headless-testable sim** — pure JS core; `tests/smoke.js` plays
  full chapters without a browser.
- **Zero dependencies** — plain HTML5 canvas and vanilla JS.

## How to play / controls

Open `game/index.html` directly in any modern browser — no server
required.

| Action | Control |
|---|---|
| Aim | Mouse |
| Fire | Hold left mouse button or SPACE |
| Switch weapon | 1 Gun, 2 Knife, 3 Chair, 4 Dynamite, 5 Pumpkin, 6 Tomahawk |
| Start / continue | Click or SPACE on title and chapter-clear screens |
| Restart chapter | R |
| Back to title | T |

On the title screen, keys 1-5 jump straight to a chapter.

## Getting started

1. Clone or download this repository.
2. Open `game/index.html` in a browser, or run
   `python3 -m http.server` inside `game/` and visit
   `http://localhost:8000`.
3. Click to start at the Tutorial chapter, or press 5 for Spooky.

To verify the simulation without a browser:

```
node game/tests/smoke.js
```

To lint all JavaScript:

```
for f in game/js/*.js game/tests/*.js; do node --check "$f"; done
```

## Game content

Each chapter runs a wave director: mixed enemy packs spawn over
time, tougher families appear in later waves, and the chapter ends
when the final wave is cleared. The Spooky chapter adds a boss
after its waves. Weapons matter — melee and thrown arms have
travel ranges, Dynamite and Pumpkin detonate for area damage,
Tomahawk pierces multiple targets, and all limited-ammo weapons
replenish via pickups.

Score accumulates per kill; the end screen rates the full run
against the sum of chapter pars.

## Project structure

```
game/            Playable browser game (static site)
  index.html     Entry point
  css/style.css  Page styling
  js/data.js     Chapters, weapons, enemy taxonomy, palettes
  js/sim.js      Pure simulation core (GF_SIM.step)
  js/render.js   Canvas renderer
  js/game.js     Mouse/keyboard shell and chapter flow
  tests/smoke.js Headless Node smoke test
wiki/            Documentation wiki (open wiki/index.html)
  01-overview.md … 05-faq.md
docs/            Build plan, playtest notes, known issues
TITLE.txt        Canonical game title
DESCRIPTION.txt  One-line repo description
TOPICS.txt       GitHub topics
LICENSE          MIT license
TODO.md          Future work
BUILD_COMMANDS.txt  Lint/smoke commands used by the build gate
```

## Roadmap / known issues

See `docs/KNOWN_ISSUES.md` and `TODO.md`. Highlights: all balance
values are invented, destructible/active map layers are not yet
implemented, the Vampire Master's two forms are not modeled, and
there is no save persistence.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.
