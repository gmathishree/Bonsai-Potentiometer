"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const Math2D = require("../src/math.js");
const GameState = require("../src/state.js");
const Potentiometer = require("../src/potentiometer.js");
const Levels = require("../src/levels.js");
const Simulation = require("../src/simulation.js");
const Collisions = require("../src/collisions.js");
const Screens = require("../src/screens.js");
const Input = require("../src/input.js");

describe("Math2D geometry and reflection physics", () => {
  it("reflects velocity cleanly across a 45-degree bumper normal", () => {
    const v = { x: 100, y: 0 };
    const n = Math2D.normalize({ x: -1, y: -1 });
    const r = Math2D.reflectVelocity(v, n);
    assert.ok(Math.abs(r.x) < 1e-6);
    assert.ok(Math.abs(r.y - -100) < 1e-6);
    assert.ok(Math.abs(Math2D.len(r) - Math2D.len(v)) < 1e-6);
  });

  it("detects ray-segment intersection with unit normal opposing ray", () => {
    const hit = Math2D.raySegmentIntersect(
      { x: 0, y: 100 },
      { x: 0, y: -1 },
      { x: -50, y: 20 },
      { x: 50, y: 20 }
    );
    assert.equal(hit.hit, true);
    assert.ok(Math.abs(hit.point.y - 20) < 1e-6);
    assert.ok(hit.normal.y > 0.99);
  });
});

describe("Canopy-pruning potentiometer engine", () => {
  it("conserves 12.0V across Channel A and Channel B and clamps extrema", () => {
    const st = GameState.createInitialState(1);
    GameState.applyLevelConfig(st, Levels.getLevelConfig(1));

    Potentiometer.setWiperRatio(st, 0.4);
    assert.equal(st.voltageA, 7.2);
    assert.equal(st.voltageB, 4.8);
    assert.equal(Number((st.voltageA + st.voltageB).toFixed(2)), 12.0);

    Potentiometer.setWiperRatio(st, 0);
    assert.equal(st.wiperRatio, Potentiometer.MIN_WIPER);
    assert.equal(Number((st.voltageA + st.voltageB).toFixed(2)), 12.0);

    Potentiometer.setWiperRatio(st, 1);
    assert.equal(st.wiperRatio, Potentiometer.MAX_WIPER);
    assert.equal(Number((st.voltageA + st.voltageB).toFixed(2)), 12.0);
  });

  it("prunes rail leaf buds on wiper contact and trims overgrown knots on surge", () => {
    const st = GameState.createInitialState(1);
    GameState.applyLevelConfig(st, Levels.getLevelConfig(1));
    st.stability = 80;

    let pruneEvents = 0;
    Potentiometer.setWiperRatio(st, 0.34, { onPrune: () => { pruneEvents += 1; } });
    assert.equal(st.prunedBudCount, 1);
    assert.equal(pruneEvents, 1);
    assert.ok(st.stability > 80);

    st.knots[0].radius = st.knots[0].maxRadius;
    const fired = Potentiometer.triggerCanopyPrunePulse(st, { onPrune: () => { pruneEvents += 1; } });
    assert.equal(fired, true);
    assert.ok(st.knots[0].radius < st.knots[0].maxRadius);
    assert.equal(Potentiometer.triggerCanopyPrunePulse(st), false);
  });
});

describe("Indirect-rebound enforcement and hazard collisions", () => {
  it("rejects direct un-rebounded pulses (bounces === 0) at Twin Motors", () => {
    const st = GameState.createInitialState(1);
    GameState.applyLevelConfig(st, Levels.getLevelConfig(1));
    st.status = GameState.STATUS.PLAYING;

    st.pulses.push({
      id: 99,
      channel: "A",
      x: st.motors.A.x,
      y: st.motors.A.y,
      vx: 0,
      vy: -100,
      radius: 7,
      voltage: 7.2,
      bounces: 0,
      dead: false,
      trail: []
    });

    Collisions.resolvePulseCollisions(st, 0.016);
    assert.equal(st.directBlockedCount, 1);
    assert.equal(st.motors.A.currentVoltage, 0);
  });

  it("accepts indirect rebounded pulses (bounces >= 1) and triggers loss at 0 stability or 0 time", () => {
    const st = GameState.createInitialState(1);
    GameState.applyLevelConfig(st, Levels.getLevelConfig(1));
    st.status = GameState.STATUS.PLAYING;

    st.pulses.push({
      id: 100,
      channel: "A",
      x: st.motors.A.x,
      y: st.motors.A.y,
      vx: 0,
      vy: -100,
      radius: 7,
      voltage: 7.2,
      bounces: 1,
      dead: false,
      trail: []
    });

    Collisions.resolvePulseCollisions(st, 0.016);
    assert.equal(st.motors.A.currentVoltage, 7.2);

    // Exhaust stability via knot collision
    st.stability = 2;
    st.pulses.push({
      id: 101,
      channel: "A",
      x: st.knots[0].x,
      y: st.knots[0].y,
      vx: 0,
      vy: 0,
      radius: 7,
      voltage: 7.2,
      bounces: 1,
      dead: false,
      trail: []
    });
    Collisions.resolvePulseCollisions(st, 0.016);
    assert.equal(st.status, GameState.STATUS.LOST);

    // Exhaust timer
    const stTime = GameState.createInitialState(2);
    GameState.applyLevelConfig(stTime, Levels.getLevelConfig(2));
    stTime.status = GameState.STATUS.PLAYING;
    stTime.timeRemaining = 0.01;
    Simulation.stepSimulation(stTime, 0.05, {}, Collisions.resolvePulseCollisions);
    assert.equal(stTime.status, GameState.STATUS.LOST);
  });
});

describe("End-to-end Level 1 and Level 2 win simulations", () => {
  it("completes Level 1 (Calm Canopy) via indirect bumper rebounds", () => {
    const st = GameState.createInitialState(1);
    GameState.applyLevelConfig(st, Levels.getLevelConfig(1));
    st.status = GameState.STATUS.PLAYING;
    Potentiometer.setWiperRatio(st, 0.40);
    Potentiometer.setTrimRatio(st, 0.50);

    for (let i = 0; i < 360; i += 1) {
      Simulation.stepSimulation(st, 0.033, {}, Collisions.resolvePulseCollisions);
      if (st.status !== GameState.STATUS.PLAYING) break;
    }

    assert.equal(st.status, GameState.STATUS.WON);
    assert.ok(st.reboundCount >= 10);
    assert.equal(st.knotHitCount, 0);
    assert.equal(st.motors.A.locked, true);
    assert.equal(st.motors.B.locked, true);
  });

  it("completes Level 2 (Split Lanes) via indirect bumper rebounds under 75s limit", () => {
    const st = GameState.createInitialState(2);
    GameState.applyLevelConfig(st, Levels.getLevelConfig(2));
    st.status = GameState.STATUS.PLAYING;
    Potentiometer.setWiperRatio(st, 0.30);
    Potentiometer.setTrimRatio(st, 0.50);

    for (let i = 0; i < 400; i += 1) {
      Simulation.stepSimulation(st, 0.033, {}, Collisions.resolvePulseCollisions);
      if (st.status !== GameState.STATUS.PLAYING) break;
    }

    assert.equal(st.status, GameState.STATUS.WON);
    assert.ok(st.reboundCount >= 12);
    assert.ok(st.timeRemaining > 50);
    assert.equal(st.motors.A.locked, true);
    assert.equal(st.motors.B.locked, true);
  });
});

describe("Input track hit-testing and screen overlays", () => {
  it("hit-tests potentiometer rails and syncs Level 1->2 win overlay", () => {
    const track = { x1: 250, x2: 1030, y: 612 };
    assert.equal(Input.hitTestTrack({ x: 640, y: 615 }, track), true);
    assert.equal(Input.hitTestTrack({ x: 640, y: 400 }, track), false);

    const st = GameState.createInitialState(1);
    st.status = GameState.STATUS.WON;
    const cls = { add() {}, remove() {}, toggle() {} };
    const dom = {
      overlay: { classList: cls },
      eyebrow: {},
      title: {},
      description: {},
      metrics: { classList: cls, innerHTML: "" },
      tips: { classList: cls },
      primaryBtn: {},
      secondaryBtn: {}
    };
    Screens.syncOverlay(st, dom);
    assert.equal(dom.title.textContent, "Level 1 Complete!");
    assert.match(dom.primaryBtn.textContent, /Level 2/);
  });
});
