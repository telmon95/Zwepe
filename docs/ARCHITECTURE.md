# Architecture

Three systems stay separate:

1. **CoinPhysics** (`src/physics`) simulates spin, wobble, settle, and air toss. It returns a trajectory and a face.
2. **GameEngine** (`src/gameplay`) owns turns, locking, prediction, fouls, and scoring. It never reads the prediction when choosing a face.
3. **GamePresentation** (`src/rendering`, `src/audio`, `src/app.ts`, HTML/CSS) draws the table, coin, palm, and interface.

## Stack evaluation

| Proposed | Decision |
| --- | --- |
| TypeScript + Vite | Kept. Fast mobile builds, simple hosting. |
| Three.js | Kept. Procedural coin, palm, lighting. |
| Rapier | Deferred. A single coin on a table does not need a WASM rigid-body engine for the MVP. Custom physics is smaller and easier to lock before prediction. |
| HTML/CSS UI | Kept. |
| Vitest + Playwright | Kept. |
| GitHub Pages | Deployed from `.github/workflows/pages.yml`. Vite uses `base: './'` so the project site works at `/Zwepe/`. |

## Fairness

`GameEngine.startSpin` runs the simulation immediately and stores `locked.face`. Prediction APIs refuse to run until the tabletop coin is covered. `tryRewriteOutcome` always fails. The presentation may hide the face; it cannot change it.

## Assets

All current visuals and sounds are procedural. See `docs/ASSET_MANIFEST.md`.
