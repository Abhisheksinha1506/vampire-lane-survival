/* game.js — shell for "Vampire Lane Survival". */
(function () {
  "use strict";
  const view = GF_RENDER.init(document.getElementById("cv"));
  const ctx = view.ctx;
  const mouse = { x: 480, y: 240, down: false };
  const keys = {};
  let screen = "title", chapterIdx = 0, state = null, showTitle = true;

  function arenaCoords() {
    // convert client coords to arena coords (960x600 letterboxed)
    const rect = document.getElementById("cv").getBoundingClientRect();
    const scale = Math.min(rect.width / 960, rect.height / 600);
    const ox = (rect.width - 960 * scale) / 2, oy = (rect.height - 600 * scale) / 2;
    return {
      x: (mouse.x - ox) / scale, y: (mouse.y - oy) / scale
    };
  }

  function readInput() {
    const a = arenaCoords();
    return {
      aimX: a.x, aimY: a.y,
      fire: mouse.down || keys[" "] || false,
      weapon: keys["1"] ? "bullet" : keys["2"] ? "knife" : keys["3"] ? "chair" : keys["4"] ? "dynamite" : keys["5"] ? "pumpkin" : keys["6"] ? "tomahawk" : null
    };
  }

  function startChapter(i) {
    chapterIdx = i;
    state = GF_SIM.createGame(i);
    screen = "playing"; showTitle = false;
  }

  const cv = document.getElementById("cv");
  cv.addEventListener("mousemove", e => {
    const r = cv.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  cv.addEventListener("mousedown", e => { mouse.down = true; if (showTitle) startChapter(chapterIdx); });
  window.addEventListener("mouseup", () => { mouse.down = false; });
  document.addEventListener("keydown", e => {
    keys[e.key] = true;
    if (e.key === " ") e.preventDefault();
    if (showTitle) {
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 6) startChapter(n - 1);
      else if (e.key === " " || e.key === "Enter") startChapter(0);
      return;
    }
    if (state && state.status === "chapterClear") {
      if (e.key === " ") { if (chapterIdx < GF_DATA.chapters.length - 1) startChapter(chapterIdx + 1); else showTitle = true, screen = "title"; }
      if (e.key === "r" || e.key === "R") startChapter(chapterIdx);
    } else if (state && state.status === "won") {
      if (e.key === " " || e.key === "r" || e.key === "R" || e.key === "t" || e.key === "T") { showTitle = true; screen = "title"; }
    } else if (state && state.status === "lost") {
      if (e.key === "r" || e.key === "R") startChapter(chapterIdx);
      if (e.key === "t" || e.key === "T") { showTitle = true; screen = "title"; }
    }
  });
  document.addEventListener("keyup", e => { keys[e.key] = false; });

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (screen === "playing" && state) {
      GF_SIM.step(state, readInput(), dt);
      if (state.status !== "playing") screen = state.status;
    }
    GF_RENDER.render(ctx, view, state || { chapter: { name: "", pal: "meadow", waves: 0 } },
      showTitle ? "title" : (state ? state.status : "title"));
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
