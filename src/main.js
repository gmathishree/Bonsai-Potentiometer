(function (root) {
  "use strict";

  const App = root.BonsaiApp || {};
  const GameState = App.GameState;
  const Levels = App.Levels;
  const Simulation = App.Simulation;
  const Collisions = App.Collisions;
  const Input = App.Input;
  const AudioEngine = App.AudioEngine;
  const RenderTerrace = App.RenderTerrace;
  const RenderPotentiometer = App.RenderPotentiometer;
  const RenderEntities = App.RenderEntities;
  const RenderHud = App.RenderHud;
  const Screens = App.Screens;

  function boot() {
    const canvas = document.getElementById("game-canvas");
    if (!canvas) return null;
    const ctx = canvas.getContext("2d");

    const dom = {
      overlay: document.getElementById("screen-overlay"),
      eyebrow: document.getElementById("overlay-eyebrow"),
      title: document.getElementById("overlay-title"),
      description: document.getElementById("overlay-description"),
      metrics: document.getElementById("overlay-metrics"),
      tips: document.getElementById("overlay-tips"),
      primaryBtn: document.getElementById("btn-primary-action"),
      secondaryBtn: document.getElementById("btn-secondary-action"),
      btnLevel1: document.getElementById("btn-level-1"),
      btnLevel2: document.getElementById("btn-level-2"),
      btnRestart: document.getElementById("btn-restart"),
      btnPause: document.getElementById("btn-pause"),
      btnMute: document.getElementById("btn-mute"),
      statusHint: document.getElementById("status-hint")
    };

    const audio = AudioEngine.createAudioEngine();
    const state = GameState.createInitialState(1);
    GameState.applyLevelConfig(state, Levels.getLevelConfig(1));

    const simCallbacks = {
      onRebound: (pulse) => audio.playRebound(pulse.channel),
      onPrune: () => audio.playPrune(),
      onKnotHit: () => audio.playKnotHit(),
      onDirectBlocked: () => audio.playDirectBlocked(),
      onMotorHit: (pulse, motor) => {
        const inRange = Math.abs(motor.smoothedVoltage - motor.targetVoltage) <= motor.tolerance;
        audio.playMotorHit(pulse.channel, inRange);
      },
      onMotorLocked: () => audio.playMotorLocked(),
      onWin: () => {
        audio.playWin();
        syncUi();
      },
      onLose: () => {
        audio.playLose();
        syncUi();
      }
    };

    function syncUi() {
      Screens.syncOverlay(state, dom);
      Screens.syncTopBar(state, dom, audio.isMuted());
    }

    function startLevel(levelId, autoPlay = true) {
      const config = Levels.getLevelConfig(levelId);
      GameState.applyLevelConfig(state, config);
      state.status = autoPlay ? GameState.STATUS.PLAYING : GameState.STATUS.TITLE;
      syncUi();
    }

    function restartCurrentLevel() {
      startLevel(state.levelId, true);
    }

    function togglePause() {
      if (state.status === GameState.STATUS.PLAYING) {
        state.status = GameState.STATUS.PAUSED;
      } else if (state.status === GameState.STATUS.PAUSED) {
        state.status = GameState.STATUS.PLAYING;
      }
      syncUi();
    }

    function toggleMute() {
      audio.setMuted(!audio.isMuted());
      state.muted = audio.isMuted();
      syncUi();
    }

    function handlePrimaryOverlayAction() {
      audio.unlock();
      const S = GameState.STATUS;
      if (state.status === S.TITLE) {
        startLevel(1, true);
      } else if (state.status === S.PAUSED) {
        togglePause();
      } else if (state.status === S.WON) {
        startLevel(state.levelId === 1 ? 2 : 2, true);
      } else if (state.status === S.LOST) {
        restartCurrentLevel();
      }
    }

    function handleSecondaryOverlayAction() {
      audio.unlock();
      const S = GameState.STATUS;
      if (state.status === S.TITLE) {
        startLevel(2, true);
      } else if (state.status === S.PAUSED) {
        restartCurrentLevel();
      } else if (state.status === S.WON) {
        startLevel(1, true);
      } else if (state.status === S.LOST) {
        startLevel(state.levelId === 1 ? 2 : 1, true);
      }
    }

    const input = Input.createInputController(canvas, () => state, {
      onUserGesture: () => audio.unlock(),
      onPrune: () => audio.playPrune(),
      onRestart: restartCurrentLevel,
      onTogglePause: togglePause,
      onToggleMute: toggleMute,
      onSelectLevel: (id) => startLevel(id, true),
      onPrimaryAction: handlePrimaryOverlayAction
    });
    input.attach();

    if (dom.btnLevel1) dom.btnLevel1.addEventListener("click", () => startLevel(1, true));
    if (dom.btnLevel2) dom.btnLevel2.addEventListener("click", () => startLevel(2, true));
    if (dom.btnRestart) dom.btnRestart.addEventListener("click", restartCurrentLevel);
    if (dom.btnPause) dom.btnPause.addEventListener("click", togglePause);
    if (dom.btnMute) dom.btnMute.addEventListener("click", toggleMute);
    if (dom.primaryBtn) dom.primaryBtn.addEventListener("click", handlePrimaryOverlayAction);
    if (dom.secondaryBtn) dom.secondaryBtn.addEventListener("click", handleSecondaryOverlayAction);

    function configureCanvasScale() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = GameState.WORLD_WIDTH * dpr;
      const targetH = GameState.WORLD_HEIGHT * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function renderFrame() {
      configureCanvasScale();
      RenderTerrace.drawTerrace(ctx, state);
      RenderPotentiometer.drawPotentiometerDeck(ctx, state);
      RenderEntities.drawEntities(ctx, state);
      RenderHud.drawHud(ctx, state);
    }

    let lastTime = performance.now();
    function loop(now) {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      input.update(dt);
      Simulation.stepSimulation(state, dt, simCallbacks, Collisions.resolvePulseCollisions);
      renderFrame();

      requestAnimationFrame(loop);
    }

    syncUi();
    renderFrame();
    requestAnimationFrame(loop);

    const instance = {
      state,
      startLevel,
      restartCurrentLevel,
      togglePause,
      toggleMute,
      syncUi
    };
    App.instance = instance;
    return instance;
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot);
    } else {
      boot();
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : window);
