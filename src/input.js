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
  root.BonsaiApp.Input = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (Math2D, GameState, Potentiometer) {
  "use strict";

  function toWorldCoords(canvas, clientX, clientY, worldWidth = 1280, worldHeight = 720) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return { x: 0, y: 0 };
    }
    return {
      x: ((clientX - rect.left) / rect.width) * worldWidth,
      y: ((clientY - rect.top) / rect.height) * worldHeight
    };
  }

  function hitTestTrack(pt, track, yPad = 24, xPad = 20) {
    return (
      pt.x >= track.x1 - xPad &&
      pt.x <= track.x2 + xPad &&
      Math.abs(pt.y - track.y) <= yPad
    );
  }

  function createInputController(canvas, getState, actions = {}) {
    const keysDown = new Set();
    let draggingSlider = null;

    function applyPointerToSlider(sliderName, worldPt) {
      const state = getState();
      if (!state || state.status !== GameState.STATUS.PLAYING) return;
      const bounds = state.potentiometerBounds;
      if (sliderName === "wiper") {
        const ratio = Math2D.invLerp(bounds.wiperTrack.x1, bounds.wiperTrack.x2, worldPt.x);
        Potentiometer.setWiperRatio(state, ratio, { onPrune: actions.onPrune });
      } else if (sliderName === "trim") {
        const ratio = Math2D.invLerp(bounds.trimTrack.x1, bounds.trimTrack.x2, worldPt.x);
        Potentiometer.setTrimRatio(state, ratio);
      }
    }

    function onPointerDown(e) {
      const state = getState();
      if (!state || state.status !== GameState.STATUS.PLAYING) return;
      if (typeof actions.onUserGesture === "function") {
        actions.onUserGesture();
      }
      const pt = toWorldCoords(canvas, e.clientX, e.clientY, state.worldWidth, state.worldHeight);
      const bounds = state.potentiometerBounds;

      if (hitTestTrack(pt, bounds.wiperTrack)) {
        draggingSlider = "wiper";
        state.activeSlider = "wiper";
        applyPointerToSlider("wiper", pt);
      } else if (hitTestTrack(pt, bounds.trimTrack)) {
        draggingSlider = "trim";
        state.activeSlider = "trim";
        applyPointerToSlider("trim", pt);
      } else {
        // Clicking an overgrown branch knot or the Prune button area triggers canopy prune pulse
        const pruneHit = pt.x >= 1058 && pt.x <= 1216 && pt.y >= 582 && pt.y <= 680;
        const knotHit = state.knots.some((k) => Math2D.dist(pt, k) <= k.radius + 14);
        if (pruneHit || knotHit) {
          Potentiometer.triggerCanopyPrunePulse(state, { onPrune: actions.onPrune });
        }
      }

      if (draggingSlider && canvas.setPointerCapture && e.pointerId !== undefined) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_err) {
          // Ignore if synthetic event lacks active pointerId
        }
      }
    }

    function updateHoverCursor(state, pt) {
      if (!canvas.style) return;
      if (!state || state.status !== GameState.STATUS.PLAYING) {
        canvas.style.cursor = "default";
        return;
      }
      const bounds = state.potentiometerBounds;
      if (hitTestTrack(pt, bounds.wiperTrack) || hitTestTrack(pt, bounds.trimTrack)) {
        canvas.style.cursor = "ew-resize";
        return;
      }
      const pruneHit = pt.x >= 1058 && pt.x <= 1216 && pt.y >= 582 && pt.y <= 680;
      const knotHit = state.knots.some((k) => Math2D.dist(pt, k) <= k.radius + 14);
      canvas.style.cursor = pruneHit || knotHit ? "pointer" : "default";
    }

    function onPointerMove(e) {
      const state = getState();
      if (!state) return;
      const pt = toWorldCoords(canvas, e.clientX, e.clientY, state.worldWidth, state.worldHeight);
      if (draggingSlider) {
        applyPointerToSlider(draggingSlider, pt);
      } else {
        updateHoverCursor(state, pt);
      }
    }

    function onPointerUp() {
      draggingSlider = null;
    }

    function onKeyDown(e) {
      if (typeof actions.onUserGesture === "function") {
        actions.onUserGesture();
      }
      const code = e.code;
      if (
        code === "ArrowLeft" ||
        code === "ArrowRight" ||
        code === "ArrowUp" ||
        code === "ArrowDown" ||
        code === "Space"
      ) {
        e.preventDefault();
      }
      keysDown.add(code);

      if (e.repeat) return;
      const state = getState();
      if (!state) return;

      if (code === "KeyR" && typeof actions.onRestart === "function") {
        actions.onRestart();
      } else if ((code === "KeyP" || code === "Escape") && typeof actions.onTogglePause === "function") {
        actions.onTogglePause();
      } else if (code === "KeyM" && typeof actions.onToggleMute === "function") {
        actions.onToggleMute();
      } else if (code === "Digit1" && typeof actions.onSelectLevel === "function") {
        actions.onSelectLevel(1);
      } else if (code === "Digit2" && typeof actions.onSelectLevel === "function") {
        actions.onSelectLevel(2);
      } else if (code === "Tab") {
        e.preventDefault();
        state.activeSlider = state.activeSlider === "wiper" ? "trim" : "wiper";
      } else if (code === "Space") {
        if (state.status === GameState.STATUS.PLAYING) {
          Potentiometer.triggerCanopyPrunePulse(state, { onPrune: actions.onPrune });
        } else if (typeof actions.onPrimaryAction === "function") {
          actions.onPrimaryAction();
        }
      } else if (code === "Enter" && state.status !== GameState.STATUS.PLAYING) {
        if (typeof actions.onPrimaryAction === "function") {
          actions.onPrimaryAction();
        }
      }
    }

    function onKeyUp(e) {
      keysDown.delete(e.code);
    }

    function update(dt) {
      const state = getState();
      if (!state || state.status !== GameState.STATUS.PLAYING) return;

      const fine = keysDown.has("ShiftLeft") || keysDown.has("ShiftRight") ? 0.35 : 1.0;
      const speed = 0.42 * fine;

      let wiperDelta = 0;
      if (keysDown.has("ArrowLeft") || keysDown.has("KeyA")) wiperDelta -= 1;
      if (keysDown.has("ArrowRight") || keysDown.has("KeyD")) wiperDelta += 1;
      if (wiperDelta !== 0) {
        state.activeSlider = "wiper";
        Potentiometer.setWiperRatio(state, state.wiperRatio + wiperDelta * speed * dt, {
          onPrune: actions.onPrune
        });
      }

      let trimDelta = 0;
      if (keysDown.has("ArrowUp") || keysDown.has("KeyW")) trimDelta += 1;
      if (keysDown.has("ArrowDown") || keysDown.has("KeyS")) trimDelta -= 1;
      if (trimDelta !== 0) {
        state.activeSlider = "trim";
        Potentiometer.setTrimRatio(state, state.trimRatio + trimDelta * speed * dt);
      }
    }

    function attach() {
      canvas.addEventListener("pointerdown", onPointerDown);
      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
    }

    function detach() {
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      keysDown.clear();
      draggingSlider = null;
    }

    return {
      attach,
      detach,
      update,
      keysDown,
      getDraggingSlider: () => draggingSlider
    };
  }

  return {
    toWorldCoords,
    hitTestTrack,
    createInputController
  };
});
