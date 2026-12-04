(function (root, factory) {
  const Simulation = typeof module === "object" && module.exports
    ? require("./simulation.js")
    : (root.BonsaiApp && root.BonsaiApp.Simulation);
  const api = factory(Simulation);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.RenderEntities = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (Simulation) {
  "use strict";

  function drawTrajectoryPreviews(ctx, state) {
    const baseAlpha = state.isGuided ? 0.55 : 0.30;
    for (const ch of ["A", "B"]) {
      const segs = Simulation.computeTrajectoryPreview(state, ch, 2);
      const baseColor = ch === "A" ? "245, 207, 114" : "78, 205, 196";
      ctx.save();
      ctx.lineCap = "round";
      for (const seg of segs) {
        const isDanger = seg.hitType === "knot" || seg.hitType === "motor-direct";
        ctx.strokeStyle = isDanger
          ? "rgba(216, 92, 79, " + (baseAlpha + 0.15) + ")"
          : "rgba(" + baseColor + ", " + (seg.bounceIndex > 0 ? baseAlpha + 0.12 : baseAlpha) + ")";
        ctx.lineWidth = seg.bounceIndex > 0 ? 2.4 : 1.8;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();

        if (seg.hitType === "bumper" || seg.hitType === "knot") {
          ctx.setLineDash([]);
          ctx.fillStyle = seg.hitType === "knot" ? "#d85c4f" : "rgba(" + baseColor + ", 0.85)";
          ctx.beginPath();
          ctx.arc(seg.x2, seg.y2, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }

  function drawShields(ctx, state) {
    for (const s of state.shields) {
      ctx.save();
      ctx.lineCap = "round";
      // Shadow
      ctx.strokeStyle = "rgba(0, 0, 0, 0.45)";
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1 + 2);
      ctx.lineTo(s.x2, s.y2 + 2);
      ctx.stroke();

      // Stone body
      ctx.strokeStyle = s.flash > 0 ? "#95a397" : "#4b574e";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();

      // Moss cap line
      ctx.strokeStyle = "#70a85b";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBumpers(ctx, state) {
    for (const b of state.bumpers) {
      ctx.save();
      ctx.lineCap = "round";

      // Impact glow
      if (b.flash > 0) {
        ctx.strokeStyle = "rgba(245, 207, 114, " + (b.flash * 0.65) + ")";
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      }

      // Dark backing
      ctx.strokeStyle = "#2b2012";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // Gleaming brass bumper strip
      ctx.strokeStyle = b.flash > 0.2 ? "#fff4c9" : "#d9a441";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.lineTo(b.x2, b.y2);
      ctx.stroke();

      // End-cap pins
      ctx.fillStyle = "#fff1c2";
      for (const [px, py] of [[b.x1, b.y1], [b.x2, b.y2]]) {
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawKnots(ctx, state) {
    for (const k of state.knots) {
      ctx.save();
      const pulse = Math.sin(k.pulsePhase) * 1.4;
      const r = k.radius + pulse;

      // Danger/pruned halo
      const growthRatio = (k.radius - k.baseRadius) / Math.max(1, k.maxRadius - k.baseRadius);
      ctx.fillStyle = k.hitFlash > 0
        ? "rgba(216, 92, 79, 0.42)"
        : k.prunedTimer > 0
          ? "rgba(143, 209, 106, 0.25)"
          : "rgba(216, 92, 79, " + (0.12 + growthRatio * 0.22) + ")";
      ctx.beginPath();
      ctx.arc(k.x, k.y, r + 7, 0, Math.PI * 2);
      ctx.fill();

      // Woody knot core
      const grad = ctx.createRadialGradient(k.x - r * 0.25, k.y - r * 0.25, 3, k.x, k.y, r);
      grad.addColorStop(0, "#8d583a");
      grad.addColorStop(0.65, "#593522");
      grad.addColorStop(1, "#331d12");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(k.x, k.y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = k.hitFlash > 0 ? "#ff8878" : "#a86b49";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Swirling knot rings & sprouts
      ctx.strokeStyle = "rgba(24, 14, 9, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(k.x, k.y, r * 0.55, 0.4, Math.PI * 1.6);
      ctx.stroke();

      for (let t = 0; t < 5; t += 1) {
        const ang = k.pulsePhase * 0.2 + (t * Math.PI * 2) / 5;
        const tx = k.x + Math.cos(ang) * (r + 3);
        const ty = k.y + Math.sin(ang) * (r + 3);
        ctx.fillStyle = k.prunedTimer > 0 ? "#70a85b" : "#c75a48";
        ctx.beginPath();
        ctx.arc(tx, ty, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawMotors(ctx, state) {
    for (const ch of ["A", "B"]) {
      const m = state.motors[ch];
      const accent = ch === "A" ? "#f08c3a" : "#4ecdc4";
      const inRange =
        m.currentVoltage > 0.25 &&
        Math.abs(m.smoothedVoltage - m.targetVoltage) <= m.tolerance;
      const lockPct = m.lockProgress / m.requiredHoldTime;

      ctx.save();
      // Outer lock-in progress ring
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius + 9, 0, Math.PI * 2);
      ctx.stroke();

      if (lockPct > 0) {
        ctx.strokeStyle = m.locked ? "#8fd16a" : accent;
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(
          m.x,
          m.y,
          m.radius + 9,
          -Math.PI / 2,
          -Math.PI / 2 + Math.PI * 2 * lockPct
        );
        ctx.stroke();
      }

      // Direct hit rejection halo
      if (m.directRejectFlash > 0) {
        ctx.strokeStyle = "rgba(224, 109, 83, " + m.directRejectFlash + ")";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.radius + 16, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Motor casing
      ctx.fillStyle = m.hitFlash > 0 ? "#3f4c40" : "#28322a";
      ctx.strokeStyle = m.locked ? "#8fd16a" : inRange ? "#f5cf72" : accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spinning brass rotor vanes
      const spin = state.elapsed * (1.2 + (m.smoothedVoltage / 12) * 5.5) * (ch === "A" ? 1 : -1);
      ctx.save();
      ctx.translate(m.x, m.y);
      ctx.rotate(spin);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(m.radius - 8, 0);
        ctx.stroke();
      }
      ctx.fillStyle = "#d9a441";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Labels & live voltage telemetry below motor
      ctx.fillStyle = "#f4efe6";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(m.label, m.x, m.y - m.radius - 16);

      ctx.fillStyle = m.locked ? "#9ee87e" : inRange ? "#f5cf72" : "#d7dfd3";
      ctx.font = "bold 13px Consolas, monospace";
      ctx.fillText(
        m.smoothedVoltage.toFixed(1) + "V / " + m.targetVoltage.toFixed(1) + "V",
        m.x,
        m.y + m.radius + 25
      );
      if (m.locked) {
        ctx.fillStyle = "#9ee87e";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.fillText("LOCKED", m.x, m.y + m.radius + 40);
      }
      ctx.restore();
    }
  }

  function drawPulsesAndParticles(ctx, state) {
    // Trails & Pulses
    for (const p of state.pulses) {
      const color = p.channel === "A" ? "#f5cf72" : "#4ecdc4";
      ctx.save();
      if (p.trail.length > 1) {
        ctx.strokeStyle = p.channel === "A" ? "rgba(245, 207, 114, 0.35)" : "rgba(78, 205, 196, 0.35)";
        ctx.lineWidth = p.radius * 0.9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i += 1) {
          ctx.lineTo(p.trail[i].x, p.trail[i].y);
        }
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      // Armed indirect-rebound outer ring
      if (p.bounces >= 1) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const pt of state.particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawEntities(ctx, state) {
    drawTrajectoryPreviews(ctx, state);
    drawShields(ctx, state);
    drawBumpers(ctx, state);
    drawKnots(ctx, state);
    drawMotors(ctx, state);
    drawPulsesAndParticles(ctx, state);
  }

  return {
    drawEntities,
    drawTrajectoryPreviews,
    drawShields,
    drawBumpers,
    drawKnots,
    drawMotors,
    drawPulsesAndParticles
  };
});
