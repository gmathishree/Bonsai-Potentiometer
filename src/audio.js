(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }
  root.BonsaiApp = root.BonsaiApp || {};
  root.BonsaiApp.AudioEngine = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  "use strict";

  function createAudioEngine() {
    let ctx = null;
    let muted = false;
    const lastPlayed = Object.create(null);

    function ensureContext() {
      if (muted) return null;
      if (typeof window === "undefined") return null;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      if (!ctx) {
        ctx = new AudioCtor();
      }
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function unlock() {
      ensureContext();
    }

    function canPlay(key, minGapMs) {
      const now = Date.now();
      if (lastPlayed[key] && now - lastPlayed[key] < minGapMs) {
        return false;
      }
      lastPlayed[key] = now;
      return true;
    }

    function playTone(freqStart, freqEnd, duration, type = "sine", gainPeak = 0.08, delay = 0) {
      const audio = ensureContext();
      if (!audio) return;
      const startTime = audio.currentTime + delay;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, startTime);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + duration);
      }
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    }

    function playRebound(channel) {
      if (muted || !canPlay("rebound-" + channel, 75)) return;
      const base = channel === "A" ? 523.25 : 659.25;
      playTone(base, base * 1.04, 0.14, "triangle", 0.055);
    }

    function playPrune() {
      if (muted || !canPlay("prune", 90)) return;
      playTone(1480, 920, 0.08, "triangle", 0.06);
      playTone(1760, 1180, 0.07, "sine", 0.04, 0.04);
    }

    function playKnotHit() {
      if (muted || !canPlay("knot", 140)) return;
      playTone(155, 78, 0.18, "sawtooth", 0.065);
    }

    function playDirectBlocked() {
      if (muted || !canPlay("direct", 160)) return;
      playTone(230, 145, 0.11, "square", 0.035);
    }

    function playMotorHit(channel, inRange) {
      if (muted || !canPlay("motor-" + channel, 110)) return;
      if (inRange) {
        const freq = channel === "A" ? 783.99 : 987.77;
        playTone(freq, freq, 0.11, "sine", 0.04);
      } else {
        playTone(349.23, 311.13, 0.09, "triangle", 0.028);
      }
    }

    function playMotorLocked() {
      if (muted || !canPlay("lock", 250)) return;
      playTone(523.25, 523.25, 0.24, "sine", 0.07, 0);
      playTone(783.99, 783.99, 0.28, "triangle", 0.06, 0.07);
    }

    function playWin() {
      if (muted) return;
      const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        playTone(n, n, 0.26, "triangle", 0.075, idx * 0.085);
      });
    }

    function playLose() {
      if (muted) return;
      const notes = [329.63, 293.66, 220.0];
      notes.forEach((n, idx) => {
        playTone(n, n * 0.94, 0.28, "sawtooth", 0.05, idx * 0.12);
      });
    }

    function setMuted(nextMuted) {
      muted = Boolean(nextMuted);
    }

    function isMuted() {
      return muted;
    }

    return {
      unlock,
      playRebound,
      playPrune,
      playKnotHit,
      playDirectBlocked,
      playMotorHit,
      playMotorLocked,
      playWin,
      playLose,
      setMuted,
      isMuted
    };
  }

  return {
    createAudioEngine
  };
});
