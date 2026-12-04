(function (root, factory) {
  const Math2D = typeof module === "object" && module.exports
    ? require("./math.js")
    : (root.BonsaiApp && root.BonsaiApp.Math2D);
  const Potentiometer = typeof module === "object" && module.exports
    ? require("./potentiometer.js")
    : (root.BonsaiApp && root.BonsaiApp.Potentiometer);
  const RenderTerrace = typeof module === "object" && module.exports
    ? require("./renderTerrace.js")
    : (root.BonsaiApp && root.BonsaiApp.RenderTerrace);
  const api = factory(Math2D, Potentiometer, RenderTerrace);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.RenderPotentiometer = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (Math2D, Potentiometer, RenderTerrace) {
  "use strict";

  function drawCopperTraces(ctx, state, wiperPos) {
    const eA = state.emitters.A;
    const eB = state.emitters.B;

    // West trace (Amber - Channel A)
    ctx.save();
    ctx.strokeStyle = "rgba(240, 140, 58, 0.8)";
    ctx.lineWidth = 2 + (state.voltageA / state.supplyVoltage) * 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(wiperPos.x - 10, wiperPos.y - 12);
    ctx.quadraticCurveTo((wiperPos.x + eA.x) * 0.5, 565, eA.x, eA.y + 8);
    ctx.stroke();

    // East trace (Teal - Channel B)
    ctx.strokeStyle = "rgba(78, 205, 196, 0.8)";
    ctx.lineWidth = 2 + (state.voltageB / state.supplyVoltage) * 5;
    ctx.beginPath();
    ctx.moveTo(wiperPos.x + 10, wiperPos.y - 12);
    ctx.quadraticCurveTo((wiperPos.x + eB.x) * 0.5, 565, eB.x, eB.y + 8);
    ctx.stroke();
    ctx.restore();
  }

  function drawEmitterNozzle(ctx, spec, color, label) {
    ctx.save();
    ctx.translate(spec.x, spec.y);

    // Ceramic pedestal
    ctx.fillStyle = "#323c33";
    ctx.strokeStyle = "#d9a441";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Aimed brass barrel
    ctx.rotate(spec.angle);
    ctx.fillStyle = color;
    RenderTerrace.drawRoundedRect(ctx, 2, -5, 22, 10, 4);
    ctx.fill();
    ctx.strokeStyle = "#19130b";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.fillStyle = "#e8e3d9";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label + " " + spec.voltage.toFixed(1) + "V", spec.x, spec.y + 28);
    ctx.restore();
  }

  function drawRailBuds(ctx, state) {
    const track = state.potentiometerBounds.wiperTrack;
    for (const bud of state.railBuds) {
      const bx = Math2D.lerp(track.x1, track.x2, bud.ratio);
      const by = track.y + bud.side * 12;
      ctx.save();
      if (bud.pruned) {
        ctx.fillStyle = "rgba(217, 164, 65, 0.45)";
        ctx.beginPath();
        ctx.arc(bx, track.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = "#5c8c4a";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(bx, track.y);
        ctx.lineTo(bx, by);
        ctx.stroke();

        ctx.fillStyle = "#89cb65";
        ctx.beginPath();
        ctx.ellipse(bx - 4, by, 5, 2.8, -0.4, 0, Math.PI * 2);
        ctx.ellipse(bx + 4, by, 5, 2.8, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawPotentiometerDeck(ctx, state) {
    const bounds = state.potentiometerBounds;
    const wTrack = bounds.wiperTrack;
    const tTrack = bounds.trimTrack;
    const wiperPos = Potentiometer.getWiperHandlePos(state);
    const trimPos = Potentiometer.getTrimHandlePos(state);
    const specs = Potentiometer.getEmitterSpecs(state);

    // Copper traces and emitter nozzles
    drawCopperTraces(ctx, state, wiperPos);
    drawEmitterNozzle(ctx, specs.A, "#f08c3a", "CH-A");
    drawEmitterNozzle(ctx, specs.B, "#4ecdc4", "CH-B");

    // Main Voltage-Divider Potentiometer Track
    ctx.save();
    const trackGrad = ctx.createLinearGradient(wTrack.x1, 0, wTrack.x2, 0);
    trackGrad.addColorStop(0, "#f08c3a");
    trackGrad.addColorStop(0.5, "#d9a441");
    trackGrad.addColorStop(1, "#4ecdc4");

    RenderTerrace.drawRoundedRect(ctx, wTrack.x1 - 8, wTrack.y - 6, wTrack.x2 - wTrack.x1 + 16, 12, 6);
    ctx.fillStyle = "#161d17";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = trackGrad;
    ctx.stroke();

    // Fill active balance segment
    RenderTerrace.drawRoundedRect(ctx, wTrack.x1, wTrack.y - 3, wiperPos.x - wTrack.x1, 6, 3);
    ctx.fillStyle = "rgba(240, 140, 58, 0.65)";
    ctx.fill();
    RenderTerrace.drawRoundedRect(ctx, wiperPos.x, wTrack.y - 3, wTrack.x2 - wiperPos.x, 6, 3);
    ctx.fillStyle = "rgba(78, 205, 196, 0.65)";
    ctx.fill();

    // Guided target marker on Level 1
    if (state.isGuided) {
      const targetRatio = state.motors.B.targetVoltage / state.supplyVoltage;
      const targetX = Math2D.lerp(wTrack.x1, wTrack.x2, targetRatio);
      ctx.strokeStyle = "rgba(245, 207, 114, 0.8)";
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(targetX, wTrack.y - 18);
      ctx.lineTo(targetX, wTrack.y + 18);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#f5cf72";
      ctx.font = "600 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TARGET SPLIT", targetX, wTrack.y - 22);
    }

    drawRailBuds(ctx, state);

    // Main Wiper Carriage
    if (state.activeSlider === "wiper") {
      ctx.fillStyle = "rgba(245, 207, 114, 0.18)";
      ctx.beginPath();
      ctx.arc(wiperPos.x, wiperPos.y, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    RenderTerrace.drawRoundedRect(ctx, wiperPos.x - 16, wiperPos.y - 16, 32, 32, 8);
    ctx.fillStyle = "#d9a441";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#fff4cf";
    ctx.stroke();

    ctx.fillStyle = "#19130b";
    ctx.fillRect(wiperPos.x - 2, wiperPos.y - 9, 4, 18);

    // Rail label
    const splitA = Math.round((1 - state.wiperRatio) * 100);
    const splitB = 100 - splitA;
    ctx.fillStyle = "#d7dfd3";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("CANOPY VOLTAGE WIPER (A / D or Drag) — " + splitA + "% / " + splitB + "%", wTrack.x1, wTrack.y - 20);

    // Secondary Trim / Angle Rail
    RenderTerrace.drawRoundedRect(ctx, tTrack.x1 - 6, tTrack.y - 5, tTrack.x2 - tTrack.x1 + 12, 10, 5);
    ctx.fillStyle = "#161d17";
    ctx.fill();
    ctx.strokeStyle = "rgba(143, 209, 106, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Center trim tick (plus guided target label in Level 1)
    const centerTrimX = Math2D.lerp(tTrack.x1, tTrack.x2, 0.5);
    ctx.strokeStyle = state.isGuided ? "rgba(143, 209, 106, 0.85)" : "rgba(255, 255, 255, 0.35)";
    ctx.beginPath();
    ctx.moveTo(centerTrimX, tTrack.y - 10);
    ctx.lineTo(centerTrimX, tTrack.y + 10);
    ctx.stroke();
    if (state.isGuided) {
      ctx.fillStyle = "#9ee87e";
      ctx.font = "600 10px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BANK TRIM (50%)", centerTrimX, tTrack.y + 22);
    }

    if (state.activeSlider === "trim") {
      ctx.fillStyle = "rgba(143, 209, 106, 0.22)";
      ctx.beginPath();
      ctx.arc(trimPos.x, trimPos.y, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#70a85b";
    ctx.strokeStyle = "#e4f5da";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(trimPos.x, trimPos.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#b7c0b3";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("REBOUND TRIM ANGLE (W / S or Drag)", tTrack.x1, tTrack.y - 14);
    ctx.textAlign = "right";
    ctx.fillText(Math.round(state.trimRatio * 100) + "%", tTrack.x2, tTrack.y - 14);

    // Left / Right Voltage Readout Cards
    RenderTerrace.drawRoundedRect(ctx, 64, 582, 158, 98, 12);
    ctx.fillStyle = "rgba(21, 27, 22, 0.86)";
    ctx.fill();
    ctx.strokeStyle = "rgba(240, 140, 58, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#f08c3a";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("WEST BRANCH (V_A)", 78, 606);
    ctx.fillStyle = "#fff5e6";
    ctx.font = "bold 28px Consolas, monospace";
    ctx.fillText(state.voltageA.toFixed(1) + "V", 78, 642);
    ctx.fillStyle = "#b7c0b3";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.fillText("Target: " + state.motors.A.targetVoltage.toFixed(1) + "V", 78, 665);

    // Prune Surge Interactive Button Card (Right Side)
    const ready = state.surgeCooldown <= 0;
    RenderTerrace.drawRoundedRect(ctx, 1058, 582, 158, 98, 12);
    ctx.fillStyle = ready ? "rgba(62, 99, 53, 0.55)" : "rgba(21, 27, 22, 0.86)";
    ctx.fill();
    ctx.strokeStyle = ready ? "#8fd16a" : "rgba(183, 192, 179, 0.3)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = "#4ecdc4";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.fillText("EAST BRANCH (V_B)", 1072, 604);
    ctx.fillStyle = "#e8fffd";
    ctx.font = "bold 20px Consolas, monospace";
    ctx.fillText(state.voltageB.toFixed(1) + "V", 1072, 629);

    ctx.fillStyle = ready ? "#e6ffda" : "#9aa59a";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.fillText(
      ready ? "[SPACE] PRUNE KNOTS" : "PRUNE: " + state.surgeCooldown.toFixed(1) + "s",
      1072,
      656
    );
    ctx.fillStyle = "#b7c0b3";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.fillText("Buds pruned: " + state.prunedBudCount, 1072, 673);
    ctx.restore();
  }

  return {
    drawPotentiometerDeck
  };
});
