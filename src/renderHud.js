(function (root, factory) {
  const Math2D = typeof module === "object" && module.exports
    ? require("./math.js")
    : (root.BonsaiApp && root.BonsaiApp.Math2D);
  const RenderTerrace = typeof module === "object" && module.exports
    ? require("./renderTerrace.js")
    : (root.BonsaiApp && root.BonsaiApp.RenderTerrace);
  const api = factory(Math2D, RenderTerrace);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.RenderHud = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (Math2D, RenderTerrace) {
  "use strict";

  function formatTime(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return mins + ":" + (secs < 10 ? "0" : "") + secs;
  }

  function drawMotorGauge(ctx, x, y, w, h, motor, supplyVoltage, accent) {
    ctx.save();
    RenderTerrace.drawRoundedRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = "rgba(21, 27, 22, 0.85)";
    ctx.fill();
    ctx.strokeStyle = motor.locked ? "#8fd16a" : "rgba(217, 164, 65, 0.35)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = accent;
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(motor.label, x + 12, y + 18);

    ctx.fillStyle = motor.locked ? "#9ee87e" : "#f4efe6";
    ctx.font = "bold 12px Consolas, monospace";
    ctx.textAlign = "right";
    ctx.fillText(
      motor.smoothedVoltage.toFixed(1) + "V / " + motor.targetVoltage.toFixed(1) + "V ±" + motor.tolerance.toFixed(1),
      x + w - 12,
      y + 18
    );

    // Bar background
    const barX = x + 12;
    const barY = y + 28;
    const barW = w - 24;
    const barH = 12;
    RenderTerrace.drawRoundedRect(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = "#101511";
    ctx.fill();

    // Target tolerance window bracket
    const minRatio = Math2D.clamp((motor.targetVoltage - motor.tolerance) / supplyVoltage, 0, 1);
    const maxRatio = Math2D.clamp((motor.targetVoltage + motor.tolerance) / supplyVoltage, 0, 1);
    ctx.fillStyle = "rgba(143, 209, 106, 0.35)";
    ctx.fillRect(barX + minRatio * barW, barY - 2, (maxRatio - minRatio) * barW, barH + 4);

    // Delivered voltage fill
    const fillRatio = Math2D.clamp(motor.smoothedVoltage / supplyVoltage, 0, 1);
    if (fillRatio > 0.01) {
      RenderTerrace.drawRoundedRect(ctx, barX, barY, Math.max(8, fillRatio * barW), barH, 6);
      ctx.fillStyle = motor.locked ? "#8fd16a" : accent;
      ctx.fill();
    }

    // Lock progress sub-label
    ctx.fillStyle = "#b7c0b3";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    const pct = Math.round((motor.lockProgress / motor.requiredHoldTime) * 100);
    ctx.fillText(
      motor.locked ? "LOCKED" : pct > 0 ? "Locking: " + pct + "%" : "Needs indirect rebound",
      x + 12,
      y + 56
    );
    ctx.restore();
  }

  function drawHud(ctx, state) {
    ctx.save();

    // Left Card: Level Badge
    RenderTerrace.drawRoundedRect(ctx, 42, 16, 224, 68, 12);
    ctx.fillStyle = "rgba(25, 34, 27, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(217, 164, 65, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#f5cf72";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("LEVEL " + state.levelId + " OF 2", 56, 36);
    ctx.fillStyle = "#f4efe6";
    ctx.font = "bold 14px Segoe UI, sans-serif";
    ctx.fillText(state.levelTitle, 56, 56);
    ctx.fillStyle = "#b7c0b3";
    ctx.font = "11px Consolas, monospace";
    ctx.fillText("Supply: " + state.supplyVoltage.toFixed(1) + "V | Rebounds: " + state.reboundCount, 56, 73);

    // Motor A & Motor B Gauges
    drawMotorGauge(ctx, 280, 16, 265, 68, state.motors.A, state.supplyVoltage, "#f08c3a");
    drawMotorGauge(ctx, 735, 16, 265, 68, state.motors.B, state.supplyVoltage, "#4ecdc4");

    // Center Timer Pill
    const lowTime = state.timeRemaining <= 15;
    RenderTerrace.drawRoundedRect(ctx, 560, 16, 160, 68, 12);
    ctx.fillStyle = lowTime ? "rgba(84, 30, 26, 0.92)" : "rgba(25, 34, 27, 0.92)";
    ctx.fill();
    ctx.strokeStyle = lowTime ? "#e06d53" : "rgba(217, 164, 65, 0.5)";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = "#b7c0b3";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("TERRACE TIMER", 640, 35);
    ctx.fillStyle = lowTime ? "#ffb4a8" : "#fff5db";
    ctx.font = "bold 26px Consolas, monospace";
    ctx.fillText(formatTime(state.timeRemaining), 640, 66);

    // Right Card: Bonsai Stability
    RenderTerrace.drawRoundedRect(ctx, 1014, 16, 224, 68, 12);
    ctx.fillStyle = "rgba(25, 34, 27, 0.9)";
    ctx.fill();
    ctx.strokeStyle = state.stability < 35 ? "#d85c4f" : "rgba(112, 168, 91, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#d7dfd3";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("BONSAI STABILITY", 1028, 36);
    ctx.textAlign = "right";
    ctx.fillStyle = state.stability < 35 ? "#ff9b8f" : "#9ee87e";
    ctx.font = "bold 14px Consolas, monospace";
    ctx.fillText(Math.round(state.stability) + "%", 1224, 36);

    RenderTerrace.drawRoundedRect(ctx, 1028, 46, 196, 14, 7);
    ctx.fillStyle = "#101511";
    ctx.fill();
    const stabRatio = Math2D.clamp(state.stability / 100, 0, 1);
    if (stabRatio > 0) {
      RenderTerrace.drawRoundedRect(ctx, 1028, 46, Math.max(8, 196 * stabRatio), 14, 7);
      ctx.fillStyle = state.stability > 60 ? "#70a85b" : state.stability > 30 ? "#d9a441" : "#d85c4f";
      ctx.fill();
    }
    ctx.fillStyle = "#b7c0b3";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("Knot shorts: " + state.knotHitCount + " | Blocked: " + state.directBlockedCount, 1028, 75);

    // Contextual Feedback / Guided Hint Banner
    const showHint = state.hudMessageTimer > 0 && state.hudMessage;
    const guidedTip = state.isGuided
      ? "Guided Stage: Slide Main Wiper to 7.2V / 4.8V, keep Trim near 50%, bounce off brass walls!"
      : "";
    const bannerText = showHint ? state.hudMessage : guidedTip;
    if (bannerText) {
      ctx.font = "600 13px Segoe UI, sans-serif";
      const textWidth = Math.min(760, Math.max(320, ctx.measureText(bannerText).width + 36));
      const bx = 640 - textWidth / 2;
      RenderTerrace.drawRoundedRect(ctx, bx, 104, textWidth, 30, 15);
      ctx.fillStyle = "rgba(18, 24, 19, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(217, 164, 65, 0.45)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = "#f5cf72";
      ctx.textAlign = "center";
      ctx.fillText(bannerText, 640, 124);
    }

    ctx.restore();
  }

  return {
    formatTime,
    drawHud
  };
});
