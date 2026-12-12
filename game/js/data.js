/*
   Built on recovered VampireLaneSurvival.rpf path strings: chapters
   Tutorial/Forest/Ghost_town/Church/Spooky, enemy models (human/woman
   zombies, knife zombies, close-attack, ring, snake, spider, witch,
   bosses Theatre + Vampire_Master), weapons Bullet/Knife/Chair/
   Dynamite/Pumpkin/Tomahawk(+Red/Green anaglyph variants). */
(function (root) {
  "use strict";

  const DATA = {
    title: "Vampire Lane Survival",
    subtitle: "Five nights of Halloween trouble",
    arena: { w: 960, h: 600 },
    chapters: [
      { id: "tutorial", name: "TUTORIAL",    pal: "forest",   waves: 2, par: 200 },
      { id: "forest",   name: "FOREST",      pal: "forest",   waves: 3, par: 400 },
      { id: "ghost",    name: "GHOST TOWN",  pal: "ghost",    waves: 4, par: 600 },
      { id: "church",   name: "CHURCH",      pal: "church",   waves: 5, par: 850 },
      { id: "spooky",   name: "SPOOKY FARM", pal: "spooky",   waves: 6, par: 1100, boss: true }
    ],
    weapons: {
      bullet:   { name: "Gun",       dmg: 26, rof: 3.2, ammo: Infinity, speed: 800, spread: 0.02, range: 900, color: "#ffe9a0" },
      knife:    { name: "Knife",     dmg: 55, rof: 1.6, ammo: 40,       speed: 700, spread: 0.03, range: 190, color: "#d8d8e0" },
      chair:    { name: "Chair",     dmg: 38, rof: 2.0, ammo: 30,       speed: 520, spread: 0.08, range: 320, color: "#c8a23c", knock: true },
      dynamite: { name: "Dynamite",  dmg: 80, rof: 0.7, ammo: 8,        speed: 420, spread: 0.0,  range: 700, color: "#c0392b", aoe: 100 },
      pumpkin:  { name: "Pumpkin",   dmg: 60, rof: 0.9, ammo: 10,       speed: 460, spread: 0.04, range: 600, color: "#ff8a2a", aoe: 60, burn: true },
      tomahawk: { name: "Tomahawk",  dmg: 45, rof: 1.8, ammo: 25,       speed: 900, spread: 0.0,  range: 800, color: "#9a8fb0", pierce: 3 }
    },
    startWeapon: "bullet",
    enemies: {
      walker:   { hp: 45,  speed: 42,  score: 10, r: 14, color: "#6a8a4a", fly: false },
      runner:   { hp: 30,  speed: 85,  score: 15, r: 12, color: "#8aa04a", fly: false, erratic: true },
      witch:    { hp: 70,  speed: 55,  score: 30, r: 16, color: "#7a4a9a", fly: true, erratic: true },
      spider:   { hp: 35,  speed: 110, score: 15, r: 11, color: "#4a3a5a", fly: false, erratic: true },
      snake:    { hp: 25,  speed: 75,  score: 12, r: 10, color: "#5a7a3c", fly: false },
      ring:     { hp: 50,  speed: 50,  score: 20, r: 15, color: "#b08adf", fly: true },
      knifeZ:   { hp: 60,  speed: 60,  score: 25, r: 14, color: "#8a6a5a", fly: false },
      bossTheatre: { hp: 700, speed: 35, score: 400, r: 44, color: "#c8b8e8", fly: true, boss: "theatre" },
      bossVamp:    { hp: 900, speed: 28, score: 500, r: 50, color: "#8a2a3c", fly: true, boss: "vampire" }
    },
    waves: {
      mix: [
        ["walker", "walker", "spider"],
        ["walker", "runner", "snake", "spider"],
        ["walker", "runner", "witch", "knifeZ"],
        ["runner", "witch", "ring", "snake", "spider"],
        ["knifeZ", "witch", "ring", "runner", "walker"],
        ["witch", "ring", "knifeZ", "runner", "spider", "walker"]
      ],
      interval: [0.7, 1.4],
      perWave: [6, 9, 12, 15, 18, 22]
    },
    pickups: { dropChance: 0.20, types: ["knife", "chair", "dynamite", "pumpkin", "tomahawk"] },
    player: { hp: 100, hitIframes: 0.8, pickupRadius: 26 },
    palettes: {
      forest:  { sky: "#5a8a5a", ground: "#2a4a2a", accent: "#1a3018" },
      ghost:   { sky: "#6a6a8a", ground: "#3a3a4a", accent: "#26263a" },
      church:  { sky: "#4a4a6a", ground: "#2a2a3a", accent: "#1a1a28" },
      spooky:  { sky: "#3a2a3a", ground: "#241a24", accent: "#160f18" }
    },
    colors: {
      player: "#f0e6d2", bullet: "#ffe9a0", aim: "#ffffff",
      hud: "#f0e6d2", hp: "#7ee08a", hpBg: "#3a2a4a", warn: "#ff6a55"
    }
  };

  root.GF_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
})(typeof window !== "undefined" ? window : globalThis);
