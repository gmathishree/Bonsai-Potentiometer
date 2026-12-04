(function (root, factory) {
  const Math2D = typeof module === "object" && module.exports
    ? require("./math.js")
    : (root.BonsaiApp && root.BonsaiApp.Math2D);
  const GameState = typeof module === "object" && module.exports
    ? require("./state.js")
    : (root.BonsaiApp && root.BonsaiApp.GameState);
  const api = factory(Math2D, GameState);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.Collisions = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (Math2D, GameState) {
  "use strict";

  function spawnBurst(state, x, y, color, count = 7) {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 105;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 2.4 + Math.random() * 2.2,
        color,
        life: 0.3 + Math.random() * 0.3,
        maxLife: 0.6
      });
    }
  }

  function resolvePulseCollisions(state, dt, callbacks = {}) {
    for (const pulse of state.pulses) {
      if (pulse.dead) continue;

      // 1. Stone shields & split-lane dividers block un-rebounded or stray paths
      for (const shield of state.shields) {
        const hit = Math2D.circleIntersectsSegment(
          pulse,
          pulse.radius,
          { x: shield.x1, y: shield.y1 },
          { x: shield.x2, y: shield.y2 }
        );
        if (hit.hit) {
          pulse.dead = true;
          shield.flash = 1.0;
          spawnBurst(state, hit.point.x, hit.point.y, "#9aa59a", 5);
          if (typeof callbacks.onShieldHit === "function") {
            callbacks.onShieldHit(pulse, shield);
          }
          break;
        }
      }
      if (pulse.dead) continue;

      // 2. Overgrowing branch knots short-circuit stray pulses and drain stability
      for (const knot of state.knots) {
        const hit = Math2D.circleIntersectsCircle(pulse, pulse.radius, knot, knot.radius);
        if (hit.hit) {
          pulse.dead = true;
          knot.hitFlash = 1.0;
          knot.radius = Math.min(knot.maxRadius, knot.radius + 1.4);
          state.knotHitCount += 1;
          const penalty = state.levelId === 1 ? 3.5 : 5.0;
          state.stability = Math2D.clamp(state.stability - penalty, 0, 100);
          spawnBurst(state, pulse.x, pulse.y, "#d85c4f", 8);
          if (state.hudMessageTimer <= 0.6) {
            GameState.setHudMessage(
              state,
              "Branch knot shorted pulse! Adjust Trim or press Space to prune.",
              2.2
            );
          }
          if (typeof callbacks.onKnotHit === "function") {
            callbacks.onKnotHit(pulse, knot);
          }
          if (state.stability <= 0 && state.status === GameState.STATUS.PLAYING) {
            GameState.markLose(state, "Overgrowing branch knots overwhelmed terrace stability!");
            if (typeof callbacks.onLose === "function") {
              callbacks.onLose(state.loseReason);
            }
          }
          break;
        }
      }
      if (pulse.dead) continue;

      // 3. Twin Motors (only accept indirect rebounds: bounces >= 1)
      for (const ch of ["A", "B"]) {
        const motor = state.motors[ch];
        const hit = Math2D.circleIntersectsCircle(pulse, pulse.radius, motor, motor.radius);
        if (!hit.hit) continue;

        pulse.dead = true;
        if (pulse.bounces < 1) {
          motor.directRejectFlash = 1.0;
          state.directBlockedCount += 1;
          spawnBurst(state, pulse.x, pulse.y, "#e06d53", 6);
          if (state.hudMessageTimer <= 0.6) {
            GameState.setHudMessage(
              state,
              "Direct hit rejected! Bounce pulses off angled brass bumpers first.",
              2.2
            );
          }
          if (typeof callbacks.onDirectBlocked === "function") {
            callbacks.onDirectBlocked(pulse, motor);
          }
        } else {
          motor.currentVoltage = pulse.voltage;
          motor.smoothedVoltage = Math2D.lerp(motor.smoothedVoltage, pulse.voltage, 0.55);
          motor.hitFlash = 1.0;
          spawnBurst(
            state,
            motor.x,
            motor.y,
            ch === "A" ? "#f5cf72" : "#4ecdc4",
            7
          );
          if (typeof callbacks.onMotorHit === "function") {
            callbacks.onMotorHit(pulse, motor);
          }
        }
        break;
      }
    }

    evaluateMotorLocks(state, dt, callbacks);
  }

  function evaluateMotorLocks(state, dt, callbacks = {}) {
    if (state.status !== GameState.STATUS.PLAYING) return;

    for (const ch of ["A", "B"]) {
      const m = state.motors[ch];
      const receiving = m.currentVoltage > 0.25;
      const withinTolerance = Math.abs(m.smoothedVoltage - m.targetVoltage) <= m.tolerance;

      if (receiving && withinTolerance) {
        m.lockProgress = Math.min(m.requiredHoldTime, m.lockProgress + dt);
      } else {
        m.lockProgress = Math.max(0, m.lockProgress - dt * 0.75);
      }
      const prevLocked = m.locked;
      m.locked = m.lockProgress >= m.requiredHoldTime;
      if (!prevLocked && m.locked && typeof callbacks.onMotorLocked === "function") {
        callbacks.onMotorLocked(m);
      }
    }

    if (state.motors.A.locked && state.motors.B.locked) {
      GameState.markWin(state);
      if (typeof callbacks.onWin === "function") {
        callbacks.onWin(state);
      }
    }
  }

  return {
    resolvePulseCollisions,
    evaluateMotorLocks
  };
});
