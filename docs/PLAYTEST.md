# Playtest Notes — Vampire Lane Survival

## How to run

Open `game/index.html` in a browser, or serve `game/` statically.

## Controls

- Mouse: aim · hold click or SPACE: fire
- 1-6: Gun / Knife / Chair / Dynamite / Pumpkin / Tomahawk
- Title: click or SPACE; keys 1-5 jump to a chapter
- Chapter clear: SPACE next, R restart · Lost: R retry, T title

## Expected experience

~4-7 minutes per chapter; melee weapons demand range discipline;
Pumpkin/Dynamite clear clusters; Spooky ends with a boss.

## Automated coverage

`game/tests/smoke.js` covers waves, kills, pickups, chapter clears,
boss win, stability.
