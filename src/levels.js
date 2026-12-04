(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.Levels = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  const LEVELS = {
    1: {
      id: 1,
      title: "Terrace I: Calm Canopy",
      subtitle: "Guided starter stage — practice voltage division & indirect rebounds",
      isGuided: true,
      supplyVoltage: 12.0,
      initialWiperRatio: 0.58,
      initialTrimRatio: 0.28,
      timeLimit: 120,
      emitInterval: 0.25,
      introHint: "Step 1: Slide Main Wiper left to ~7.2V / 4.8V. Step 2: Center Trim Wiper (~50%) to bank off brass bumpers!",
      potentiometerBounds: {
        wiperTrack: { x1: 250, x2: 1030, y: 612 },
        trimTrack: { x1: 370, x2: 910, y: 666 }
      },
      emitters: {
        A: { x: 470, y: 520, baseAngle: -2.576, angleSpread: 0.65 },
        B: { x: 810, y: 520, baseAngle: -0.5656, angleSpread: 0.65 }
      },
      motors: {
        A: {
          label: "Motor A (West)",
          x: 230,
          y: 185,
          radius: 34,
          targetVoltage: 7.2,
          tolerance: 0.6,
          requiredHoldTime: 3.0
        },
        B: {
          label: "Motor B (East)",
          x: 1050,
          y: 185,
          radius: 34,
          targetVoltage: 4.8,
          tolerance: 0.6,
          requiredHoldTime: 3.0
        }
      },
      bumpers: [
        { id: "L1-Bumper-A", x1: 178, y1: 287, x2: 242, y2: 423, label: "West Brass Bank" },
        { id: "L1-Bumper-B", x1: 1102, y1: 287, x2: 1038, y2: 423, label: "East Brass Bank" },
        { id: "L1-Bumper-TopA", x1: 325, y1: 145, x2: 435, y2: 175, label: "Upper Canopy Deflector" },
        { id: "L1-Bumper-TopB", x1: 955, y1: 145, x2: 845, y2: 175, label: "Upper Canopy Deflector" }
      ],
      shields: [
        { id: "L1-Shield-A", x1: 285, y1: 286, x2: 410, y2: 244, label: "Stone Baffle" },
        { id: "L1-Shield-B", x1: 995, y1: 286, x2: 870, y2: 244, label: "Stone Baffle" }
      ],
      knots: [
        { id: "L1-Knot-1", x: 335, y: 496, baseRadius: 19, maxRadius: 30, growthRate: 0.4 },
        { id: "L1-Knot-2", x: 945, y: 496, baseRadius: 19, maxRadius: 30, growthRate: 0.4 },
        { id: "L1-Knot-3", x: 640, y: 285, baseRadius: 24, maxRadius: 38, growthRate: 0.35 }
      ],
      railBuds: [
        { ratio: 0.18, side: -1 },
        { ratio: 0.34, side: 1 },
        { ratio: 0.48, side: -1 },
        { ratio: 0.68, side: 1 },
        { ratio: 0.84, side: -1 }
      ]
    },
    2: {
      id: 2,
      title: "Terrace II: Split Lanes",
      subtitle: "Complex dual-target challenge — split lanes & tighter timing",
      isGuided: false,
      supplyVoltage: 12.0,
      initialWiperRatio: 0.72,
      initialTrimRatio: 0.82,
      timeLimit: 75,
      emitInterval: 0.21,
      introHint: "Split-Lane Target: 8.4V West / 3.6V East. Watch swaying branch knots — press Space to prune!",
      potentiometerBounds: {
        wiperTrack: { x1: 250, x2: 1030, y: 612 },
        trimTrack: { x1: 370, x2: 910, y: 666 }
      },
      emitters: {
        A: { x: 540, y: 520, baseAngle: -2.7916, angleSpread: 0.72 },
        B: { x: 740, y: 520, baseAngle: -0.3500, angleSpread: 0.72 }
      },
      motors: {
        A: {
          label: "Motor A (West)",
          x: 185,
          y: 190,
          radius: 31,
          targetVoltage: 8.4,
          tolerance: 0.42,
          requiredHoldTime: 3.6
        },
        B: {
          label: "Motor B (East)",
          x: 1095,
          y: 190,
          radius: 31,
          targetVoltage: 3.6,
          tolerance: 0.42,
          requiredHoldTime: 3.6
        }
      },
      bumpers: [
        { id: "L2-Bumper-A1", x1: 131, y1: 324, x2: 209, y2: 446, label: "West Outer Bank" },
        { id: "L2-Bumper-B1", x1: 1149, y1: 324, x2: 1071, y2: 446, label: "East Outer Bank" },
        { id: "L2-Bumper-A2", x1: 355, y1: 155, x2: 455, y2: 200, label: "West Ridge Bank" },
        { id: "L2-Bumper-B2", x1: 925, y1: 155, x2: 825, y2: 200, label: "East Ridge Bank" }
      ],
      shields: [
        { id: "L2-Divider", x1: 640, y1: 135, x2: 640, y2: 520, label: "Split-Lane Stone Wall" },
        { id: "L2-Shield-A", x1: 280, y1: 315, x2: 430, y2: 255, label: "West Terrace Shield" },
        { id: "L2-Shield-B", x1: 1000, y1: 315, x2: 850, y2: 255, label: "East Terrace Shield" }
      ],
      knots: [
        { id: "L2-Knot-1", x: 350, y: 396, baseRadius: 18, maxRadius: 33, growthRate: 0.95, swayAmpX: 14, swayAmpY: 6, swaySpeed: 1.5 },
        { id: "L2-Knot-2", x: 930, y: 396, baseRadius: 18, maxRadius: 33, growthRate: 0.95, swayAmpX: 14, swayAmpY: 6, swaySpeed: 1.5 },
        { id: "L2-Knot-3", x: 265, y: 260, baseRadius: 18, maxRadius: 32, growthRate: 0.85, swayAmpX: 0, swayAmpY: 12, swaySpeed: 1.8 },
        { id: "L2-Knot-4", x: 1015, y: 260, baseRadius: 18, maxRadius: 32, growthRate: 0.85, swayAmpX: 0, swayAmpY: 12, swaySpeed: 1.8 },
        { id: "L2-Knot-5", x: 475, y: 335, baseRadius: 17, maxRadius: 30, growthRate: 0.8, swayAmpX: 10, swayAmpY: 8, swaySpeed: 1.2 },
        { id: "L2-Knot-6", x: 805, y: 335, baseRadius: 17, maxRadius: 30, growthRate: 0.8, swayAmpX: 10, swayAmpY: 8, swaySpeed: 1.2 }
      ],
      railBuds: [
        { ratio: 0.14, side: -1 },
        { ratio: 0.26, side: 1 },
        { ratio: 0.38, side: -1 },
        { ratio: 0.52, side: 1 },
        { ratio: 0.66, side: -1 },
        { ratio: 0.78, side: 1 },
        { ratio: 0.90, side: -1 }
      ]
    }
  };

  function getLevelConfig(levelId) {
    return LEVELS[levelId] || LEVELS[1];
  }

  function getLevelCount() {
    return Object.keys(LEVELS).length;
  }

  return {
    LEVELS,
    getLevelConfig,
    getLevelCount
  };
});
