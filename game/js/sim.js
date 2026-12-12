/*
   Fixed-screen arena wave shooter: chapters, weapon pickups,
   dragon-family enemies, Phoenix/Ashmaw boss finale. No DOM. */
(function (root) {
  "use strict";
  const D = root.GF_DATA;
  const W = D.arena.w, H = D.arena.h;
  const GY = H * 0.82; // ground line; flyers orbit above it

  function createGame(chapterIdx) {
    const ch = D.chapters[Math.min(chapterIdx, D.chapters.length - 1)];
    return {
      status: "playing", chapter: ch, chapterIdx,
      hp: D.player.hp, score: 0, kills: 0,
      weapon: D.startWeapon, ammo: {},
      player: { x: W / 2, y: GY - 30, r: 14, fireCd: 0, hitT: 0 },
      aim: { x: W / 2, y: GY - 120 },
      enemies: [], bullets: [], pickups: [], particles: [],
      waveIdx: -1, spawnQueue: [], spawnT: 0, waveBreakT: 2.2,
      bossSpawned: false, bossRef: null, time: 0, won: false, lost: false
    };
  }

  function spawnEnemy(s, type) {
    const def = D.enemies[type];
    const edge = Math.floor(Math.random() * 4);
    let x, y;
    if (def.fly) {
      // spawn along top/side arcs
      if (edge === 0) { x = Math.random() * W; y = -30; }
      else if (edge === 1) { x = -30; y = 60 + Math.random() * (GY - 160); }
      else if (edge === 2) { x = W + 30; y = 60 + Math.random() * (GY - 160); }
      else { x = Math.random() * W; y = 40; }
    } else {
      if (edge < 2) { x = Math.random() < 0.5 ? -30 : W + 30; y = GY - 20; }
      else { x = Math.random() * W; y = GY - 20; }
    }
    s.enemies.push({
      type, def, x, y, vx: 0, vy: 0, hp: def.hp, maxHp: def.hp,
      r: def.r, t: Math.random() * 10, hitT: 0, dead: false
    });
  }

  function dropPickup(s, x, y) {
    if (Math.random() > D.pickups.dropChance) return;
    const t = D.pickups.types[Math.floor(Math.random() * D.pickups.types.length)];
    s.pickups.push({ x, y, type: t, t: 0, life: 9 });
  }

  function fireWeapon(s, input) {
    const p = s.player, wdef = D.weapons[s.weapon];
    if (p.fireCd > 0) return;
    if (s.ammo[s.weapon] !== undefined && s.ammo[s.weapon] <= 0) {
      // auto-switch to arrow if out
      s.weapon = D.startWeapon;
      return fireWeapon(s, input);
    }
    const dx = s.aim.x - p.x, dy = s.aim.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    const sp = wdef.speed;
    let ux = dx / len, uy = dy / len;
    for (let i = 0; i < 1; i++) {
      const off = (Math.random() - 0.5) * wdef.spread * 2;
      const ca = Math.cos(off), sa = Math.sin(off);
      const bx = ux * ca - uy * sa, by = ux * sa + uy * ca;
      ux = bx; uy = by;
      s.bullets.push({
        x: p.x + ux * 20, y: p.y + uy * 20 - 10,
        vx: ux * sp, vy: uy * sp, dmg: wdef.dmg, weapon: s.weapon,
        aoe: wdef.aoe || 0, burn: !!wdef.burn, r: 4, dead: false,
        range: wdef.range || 900, dist: 0, pierce: wdef.pierce || 1,
        hits: 0, hitSet: new Set()
      });
    }
    if (s.ammo[s.weapon] !== undefined) s.ammo[s.weapon]--;
    p.fireCd = 1 / wdef.rof;
    // muzzle particles
    for (let i = 0; i < 3; i++)
      s.particles.push({ x: p.x + ux * 24, y: p.y + uy * 24 - 10, vx: ux * 60 + (Math.random() - .5) * 40, vy: uy * 60 + (Math.random() - .5) * 40, life: 0.2, color: wdef.color });
  }

  function damageEnemy(s, e, dmg, bullet) {
    e.hp -= dmg; e.hitT = 0.12;
    if (bullet && bullet.burn) e.burnT = 1.5;
    if (e.hp <= 0 && !e.dead) {
      e.dead = true;
      s.score += e.def.score; s.kills++;
      dropPickup(s, e.x, e.y);
      for (let i = 0; i < 8; i++)
        s.particles.push({ x: e.x, y: e.y, vx: (Math.random() - .5) * 160, vy: (Math.random() - .5) * 160 - 40, life: 0.5, color: e.def.color });
      if (e.def.boss) s.bossRef = null;
    }
  }

  function explode(s, x, y, radius, dmg) {
    for (const e of s.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < radius + e.r) damageEnemy(s, e, dmg * (1 - d / (radius * 1.6)), null);
    }
    for (let i = 0; i < 14; i++)
      s.particles.push({ x, y, vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 260 - 60, life: 0.45, color: "#ff9a3c" });
  }

  function stepEnemy(s, e, dt) {
    e.t += dt; e.hitT = Math.max(0, e.hitT - dt);
    if (e.burnT > 0) { e.burnT -= dt; e.hp -= 8 * dt; if (e.hp <= 0) { damageEnemy(s, e, 1, null); return; } }
    const p = s.player;
    const dx = p.x - e.x, dy = p.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    let sp = e.def.speed * (e.burnT > 0 ? 0.85 : 1);
    let mx = dx / dist, my = dy / dist;
    if (e.def.erratic) {
      const wob = Math.sin(e.t * 5) * 0.7;
      const px = -my * wob, py = mx * wob;
      mx += px; my += py;
      const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
    }
    if (e.def.fly) {
      // flyers: approach but keep some altitude, orbit near player
      const wantY = Math.max(50, p.y - 90 + Math.sin(e.t * 1.7) * 40);
      my = (wantY - e.y) / 200;
      const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
    } else {
      // ground enemies stop at player and "bite"
      if (dist < 40) { mx = 0; my = 0; }
      e.biteT = (e.biteT || 0) - dt;
      if (dist < 46 && e.biteT <= 0) {
        e.biteT = 1.0;
        s.hp -= 8; s.player.hitT = D.player.hitIframes;
      }
    }
    // boss patterns
    if (e.def.boss === "theatre") {
      // theatre phantom: sweeping dives
      if ((e.t % 4) < 0.9) { mx = Math.sign(p.x - e.x) * 0.6; my = 0.8; }
    } else if (e.def.boss === "vampire") {
      // vampire master: summons the horde periodically
      if (Math.random() < dt * 0.5 && s.enemies.length < 14)
        spawnEnemy(s, "walker");
    }
    e.vx = mx * sp; e.vy = my * sp;
    e.x += e.vx * dt; e.y += e.vy * dt;
    e.x = Math.max(-60, Math.min(W + 60, e.x));
    e.y = Math.max(-60, Math.min(GY + 30, e.y));
    // contact damage for flyers
    if (e.def.fly && dist < e.r + p.r && s.player.hitT <= 0) {
      s.hp -= 12; s.player.hitT = D.player.hitIframes;
      e.x -= mx * 40; e.y -= my * 40; // bounce off, no kill
    }
  }

  function step(s, input, dt) {
    if (s.status !== "playing") return;
    s.time += dt;
    s.player.fireCd = Math.max(0, s.player.fireCd - dt);
    s.player.hitT = Math.max(0, s.player.hitT - dt);

    // aim follows mouse
    if (input.aimX !== undefined) { s.aim.x = input.aimX; s.aim.y = input.aimY; }

    // weapon switch
    if (input.weapon) {
      const owned = input.weapon === D.startWeapon || s.ammo[input.weapon] > 0 || input.weapon === "arrow";
      if (owned) s.weapon = input.weapon;
    }

    if (input.fire) fireWeapon(s, input);

    // wave director
    const ch = s.chapter;
    const [lo, hi] = D.waves.interval;
    if (s.spawnQueue.length > 0) {
      s.spawnT -= dt;
      if (s.spawnT <= 0) {
        spawnEnemy(s, s.spawnQueue.shift());
        s.spawnT = lo + Math.random() * (hi - lo);
      }
    } else if (!s.bossSpawned && ch.boss && s.waveIdx >= ch.waves - 1 && s.enemies.length === 0) {
      s.bossSpawned = true;
      spawnEnemy(s, Math.random() < 0.5 ? "bossTheatre" : "bossVamp");
      s.bossRef = s.enemies[s.enemies.length - 1];
    } else if (s.waveIdx < ch.waves - 1 && s.enemies.length === 0) {
      s.waveIdx++;
      const mix = D.waves.mix[Math.min(s.waveIdx, D.waves.mix.length - 1)];
      const count = Math.min(D.waves.perWave[s.waveIdx] || 10, 8 + s.waveIdx * 3);
      for (let i = 0; i < count; i++)
        s.spawnQueue.push(mix[Math.floor(Math.random() * mix.length)]);
      s.spawnT = 0.5;
    }

    // enemies
    for (const e of s.enemies) if (!e.dead) stepEnemy(s, e, dt);
    s.enemies = s.enemies.filter(e => !e.dead);

    // bullets
    for (const b of s.bullets) {
      if (b.dead) continue;
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.dist += Math.hypot(b.vx, b.vy) * dt;
      if (b.dist > b.range) { b.dead = true; continue; }
      if (b.x < -20 || b.x > W + 20 || b.y < -20 || b.y > H + 20) { b.dead = true; continue; }
      if (b.aoe && (b.x < 0 || b.x > W || b.y > GY)) { explode(s, b.x, b.y, b.aoe, b.dmg); b.dead = true; continue; }
      for (const e of s.enemies) {
        if (e.dead) continue;
        if (b.hitSet.has(e)) continue;
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < e.r + b.r) {
          damageEnemy(s, e, b.dmg, b);
          b.hitSet.add(e); b.hits++;
          if (b.aoe) explode(s, b.x, b.y, b.aoe, b.dmg);
          if (b.hits >= b.pierce) { b.dead = true; break; }
        }
      }
    }
    s.bullets = s.bullets.filter(b => !b.dead);

    // pickups
    for (const pk of s.pickups) {
      pk.t += dt; pk.life -= dt;
      pk.y += Math.sin(pk.t * 3) * 8 * dt;
      const d = Math.hypot(s.player.x - pk.x, s.player.y - pk.y);
      if (d < D.player.pickupRadius) {
        pk.dead = true;
        if (pk.type === "knife" || pk.type === "chair" || pk.type === "dynamite" ||
            pk.type === "pumpkin" || pk.type === "tomahawk") {
          const bonus = pk.type === "dynamite" ? 4 : pk.type === "pumpkin" ? 5 : pk.type === "chair" ? 15 : pk.type === "tomahawk" ? 10 : 20;
          s.ammo[pk.type] = (s.ammo[pk.type] || 0) + bonus;
          s.weapon = pk.type;
        }
      }
    }
    s.pickups = s.pickups.filter(p => !p.dead && p.life > 0);

    // particles
    for (const pt of s.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 300 * dt; pt.life -= dt; }
    s.particles = s.particles.filter(p => p.life > 0);

    // win/lose
    const chapterCleared = ch.boss
      ? (s.bossSpawned && s.enemies.length === 0 && s.bossRef === null && s.spawnQueue.length === 0)
      : (s.waveIdx >= ch.waves - 1 && s.enemies.length === 0 && s.spawnQueue.length === 0);
    if (s.hp <= 0) { s.hp = 0; s.status = "lost"; }
    else if (chapterCleared) {
      if (s.chapterIdx >= D.chapters.length - 1) { s.status = "won"; s.won = true; }
      else { s.status = "chapterClear"; }
    }
  }

  const API = { createGame, step, W, H, GY };
  root.GF_SIM = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);
