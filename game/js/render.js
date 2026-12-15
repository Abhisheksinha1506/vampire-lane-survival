/* render.js — canvas renderer for "Vampire Lane Survival".
   Each chapter is a moonlit Halloween scene with its own backdrop: a pine
   forest, an abandoned frontier town, a churchyard with gravestones and a
   pumpkin farm with a barn and scarecrow. Fog drifts along the lane. The
   hunter stands in the middle with a lantern glow and aims the current
   weapon at the cursor. Zombies, knife zombies, witches on brooms, ring
   wraiths, spiders, snakes and the two bosses are drawn as shaded
   sprites with hit flashes; every weapon has its own projectile. The HUD
   shows the chapter and wave, score, health and a six-slot weapon bar.
   Reads the state and draws it; it never changes the rules.

   The arena is 960x600, letterboxed exactly as game.js maps the mouse. */
(function (root) {
  "use strict";
  const D = root.GF_DATA;
  const AW = D.arena.w, AH = D.arena.h, GY = AH * 0.82;   // same ground line as sim.js
  const FONT = "'Trebuchet MS','Segoe UI',system-ui,sans-serif";
  const INK = "#0a0610";
  const MAX_RATIO = 2;
  const SLOTS = ["bullet", "knife", "chair", "dynamite", "pumpkin", "tomahawk"];
  const SCENE = {
    forest: { sky: ["#0d1a2a", "#1d3a46", "#3d5c52"], ground: ["#1f3322", "#101a12"], fog: "#9fc7b0" },
    ghost:  { sky: ["#141428", "#2c2c4a", "#5a5a78"], ground: ["#3a3446", "#1c1824"], fog: "#c0c0dc" },
    church: { sky: ["#0d0d1e", "#23234a", "#43406a"], ground: ["#26263a", "#12121c"], fog: "#b4b4e0" },
    spooky: { sky: ["#170a1a", "#3a1630", "#7a2f2a"], ground: ["#2a1a1e", "#140c10"], fog: "#e0a080" }
  };
  const calmQuery = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const look = { last: 0, bg: {} };
  let ctx = null;

  function init(canvas) {
    const c = canvas.getContext("2d");
    function fit() {
      const dpr = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    fit();
    window.addEventListener("resize", fit);
    return { ctx: c, fit, w: () => canvas.clientWidth, h: () => canvas.clientHeight };
  }

  const fill = (c, lw) => FX.ink(ctx, c, lw == null ? 2 : lw, INK);
  const pulse = t => FX.view.calm ? 1 : 0.65 + Math.sin(t * 3) * 0.35;

  // ---------- backdrops (cached per chapter look) ----------
  function backdrop(pal) {
    if (look.bg[pal]) return look.bg[pal];
    const c = document.createElement("canvas"); c.width = AW * 2; c.height = AH * 2;
    const g = c.getContext("2d"); g.scale(2, 2); g.lineJoin = "round"; g.lineCap = "round";
    const prev = ctx; ctx = g;
    const sc = SCENE[pal] || SCENE.forest;
    g.fillStyle = FX.fade(g, 0, 0, 0, GY, sc.sky); g.fillRect(0, 0, AW, GY);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + FX.rnd(i) * 0.6})`; g.fillRect(FX.rnd(i * 3) * AW, FX.rnd(i * 7) * GY * 0.6, 1.5, 1.5); }
    const mx = pal === "spooky" ? AW * 0.22 : AW * 0.78, my = 96, mr = pal === "spooky" ? 54 : 44;
    FX.glow(g, mx, my, mr * 3, pal === "spooky" ? "#ffb060" : "#fff4d0", 0.35);
    FX.disc(g, mx, my, mr); g.fillStyle = pal === "spooky" ? "#ffb35c" : "#f7f0d8"; g.fill();
    g.fillStyle = "rgba(0,0,0,.08)"; for (const [dx, dy, r] of [[-12, -8, 9], [10, 12, 7], [14, -14, 5]]) { FX.disc(g, mx + dx, my + dy, r); g.fill(); }
    // far hills
    g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.moveTo(0, GY);
    for (let x = 0; x <= AW; x += 40) g.lineTo(x, GY - 120 - Math.sin(x * 0.01 + pal.length) * 30 - FX.rnd(x) * 12);
    g.lineTo(AW, GY); g.fill();
    if (pal === "forest") {
      for (let i = 0; i < 26; i++) { const x = FX.rnd(i * 5) * AW, h = 120 + FX.rnd(i * 3) * 140; tree(g, x, GY - 6, h, i % 3 ? "#0c1a14" : "#12241a"); }
    } else if (pal === "ghost") {
      const fronts = [[30, 140, 110, "SALOON"], [170, 120, 140, "BANK"], [340, 100, 100, ""], [640, 110, 130, "HOTEL"], [800, 140, 120, "JAIL"]];
      for (const [x, w, h, sign] of fronts) {
        g.fillStyle = "#1a1626"; g.fillRect(x, GY - h, w, h); g.fillRect(x - 6, GY - h - 26, w + 12, 30);
        g.fillStyle = "#2a2438"; for (let i = 0; i < 3; i++) g.fillRect(x + 14 + i * (w / 3), GY - h + 20, w / 5, 26);
        g.fillStyle = "rgba(255,200,120,.35)"; g.fillRect(x + 14 + (w / 3), GY - h + 20, w / 5, 26);
        if (sign) { g.fillStyle = "#3a2e22"; g.fillRect(x + w / 2 - 34, GY - h - 20, 68, 16); g.fillStyle = "#c8a870"; g.font = `700 10px ${FONT}`; g.textAlign = "center"; g.fillText(sign, x + w / 2, GY - h - 8); }
        g.fillStyle = "#120f1a"; g.fillRect(x + w / 2 - 12, GY - 44, 24, 44);
      }
      g.strokeStyle = "#1a1626"; g.lineWidth = 3; g.beginPath(); g.moveTo(520, GY); g.lineTo(520, GY - 120); g.moveTo(500, GY - 110); g.lineTo(540, GY - 110); g.stroke();   // windmill pole
    } else if (pal === "church") {
      const cx = AW * 0.32;
      g.fillStyle = "#14132a"; g.fillRect(cx - 90, GY - 150, 180, 150);
      g.beginPath(); g.moveTo(cx - 100, GY - 150); g.lineTo(cx, GY - 220); g.lineTo(cx + 100, GY - 150); g.fill();
      g.fillRect(cx + 40, GY - 260, 44, 110); g.beginPath(); g.moveTo(cx + 34, GY - 260); g.lineTo(cx + 62, GY - 330); g.lineTo(cx + 90, GY - 260); g.fill();
      g.strokeStyle = "#14132a"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + 62, GY - 330); g.lineTo(cx + 62, GY - 356); g.moveTo(cx + 52, GY - 346); g.lineTo(cx + 72, GY - 346); g.stroke();
      g.fillStyle = "rgba(255,190,110,.55)"; FX.box(g, cx - 18, GY - 130, 36, 60, 18); g.fill(); FX.disc(g, cx + 62, GY - 226, 10); g.fill();
      for (let i = 0; i < 12; i++) { const x = 20 + i * 80 + FX.rnd(i) * 30; if (Math.abs(x - cx) < 110) continue; const h = 30 + FX.rnd(i * 3) * 20; FX.box(g, x, GY - h, 26, h + 4, 12); FX.ink(g, "#4a4862", 1.5, INK); if (i % 3 === 0) { g.fillStyle = "#4a4862"; g.fillRect(x + 11, GY - h - 18, 4, 20); g.fillRect(x + 4, GY - h - 12, 18, 4); } }
      for (let x = 0; x < AW; x += 16) { g.fillStyle = "#0d0c1a"; g.fillRect(x, GY - 34, 3, 34); } g.fillRect(0, GY - 30, AW, 3);
    } else {
      const bx = AW * 0.7;
      g.fillStyle = "#3a1418"; g.fillRect(bx - 90, GY - 140, 180, 140);
      g.beginPath(); g.moveTo(bx - 106, GY - 140); g.lineTo(bx, GY - 210); g.lineTo(bx + 106, GY - 140); g.fill();
      g.strokeStyle = "#1a0a0c"; g.lineWidth = 4; g.strokeRect(bx - 40, GY - 90, 80, 90); g.beginPath(); g.moveTo(bx - 40, GY - 90); g.lineTo(bx + 40, GY); g.moveTo(bx + 40, GY - 90); g.lineTo(bx - 40, GY); g.stroke();
      // scarecrow
      const sx = AW * 0.28; g.strokeStyle = "#2a1a10"; g.lineWidth = 5; g.beginPath(); g.moveTo(sx, GY); g.lineTo(sx, GY - 130); g.moveTo(sx - 46, GY - 96); g.lineTo(sx + 46, GY - 96); g.stroke();
      FX.disc(g, sx, GY - 130, 15); FX.ink(g, "#c89a4a", 2, INK); FX.poly(g, [sx - 22, GY - 136, sx + 22, GY - 136, sx, GY - 168]); FX.ink(g, "#3a2a1a", 2, INK);
      FX.poly(g, [sx - 18, GY - 110, sx + 18, GY - 110, sx + 24, GY - 60, sx - 24, GY - 60]); FX.ink(g, "#6a3a2a", 2, INK);
      for (let i = 0; i < 14; i++) { const x = 30 + i * 68 + FX.rnd(i) * 20, y = GY + 14 + FX.rnd(i * 3) * 50; pumpkin(g, x, y, 12 + FX.rnd(i * 5) * 8, false); }
    }
    // ground
    g.fillStyle = FX.fade(g, 0, GY, 0, AH, (SCENE[pal] || SCENE.forest).ground); g.fillRect(0, GY, AW, AH - GY);
    g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(0, GY, AW, 2);
    for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(0,0,0,.22)"; FX.disc(g, FX.rnd(i * 9) * AW, GY + 10 + FX.rnd(i * 13) * (AH - GY - 14), 3 + FX.rnd(i) * 6, 1.5 + FX.rnd(i) * 2); g.fill(); }
    ctx = prev;
    return (look.bg[pal] = c);
  }
  function tree(g, x, base, h, col) {
    g.fillStyle = col; g.fillRect(x - 3, base - h * 0.25, 6, h * 0.25);
    for (let i = 0; i < 4; i++) { const w = h * (0.26 - i * 0.05), y = base - h * 0.2 - i * h * 0.2; g.beginPath(); g.moveTo(x, y - h * 0.3); g.lineTo(x + w, y); g.lineTo(x - w, y); g.fill(); }
  }
  function pumpkin(g, x, y, r, lit) {
    FX.disc(g, x, y + r * 0.7, r * 1.1, r * 0.3); g.fillStyle = "rgba(0,0,0,.3)"; g.fill();
    for (const dx of [-0.45, 0.45, 0]) { FX.disc(g, x + dx * r, y, r * (dx ? 0.62 : 0.7), r * 0.78); FX.ink(g, dx ? "#d8661e" : "#f07a24", 1.5, INK); }
    g.fillStyle = "#2f5a1e"; g.fillRect(x - 2, y - r * 0.95, 4, r * 0.35);
    if (lit) { g.fillStyle = "#ffe066"; FX.poly(g, [x - r * 0.4, y - r * 0.1, x - r * 0.15, y - r * 0.3, x - r * 0.1, y]); g.fill(); FX.poly(g, [x + r * 0.4, y - r * 0.1, x + r * 0.15, y - r * 0.3, x + r * 0.1, y]); g.fill(); FX.poly(g, [x - r * 0.4, y + r * 0.2, x + r * 0.4, y + r * 0.2, x, y + r * 0.45]); g.fill(); }
  }
  function fog(t, color, alpha) {
    for (let i = 0; i < 5; i++) {
      const x = ((FX.view.calm ? 0 : t * (10 + i * 4)) + i * 260) % (AW + 400) - 200, y = GY - 20 + (i % 3) * 22;
      const gr = ctx.createRadialGradient(x, y, 10, x, y, 220);
      gr.addColorStop(0, color + "40"); gr.addColorStop(1, color + "00");
      ctx.globalAlpha = alpha; ctx.fillStyle = gr; FX.disc(ctx, x, y, 220, 50); ctx.fill(); ctx.globalAlpha = 1;
    }
  }

  // ---------- enemies ----------
  function enemy(e, t) {
    const d = e.def, flash = e.hitT > 0, r = e.r;
    const body = c => flash ? "#ffffff" : c;
    if (!d.fly) { FX.disc(ctx, e.x, Math.min(GY + 12, e.y + r * 1.1), r * 0.9, r * 0.25); ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fill(); }
    ctx.save(); ctx.translate(e.x, e.y);
    const face = (e.vx || 0) < 0 ? -1 : 1;
    if (d.boss === "vampire") {
      const flap = FX.view.calm ? 0.3 : Math.sin(e.t * 4) * 0.35;
      FX.glow(ctx, 0, 0, r * 2.4, "#c0182c", 0.35);
      for (const s of [-1, 1]) { ctx.save(); ctx.scale(s, 1); ctx.rotate(flap); FX.poly(ctx, [r * 0.3, -r * 0.3, r * 1.9, -r * 0.9, r * 1.6, -r * 0.2, r * 1.9, r * 0.2, r * 1.3, r * 0.3, r * 1.2, r * 0.8, r * 0.4, r * 0.6]); fill(body("#2a0c18"), 2.5); ctx.restore(); }
      FX.poly(ctx, [-r * 0.6, -r * 0.3, r * 0.6, -r * 0.3, r * 0.8, r * 1.0, -r * 0.8, r * 1.0]); fill(body("#7a1a2c"), 2.5);
      FX.poly(ctx, [-r * 0.25, -r * 0.3, r * 0.25, -r * 0.3, 0, r * 0.4]); fill("#e8e0d0", 1.5);
      FX.poly(ctx, [-r * 0.7, -r * 0.6, -r * 0.35, -r * 0.2, -r * 0.8, -r * 0.1]); fill(body("#c0182c"), 1.5); FX.poly(ctx, [r * 0.7, -r * 0.6, r * 0.35, -r * 0.2, r * 0.8, -r * 0.1]); fill(body("#c0182c"), 1.5);
      FX.disc(ctx, 0, -r * 0.62, r * 0.34, r * 0.4); fill(body("#d8d0e0"), 2);
      FX.poly(ctx, [-r * 0.34, -r * 0.8, 0, -r * 0.66, r * 0.34, -r * 0.8, r * 0.3, -r * 1.02, -r * 0.3, -r * 1.02]); fill("#160810", 1.5);
      ctx.fillStyle = "#ff2a3a"; FX.disc(ctx, -r * 0.12, -r * 0.64, 3); ctx.fill(); FX.disc(ctx, r * 0.12, -r * 0.64, 3); ctx.fill();
      ctx.fillStyle = "#fff"; FX.poly(ctx, [-5, -r * 0.42, -2, -r * 0.42, -3.5, -r * 0.34]); ctx.fill(); FX.poly(ctx, [5, -r * 0.42, 2, -r * 0.42, 3.5, -r * 0.34]); ctx.fill();
    } else if (d.boss === "theatre") {
      FX.glow(ctx, 0, 0, r * 2.2, "#b8a8ff", 0.3);
      const sway = FX.view.calm ? 0 : Math.sin(e.t * 2) * 6;
      FX.poly(ctx, [-r * 0.9, -r * 0.2, r * 0.9, -r * 0.2, r * 1.2 + sway, r * 1.1, r * 0.4, r * 0.8, 0 + sway, r * 1.2, -r * 0.4, r * 0.8, -r * 1.2 + sway, r * 1.1]); fill(body("#1c1430"), 2.5);
      FX.poly(ctx, [-r * 0.9, -r * 0.2, -r * 0.5, -r * 0.6, r * 0.5, -r * 0.6, r * 0.9, -r * 0.2]); fill(body("#4a1a2a"), 2);
      FX.disc(ctx, 0, -r * 0.72, r * 0.42, r * 0.5); fill(body("#f4f0e8"), 2.5);                 // mask
      ctx.fillStyle = INK; FX.disc(ctx, -r * 0.16, -r * 0.78, r * 0.09, r * 0.05); ctx.fill(); FX.disc(ctx, r * 0.16, -r * 0.78, r * 0.09, r * 0.05); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -r * 0.56, r * 0.14, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      FX.box(ctx, -r * 0.5, -r * 1.36, r, r * 0.42, 3); fill("#120c1e", 2); FX.box(ctx, -r * 0.7, -r * 0.98, r * 1.4, r * 0.1, 2); fill("#120c1e", 1.5);
    } else if (d.fly && e.type === "witch") {
      ctx.scale(face, 1); ctx.translate(0, FX.view.calm ? 0 : Math.sin(e.t * 4) * 6);
      ctx.strokeStyle = "#6a4a2a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-r * 1.4, r * 0.5); ctx.lineTo(r * 1.2, r * 0.2); ctx.stroke();
      FX.poly(ctx, [-r * 1.4, r * 0.5, -r * 2.1, r * 0.1, -r * 2.2, r * 0.8, -r * 2.0, r * 1.1]); fill("#c8a050", 1.5);
      FX.poly(ctx, [-r * 0.5, -r * 0.2, r * 0.5, -r * 0.2, r * 0.8, r * 0.6, -r * 0.9, r * 0.6]); fill(body(d.color), 2);
      FX.disc(ctx, r * 0.05, -r * 0.45, r * 0.32); fill(body("#9ad07a"), 2);
      FX.poly(ctx, [-r * 0.6, -r * 0.62, r * 0.7, -r * 0.62, r * 0.1, -r * 1.6]); fill(body("#24142e"), 2);
      ctx.fillStyle = "#ffd75e"; FX.disc(ctx, r * 0.18, -r * 0.48, 2.4); ctx.fill();
      ctx.fillStyle = "#9ad07a"; FX.poly(ctx, [r * 0.3, -r * 0.4, r * 0.6, -r * 0.3, r * 0.3, -r * 0.25]); ctx.fill();
    } else if (d.fly) {   // ring wraith
      ctx.translate(0, FX.view.calm ? 0 : Math.sin(e.t * 4) * 6);
      FX.glow(ctx, 0, 0, r * 2, "#b08adf", 0.45);
      const wav = FX.view.calm ? 0 : Math.sin(e.t * 6) * 3;
      FX.poly(ctx, [-r * 0.8, -r * 0.2, r * 0.8, -r * 0.2, r * 0.7, r * 1.0, r * 0.3, r * 0.7 + wav, 0, r * 1.1, -r * 0.3, r * 0.7 - wav, -r * 0.7, r * 1.0]); fill(body("rgba(200,170,255,.75)"), 2);
      FX.disc(ctx, 0, -r * 0.35, r * 0.55); fill(body("rgba(220,200,255,.9)"), 2);
      ctx.fillStyle = INK; FX.disc(ctx, -r * 0.18, -r * 0.4, 3, 4.5); ctx.fill(); FX.disc(ctx, r * 0.18, -r * 0.4, 3, 4.5); ctx.fill();
      ctx.strokeStyle = "#ffd75e"; ctx.lineWidth = 2.5; FX.disc(ctx, 0, -r * 1.05, r * 0.5, r * 0.16); ctx.stroke();
    } else if (e.type === "spider") {
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const a = (FX.view.calm ? 0 : Math.sin(e.t * 14 + i) * 0.25) + (i - 1.5) * 0.45; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * Math.cos(a) * r * 1.1, -r * 0.3 + Math.sin(a) * r); ctx.lineTo(s * Math.cos(a) * r * 1.7, r * 0.9); ctx.stroke(); }
      FX.disc(ctx, -face * r * 0.4, -r * 0.1, r * 0.8, r * 0.65); fill(body("#3a2a4a"), 2);
      FX.disc(ctx, face * r * 0.45, 0, r * 0.45); fill(body("#4a3a5a"), 2);
      ctx.fillStyle = "#ff3a3a"; for (const dy of [-3, 2]) { FX.disc(ctx, face * r * 0.65, dy, 2); ctx.fill(); }
      ctx.fillStyle = "#c03030"; FX.poly(ctx, [-face * r * 0.5, -r * 0.4, -face * r * 0.2, -r * 0.1, -face * r * 0.6, 0]); ctx.fill();
    } else if (e.type === "snake") {
      ctx.scale(face, 1);
      for (let i = 4; i >= 0; i--) { FX.disc(ctx, -i * r * 0.75, r * 0.5 + Math.sin((FX.view.calm ? 0 : e.t * 8) - i) * 3, r * (0.62 - i * 0.07)); fill(body(i % 2 ? "#5a7a3c" : "#6e9446"), 1.6); }
      FX.disc(ctx, r * 0.5, r * 0.2, r * 0.6, r * 0.45); fill(body("#7aa04c"), 2);
      ctx.fillStyle = "#ffeb3b"; FX.disc(ctx, r * 0.7, r * 0.05, 2.5); ctx.fill();
      ctx.strokeStyle = "#d83030"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(r * 1.05, r * 0.3); ctx.lineTo(r * 1.4, r * 0.25); ctx.stroke();
    } else {   // walker, runner, knife zombie
      ctx.scale(face, 1);
      const fast = d.speed > 60, sh = FX.view.calm ? 0 : Math.sin(e.t * (fast ? 10 : 5));
      ctx.strokeStyle = INK; ctx.lineWidth = r * 0.42;
      ctx.beginPath(); ctx.moveTo(-r * 0.2, r * 0.5); ctx.lineTo(-r * 0.25 + sh * r * 0.25, r * 1.15); ctx.moveTo(r * 0.2, r * 0.5); ctx.lineTo(r * 0.25 - sh * r * 0.25, r * 1.15); ctx.stroke();
      ctx.strokeStyle = body("#2a2a3a"); ctx.lineWidth = r * 0.3; ctx.stroke();
      FX.box(ctx, -r * 0.5, -r * 0.4, r, r * 1.0, 4); fill(body(e.type === "knifeZ" ? "#6a4a3a" : fast ? "#5a6a3a" : "#4a5a6a"), 2);
      ctx.fillStyle = "rgba(0,0,0,.25)"; FX.poly(ctx, [-r * 0.5, r * 0.4, -r * 0.2, r * 0.2, 0, r * 0.6, r * 0.3, r * 0.3, r * 0.5, r * 0.6, r * 0.5, r * 0.6]); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(r * 0.2, -r * 0.2); ctx.lineTo(r * 1.1, -r * 0.35 + sh * 3); ctx.stroke();
      ctx.strokeStyle = body(d.color); ctx.lineWidth = 4; ctx.stroke();
      if (e.type === "knifeZ") { ctx.save(); ctx.translate(r * 1.1, -r * 0.35 + sh * 3); ctx.rotate(-0.8); FX.poly(ctx, [0, -2, r * 0.9, -1, 0, 3]); fill("#e0e4ec", 1.2); ctx.restore(); }
      FX.disc(ctx, r * 0.08, -r * 0.72, r * 0.42); fill(body(d.color), 2);
      ctx.fillStyle = "#d8ff9a"; FX.disc(ctx, r * 0.18, -r * 0.78, 2.6); ctx.fill(); FX.disc(ctx, r * 0.36, -r * 0.74, 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(r * 0.12, -r * 0.55); ctx.lineTo(r * 0.36, -r * 0.55); ctx.stroke();
    }
    ctx.restore();
    if (e.hp < e.maxHp && e.maxHp > 40) FX.bar(ctx, e.x - r, e.y - r * (d.boss ? 1.6 : 1.4) - 10, r * 2, d.boss ? 8 : 5, Math.max(0, e.hp / e.maxHp), ["#b9f6ca", "#2e7d32"]);
    if (e.burnT > 0 && !FX.view.calm) for (let i = 0; i < 3; i++) { const fx = e.x - r * 0.4 + i * r * 0.4, fy = e.y - r * 0.6 - Math.abs(Math.sin(t * 9 + i)) * 8; FX.poly(ctx, [fx - 4, fy + 8, fx, fy - 6, fx + 4, fy + 8]); ctx.fillStyle = "#ff9a3c"; ctx.fill(); }
  }

  // ---------- player and shots ----------
  function weaponShape(key, scale) {
    ctx.save(); ctx.scale(scale, scale);
    if (key === "bullet") { FX.box(ctx, 0, -3, 24, 6, 2); fill("#3a3a44", 1.5); FX.box(ctx, -2, 0, 7, 9, 2); fill("#6a4a2a", 1.2); }
    else if (key === "knife") { FX.poly(ctx, [6, -3, 28, 0, 6, 3]); fill("#e0e4ec", 1.2); FX.box(ctx, -2, -2.5, 9, 5, 2); fill("#4a2a1a", 1.2); }
    else if (key === "chair") { FX.box(ctx, 4, -10, 14, 4, 1); fill("#c8a23c", 1.2); ctx.strokeStyle = "#8a6a20"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(6, 8); ctx.moveTo(16, -6); ctx.lineTo(16, 8); ctx.moveTo(18, -10); ctx.lineTo(20, -22); ctx.stroke(); }
    else if (key === "dynamite") { FX.box(ctx, 4, -4, 18, 8, 3); fill("#c0392b", 1.5); ctx.strokeStyle = "#d8c8a0"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(22, 0); ctx.quadraticCurveTo(28, -6, 30, -2); ctx.stroke(); }
    else if (key === "pumpkin") pumpkin(ctx, 14, 0, 8, true);
    else { ctx.strokeStyle = "#6a4a2a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(24, 0); ctx.stroke(); FX.poly(ctx, [18, -2, 28, -9, 30, 2, 22, 4]); fill("#9a8fb0", 1.5); }
    ctx.restore();
  }
  function player(s, t) {
    const p = s.player, ang = Math.atan2(s.aim.y - p.y, s.aim.x - p.x), face = Math.cos(ang) < 0 ? -1 : 1;
    FX.glow(ctx, p.x, p.y - 10, 90, "#ffc870", 0.25);
    FX.disc(ctx, p.x, GY + 8, 20, 5); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fill();
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(face, 1);
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(-6, 28); ctx.moveTo(4, 10); ctx.lineTo(6, 28); ctx.stroke();
    ctx.strokeStyle = "#2a2a3a"; ctx.lineWidth = 5; ctx.stroke();
    FX.poly(ctx, [-11, -10, 11, -10, 14, 16, -14, 16]); fill("#5a3a2a", 2);         // coat
    FX.poly(ctx, [-3, -10, 3, -10, 0, 8]); fill("#e8dcc0", 1.2);
    FX.disc(ctx, 0, -18, 8); fill("#f0d0b0", 2);
    FX.disc(ctx, 0, -24, 14, 3.5); fill("#2a1c14", 1.5); FX.box(ctx, -7, -34, 14, 10, 3); fill("#2a1c14", 1.5);   // hat
    ctx.fillStyle = INK; ctx.fillRect(2, -19, 2, 2);
    ctx.restore();
    ctx.save(); ctx.translate(p.x, p.y - 4); ctx.rotate(ang);
    if (face < 0) ctx.scale(1, -1);
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, 0); ctx.stroke(); ctx.strokeStyle = "#5a3a2a"; ctx.lineWidth = 4; ctx.stroke();
    ctx.translate(10, 0); weaponShape(s.weapon, 1);
    ctx.restore();
    if (p.hitT > 0 && Math.floor(p.hitT * 20) % 2 === 0) { ctx.strokeStyle = "rgba(255,90,80,.8)"; ctx.lineWidth = 3; FX.disc(ctx, p.x, p.y, p.r + 10); ctx.stroke(); }
    // aim
    ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 1; ctx.setLineDash([4, 7]); ctx.beginPath(); ctx.moveTo(p.x, p.y - 8); ctx.lineTo(s.aim.x, s.aim.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; FX.disc(ctx, s.aim.x, s.aim.y, 10); ctx.stroke();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ctx.beginPath(); ctx.moveTo(s.aim.x + dx * 6, s.aim.y + dy * 6); ctx.lineTo(s.aim.x + dx * 15, s.aim.y + dy * 15); ctx.stroke(); }
    void t;
  }
  function shot(b, t) {
    const a = Math.atan2(b.vy, b.vx);
    if (b.weapon === "bullet" || !D.weapons[b.weapon]) {
      ctx.strokeStyle = "rgba(255,233,160,.4)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - Math.cos(a) * 18, b.y - Math.sin(a) * 18); ctx.stroke();
      FX.glow(ctx, b.x, b.y, 10, "#ffe9a0", 0.7); FX.disc(ctx, b.x, b.y, 3); ctx.fillStyle = "#fff8d0"; ctx.fill(); return;
    }
    const spin = b.weapon === "knife" || b.weapon === "tomahawk" || b.weapon === "chair";
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(spin && !FX.view.calm ? t * 18 : a);
    ctx.translate(-14, 0); weaponShape(b.weapon, 0.9); ctx.restore();
    if (b.burn) FX.glow(ctx, b.x, b.y, 18, "#ff8a2a", 0.5);
    if (b.weapon === "dynamite" && !FX.view.calm) { FX.disc(ctx, b.x + Math.cos(a) * 12, b.y + Math.sin(a) * 12, 2.5 + Math.random() * 1.5); ctx.fillStyle = "#ffeb3b"; ctx.fill(); }
  }
  function pickup(pk, t) {
    const y = pk.y + (FX.view.calm ? 0 : Math.sin(t * 4 + pk.x) * 3), col = D.weapons[pk.type].color;
    const fade = pk.life < 2 && !FX.view.calm ? (Math.floor(t * 8) % 2 ? 0.4 : 1) : 1;
    ctx.globalAlpha = fade;
    FX.glow(ctx, pk.x, y, 26, col, 0.5);
    FX.box(ctx, pk.x - 15, y - 13, 30, 26, 6); fill("#2a1a34", 2); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(pk.x - 12, y); weaponShape(pk.type, 0.8); ctx.restore();
    ctx.globalAlpha = 1;
  }

  // ---------- HUD ----------
  function hud(s, t) {
    FX.box(ctx, 12, 10, 250, 46, 10); fill("rgba(14,8,22,.82)", 2);
    FX.text(ctx, s.chapter.name, 26, 30, { size: 15, weight: 900, font: FONT, color: "#ffb35c", align: "left" });
    const waves = s.chapter.waves, cur = Math.max(0, s.waveIdx + 1);
    if (s.bossSpawned) FX.text(ctx, "BOSS", 248, 30, { size: 13, weight: 900, font: FONT, color: "#ff5a5a", align: "right" });
    else for (let i = 0; i < waves; i++) { FX.disc(ctx, 248 - (waves - 1 - i) * 14, 25, 5); ctx.fillStyle = i < cur ? "#ffb35c" : "rgba(255,255,255,.15)"; ctx.fill(); }
    FX.text(ctx, s.bossSpawned ? "Final night" : `Wave ${cur}/${waves}`, 26, 48, { size: 11, weight: 700, font: FONT, color: "#c8b8e0", align: "left" });
    FX.box(ctx, AW / 2 - 110, 10, 220, 46, 10); fill("rgba(14,8,22,.82)", 2);
    FX.text(ctx, String(Math.round(s.score)), AW / 2, 36, { size: 22, weight: 900, font: FONT, color: "#fff4d0" });
    FX.text(ctx, `SCORE · ${s.kills} KILLS`, AW / 2, 50, { size: 9, weight: 800, font: FONT, color: "#9a8fb0" });
    FX.box(ctx, AW - 262, 10, 250, 46, 10); fill("rgba(14,8,22,.82)", 2);
    FX.text(ctx, "HUNTER", AW - 248, 28, { size: 11, weight: 900, font: FONT, color: "#f0e6d2", align: "left" });
    FX.text(ctx, String(Math.ceil(s.hp)), AW - 26, 28, { size: 12, weight: 900, font: FONT, color: s.hp > 30 ? "#b9f6ca" : "#ff8a80", align: "right" });
    FX.bar(ctx, AW - 248, 36, 222, 10, Math.max(0, s.hp / D.player.hp), s.hp > 30 ? ["#b9f6ca", "#2e7d32"] : ["#ff8a80", "#c62828"]);
    // weapon slots
    const sw = 64, sx = AW / 2 - (SLOTS.length * sw + (SLOTS.length - 1) * 6) / 2, sy = AH - 58;
    SLOTS.forEach((k, i) => {
      const w = D.weapons[k], have = w.ammo === Infinity || (s.ammo[k] || 0) > 0, on = s.weapon === k, x = sx + i * (sw + 6);
      ctx.globalAlpha = have ? 1 : 0.4;
      FX.box(ctx, x, sy, sw, 48, 8); fill(on ? "rgba(255,179,92,.25)" : "rgba(14,8,22,.82)", 2);
      if (on) { ctx.strokeStyle = "#ffb35c"; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.save(); ctx.translate(x + 18, sy + 20); weaponShape(k, 0.9); ctx.restore();
      FX.text(ctx, String(i + 1), x + 8, sy + 14, { size: 9, weight: 900, font: FONT, color: "#9a8fb0", align: "left" });
      FX.text(ctx, w.ammo === Infinity ? "∞" : String(s.ammo[k] || 0), x + sw / 2, sy + 42, { size: 11, weight: 800, font: FONT, color: on ? "#ffe9a0" : "#c8b8e0" });
      ctx.globalAlpha = 1;
    });
    FX.text(ctx, "Click / SPACE fire · 1-6 weapons", 14, AH - 10, { size: 10, weight: 400, font: FONT, color: "#7a6f90", align: "left" });
    void t;
  }
  function ratingFor(score) {
    const par = D.chapters.reduce((x, c) => x + c.par, 0);
    const r = score / par;
    return r >= 0.9 ? "VAMPIRE HUNTER" : r >= 0.6 ? "NIGHT WATCH" : r >= 0.3 ? "LANTERN BEARER" : "FRESH MEAT";
  }
  function card(title, color, lines, t) {
    ctx.fillStyle = "rgba(6,3,10,.6)"; ctx.fillRect(0, 0, AW, AH);
    const w = 560, h = 210, x = AW / 2 - w / 2, y = AH / 2 - h / 2 - 20;
    FX.box(ctx, x, y, w, h, 16); fill("rgba(18,10,28,.95)", 3);
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; FX.box(ctx, x + 8, y + 8, w - 16, h - 16, 10); ctx.stroke();
    FX.text(ctx, title, AW / 2, y + 74, { size: 40, weight: 900, font: FONT, color, line: INK, width: 6, fit: w - 40 });
    FX.text(ctx, lines[0], AW / 2, y + 120, { size: 18, weight: 700, font: FONT, color: "#f0e6d2", fit: w - 40 });
    ctx.globalAlpha = pulse(t); FX.text(ctx, lines[1], AW / 2, y + 166, { size: 14, weight: 800, font: FONT, color: "#c8b8e0" }); ctx.globalAlpha = 1;
  }
  function title(t) {
    ctx.drawImage(backdrop("spooky"), 0, 0, AW, AH);
    fog(t, "#e0a080", 1);
    ctx.fillStyle = "rgba(10,4,14,.45)"; ctx.fillRect(0, 0, AW, AH);
    const bats = 7;
    for (let i = 0; i < bats; i++) {
      const bx = (FX.rnd(i) * AW + (FX.view.calm ? 0 : t * (30 + i * 6))) % (AW + 60) - 30, by = 60 + FX.rnd(i * 3) * 160 + Math.sin(t * 2 + i) * 10, f = FX.view.calm ? 0.5 : Math.abs(Math.sin(t * 12 + i));
      ctx.fillStyle = "#0a0610"; FX.poly(ctx, [bx, by, bx - 14, by - 6 * f, bx - 8, by + 2, bx - 16, by + 4, bx, by + 6, bx + 16, by + 4, bx + 8, by + 2, bx + 14, by - 6 * f]); ctx.fill();
    }
    pumpkin(ctx, AW / 2 - 330, GY + 30, 26, true); FX.glow(ctx, AW / 2 - 330, GY + 30, 60, "#ffb35c", 0.4);
    pumpkin(ctx, AW / 2 + 340, GY + 40, 20, true); FX.glow(ctx, AW / 2 + 340, GY + 40, 50, "#ffb35c", 0.4);
    FX.text(ctx, "VAMPIRE LANE", AW / 2, AH * 0.3, { size: 74, weight: 900, font: FONT, color: "#ffb35c", line: INK, width: 9 });
    FX.text(ctx, "SURVIVAL", AW / 2, AH * 0.42, { size: 58, weight: 900, font: FONT, color: "#f0e6d2", line: INK, width: 8 });
    FX.text(ctx, D.subtitle, AW / 2, AH * 0.5, { size: 20, weight: 700, font: FONT, color: "#e0c8ff", line: INK, width: 4 });
    D.chapters.forEach((c, i) => {
      const x = AW / 2 + (i - 2) * 124;
      FX.box(ctx, x - 56, AH * 0.57, 112, 40, 8); fill("rgba(18,10,28,.88)", 2);
      FX.text(ctx, `${i + 1}`, x - 42, AH * 0.57 + 25, { size: 15, weight: 900, font: FONT, color: "#ffb35c" });
      FX.text(ctx, c.name, x + 8, AH * 0.57 + 25, { size: 11, weight: 800, font: FONT, color: "#f0e6d2", fit: 80 });
    });
    ctx.globalAlpha = pulse(t); FX.text(ctx, "Click or SPACE to start · 1-5 picks a chapter", AW / 2, AH * 0.9, { size: 17, weight: 800, font: FONT, color: "#fff4d0", line: INK, width: 4 }); ctx.globalAlpha = 1;
  }

  function render(c, view, s, screen) {
    ctx = c;
    const W = view.w(), H = view.h();
    const v = FX.view, now = performance.now() / 1000;
    v.dt = Math.min(0.05, look.last ? now - look.last : 0); look.last = now; v.t += v.dt; v.calm = calmQuery.matches;
    const ratio = Math.min(MAX_RATIO, window.devicePixelRatio || 1);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.globalAlpha = 1; ctx.lineJoin = "round"; ctx.lineCap = "round";
    const scale = Math.min(W / AW, H / AH), ox = (W - AW * scale) / 2, oy = (H - AH * scale) / 2;   // same letterbox as game.js arenaCoords()
    v.k = ratio * scale; v.x = 0; v.y = 0; v.w = AW; v.h = AH;
    ctx.fillStyle = "#07040c"; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale);
    ctx.beginPath(); ctx.rect(0, 0, AW, AH); ctx.clip();
    const t = v.t;
    if (screen === "title") { title(t); ctx.restore(); return; }
    const pal = s.chapter.pal;
    ctx.drawImage(backdrop(pal), 0, 0, AW, AH);
    fog(t, (SCENE[pal] || SCENE.forest).fog, 0.8);
    if (s.pickups) for (const pk of s.pickups) pickup(pk, t);
    if (s.enemies) {
      const order = s.enemies.slice().sort((a, b) => a.y - b.y);
      for (const e of order) enemy(e, t);
    }
    if (s.player) player(s, t);
    if (s.bullets) for (const b of s.bullets) shot(b, t);
    if (s.particles) { ctx.save(); ctx.globalCompositeOperation = "lighter"; for (const pt of s.particles) { ctx.globalAlpha = Math.max(0, Math.min(1, pt.life * 2)); FX.disc(ctx, pt.x, pt.y, 3); ctx.fillStyle = pt.color; ctx.fill(); } ctx.restore(); ctx.globalAlpha = 1; }
    FX.vignette(ctx, 0.4);
    if (s.player) hud(s, t);
    if (screen === "chapterClear") card(`${s.chapter.name} CLEARED`, "#ffb35c", [`Score ${Math.round(s.score)}`, "SPACE next chapter · R replay"], t);
    else if (screen === "won") card("DAWN BREAKS", "#ffd76a", [`Final score ${Math.round(s.score)} — rating: ${ratingFor(s.score)}`, "SPACE for title"], t);
    else if (screen === "lost") card("YOU FELL", "#ff6a55", [`Score ${Math.round(s.score)}`, "R to try again · T for title"], t);
    ctx.restore();
  }

  root.GF_RENDER = { init, render, ratingFor };
})(typeof window !== "undefined" ? window : globalThis);
