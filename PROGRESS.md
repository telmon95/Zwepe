# Progress

## Completed

- Empty repo inspected; Vite, TypeScript, Three.js chosen; Rapier deferred.
- Tabletop Zwepe loop with locked outcomes, palm cover, prediction, scoring.
- Procedural coins, surfaces, placeholder palm, Web Audio effects.
- Local two-player and computer opponent.

## Current

- MVP playable. Independent QA found the palm did not hide the coin; that concealment bug is fixed and rechecked on desktop and mobile.

## Test results

- `npm test`: 13 unit tests passed
- `npm run build`: passed
- Playwright: 4 tests passed (desktop and mobile)

## Blockers

- GitHub Pages is not enabled on `telmon95/Zwepe`. This run cannot create the Pages site (`403 Resource not accessible by integration`). After Pages is set to GitHub Actions, re-run **Deploy GitHub Pages**.

## Outstanding

- Richer hand animation and township environment after the core loop is accepted.
- Enable GitHub Pages, then publish the site. GoatCounter is already wired to `telmon95`.
