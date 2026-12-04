(function (root, factory) {
  const GameState = typeof module === "object" && module.exports
    ? require("./state.js")
    : (root.BonsaiApp && root.BonsaiApp.GameState);
  const api = factory(GameState);
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.Screens = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function (GameState) {
  "use strict";

  function renderMetrics(container, items) {
    if (!container) return;
    if (!items || items.length === 0) {
      container.classList.add("hidden");
      container.innerHTML = "";
      return;
    }
    container.classList.remove("hidden");
    container.innerHTML = items
      .map(
        (item) =>
          '<div class="metric-box"><span class="metric-label">' +
          item.label +
          '</span><span class="metric-value">' +
          item.value +
          "</span></div>"
      )
      .join("");
  }

  function syncOverlay(state, dom) {
    if (!dom || !dom.overlay) return;
    const S = GameState.STATUS;

    if (state.status === S.PLAYING) {
      dom.overlay.classList.remove("visible");
      return;
    }

    dom.overlay.classList.add("visible");

    if (state.status === S.TITLE) {
      dom.eyebrow.textContent = "Canopy-Pruning Resource Management";
      dom.title.textContent = "Bonsai Potentiometer";
      dom.description.textContent =
        "Slide wiper contacts along the canopy-pruning potentiometer arrays to divide 12.0V precisely between Twin Motors using only indirect rebounds off angled brass bumper walls, while steering clear of overgrowing branch knots.";
      renderMetrics(dom.metrics, []);
      dom.tips.classList.remove("hidden");
      dom.primaryBtn.textContent = "Start Level 1 (Guided)";
      dom.secondaryBtn.textContent = "Jump to Level 2";
    } else if (state.status === S.PAUSED) {
      dom.eyebrow.textContent = "Terrace Paused — Level " + state.levelId;
      dom.title.textContent = state.levelTitle;
      dom.description.textContent =
        "Circuit suspended. Resume to keep dividing voltage via indirect rebounds, or restart cleanly.";
      renderMetrics(dom.metrics, [
        { label: "Time Left", value: Math.ceil(state.timeRemaining) + "s" },
        { label: "Stability", value: Math.round(state.stability) + "%" },
        { label: "Rebounds", value: String(state.reboundCount) }
      ]);
      dom.tips.classList.remove("hidden");
      dom.primaryBtn.textContent = "Resume Terrace (P)";
      dom.secondaryBtn.textContent = "Restart Level (R)";
    } else if (state.status === S.WON) {
      const isFinal = state.levelId >= 2;
      dom.eyebrow.textContent = isFinal ? "Master Cultivator Victory" : "Stage Cleared";
      dom.title.textContent = isFinal
        ? "All Bonsai Terraces Harmonized!"
        : "Level 1 Complete!";
      dom.description.textContent = isFinal
        ? "Twin Motors locked simultaneously across the split-lane bonsai terrace with crisp indirect rebounds!"
        : "You mastered the guided canopy-pruning potentiometer! Ready for Level 2: split lanes, swaying knots, and tighter timing.";
      renderMetrics(dom.metrics, [
        { label: "Time Remaining", value: Math.ceil(state.timeRemaining) + "s" },
        { label: "Stability", value: Math.round(state.stability) + "%" },
        { label: "Rebounds / Pruned", value: state.reboundCount + " / " + state.prunedBudCount }
      ]);
      dom.tips.classList.add("hidden");
      dom.primaryBtn.textContent = isFinal ? "Replay Level 2" : "Next: Level 2 (Split Lanes)";
      dom.secondaryBtn.textContent = isFinal ? "Play Level 1" : "Replay Level 1";
    } else if (state.status === S.LOST) {
      dom.eyebrow.textContent = "Circuit Destabilized — Level " + state.levelId;
      dom.title.textContent = "Terrace Overload";
      dom.description.textContent =
        state.loseReason || "Twin Motors did not synchronize in time. Adjust your wiper split and trim angle!";
      renderMetrics(dom.metrics, [
        { label: "Stability", value: Math.round(state.stability) + "%" },
        { label: "Rebounds", value: String(state.reboundCount) },
        { label: "Knot Hits", value: String(state.knotHitCount) }
      ]);
      dom.tips.classList.add("hidden");
      dom.primaryBtn.textContent = "Instant Retry (R)";
      dom.secondaryBtn.textContent = state.levelId === 1 ? "Try Level 2" : "Practice Level 1";
    }
  }

  function syncTopBar(state, dom, muted) {
    if (!dom) return;
    if (dom.btnLevel1) dom.btnLevel1.classList.toggle("active", state.levelId === 1);
    if (dom.btnLevel2) dom.btnLevel2.classList.toggle("active", state.levelId === 2);
    if (dom.btnPause) {
      dom.btnPause.textContent = state.status === GameState.STATUS.PAUSED ? "Resume (P)" : "Pause (P)";
    }
    if (dom.btnMute) {
      dom.btnMute.textContent = muted ? "Sound: Off" : "Sound: On";
      dom.btnMute.classList.toggle("muted", muted);
    }
    if (dom.statusHint) {
      dom.statusHint.textContent = state.levelId === 1
        ? "Level 1 (Guided): Target 7.2V West / 4.8V East via angled brass bumper rebounds. Space prunes knots, R restarts."
        : "Level 2 (Split Lanes): Target 8.4V West / 3.6V East under 75s! Steer clear of swaying knots & Space to prune.";
    }
  }

  return {
    syncOverlay,
    syncTopBar
  };
});
