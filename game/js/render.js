/* render.js — canvas renderer for "Vampire Lane Survival". */
(function (root) {
  "use strict";
  const D = root.GF_DATA;

  function init(canvas) {
    const ctx = canvas.getContext("2d");
    function fit() {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();
    window.addEventListener("resize", fit);
    return { ctx, fit, w: () => canvas.clientWidth, h: () => canvas.clientHeight };
  }

  function text(ctx, str, x, y, size, color, align, bold) {
    ctx.font = (bold ? "bold " : "") + size + "px 'Trebuchet MS', sans-serif";
    ctx.fillStyle = color || "#f0e6d2";
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillText(str, x, y);
  }

  function drawArena(ctx, W, H, s) {
    const pal = D.palettes[s.chapter.pal];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.sky); g.addColorStop(0.7, pal.ground); g.addColorStop(1, pal.accent);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // horizon detail per palette
    ctx.fillStyle = pal.accent + "88";
    if (s.chapter.pal === "castle") {
      for (let i = 0; i < 6; i++) {
        const x = i * (W / 5);
        ctx.fillRect(x, H * 0.62, W / 14, H * 0.2);
        ctx.beginPath(); ctx.moveTo(x - 6, H * 0.62); ctx.lineTo(x + W / 28, H * 0.55); ctx.lineTo(x + W / 14 + 6, H * 0.62); ctx.fill();
      }
    } else if (s.chapter.pal === "nest") {
      // jagged rocks
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) ctx.lineTo(i * W / 12, H * 0.72 - Math.sin(i * 2.3) * 26);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
    } else {
      ctx.fillRect(0, H * 0.72, W, 4);
    }
  }

  function drawEnemy(ctx, e) {
    const d = e.def;
    ctx.save(); ctx.translate(e.x, e.y);
    const flash = e.hitT > 0;
    ctx.fillStyle = flash ? "#ffffff" : d.color;
    if (d.boss) {
      // big horror boss: hunched mass + glowing eyes
      ctx.beginPath(); ctx.ellipse(0, 0, e.r, e.r * 0.8, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-e.r * 0.5, -e.r * 0.4, e.r * 0.3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.5, -e.r * 0.4, e.r * 0.3, 0, 7); ctx.fill();
      ctx.fillStyle = "#ff4a4a";
      ctx.beginPath(); ctx.arc(-e.r * 0.55, -e.r * 0.45, 4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.45, -e.r * 0.45, 4, 0, 7); ctx.fill();
      // tattered wings/cloak
      ctx.strokeStyle = flash ? "#fff" : d.color; ctx.lineWidth = 5;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * e.r * 0.6, -e.r * 0.3);
        ctx.quadraticCurveTo(s * e.r * 1.5, e.r * (0.4 + Math.sin(e.t * 4) * 0.2), s * e.r * 0.9, e.r * 0.9); ctx.stroke();
      }
    } else if (d.fly) {
      // witch / ring wraith: robed figure + hat + bob
      const bob = Math.sin(e.t * 4) * 6;
      ctx.translate(0, bob);
      ctx.beginPath(); ctx.moveTo(-e.r * 0.7, e.r * 0.8);
      ctx.quadraticCurveTo(0, -e.r * 1.1, e.r * 0.7, e.r * 0.8);
      ctx.closePath(); ctx.fill();
      // head
      ctx.beginPath(); ctx.arc(0, -e.r * 0.75, e.r * 0.32, 0, 7); ctx.fill();
      // witch hat
      ctx.beginPath(); ctx.moveTo(-e.r * 0.5, -e.r * 0.95);
      ctx.lineTo(0, -e.r * 1.7); ctx.lineTo(e.r * 0.5, -e.r * 0.95); ctx.fill();
      ctx.fillStyle = "#ffd75e";
      ctx.beginPath(); ctx.arc(-e.r * 0.15, -e.r * 0.72, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.15, -e.r * 0.72, 3, 0, 7); ctx.fill();
    } else if (e.type === "snake") {
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(-i * 8, Math.sin(e.t * 8 - i) * 4, e.r * (0.7 - i * 0.12), 0, 7); ctx.fill();
      }
      ctx.fillStyle = "#ff4a4a"; ctx.beginPath(); ctx.arc(e.r * 0.8, -4, 3, 0, 7); ctx.fill();
    } else if (e.type === "spider") {
      ctx.beginPath(); ctx.arc(0, 0, e.r, 0, 7); ctx.fill();
      ctx.strokeStyle = flash ? "#fff" : d.color; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const a = e.t * 10 + i * 1.6;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * e.r, Math.sin(a) * e.r);
        ctx.lineTo(Math.cos(a) * (e.r + 10), Math.sin(a) * (e.r + 10)); ctx.stroke();
      }
      ctx.fillStyle = "#ff4a4a"; ctx.beginPath(); ctx.arc(e.r * 0.4, -3, 3, 0, 7); ctx.fill();
    } else if (e.type === "knifeZ") {
      // shambling knife-zombie: humanoid + knife glint
      const shamble = Math.sin(e.t * 6) * 3;
      ctx.fillRect(-e.r * 0.6, -e.r * 0.4 + shamble * 0.3, e.r * 1.2, e.r * 1.4);
      ctx.beginPath(); ctx.arc(0, -e.r * 0.7 + shamble * 0.3, e.r * 0.42, 0, 7); ctx.fill();
      ctx.strokeStyle = "#d8d8e0"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(e.r * 0.5, 0); ctx.lineTo(e.r * 1.1, -e.r * 0.7); ctx.stroke();
      ctx.fillStyle = "#ff4a4a"; ctx.beginPath(); ctx.arc(-e.r * 0.15, -e.r * 0.75, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.15, -e.r * 0.75, 3, 0, 7); ctx.fill();
    } else {
      // walker / runner / woman zombie: humanoid shambler
      const shamble = Math.sin(e.t * (d.speed > 60 ? 9 : 5)) * 4;
      ctx.fillRect(-e.r * 0.55, -e.r * 0.3, e.r * 1.1, e.r * 1.3);
      ctx.beginPath(); ctx.arc(0, -e.r * 0.65 + shamble * 0.3, e.r * 0.4, 0, 7); ctx.fill();
      // arms reaching
      ctx.strokeStyle = flash ? "#fff" : d.color; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-e.r * 0.5, 0); ctx.lineTo(-e.r * 1.0, -e.r * 0.5 + shamble); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(e.r * 0.5, 0); ctx.lineTo(e.r * 1.0, -e.r * 0.5 - shamble); ctx.stroke();
      ctx.fillStyle = "#d8ff9a";
      ctx.beginPath(); ctx.arc(-e.r * 0.15, -e.r * 0.7, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.15, -e.r * 0.7, 3, 0, 7); ctx.fill();
    }
    if (e.hp < e.maxHp && e.maxHp > 40) {
      ctx.fillStyle = "#00000088"; ctx.fillRect(-e.r, -e.r - 14, e.r * 2, 6);
      ctx.fillStyle = "#7ee08a"; ctx.fillRect(-e.r, -e.r - 14, e.r * 2 * (e.hp / e.maxHp), 6);
    }
    if (e.burnT > 0) {
      ctx.fillStyle = "#ff7a2a";
      ctx.beginPath(); ctx.arc(0, -e.r - 6 + Math.sin(e.t * 12) * 3, 5, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

function drawPlayer(ctx, s) {
    const p = s.player;
    ctx.save(); ctx.translate(p.x, p.y);
    // body
    ctx.fillStyle = D.colors.player;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a3a5a"; ctx.beginPath(); ctx.arc(0, 6, p.r * 0.7, 0, Math.PI); ctx.fill();
    // aim gun toward cursor
    const ang = Math.atan2(s.aim.y - p.y, s.aim.x - p.x);
    ctx.rotate(ang);
    ctx.fillStyle = D.weapons[s.weapon].color;
    ctx.fillRect(8, -4, 26, 8);
    ctx.restore();
    // aim line
    ctx.strokeStyle = "#ffffff44"; ctx.lineWidth = 1; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 14); ctx.lineTo(s.aim.x, s.aim.y); ctx.stroke();
    ctx.setLineDash([]);
    // crosshair
    ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.aim.x, s.aim.y, 10, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.aim.x - 14, s.aim.y); ctx.lineTo(s.aim.x + 14, s.aim.y);
    ctx.moveTo(s.aim.x, s.aim.y - 14); ctx.lineTo(s.aim.x, s.aim.y + 14); ctx.stroke();
    // iframe blink
    if (s.player.hitT > 0 && Math.floor(s.player.hitT * 20) % 2 === 0) {
      ctx.fillStyle = "#ff6a5588"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6, 0, 7); ctx.fill();
    }
  }

  function render(ctx, view, s, screen) {
    const W = view.w(), H = view.h();
    // letterbox to arena aspect
    const scale = Math.min(W / D.arena.w, H / D.arena.h);
    const ox = (W - D.arena.w * scale) / 2, oy = (H - D.arena.h * scale) / 2;
    ctx.fillStyle = "#0d0817"; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale);
    const AW = D.arena.w, AH = D.arena.h;

    if (screen === "title") {
      const g = ctx.createLinearGradient(0, 0, 0, AH);
      g.addColorStop(0, "#3a2a4a"); g.addColorStop(1, "#1a0f24");
      ctx.fillStyle = g; ctx.fillRect(0, 0, AW, AH);
      // zombie silhouette
      ctx.fillStyle = "#6a8a4a";
      ctx.beginPath(); ctx.ellipse(AW / 2, AH * 0.42, 60, 80, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(AW / 2, AH * 0.3, 26, 0, 7); ctx.fill();
      ctx.fillStyle = "#d8ff9a";
      ctx.beginPath(); ctx.arc(AW / 2 - 8, AH * 0.29, 4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(AW / 2 + 8, AH * 0.29, 4, 0, 7); ctx.fill();
      text(ctx, "VAMPIRE LANE", AW / 2, AH * 0.62, 64, "#8ab86a", "center", true);
      text(ctx, "SURVIVAL", AW / 2, AH * 0.72, 64, "#f0e6d2", "center", true);
      text(ctx, "Five nights of Halloween trouble", AW / 2, AH * 0.8, 18, "#9a8fb0");
      text(ctx, "click / SPACE to start · choose chapter with 1-6", AW / 2, AH * 0.88, 16, "#f0e6d2");
      ctx.restore(); return;
    }

    if (screen === "chapterClear" || screen === "won" || screen === "lost") {
      // dim over frozen arena
      ctx.fillStyle = "#000000aa"; ctx.fillRect(0, 0, AW, AH);
      const msg = screen === "won" ? "THE NEST IS CLEANSED" : screen === "lost" ? "YOU FELL" : s.chapter.name + " CLEARED";
      const sub = screen === "won" ? "Final score: " + Math.round(s.score) + " — rating: " + ratingFor(s.score)
                : screen === "lost" ? "Score: " + Math.round(s.score)
                : "Score: " + Math.round(s.score) + " — press SPACE for next chapter";
      text(ctx, msg, AW / 2, AH * 0.4, 44, screen === "lost" ? "#ff6a55" : "#e8a02a", "center", true);
      text(ctx, sub, AW / 2, AH * 0.52, 20, "#f0e6d2");
      if (screen !== "lost") text(ctx, "SPACE continue · R restart", AW / 2, AH * 0.62, 15, "#9a8fb0");
      else text(ctx, "R to try again · T for title", AW / 2, AH * 0.62, 15, "#9a8fb0");
      ctx.restore(); return;
    }

    // playing
    drawArena(ctx, AW, AH, s);
    // pickups
    for (const pk of s.pickups) {
      ctx.fillStyle = "#2a1a34";
      ctx.beginPath(); ctx.arc(pk.x, pk.y, 14, 0, 7); ctx.fill();
      ctx.strokeStyle = D.weapons[pk.type].color;
      ctx.lineWidth = 3; ctx.stroke();
      text(ctx, pk.type[0].toUpperCase(), pk.x, pk.y, 14, "#ffe9a0", "center", true);
    }
    // bullets
    for (const b of s.bullets) {
      ctx.fillStyle = b.weapon === "arrow" ? "#d8cfc0" : D.weapons[b.weapon].color;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      if (b.burn) { ctx.fillStyle = "#ff7a2a88"; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, 7); ctx.fill(); }
    }
    for (const e of s.enemies) drawEnemy(ctx, e);
    drawPlayer(ctx, s);
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillStyle = pt.color; ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
      ctx.globalAlpha = 1;
    }
    // HUD
    ctx.fillStyle = "#00000055"; ctx.fillRect(0, 0, AW, 44);
    text(ctx, s.chapter.name + " — " + (s.bossSpawned ? "BOSS" : "wave " + (s.waveIdx + 1) + "/" + s.chapter.waves), 16, 22, 16, "#ffe9a0", "left", true);
    text(ctx, "SCORE " + Math.round(s.score) + "  KILLS " + s.kills, AW / 2, 22, 15, "#f0e6d2");
    // hp bar
    ctx.fillStyle = D.colors.hpBg; ctx.fillRect(AW - 190, 10, 170, 18);
    ctx.fillStyle = s.hp > 30 ? D.colors.hp : D.colors.warn;
    ctx.fillRect(AW - 190, 10, 170 * Math.max(0, s.hp / D.player.hp), 18);
    text(ctx, Math.ceil(s.hp), AW - 105, 19, 12, "#fff", "center", true);
    // weapon + ammo
    const wd = D.weapons[s.weapon];
    const ammoTxt = wd.ammo === Infinity ? "∞" : (s.ammo[s.weapon] !== undefined ? s.ammo[s.weapon] : "—");
    text(ctx, wd.name + " [" + ammoTxt + "]", AW - 16, 56, 14, wd.color, "right", true);
    text(ctx, "SPACE/click fire · scroll or 1-6 weapons", AW - 16, 74, 11, "#9a8fb0", "right");
    ctx.restore();
  }

  function ratingFor(score) {
    const par = D.chapters.reduce((x, c) => x + c.par, 0);
    const r = score / par;
    return r >= 0.9 ? "DRAGON SLAYER" : r >= 0.6 ? "SCALED FURY" : r >= 0.3 ? "WYRMLING" : "CHARRED";
  }

  root.GF_RENDER = { init, render, ratingFor };
})(typeof window !== "undefined" ? window : globalThis);
