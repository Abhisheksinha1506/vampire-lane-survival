/* render.js — canvas renderer for "Vampire Lane Survival".
   Halloween lane defense: per-chapter haunted backdrops (forest,
   ghost town, church, spooky farm), moonlit fog, detailed zombie
   types, weapon pickups, tracers, particles, styled HUD + title. */
(function (root) {
  "use strict";

  const D = root.GF_DATA;
  const FX = (typeof window !== "undefined" ? window.FX : require("./fx.js"));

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

  /* ---------- backdrops ---------- */
  function drawArena(ctx, W, H, s, t) {
    const pal = D.palettes[s.chapter.pal];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.sky); g.addColorStop(0.55, pal.ground); g.addColorStop(1, pal.accent);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // moon
    FX.glow(ctx, W * 0.78, H * 0.12, 70, "#c8d8f0", 0.4);
    ctx.fillStyle = "#e8ecf5";
    ctx.beginPath(); ctx.arc(W * 0.78, H * 0.12, 26, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(160,170,200,0.5)";
    ctx.beginPath(); ctx.arc(W * 0.78 - 8, H * 0.12 - 4, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(W * 0.78 + 9, H * 0.12 + 7, 4, 0, 7); ctx.fill();

    // drifting fog bands
    for (let i = 0; i < 4; i++) {
      const fx = ((i * 300 + t * 20) % (W + 300)) - 150;
      const fy = H * (0.45 + i * 0.12);
      const fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, 160);
      fg.addColorStop(0, "rgba(200,200,220,0.06)"); fg.addColorStop(1, "rgba(200,200,220,0)");
      ctx.fillStyle = fg; ctx.fillRect(fx - 160, fy - 60, 320, 120);
    }

    ctx.fillStyle = pal.accent + "cc";
    if (s.chapter.pal === "forest") {
      // pine silhouettes
      for (let i = 0; i < 9; i++) {
        const x = i * (W / 8) + 20, h = 90 + (i % 3) * 40;
        ctx.fillStyle = pal.accent;
        for (let l = 0; l < 3; l++) {
          const w = 46 - l * 12, y = H * 0.6 - h + l * 22;
          ctx.beginPath(); ctx.moveTo(x - w / 2, y + 22); ctx.lineTo(x, y); ctx.lineTo(x + w / 2, y + 22); ctx.fill();
        }
        ctx.fillRect(x - 5, H * 0.6 - h + 55, 10, h * 0.4);
      }
      // fireflies
      for (let i = 0; i < 14; i++) {
        const fx = (i * 173 + Math.sin(t * 1.5 + i) * 30 + W) % W;
        const fy = H * 0.4 + (i * 97) % (H * 0.35);
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i * 2));
        FX.glow(ctx, fx, fy, 8, "#a8ff9a", 0.5 * tw);
      }
    } else if (s.chapter.pal === "ghost") {
      // ghost town: crooked houses + dead trees
      for (let i = 0; i < 6; i++) {
        const x = i * (W / 5) + 10, bw = 60 + (i % 2) * 25, bh = 50 + (i % 3) * 22;
        ctx.fillStyle = "#232338";
        ctx.fillRect(x, H * 0.68 - bh, bw, bh);
        // roof
        ctx.beginPath(); ctx.moveTo(x - 8, H * 0.68 - bh); ctx.lineTo(x + bw / 2, H * 0.68 - bh - 26); ctx.lineTo(x + bw + 8, H * 0.68 - bh); ctx.fill();
        // windows
        ctx.fillStyle = "#ffd9a0";
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2 + i);
        ctx.fillRect(x + bw * 0.2, H * 0.68 - bh + 14, 10, 14);
        ctx.fillRect(x + bw * 0.6, H * 0.68 - bh + 14, 10, 14);
        ctx.globalAlpha = 1;
      }
      // gravestones
      ctx.fillStyle = pal.accent;
      for (let i = 0; i < 10; i++) {
        const gx = (i * 137) % W, gy = H * 0.8 + (i % 3) * 14;
        ctx.beginPath(); ctx.arc(gx, gy, 8, Math.PI, 0); ctx.fill();
        ctx.fillRect(gx - 8, gy, 16, 12);
      }
    } else if (s.chapter.pal === "church") {
      // ruined chapel silhouette center-back
      const cx = W / 2;
      ctx.fillStyle = pal.accent;
      ctx.fillRect(cx - 90, H * 0.6, 180, H * 0.28);
      // steeple
      ctx.beginPath(); ctx.moveTo(cx - 30, H * 0.6); ctx.lineTo(cx, H * 0.38); ctx.lineTo(cx + 30, H * 0.6); ctx.fill();
      ctx.fillRect(cx - 8, H * 0.34, 16, 24);
      // arched windows
      ctx.fillStyle = "#c8d8f0"; ctx.globalAlpha = 0.4;
      ctx.beginPath(); ctx.arc(cx - 50, H * 0.72, 10, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 50, H * 0.72, 10, Math.PI, 0); ctx.fill();
      ctx.fillRect(cx - 15, H * 0.7, 30, 40);
      ctx.globalAlpha = 1;
      // bats
      for (let i = 0; i < 5; i++) {
        const bx = (i * 211 + t * 60) % (W + 60) - 30, by = H * 0.2 + (i * 53) % (H * 0.15);
        const flap = Math.sin(t * 12 + i) * 5;
        ctx.strokeStyle = "#1a1a2a"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(bx - 8, by); ctx.quadraticCurveTo(bx - 4, by - 4 - flap, bx, by); ctx.quadraticCurveTo(bx + 4, by - 4 - flap, bx + 8, by); ctx.stroke();
      }
    } else { // spooky farm
      // fence line + pumpkin patch + barn
      ctx.fillStyle = pal.accent;
      ctx.fillRect(0, H * 0.78, W, 3);
      for (let x = 0; x < W; x += 60) ctx.fillRect(x, H * 0.74, 8, H * 0.1);
      const bx = W * 0.15;
      ctx.fillStyle = "#4a2a20";
      ctx.fillRect(bx, H * 0.5, W * 0.16, H * 0.3);
      ctx.beginPath(); ctx.moveTo(bx - 10, H * 0.5); ctx.lineTo(bx + W * 0.08, H * 0.38); ctx.lineTo(bx + W * 0.16 + 10, H * 0.5); ctx.fill();
      // barn window glow
      ctx.fillStyle = "#ffb347"; ctx.globalAlpha = 0.6;
      ctx.fillRect(bx + W * 0.05, H * 0.62, 20, 24);
      ctx.globalAlpha = 1;
      // pumpkins
      for (let i = 0; i < 8; i++) {
        const px = W * 0.55 + (i * 89) % (W * 0.4), py = H * 0.85 + (i % 2) * 10;
        ctx.fillStyle = "#e07a20";
        ctx.beginPath(); ctx.arc(px, py, 9, 0, 7); ctx.fill();
        ctx.strokeStyle = "#a34e12"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(px - 4, py - 8); ctx.lineTo(px - 4, py + 8); ctx.stroke();
      }
    }

    // ground texture streaks
    ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 1;
    for (let i = 0; i < 20; i++) {
      const y = H * 0.55 + i * H * 0.02;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y + Math.sin(i) * 4); ctx.stroke();
    }
    // edge vignette inside arena
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.6);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- entities ---------- */
  function drawEnemy(ctx, e, t) {
    const d = e.def;
    const flash = e.hitT > 0;
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(e.x + 3, e.y + e.r * 0.7, e.r * 0.9, e.r * 0.3, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.fillStyle = flash ? "#ffffff" : d.color;
    if (d.boss) {
      // boss: hunched mass + glowing eyes + tattered cloak
      const pulse = 1 + Math.sin(t * 3) * 0.05;
      ctx.scale(pulse, pulse);
      ctx.beginPath(); ctx.ellipse(0, 0, e.r, e.r * 0.8, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(-e.r * 0.5, -e.r * 0.4, e.r * 0.3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.5, -e.r * 0.4, e.r * 0.3, 0, 7); ctx.fill();
      FX.glow(ctx, -e.r * 0.55, -e.r * 0.45, 10, "#ff4a4a", 0.8);
      FX.glow(ctx, e.r * 0.45, -e.r * 0.45, 10, "#ff4a4a", 0.8);
      ctx.fillStyle = "#ff4a4a";
      ctx.beginPath(); ctx.arc(-e.r * 0.55, -e.r * 0.45, 4, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.45, -e.r * 0.45, 4, 0, 7); ctx.fill();
      ctx.strokeStyle = flash ? "#fff" : d.color; ctx.lineWidth = 6;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * e.r * 0.6, -e.r * 0.3);
        ctx.quadraticCurveTo(s * e.r * 1.6, e.r * (0.4 + Math.sin(t * 4) * 0.2), s * e.r * 0.9, e.r * 1.0); ctx.stroke();
      }
      // crown/horns for vampire boss
      if (d.boss === "vampire") {
        ctx.fillStyle = "#ffd75e";
        ctx.beginPath(); ctx.moveTo(-e.r * 0.4, -e.r * 0.55); ctx.lineTo(-e.r * 0.3, -e.r * 0.95); ctx.lineTo(-e.r * 0.15, -e.r * 0.6); ctx.fill();
        ctx.beginPath(); ctx.moveTo(e.r * 0.4, -e.r * 0.55); ctx.lineTo(e.r * 0.3, -e.r * 0.95); ctx.lineTo(e.r * 0.15, -e.r * 0.6); ctx.fill();
      }
    } else if (d.fly) {
      const bob = Math.sin(t * 4 + e.x) * 6;
      ctx.translate(0, bob);
      // robe
      ctx.beginPath(); ctx.moveTo(-e.r * 0.75, e.r * 0.9);
      ctx.quadraticCurveTo(0, -e.r * 1.2, e.r * 0.75, e.r * 0.9);
      ctx.closePath(); ctx.fill();
      // robe shading
      ctx.fillStyle = "rgba(0,0,0,0.2)";
      ctx.beginPath(); ctx.moveTo(-e.r * 0.4, e.r * 0.9); ctx.quadraticCurveTo(0, -e.r * 0.6, e.r * 0.4, e.r * 0.9); ctx.closePath(); ctx.fill();
      // head
      ctx.fillStyle = flash ? "#fff" : d.color;
      ctx.beginPath(); ctx.arc(0, -e.r * 0.75, e.r * 0.34, 0, 7); ctx.fill();
      // witch hat
      ctx.beginPath(); ctx.moveTo(-e.r * 0.55, -e.r * 0.95); ctx.lineTo(0, -e.r * 1.8); ctx.lineTo(e.r * 0.55, -e.r * 0.95); ctx.fill();
      ctx.fillStyle = "#3a2a4a"; ctx.fillRect(-e.r * 0.3, -e.r * 0.95, e.r * 0.6, e.r * 0.12);
      // glowing eyes
      FX.glow(ctx, -e.r * 0.15, -e.r * 0.72, 7, "#ffd75e", 0.8);
      FX.glow(ctx, e.r * 0.15, -e.r * 0.72, 7, "#ffd75e", 0.8);
      ctx.fillStyle = "#ffd75e";
      ctx.beginPath(); ctx.arc(-e.r * 0.15, -e.r * 0.72, 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.15, -e.r * 0.72, 3, 0, 7); ctx.fill();
    } else if (e.type === "snake") {
      for (let i = 3; i >= 0; i--) {
        ctx.beginPath(); ctx.arc(-i * 9, Math.sin(t * 8 - i * 0.8 + e.x) * 4, e.r * (0.75 - i * 0.13), 0, 7); ctx.fill();
      }
      // head
      ctx.beginPath(); ctx.arc(e.r * 0.7, -4, e.r * 0.55, 0, 7); ctx.fill();
      ctx.fillStyle = "#ff4a4a"; ctx.beginPath(); ctx.arc(e.r * 0.9, -6, 2.5, 0, 7); ctx.fill();
      // tongue
      ctx.strokeStyle = "#ff4a4a"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(e.r * 1.2, -4); ctx.lineTo(e.r * 1.5, -4 + Math.sin(t * 10) * 2); ctx.stroke();
    } else if (e.type === "spider") {
      ctx.beginPath(); ctx.arc(0, 0, e.r, 0, 7); ctx.fill();
      // abdomen marking
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath(); ctx.arc(0, e.r * 0.3, e.r * 0.5, 0, 7); ctx.fill();
      ctx.strokeStyle = flash ? "#fff" : d.color; ctx.lineWidth = 3; ctx.lineCap = "round";
      for (let i = 0; i < 4; i++) {
        const a = t * 10 + i * 1.6;
        for (const s of [-1, 1]) {
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * e.r * s, Math.sin(a) * e.r);
          ctx.lineTo(Math.cos(a) * (e.r + 9) * s, Math.sin(a) * (e.r + 9)); ctx.stroke();
        }
      }
      FX.glow(ctx, -e.r * 0.3, -e.r * 0.3, 6, "#ff4a4a", 0.8);
      FX.glow(ctx, e.r * 0.3, -e.r * 0.3, 6, "#ff4a4a", 0.8);
      ctx.fillStyle = "#ff4a4a";
      ctx.beginPath(); ctx.arc(-e.r * 0.3, -e.r * 0.3, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.3, -e.r * 0.3, 2.5, 0, 7); ctx.fill();
    } else if (e.type === "knifeZ") {
      const shamble = Math.sin(t * 6 + e.x) * 3;
      // legs
      ctx.strokeStyle = flash ? "#fff" : "#5a4a42"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-e.r * 0.3, e.r * 0.5); ctx.lineTo(-e.r * 0.4, e.r * 1.1 + shamble); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(e.r * 0.3, e.r * 0.5); ctx.lineTo(e.r * 0.4, e.r * 1.1 - shamble); ctx.stroke();
      // torso
      ctx.fillRect(-e.r * 0.6, -e.r * 0.4 + shamble * 0.3, e.r * 1.2, e.r * 1.2);
      ctx.fillStyle = "rgba(0,0,0,0.2)"; ctx.fillRect(-e.r * 0.6, e.r * 0.3, e.r * 1.2, e.r * 0.3);
      // head
      ctx.beginPath(); ctx.arc(0, -e.r * 0.65 + shamble * 0.3, e.r * 0.4, 0, 7); ctx.fill();
      // knife
      ctx.strokeStyle = "#d8d8e0"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(e.r * 0.5, -e.r * 0.2); ctx.lineTo(e.r * 1.1, -e.r * 0.8); ctx.stroke();
      FX.glow(ctx, -e.r * 0.15, -e.r * 0.7, 6, "#d8ff9a", 0.7);
      FX.glow(ctx, e.r * 0.15, -e.r * 0.7, 6, "#d8ff9a", 0.7);
      ctx.fillStyle = "#d8ff9a";
      ctx.beginPath(); ctx.arc(-e.r * 0.15, -e.r * 0.7, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.15, -e.r * 0.7, 2.5, 0, 7); ctx.fill();
    } else {
      // walker / runner / woman zombie: shambler
      const shamble = Math.sin(t * (d.speed > 60 ? 9 : 5) + e.x) * 4;
      // legs
      ctx.strokeStyle = flash ? "#fff" : "#4a5a3a"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-e.r * 0.25, e.r * 0.5); ctx.lineTo(-e.r * 0.35, e.r * 1.05 + shamble); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(e.r * 0.25, e.r * 0.5); ctx.lineTo(e.r * 0.35, e.r * 1.05 - shamble); ctx.stroke();
      // torso
      ctx.fillRect(-e.r * 0.55, -e.r * 0.3, e.r * 1.1, e.r * 1.2);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(-e.r * 0.55, e.r * 0.3, e.r * 1.1, e.r * 0.3);
      // head
      ctx.beginPath(); ctx.arc(0, -e.r * 0.62 + shamble * 0.3, e.r * 0.4, 0, 7); ctx.fill();
      // tattered cloth strips
      ctx.strokeStyle = flash ? "#fff" : d.color; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * e.r * 0.3, e.r * 0.5);
        ctx.lineTo(i * e.r * 0.3 + Math.sin(t * 6 + i) * 3, e.r * 0.85); ctx.stroke();
      }
      // reaching arms
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-e.r * 0.5, -e.r * 0.1); ctx.lineTo(-e.r * 1.0, -e.r * 0.55 + shamble); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(e.r * 0.5, -e.r * 0.1); ctx.lineTo(e.r * 1.0, -e.r * 0.55 - shamble); ctx.stroke();
      // glowing eyes
      FX.glow(ctx, -e.r * 0.15, -e.r * 0.7, 6, "#d8ff9a", 0.7);
      FX.glow(ctx, e.r * 0.15, -e.r * 0.7, 6, "#d8ff9a", 0.7);
      ctx.fillStyle = "#d8ff9a";
      ctx.beginPath(); ctx.arc(-e.r * 0.15, -e.r * 0.7, 2.5, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(e.r * 0.15, -e.r * 0.7, 2.5, 0, 7); ctx.fill();
    }
    if (e.hp < e.maxHp && e.maxHp > 40) {
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(-e.r, -e.r - 16, e.r * 2, 7);
      ctx.fillStyle = e.hp / e.maxHp > 0.35 ? "#7ee08a" : "#ff6a55";
      ctx.fillRect(-e.r, -e.r - 16, e.r * 2 * (e.hp / e.maxHp), 7);
    }
    if (e.burnT > 0) {
      const fl = 0.6 + 0.4 * Math.sin(t * 12 + e.x);
      FX.glow(ctx, 0, -e.r - 8 + Math.sin(t * 12) * 3, 12, "#ff7a2a", 0.7 * fl);
      ctx.fillStyle = "#ff7a2a";
      ctx.beginPath(); ctx.arc(0, -e.r - 8 + Math.sin(t * 12) * 3, 5, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  function drawPlayer(ctx, s, t) {
    const p = s.player;
    ctx.save(); ctx.translate(p.x, p.y);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(2, p.r * 0.8, p.r * 1.1, p.r * 0.4, 0, 0, 7); ctx.fill();
    // legs
    ctx.strokeStyle = "#3a4a5a"; ctx.lineWidth = 6; ctx.lineCap = "round";
    const mv = Math.hypot(p.vx || 0, p.vy || 0);
    const lp = mv > 10 ? Math.sin(t * 12) * 4 : 0;
    ctx.beginPath(); ctx.moveTo(-5, p.r * 0.4); ctx.lineTo(-7 + lp, p.r * 1.0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, p.r * 0.4); ctx.lineTo(7 - lp, p.r * 1.0); ctx.stroke();
    // torso (survivor jacket)
    const bg = ctx.createRadialGradient(-4, -4, 2, 0, 0, p.r);
    bg.addColorStop(0, "#e8dcc8"); bg.addColorStop(1, D.colors.player);
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(60,50,40,0.5)"; ctx.lineWidth = 1.5; ctx.stroke();
    // backpack strap
    ctx.strokeStyle = "#7a5a3a"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-p.r * 0.5, -p.r * 0.4); ctx.lineTo(p.r * 0.5, p.r * 0.4); ctx.stroke();
    // head / hood
    ctx.fillStyle = "#f0c8a0";
    ctx.beginPath(); ctx.arc(0, -p.r * 0.55, p.r * 0.45, 0, 7); ctx.fill();
    ctx.fillStyle = "#5a4a3a";
    ctx.beginPath(); ctx.arc(0, -p.r * 0.62, p.r * 0.5, Math.PI, 0); ctx.fill();
    // eyes
    ctx.fillStyle = "#2a2a2a";
    ctx.beginPath(); ctx.arc(-3, -p.r * 0.55, 1.5, 0, 7); ctx.arc(3, -p.r * 0.55, 1.5, 0, 7); ctx.fill();
    // weapon toward aim
    const ang = Math.atan2(s.aim.y - p.y, s.aim.x - p.x);
    ctx.save(); ctx.rotate(ang);
    const wd = D.weapons[s.weapon];
    ctx.fillStyle = wd.color;
    if (s.weapon === "knife") {
      ctx.fillRect(p.r * 0.6, -2, p.r * 0.9, 4);
      ctx.fillStyle = "#8a5a2e"; ctx.fillRect(p.r * 0.4, -2, 5, 4);
    } else if (s.weapon === "chair") {
      ctx.fillRect(p.r * 0.6, -3, p.r * 0.8, 6);
      ctx.fillStyle = "#8a5a2e"; ctx.fillRect(p.r * 0.6, -8, p.r * 0.8, 5);
    } else if (s.weapon === "dynamite" || s.weapon === "pumpkin") {
      ctx.beginPath(); ctx.arc(p.r * 0.9, 0, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#3a2a1a"; ctx.fillRect(p.r * 0.9 - 1, -10, 2, 6);
    } else if (s.weapon === "tomahawk") {
      ctx.fillRect(p.r * 0.6, -2, p.r * 1.0, 4);
      ctx.fillStyle = "#8a94a8"; ctx.beginPath(); ctx.arc(p.r * 1.6, 0, 6, -Math.PI / 2, Math.PI / 2); ctx.fill();
    } else {
      ctx.fillRect(p.r * 0.6, -3.5, p.r * 1.1, 7);
      ctx.fillStyle = "#3a3a4a"; ctx.fillRect(p.r * 0.4, -4, p.r * 0.4, 8);
    }
    ctx.restore();
    ctx.restore();
    // aim reticle
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1; ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(p.x, p.y - p.r - 6); ctx.lineTo(s.aim.x, s.aim.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(s.aim.x, s.aim.y, 10, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.aim.x - 14, s.aim.y); ctx.lineTo(s.aim.x + 14, s.aim.y);
    ctx.moveTo(s.aim.x, s.aim.y - 14); ctx.lineTo(s.aim.x, s.aim.y + 14); ctx.stroke();
    // iframe blink
    if (s.player.hitT > 0 && Math.floor(s.player.hitT * 20) % 2 === 0) {
      ctx.fillStyle = "rgba(255,106,85,0.5)";
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 6, 0, 7); ctx.fill();
    }
  }

  /* ---------- screens ---------- */
  function drawTitle(ctx, W, H, s, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#2a1a3a"); g.addColorStop(0.6, "#1a0f24"); g.addColorStop(1, "#0d0817");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // moon + bats
    FX.glow(ctx, W * 0.75, H * 0.18, 90, "#c8d8f0", 0.4);
    ctx.fillStyle = "#e8ecf5"; ctx.beginPath(); ctx.arc(W * 0.75, H * 0.18, 34, 0, 7); ctx.fill();
    for (let i = 0; i < 4; i++) {
      const bx = W * (0.2 + i * 0.15) + Math.sin(t * 2 + i) * 10, by = H * (0.15 + (i % 2) * 0.08);
      ctx.strokeStyle = "#1a1a2a"; ctx.lineWidth = 2.5;
      const f = Math.sin(t * 14 + i) * 4;
      ctx.beginPath(); ctx.moveTo(bx - 9, by); ctx.quadraticCurveTo(bx - 4, by - 5 - f, bx, by); ctx.quadraticCurveTo(bx + 4, by - 5 - f, bx + 9, by); ctx.stroke();
    }
    // zombie horde silhouettes bottom
    ctx.fillStyle = "#3a4a2a";
    for (let i = 0; i < 9; i++) {
      const zx = W * 0.08 + i * W * 0.1, zh = 50 + (i % 3) * 20;
      ctx.beginPath(); ctx.ellipse(zx, H * 0.92, 14, zh * 0.4, 0, Math.PI, 0); ctx.fill();
      ctx.beginPath(); ctx.arc(zx, H * 0.92 - zh * 0.42, 11, 0, 7); ctx.fill();
      ctx.fillStyle = "#d8ff9a";
      ctx.fillRect(zx - 4, H * 0.92 - zh * 0.45, 3, 3); ctx.fillRect(zx + 2, H * 0.92 - zh * 0.45, 3, 3);
      ctx.fillStyle = "#3a4a2a";
    }
    text(ctx, "VAMPIRE LANE", W / 2, H * 0.4, 66, "#8ab86a", "center", true);
    text(ctx, "SURVIVAL", W / 2, H * 0.5, 66, "#f0e6d2", "center", true);
    text(ctx, "Five nights of Halloween trouble", W / 2, H * 0.58, 19, "#9a8fb0");
    text(ctx, "click / SPACE to start · choose chapter with 1-6", W / 2, H * 0.66, 16, "#f0e6d2");
    FX.vignette(ctx, W, H, 0.55);
  }

  /* ---------- main render ---------- */
  function render(ctx, view, s, screen) {
    const W = view.w(), H = view.h();
    const t = performance.now() / 1000;

    // letterbox to arena aspect
    const scale = Math.min(W / D.arena.w, H / D.arena.h);
    const ox = (W - D.arena.w * scale) / 2, oy = (H - D.arena.h * scale) / 2;
    ctx.fillStyle = "#0d0817"; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale);
    const AW = D.arena.w, AH = D.arena.h;

    if (screen === "title") {
      drawTitle(ctx, AW, AH, s, t);
      ctx.restore(); return;
    }

    if (screen === "chapterClear" || screen === "won" || screen === "lost") {
      drawArena(ctx, AW, AH, s, t);
      ctx.fillStyle = "rgba(5,3,10,0.78)"; ctx.fillRect(0, 0, AW, AH);
      const msg = screen === "won" ? "THE NEST IS CLEANSED" : screen === "lost" ? "YOU FELL" : s.chapter.name + " CLEARED";
      const sub = screen === "won" ? "Final score: " + Math.round(s.score) + " — rating: " + ratingFor(s.score)
                : screen === "lost" ? "Score: " + Math.round(s.score)
                : "Score: " + Math.round(s.score) + " — press SPACE for next chapter";
      FX.panel(ctx, AW / 2 - 260, AH * 0.32, 520, 190, { radius: 18, fill: "rgba(15,10,22,0.95)", border: screen === "lost" ? "#ff6a55" : "#e8a02a" });
      text(ctx, msg, AW / 2, AH * 0.42, 44, screen === "lost" ? "#ff6a55" : "#e8a02a", "center", true);
      text(ctx, sub, AW / 2, AH * 0.53, 20, "#f0e6d2");
      text(ctx, screen !== "lost" ? "SPACE continue · R restart" : "R to try again · T for title", AW / 2, AH * 0.62, 15, "#9a8fb0");
      FX.vignette(ctx, AW, AH, 0.55);
      ctx.restore(); return;
    }

    // playing
    drawArena(ctx, AW, AH, s, t);
    // pickups — weapon crates
    for (const pk of s.pickups) {
      const bob = Math.sin(t * 3 + pk.x) * 3;
      const col = D.weapons[pk.type].color;
      FX.glow(ctx, pk.x, pk.y + bob, 18, col, 0.5);
      ctx.fillStyle = "#2a1a34";
      ctx.beginPath(); ctx.arc(pk.x, pk.y + bob, 14, 0, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke();
      // crate icon
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.strokeRect(pk.x - 6, pk.y + bob - 6, 12, 12);
      text(ctx, pk.type[0].toUpperCase(), pk.x, pk.y + bob, 14, "#ffe9a0", "center", true);
    }
    // bullets with glow + trails
    for (const b of s.bullets) {
      const col = b.weapon === "arrow" ? "#d8cfc0" : D.weapons[b.weapon].color;
      FX.glow(ctx, b.x, b.y, b.r * 3, col, 0.6);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      if (b.burn) { ctx.fillStyle = "rgba(255,122,42,0.5)"; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 4, 0, 7); ctx.fill(); }
      // tracer line
      ctx.strokeStyle = col; ctx.globalAlpha = 0.4; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // enemies sorted by y
    for (const e of [...s.enemies].sort((a, b) => a.y - b.y)) drawEnemy(ctx, e, t);
    drawPlayer(ctx, s, t);
    for (const pt of s.particles) {
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.5, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // ---- HUD ----
    FX.panel(ctx, 8, 6, AW - 16, 46, { radius: 10, fill: "rgba(8,5,14,0.85)", border: "rgba(232,160,42,0.4)" });
    text(ctx, s.chapter.name + " — " + (s.bossSpawned ? "BOSS" : "wave " + (s.waveIdx + 1) + "/" + s.chapter.waves), 18, 24, 16, "#ffe9a0", "left", true);
    text(ctx, "SCORE " + Math.round(s.score) + "   KILLS " + s.kills, AW / 2, 24, 15, "#f0e6d2");
    // hp bar right
    const bw = 150, bx = AW - 176;
    FX.text(ctx, "HP", bx - 8, 29, 11, "#9a8fb0", { align: "right", bold: true });
    FX.bar(ctx, bx, 18, bw, 16, Math.max(0, s.hp / D.player.hp), { fg: s.hp > 30 ? D.colors.hp : D.colors.warn, fg2: "#a8e8b8", bg: "rgba(80,40,60,0.6)" });
    // weapon + ammo
    const wd = D.weapons[s.weapon];
    const ammoTxt = wd.ammo === Infinity ? "∞" : (s.ammo[s.weapon] !== undefined ? s.ammo[s.weapon] : "—");
    FX.panel(ctx, AW - 176, 56, 168, 34, { radius: 8, fill: "rgba(8,5,14,0.85)", border: wd.color + "88" });
    ctx.fillStyle = wd.color; ctx.beginPath(); ctx.arc(AW - 162, 73, 6, 0, 7); ctx.fill();
    text(ctx, wd.name + "  [" + ammoTxt + "]", AW - 150, 73, 13, "#f0e6d2", "left", true);
    text(ctx, "SPACE/click fire · scroll or 1-6 weapons", AW - 16, 102, 11, "#9a8fb0", "right");

    FX.vignette(ctx, AW, AH, 0.4);
    ctx.restore();
  }

  function ratingFor(score) {
    const par = D.chapters.reduce((x, c) => x + c.par, 0);
    const r = score / par;
    return r >= 0.9 ? "DRAGON SLAYER" : r >= 0.6 ? "SCALED FURY" : r >= 0.3 ? "WYRMLING" : "CHARRED";
  }

  root.GF_RENDER = { init, render, ratingFor };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);
