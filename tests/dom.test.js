"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.resolve(__dirname, "..");

function createMockElement(id) {
  const classes = new Set();
  const listeners = new Map();
  return {
    id,
    textContent: "",
    innerHTML: "",
    width: 1280,
    height: 720,
    classList: {
      add: (...cls) => cls.forEach((c) => classes.add(c)),
      remove: (...cls) => cls.forEach((c) => classes.delete(c)),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) classes.delete(c);
          else classes.add(c);
        } else if (force) {
          classes.add(c);
        } else {
          classes.delete(c);
        }
      },
      contains: (c) => classes.has(c)
    },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener: (type, fn) => {
      const list = listeners.get(type) || [];
      listeners.set(type, list.filter((f) => f !== fn));
    },
    dispatch: (type, event = {}) => {
      for (const fn of listeners.get(type) || []) {
        fn({ preventDefault() {}, ...event });
      }
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
    setPointerCapture: () => {}
  };
}

function createMockCanvasContext(stats) {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return {
    setTransform: noop,
    save: noop,
    restore: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    bezierCurveTo: noop,
    arc: () => { stats.arcs += 1; },
    ellipse: noop,
    roundRect: noop,
    fillRect: noop,
    fill: () => { stats.fills += 1; },
    stroke: () => { stats.strokes += 1; },
    fillText: () => { stats.texts += 1; },
    measureText: (txt) => ({ width: String(txt).length * 7 }),
    translate: noop,
    rotate: noop,
    setLineDash: noop,
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };
}

describe("Browser DOM and script-order integration", () => {
  it("loads all scripts in index.html order, boots canvas, and handles Level 1 & 2 controls", () => {
    const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const scriptMatches = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(scriptMatches.length, 14);

    const elements = new Map();
    const ids = [
      "game-canvas",
      "screen-overlay",
      "overlay-eyebrow",
      "overlay-title",
      "overlay-description",
      "overlay-metrics",
      "overlay-tips",
      "btn-primary-action",
      "btn-secondary-action",
      "btn-level-1",
      "btn-level-2",
      "btn-restart",
      "btn-pause",
      "btn-mute",
      "status-hint"
    ];
    for (const id of ids) {
      elements.set(id, createMockElement(id));
    }

    const drawStats = { arcs: 0, fills: 0, strokes: 0, texts: 0 };
    const canvas = elements.get("game-canvas");
    canvas.getContext = () => createMockCanvasContext(drawStats);

    const winListeners = new Map();
    const docListeners = new Map();
    let rafCount = 0;

    const sandbox = {
      console,
      Math,
      Date,
      Number,
      String,
      Boolean,
      Set,
      Map,
      Object,
      Array,
      devicePixelRatio: 1,
      performance: { now: () => 1000 + rafCount * 16 },
      requestAnimationFrame: (cb) => {
        rafCount += 1;
        if (rafCount <= 3) cb(1000 + rafCount * 16);
        return rafCount;
      },
      addEventListener: (type, fn) => {
        if (!winListeners.has(type)) winListeners.set(type, []);
        winListeners.get(type).push(fn);
      },
      removeEventListener: () => {},
      document: {
        readyState: "complete",
        getElementById: (id) => elements.get(id) || null,
        addEventListener: (type, fn) => {
          if (!docListeners.has(type)) docListeners.set(type, []);
          docListeners.get(type).push(fn);
        }
      }
    };
    sandbox.window = sandbox;
    sandbox.globalThis = sandbox;
    vm.createContext(sandbox);

    for (const relPath of scriptMatches) {
      const fullPath = path.join(ROOT, relPath);
      assert.ok(fs.existsSync(fullPath), "Missing script: " + relPath);
      const code = fs.readFileSync(fullPath, "utf8");
      vm.runInContext(code, sandbox, { filename: relPath });
    }

    const instance = sandbox.BonsaiApp && sandbox.BonsaiApp.instance;
    assert.ok(instance, "BonsaiApp.instance should exist after boot");
    assert.equal(instance.state.status, "title");
    assert.ok(drawStats.fills > 20 && drawStats.texts > 5);

    // Start Level 1 via primary button
    elements.get("btn-primary-action").dispatch("click");
    assert.equal(instance.state.status, "playing");
    assert.equal(instance.state.levelId, 1);
    assert.equal(elements.get("screen-overlay").classList.contains("visible"), false);

    // Pointer drag on potentiometer wiper rail
    canvas.dispatch("pointerdown", { clientX: 562, clientY: 612, pointerId: 1 });
    assert.ok(Math.abs(instance.state.wiperRatio - 0.4) < 0.02);

    // Pause and resume with KeyP
    for (const fn of winListeners.get("keydown") || []) {
      fn({ code: "KeyP", repeat: false, preventDefault() {} });
    }
    assert.equal(instance.state.status, "paused");
    for (const fn of winListeners.get("keydown") || []) {
      fn({ code: "KeyP", repeat: false, preventDefault() {} });
    }
    assert.equal(instance.state.status, "playing");

    // Switch to Level 2 via button and verify state reset + instant restart via KeyR
    elements.get("btn-level-2").dispatch("click");
    assert.equal(instance.state.levelId, 2);
    assert.equal(instance.state.timeLimit, 75);
    assert.equal(instance.state.motors.A.targetVoltage, 8.4);

    for (const fn of winListeners.get("keydown") || []) {
      fn({ code: "KeyR", repeat: false, preventDefault() {} });
    }
    assert.equal(instance.state.levelId, 2);
    assert.equal(instance.state.status, "playing");

    // Mute toggle via KeyM
    for (const fn of winListeners.get("keydown") || []) {
      fn({ code: "KeyM", repeat: false, preventDefault() {} });
    }
    assert.equal(instance.state.muted, true);
  });
});
