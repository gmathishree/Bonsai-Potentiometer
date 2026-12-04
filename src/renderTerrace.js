(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.RenderTerrace = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  function ensurePetals(state) {
    if (state.ambientPetals && state.ambientPetals.length > 0) return;
    state.ambientPetals = [];
    for (let i = 0; i < 18; i += 1) {
      state.ambientPetals.push({
        x: Math.random() * state.worldWidth,
        y: 100 + Math.random() * 440,
        vx: 10 + Math.random() * 14,
        vy: 6 + Math.random() * 8,
        size: 2.5 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  function drawBonsaiBackdrop(ctx, state) {
    const sway = Math.sin(state.elapsed * 0.8) * 3;

    ctx.save();
    ctx.globalAlpha = 0.24;

    // Gnarled bonsai trunk rising behind the central terrace
    ctx.strokeStyle = "#6c4832";
    ctx.lineCap = "round";
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(640, 540);
    ctx.bezierCurveTo(615, 455, 675, 390, 635, 310);
    ctx.bezierCurveTo(605, 255, 650, 210, 640 + sway * 0.4, 165);
    ctx.stroke();

    // Secondary canopy boughs
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(632, 365);
    ctx.quadraticCurveTo(510, 325, 405, 255 + sway * 0.3);
    ctx.moveTo(644, 330);
    ctx.quadraticCurveTo(775, 290, 880, 245 - sway * 0.3);
    ctx.stroke();

    // Soft foliage pads
    const pads = [
      { x: 640 + sway * 0.5, y: 158, rx: 118, ry: 42, color: "#4e7b44" },
      { x: 415 + sway * 0.4, y: 245, rx: 95, ry: 34, color: "#5e8f50" },
      { x: 865 - sway * 0.4, y: 240, rx: 95, ry: 34, color: "#5e8f50" },
      { x: 525 + sway * 0.3, y: 195, rx: 75, ry: 28, color: "#6ca05c" },
      { x: 755 - sway * 0.3, y: 198, rx: 75, ry: 28, color: "#6ca05c" }
    ];
    for (const pad of pads) {
      ctx.fillStyle = pad.color;
      ctx.beginPath();
      ctx.ellipse(pad.x, pad.y, pad.rx, pad.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTerrace(ctx, state) {
    ensurePetals(state);

    // 1. Deep garden background
    const bgGrad = ctx.createLinearGradient(0, 0, 0, state.worldHeight);
    bgGrad.addColorStop(0, "#172119");
    bgGrad.addColorStop(0.6, "#1d2920");
    bgGrad.addColorStop(1, "#131914");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, state.worldWidth, state.worldHeight);

    // Warm lantern aura behind central bonsai canopy
    const aura = ctx.createRadialGradient(640, 260, 40, 640, 280, 520);
    aura.addColorStop(0, "rgba(217, 164, 65, 0.11)");
    aura.addColorStop(0.55, "rgba(112, 168, 91, 0.06)");
    aura.addColorStop(1, "rgba(21, 27, 22, 0)");
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, state.worldWidth, state.worldHeight);

    // 2. Outer cedar planter & stoneware playfield bed
    drawRoundedRect(ctx, 42, 96, 1196, 452, 18);
    ctx.fillStyle = "#19221b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(217, 164, 65, 0.4)";
    ctx.stroke();

    // Subtle split-lane tinting for Level 2 (West Amber vs East Teal)
    if (state.levelId === 2) {
      ctx.save();
      drawRoundedRect(ctx, 45, 99, 593, 446, 14);
      ctx.fillStyle = "rgba(240, 140, 58, 0.045)";
      ctx.fill();

      drawRoundedRect(ctx, 642, 99, 593, 446, 14);
      ctx.fillStyle = "rgba(78, 205, 196, 0.045)";
      ctx.fill();
      ctx.restore();
    }

    // Stepped moss terrace ledges
    const tiers = [
      { x: 64, y: 120, w: 340, h: 128 },
      { x: 876, y: 120, w: 340, h: 128 },
      { x: 380, y: 465, w: 520, h: 68 }
    ];
    for (const tier of tiers) {
      drawRoundedRect(ctx, tier.x, tier.y, tier.w, tier.h, 14);
      ctx.fillStyle = "rgba(42, 57, 43, 0.45)";
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(112, 168, 91, 0.25)";
      ctx.stroke();
    }

    // Subtle architectural grid lines
    ctx.save();
    ctx.strokeStyle = "rgba(183, 192, 179, 0.045)";
    ctx.lineWidth = 1;
    for (let gx = 120; gx < 1220; gx += 80) {
      ctx.beginPath();
      ctx.moveTo(gx, 102);
      ctx.lineTo(gx, 542);
      ctx.stroke();
    }
    for (let gy = 140; gy < 540; gy += 80) {
      ctx.beginPath();
      ctx.moveTo(48, gy);
      ctx.lineTo(1232, gy);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Bonsai silhouette backdrop
    drawBonsaiBackdrop(ctx, state);

    // 4. Lower cedar potentiometer console deck
    drawRoundedRect(ctx, 42, 558, 1196, 146, 16);
    const deckGrad = ctx.createLinearGradient(0, 558, 0, 704);
    deckGrad.addColorStop(0, "#352419");
    deckGrad.addColorStop(1, "#241811");
    ctx.fillStyle = deckGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(217, 164, 65, 0.45)";
    ctx.stroke();

    // Brass corner rivets on playfield
    const rivets = [
      [58, 112],
      [1222, 112],
      [58, 532],
      [1222, 532]
    ];
    ctx.fillStyle = "#c99438";
    for (const [rx, ry] of rivets) {
      ctx.beginPath();
      ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Ambient drifting blossom petals
    ctx.save();
    for (const petal of state.ambientPetals) {
      petal.x += petal.vx * 0.016;
      petal.y += petal.vy * 0.016 + Math.sin(state.elapsed * 1.4 + petal.phase) * 0.18;
      if (petal.x > 1230) petal.x = 52;
      if (petal.y > 540) petal.y = 104;
      ctx.fillStyle = "rgba(244, 211, 206, 0.25)";
      ctx.beginPath();
      ctx.ellipse(petal.x, petal.y, petal.size, petal.size * 0.55, petal.phase + state.elapsed * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return {
    drawRoundedRect,
    drawTerrace
  };
});
