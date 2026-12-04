(function (root, factory) {
  const Math2D = typeof module === "object" && module.exports
    ? require("./math.js")
    : (root.BonsaiApp && root.BonsaiApp.Math2D);
  const api = factory(Math2D);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.Potentiometer = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (Math2D) {
  "use strict";

  const MIN_WIPER = 0.05;
  const MAX_WIPER = 0.95;

  function computeVoltages(supplyVoltage, wiperRatio) {
    const ratio = Math2D.clamp(wiperRatio, MIN_WIPER, MAX_WIPER);
    const voltageA = Number((supplyVoltage * (1 - ratio)).toFixed(2));
    const voltageB = Number((supplyVoltage - voltageA).toFixed(2));
    return { ratio, voltageA, voltageB };
  }

  function getWiperHandlePos(state) {
    const track = state.potentiometerBounds.wiperTrack;
    return {
      x: Math2D.lerp(track.x1, track.x2, state.wiperRatio),
      y: track.y
    };
  }

  function getTrimHandlePos(state) {
    const track = state.potentiometerBounds.trimTrack;
    return {
      x: Math2D.lerp(track.x1, track.x2, state.trimRatio),
      y: track.y
    };
  }

  function getEmitterSpecs(state) {
    const trimOffset = state.trimRatio - 0.5;
    const eA = state.emitters.A;
    const eB = state.emitters.B;
    const angleA = eA.baseAngle + trimOffset * eA.angleSpread;
    const angleB = eB.baseAngle - trimOffset * eB.angleSpread;
    return {
      A: {
        x: eA.x,
        y: eA.y,
        angle: angleA,
        dir: { x: Math.cos(angleA), y: Math.sin(angleA) },
        voltage: state.voltageA
      },
      B: {
        x: eB.x,
        y: eB.y,
        angle: angleB,
        dir: { x: Math.cos(angleB), y: Math.sin(angleB) },
        voltage: state.voltageB
      }
    };
  }

  function spawnPruneParticles(state, x, y, count = 6) {
    for (let i = 0; i < count; i += 1) {
      const ang = -Math.PI + Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 85;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        radius: 3 + Math.random() * 2.5,
        color: i % 2 === 0 ? "#8fd16a" : "#d9a441",
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function setWiperRatio(state, nextRatio, callbacks = {}) {
    const { ratio, voltageA, voltageB } = computeVoltages(state.supplyVoltage, nextRatio);
    state.wiperRatio = ratio;
    state.voltageA = voltageA;
    state.voltageB = voltageB;

    const handle = getWiperHandlePos(state);
    let prunedNow = 0;
    for (const bud of state.railBuds) {
      if (!bud.pruned && Math.abs(bud.ratio - ratio) <= 0.036) {
        bud.pruned = true;
        bud.regrowTimer = 9.0;
        state.prunedBudCount += 1;
        state.stability = Math2D.clamp(state.stability + 2.5, 0, 100);
        prunedNow += 1;
        const budX = Math2D.lerp(
          state.potentiometerBounds.wiperTrack.x1,
          state.potentiometerBounds.wiperTrack.x2,
          bud.ratio
        );
        spawnPruneParticles(state, budX, handle.y, 7);
      }
    }

    if (prunedNow > 0 && typeof callbacks.onPrune === "function") {
      callbacks.onPrune(prunedNow);
    }
  }

  function setTrimRatio(state, nextTrim) {
    state.trimRatio = Math2D.clamp(nextTrim, 0, 1);
  }

  function updateBudRegrowth(state, dt) {
    for (const bud of state.railBuds) {
      if (bud.pruned) {
        bud.regrowTimer -= dt;
        if (bud.regrowTimer <= 0) {
          bud.pruned = false;
          bud.regrowTimer = 0;
        }
      }
    }
  }

  function triggerCanopyPrunePulse(state, callbacks = {}) {
    if (state.surgeCooldown > 0) return false;
    state.surgeCooldown = 3.2;
    let trimmedKnots = 0;
    for (const knot of state.knots) {
      const reduced = Math.max(knot.baseRadius, knot.radius - 7);
      if (reduced < knot.radius) {
        trimmedKnots += 1;
      }
      knot.radius = reduced;
      knot.prunedTimer = 1.6;
      spawnPruneParticles(state, knot.x, knot.y, 8);
    }
    state.stability = Math2D.clamp(state.stability + 4, 0, 100);
    if (typeof callbacks.onPrune === "function") {
      callbacks.onPrune(trimmedKnots || 1);
    }
    return true;
  }

  return {
    MIN_WIPER,
    MAX_WIPER,
    computeVoltages,
    getWiperHandlePos,
    getTrimHandlePos,
    getEmitterSpecs,
    setWiperRatio,
    setTrimRatio,
    updateBudRegrowth,
    triggerCanopyPrunePulse
  };
});
