# Zwepe

A browser-based, mobile-first cultural recreation of **Zwepe**, a traditional South African township coin game.

This is entertainment and cultural play. It is not a gambling product: there are no bets, deposits, withdrawals, or cash-outs.

## Play

Default mode is tabletop Zwepe:

1. Player A stands a coin on its edge and flicks it.
2. The same player covers the spinning coin with a palm.
3. Player B calls heads or tails while the coin is hidden.
4. The palm lifts. The upward face decides the round.

The outcome is simulated and locked when the coin is spun, before the opponent predicts.

## Live site

Intended GitHub Pages URL: https://telmon95.github.io/Zwepe/

The deploy workflow is `.github/workflows/pages.yml`. The repository still needs Pages enabled once: Settings → Pages → Source → GitHub Actions. Then run **Deploy GitHub Pages**.

Visit counts go to the GoatCounter dashboard at https://telmon95.goatcounter.com. The counter skips localhost.

## Develop

```bash
npm install
npm run dev
```

```bash
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Stack

TypeScript, Vite, Three.js, custom coin physics, Vitest, Playwright.

Coin geometry, surfaces, the placeholder palm, and sounds are generated in code. See `docs/ASSET_MANIFEST.md`.

## Docs

- [Game specification](docs/GAME_SPEC.md)
- [Rules](docs/GAME_RULES.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Decisions](docs/DECISIONS.md)
- [Test plan](docs/TEST_PLAN.md)
