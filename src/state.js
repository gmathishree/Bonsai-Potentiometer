(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.GameState = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const WORLD_WIDTH = 1280;
  const WORLD_HEIGHT = 720;

  const STATUS = Object.freeze({
    TITLE: "title",
    PLAYING: "playing",
    PAUSED: "paused",
    WON: "won",
    LOST: "lost"
  });

  function createMotorState(id, config) {
    return {
      id,
      label: config.label || "Motor " + id,
      x: config.x,
      y: config.y,
      radius: config.radius || 32,
      targetVoltage: config.targetVoltage,
      tolerance: config.tolerance,
      currentVoltage: 0,
      smoothedVoltage: 0,
      lockProgress: 0,
      requiredHoldTime: config.requiredHoldTime || 3.2,
      locked: false,
      hitFlash: 0,
      directRejectFlash: 0
    };
  }

  function createInitialState(levelId = 1) {
    return {
      worldWidth: WORLD_WIDTH,
      worldHeight: WORLD_HEIGHT,
      levelId,
      levelTitle: levelId === 1 ? "Terrace I: Calm Canopy" : "Terrace II: Split Lanes",
      levelSubtitle: levelId === 1
        ? "Guided starter stage"
        : "Dual-target split-lane challenge",
      isGuided: levelId === 1,
      status: STATUS.TITLE,
      supplyVoltage: 12.0,
      wiperRatio: 0.5,
      trimRatio: 0.5,
      activeSlider: "wiper",
      voltageA: 6.0,
      voltageB: 6.0,
      emitters: {
        A: { x: 420, y: 560, baseAngle: -Math.PI * 0.65, angleSpread: 0.55 },
        B: { x: 860, y: 560, baseAngle: -Math.PI * 0.35, angleSpread: 0.55 }
      },
      potentiometerBounds: {
        wiperTrack: { x1: 250, x2: 1030, y: 618 },
        trimTrack: { x1: 370, x2: 910, y: 670 }
      },
      railBuds: [],
      prunedBudCount: 0,
      motors: {
        A: createMotorState("A", { x: 210, y: 175, targetVoltage: 7.2, tolerance: 0.55 }),
        B: createMotorState("B", { x: 1070, y: 175, targetVoltage: 4.8, tolerance: 0.55 })
      },
      bumpers: [],
      shields: [],
      knots: [],
      pulses: [],
      particles: [],
      nextPulseId: 1,
      stability: 100,
      timeLimit: 120,
      timeRemaining: 120,
      elapsed: 0,
      emitTimer: 0,
      emitInterval: 0.25,
      surgeCooldown: 0,
      reboundCount: 0,
      directBlockedCount: 0,
      knotHitCount: 0,
      loseReason: "",
      hudMessage: "Slide the canopy potentiometer wiper to split 12.0V between Twin Motors.",
      hudMessageTimer: 4.0,
      muted: false,
      ambientPetals: []
    };
  }

  function setHudMessage(state, message, duration = 2.6) {
    state.hudMessage = message;
    state.hudMessageTimer = duration;
  }

  function applyLevelConfig(state, levelConfig) {
    state.levelId = levelConfig.id;
    state.levelTitle = levelConfig.title;
    state.levelSubtitle = levelConfig.subtitle;
    state.isGuided = Boolean(levelConfig.isGuided);
    state.supplyVoltage = levelConfig.supplyVoltage;
    state.wiperRatio = levelConfig.initialWiperRatio;
    state.trimRatio = levelConfig.initialTrimRatio;
    state.activeSlider = "wiper";
    state.voltageA = Number((state.supplyVoltage * (1 - state.wiperRatio)).toFixed(2));
    state.voltageB = Number((state.supplyVoltage * state.wiperRatio).toFixed(2));

    state.potentiometerBounds = {
      wiperTrack: { ...levelConfig.potentiometerBounds.wiperTrack },
      trimTrack: { ...levelConfig.potentiometerBounds.trimTrack }
    };

    state.emitters = {
      A: { ...levelConfig.emitters.A },
      B: { ...levelConfig.emitters.B }
    };

    state.motors = {
      A: createMotorState("A", levelConfig.motors.A),
      B: createMotorState("B", levelConfig.motors.B)
    };

    state.bumpers = levelConfig.bumpers.map((b) => ({
      ...b,
      flash: 0
    }));

    state.shields = levelConfig.shields.map((s) => ({
      ...s,
      flash: 0
    }));

    state.knots = levelConfig.knots.map((k, idx) => ({
      id: k.id || "knot-" + (idx + 1),
      x: k.x,
      y: k.y,
      baseRadius: k.baseRadius,
      radius: k.baseRadius,
      maxRadius: k.maxRadius,
      growthRate: k.growthRate,
      swayAmpX: k.swayAmpX || 0,
      swayAmpY: k.swayAmpY || 0,
      swaySpeed: k.swaySpeed || 0,
      originX: k.x,
      originY: k.y,
      pulsePhase: idx * 1.1,
      hitFlash: 0,
      prunedTimer: 0
    }));

    state.railBuds = (levelConfig.railBuds || []).map((bud, idx) => ({
      id: "bud-" + (idx + 1),
      ratio: bud.ratio,
      pruned: false,
      regrowTimer: 0,
      side: bud.side || (idx % 2 === 0 ? -1 : 1)
    }));

    state.prunedBudCount = 0;
    state.pulses = [];
    state.particles = [];
    state.stability = 100;
    state.timeLimit = levelConfig.timeLimit;
    state.timeRemaining = levelConfig.timeLimit;
    state.elapsed = 0;
    state.emitTimer = 0.05;
    state.emitInterval = levelConfig.emitInterval || 0.24;
    state.surgeCooldown = 0;
    state.reboundCount = 0;
    state.directBlockedCount = 0;
    state.knotHitCount = 0;
    state.loseReason = "";
    setHudMessage(state, levelConfig.introHint || "Divide voltage via indirect bumper rebounds!", 4.5);
  }

  function markWin(state) {
    state.status = STATUS.WON;
    setHudMessage(state, "Twin Motors harmonized! Terrace circuit stabilized.", 5.0);
  }

  function markLose(state, reason) {
    state.status = STATUS.LOST;
    state.loseReason = reason || "Terrace circuit destabilized.";
    setHudMessage(state, state.loseReason, 5.0);
  }

  return {
    WORLD_WIDTH,
    WORLD_HEIGHT,
    STATUS,
    createMotorState,
    createInitialState,
    setHudMessage,
    applyLevelConfig,
    markWin,
    markLose
  };
});
