(function (root, factory) {
  const Math2D = typeof module === "object" && module.exports
    ? require("./math.js")
    : (root.BonsaiApp && root.BonsaiApp.Math2D);
  const GameState = typeof module === "object" && module.exports
    ? require("./state.js")
    : (root.BonsaiApp && root.BonsaiApp.GameState);
  const Potentiometer = typeof module === "object" && module.exports
    ? require("./potentiometer.js")
    : (root.BonsaiApp && root.BonsaiApp.Potentiometer);
  const api = factory(Math2D, GameState, Potentiometer);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.Simulation = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (Math2D, GameState, Potentiometer) {
  "use strict";

  const PULSE_SPEED = 470;
  const PLAYFIELD_BOUNDS = { minX: 46, maxX: 1234, minY: 98, maxY: 545 };

  function spawnReboundSparks(state, x, y, color) {
    for (let i = 0; i < 6; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 90;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 2.2 + Math.random() * 2,
        color,
        life: 0.25 + Math.random() * 0.25,
        maxLife: 0.5
      });
    }
  }

  function emitChannelPulses(state) {
    const specs = Potentiometer.getEmitterSpecs(state);
    for (const channel of ["A", "B"]) {
      const sp = specs[channel];
      const radius = 5.5 + Math2D.clamp(sp.voltage / 12, 0.1, 1) * 3.5;
      state.pulses.push({
        id: state.nextPulseId++,
        channel,
        x: sp.x + sp.dir.x * 16,
        y: sp.y + sp.dir.y * 16,
        vx: sp.dir.x * PULSE_SPEED,
        vy: sp.dir.y * PULSE_SPEED,
        radius,
        voltage: sp.voltage,
        bounces: 0,
        maxBounces: 3,
        age: 0,
        maxAge: 3.2,
        lastBumperId: null,
        dead: false,
        trail: []
      });
    }
  }

  function stepPulses(state, dt, callbacks = {}) {
    const subSteps = 2;
    const subDt = dt / subSteps;

    for (const pulse of state.pulses) {
      if (pulse.dead) continue;
      pulse.age += dt;
      if (pulse.age >= pulse.maxAge) {
        pulse.dead = true;
        continue;
      }

      pulse.trail.push({ x: pulse.x, y: pulse.y });
      if (pulse.trail.length > 9) {
        pulse.trail.shift();
      }

      for (let step = 0; step < subSteps; step += 1) {
        if (pulse.dead) break;
        pulse.x += pulse.vx * subDt;
        pulse.y += pulse.vy * subDt;

        for (const bumper of state.bumpers) {
          if (bumper.id === pulse.lastBumperId && pulse.age < 0.08) continue;
          const hit = Math2D.circleIntersectsSegment(
            pulse,
            pulse.radius,
            { x: bumper.x1, y: bumper.y1 },
            { x: bumper.x2, y: bumper.y2 }
          );
          if (hit.hit) {
            const inward = Math2D.dot({ x: pulse.vx, y: pulse.vy }, hit.normal);
            if (inward < 0) {
              pulse.x += hit.normal.x * (hit.penetration + 1.2);
              pulse.y += hit.normal.y * (hit.penetration + 1.2);
              const reflected = Math2D.reflectVelocity({ x: pulse.vx, y: pulse.vy }, hit.normal);
              pulse.vx = reflected.x;
              pulse.vy = reflected.y;
              pulse.bounces += 1;
              pulse.lastBumperId = bumper.id;
              state.reboundCount += 1;
              bumper.flash = 1.0;
              spawnReboundSparks(
                state,
                hit.point.x,
                hit.point.y,
                pulse.channel === "A" ? "#f5cf72" : "#6ee7df"
              );
              if (typeof callbacks.onRebound === "function") {
                callbacks.onRebound(pulse, bumper);
              }
              if (pulse.bounces > pulse.maxBounces) {
                pulse.dead = true;
              }
              break;
            }
          }
        }

        if (
          pulse.x < PLAYFIELD_BOUNDS.minX ||
          pulse.x > PLAYFIELD_BOUNDS.maxX ||
          pulse.y < PLAYFIELD_BOUNDS.minY ||
          pulse.y > PLAYFIELD_BOUNDS.maxY
        ) {
          pulse.dead = true;
        }
      }
    }
  }

  function computeTrajectoryPreview(state, channel, maxBounces = 2) {
    const specs = Potentiometer.getEmitterSpecs(state);
    const sp = specs[channel];
    let origin = { x: sp.x + sp.dir.x * 16, y: sp.y + sp.dir.y * 16 };
    let dir = { x: sp.dir.x, y: sp.dir.y };
    const segments = [];

    for (let segIdx = 0; segIdx <= maxBounces; segIdx += 1) {
      let best = { t: 920, hitType: "bounds", point: { x: origin.x + dir.x * 920, y: origin.y + dir.y * 920 } };

      for (const bumper of state.bumpers) {
        const res = Math2D.raySegmentIntersect(origin, dir, { x: bumper.x1, y: bumper.y1 }, { x: bumper.x2, y: bumper.y2 });
        if (res.hit && res.t < best.t) {
          best = { t: res.t, hitType: "bumper", point: res.point, normal: res.normal };
        }
      }

      for (const shield of state.shields) {
        const res = Math2D.raySegmentIntersect(origin, dir, { x: shield.x1, y: shield.y1 }, { x: shield.x2, y: shield.y2 });
        if (res.hit && res.t < best.t) {
          best = { t: res.t, hitType: "shield", point: res.point };
        }
      }

      for (const knot of state.knots) {
        const toK = Math2D.sub(knot, origin);
        const proj = Math2D.dot(toK, dir);
        if (proj > 4 && proj < best.t) {
          const perpSq = Math2D.lenSq(toK) - proj * proj;
          const r = knot.radius + 5;
          if (perpSq <= r * r) {
            const back = Math.sqrt(Math.max(0, r * r - perpSq));
            const tHit = Math.max(4, proj - back);
            if (tHit < best.t) {
              best = {
                t: tHit,
                hitType: "knot",
                point: { x: origin.x + dir.x * tHit, y: origin.y + dir.y * tHit }
              };
            }
          }
        }
      }

      const motor = state.motors[channel];
      const toM = Math2D.sub(motor, origin);
      const projM = Math2D.dot(toM, dir);
      if (projM > 4 && projM < best.t) {
        const perpSqM = Math2D.lenSq(toM) - projM * projM;
        if (perpSqM <= motor.radius * motor.radius) {
          best = {
            t: projM,
            hitType: segIdx >= 1 ? "motor-valid" : "motor-direct",
            point: { x: origin.x + dir.x * projM, y: origin.y + dir.y * projM }
          };
        }
      }

      segments.push({
        x1: origin.x,
        y1: origin.y,
        x2: best.point.x,
        y2: best.point.y,
        hitType: best.hitType,
        bounceIndex: segIdx
      });

      if (best.hitType !== "bumper") {
        break;
      }
      origin = {
        x: best.point.x + best.normal.x * 1.5,
        y: best.point.y + best.normal.y * 1.5
      };
      dir = Math2D.normalize(Math2D.reflectVelocity(dir, best.normal));
    }

    return segments;
  }

  function updateWorldTimersAndActors(state, dt, callbacks = {}) {
    state.elapsed += dt;
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    if (state.surgeCooldown > 0) {
      state.surgeCooldown = Math.max(0, state.surgeCooldown - dt);
    }
    if (state.hudMessageTimer > 0) {
      state.hudMessageTimer = Math.max(0, state.hudMessageTimer - dt);
    }

    Potentiometer.updateBudRegrowth(state, dt);

    for (const bumper of state.bumpers) {
      if (bumper.flash > 0) bumper.flash = Math.max(0, bumper.flash - dt * 3.5);
    }
    for (const shield of state.shields) {
      if (shield.flash > 0) shield.flash = Math.max(0, shield.flash - dt * 3.2);
    }
    for (const knot of state.knots) {
      knot.pulsePhase += dt * 2.4;
      if (knot.hitFlash > 0) knot.hitFlash = Math.max(0, knot.hitFlash - dt * 3.2);
      if (knot.prunedTimer > 0) {
        knot.prunedTimer = Math.max(0, knot.prunedTimer - dt);
      } else {
        knot.radius = Math.min(knot.maxRadius, knot.radius + knot.growthRate * dt);
      }
      if (knot.swaySpeed > 0) {
        knot.x = knot.originX + Math.sin(state.elapsed * knot.swaySpeed + knot.pulsePhase) * knot.swayAmpX;
        knot.y = knot.originY + Math.cos(state.elapsed * knot.swaySpeed * 0.85) * knot.swayAmpY;
      }
    }

    for (const ch of ["A", "B"]) {
      const m = state.motors[ch];
      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt * 3.0);
      if (m.directRejectFlash > 0) m.directRejectFlash = Math.max(0, m.directRejectFlash - dt * 2.5);
      // Decay smoothed voltage if pulses stop arriving at the motor
      m.currentVoltage = Math.max(0, m.currentVoltage - dt * 2.2);
      m.smoothedVoltage += (m.currentVoltage - m.smoothedVoltage) * Math.min(1, dt * 6);
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 35 * dt;
    }
    if (state.particles.length > 140) {
      state.particles.splice(0, state.particles.length - 140);
    }

    if (state.timeRemaining <= 0 && state.status === GameState.STATUS.PLAYING) {
      GameState.markLose(state, "Terrace timer expired before Twin Motors locked!");
      if (typeof callbacks.onLose === "function") {
        callbacks.onLose(state.loseReason);
      }
    }
  }

  function stepSimulation(state, dt, callbacks = {}, collisionResolver = null) {
    if (state.status !== GameState.STATUS.PLAYING) return;
    const clampedDt = Math.min(dt, 0.05);

    state.emitTimer -= clampedDt;
    if (state.emitTimer <= 0) {
      emitChannelPulses(state);
      state.emitTimer = state.emitInterval;
    }

    stepPulses(state, clampedDt, callbacks);

    if (typeof collisionResolver === "function") {
      collisionResolver(state, clampedDt, callbacks);
    }

    state.pulses = state.pulses.filter((p) => !p.dead);
    updateWorldTimersAndActors(state, clampedDt, callbacks);
  }

  return {
    PULSE_SPEED,
    PLAYFIELD_BOUNDS,
    emitChannelPulses,
    stepPulses,
    computeTrajectoryPreview,
    updateWorldTimersAndActors,
    stepSimulation
  };
});
