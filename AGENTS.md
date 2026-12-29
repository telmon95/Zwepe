# AGENTS.md

## Asset management and cost control

1. Audit asset requirements before searching or downloading.
2. Prioritise procedural generation for coins, geometry, and simple visual elements.
3. Use placeholders during early development.
4. Search external asset libraries only when a specific asset materially improves the game.
5. Prefer lightweight, optimised assets.
6. Verify licences and attribution before including third-party assets.
7. Do not download large asset collections.
8. Avoid duplicate assets and unnecessary dependencies.
9. Maintain `docs/ASSET_MANIFEST.md` with filename, source, licence, and intended use.
10. Optimise textures, models, and audio for mobile browsers.

Do not delay gameplay development while sourcing decorative assets. Coin physics and palm covering take priority over environmental detail.

## Product constraints

- Cultural recreation, not gambling.
- Tabletop default: spinner also covers; opponent calls while the coin is hidden.
- Outcome locked before prediction.
- Do not imitate an existing commercial Zwepe product.

## Verification

Run `npm test`, `npm run build`, and Playwright for user-facing changes.
