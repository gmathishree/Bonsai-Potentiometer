# G1010: Bonsai Potentiometer

A single-screen 2D HTML5 Canvas resource-management game set inside miniature bonsai terraces. Slide wiper contacts along canopy-pruning potentiometer arrays to divide `12.0V` precisely between **Twin Motors** using **only indirect rebounds** off angled brass bumper walls, while steering clear of overgrowing branch knots.

---

## Core Mechanics

- **Canopy-Pruning Potentiometer (Slide-Driven Resource Management):**
  - **Main Voltage Wiper (`V_A + V_B = 12.0V`):** Sliding the brass wiper carriage divides total supply voltage continuously between **West Branch (`V_A`)** and **East Branch (`V_B`)** (`5%` to `95%`). Moving the wiper across sprouting rail buds prunes them cleanly and restores Bonsai Stability.
  - **Rebound Trim Wiper:** Tunes the launch angle of both twin emitter nozzles so pulses rebound cleanly off the angled brass bumper walls into Twin Motors while avoiding stone shields and branch knots.
  - **Canopy Prune Surge (`Space` or Click):** Sends a botanical pruning wave to trim back swollen branch knots on a short cooldown (`3.2s`).
- **Indirect Rebounds Only:** Direct un-rebounded paths to Twin Motors are guarded by stone baffles and rejected on contact (`bounces === 0`). Pulses must rebound off at least one angled brass bumper wall (`bounces >= 1`) to arm and charge a motor.
- **Overgrowing Branch Knots:** Woody knots gradually swell (and sway in Level 2). Stray pulses hitting knots drain Bonsai Stability and swell the knot further.

---

## Playable Levels

| Level | Stage | Targets (`V_A` / `V_B`) | Tolerance | Timer | Key Challenge |
| --- | --- | --- | --- | --- | --- |
| **Level 1** | Terrace I: Calm Canopy | `7.2V` / `4.8V` | `±0.60V` | `120s` | Guided starter stage with rail target markers and calm knots |
| **Level 2** | Terrace II: Split Lanes | `8.4V` / `3.6V` | `±0.42V` | `75s` | Split-lane stone wall, narrower tolerances, swaying/growing knots, tighter timing |

Hold both Twin Motors simultaneously within their target tolerance rings for the lock-in duration (`3.0s` in Level 1, `3.6s` in Level 2) before the terrace timer expires or stability reaches `0%`.

---

## Controls

| Input | Action |
| --- | --- |
| **Mouse Drag / Click** | Slide Main Voltage Wiper or Rebound Trim rail; click a knot or the Prune card to trigger Prune Surge |
| **`A` / `D` or `←` / `→`** | Slide Main Voltage Wiper left/right |
| **`W` / `S` or `↑` / `↓`** | Adjust Rebound Trim Angle up/down |
| **Hold `Shift`** | Precision fine-tuning mode (`0.35x` slider speed) |
| **`Space`** | Trigger Canopy Prune Surge (or confirm overlay when paused/title) |
| **`Tab`** | Switch active slider highlight |
| **`1` / `2`** | Switch directly to Level 1 or Level 2 |
| **`R`** | Instant restart of the current level |
| **`P` / `Esc`** | Pause / Resume |
| **`M`** | Mute / Unmute procedural Web Audio sound effects |

---

## Running Locally

Because all modules attach cleanly to `window.BonsaiApp` without requiring a bundler:

1. **Direct Open:** Open `index.html` in any modern desktop browser, **or**
2. **Local HTTP Server:**
   ```bash
   npm run serve
   ```
   Then visit `http://localhost:8080`.

---

## Automated Tests

Requires **Node.js 20+** (uses Node's built-in `node:test` runner with zero external dependencies):

```bash
npm test
```

Test suites:
- `tests/game.test.js` — 2D vector reflection math, voltage-divider conservation, bud/knot pruning, indirect-rebound-only enforcement, loss conditions, and full end-to-end Level 1 & Level 2 win simulations.
- `tests/dom.test.js` — `index.html` script load order, Canvas 2D draw verification, pointer rail dragging, keyboard shortcuts, and Level 1 / Level 2 runtime state transitions.

---

## Project Structure

```text
├── index.html                 # Single-screen HTML5 Canvas & overlay shell
├── styles.css                 # Bonsai cedar/stoneware/brass theme & responsive layout
├── package.json               # Test and local server scripts
├── src/
│   ├── math.js                # 2D vectors, ray/segment intersections, normal reflections
│   ├── state.js               # Custom state variables and win/lose state helpers
│   ├── potentiometer.js       # Voltage divider math, wiper sliding, bud & knot pruning
│   ├── levels.js              # Level 1 (Calm Canopy) & Level 2 (Split Lanes) configs
│   ├── simulation.js          # Pulse emitter, sub-stepped rebounds, trajectory preview
│   ├── collisions.js          # Stone shields, branch knots, indirect-only motor locks
│   ├── input.js               # Mouse rail dragging, hover cursors, keyboard bindings
│   ├── audio.js               # Rate-limited procedural Web Audio synthesizer
│   ├── renderTerrace.js       # Layered bonsai terraces, canopy silhouette, petals
│   ├── renderPotentiometer.js # Brass slide rails, copper traces, wiper & trim deck
│   ├── renderEntities.js      # Trajectory previews, bumpers, shields, knots, motors, pulses
│   ├── renderHud.js           # Top telemetry gauges, timer, stability, guided hints
│   ├── screens.js             # Title, Pause, Win, and Lose overlay sync
│   └── main.js                # Game loop orchestration and DOM bindings
└── tests/
    ├── game.test.js           # Unit & physics win/lose simulation tests
    └── dom.test.js            # DOM & script-order integration tests
```
