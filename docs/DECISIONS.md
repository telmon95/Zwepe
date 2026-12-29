# Decisions

## Custom physics instead of Rapier

Reason: tabletop Zwepe needs a readable spin, wobble, and settle, plus a face locked before prediction. A focused integrator is enough and keeps the mobile bundle smaller.

Alternative: Rapier rigid bodies. Revisit if we add catching, bouncing off walls, or many colliding props.

## Procedural assets first

Reason: gameplay must not wait on downloads. Coins, surfaces, palm, and sounds are generated in code.

Alternative: Poly Haven / Sketchfab / ambientCG. Use later only for a specific missing asset with a verified licence.

## Classic coin series as the default

Reason: the requested atmosphere is late 1990s to late 2000s. Classic R1 springbok, R2 kudu, and R5 wildebeest match that period. The 2023 fourth series remains selectable.

## Original coin art

Reason: official currency designs should not be copied into game textures. Motifs and millimetre sizes follow public specifications; drawings are original.

## Outcome locked at spin

Reason: the opponent must not be able to influence the result. Simulating at flick time is stricter than waiting until reveal.

## GitHub Pages and GoatCounter

Reason: the project asked for a public static host and lightweight visit counts. Pages serves the Vite build. GoatCounter uses the existing `telmon95` site code, skips localhost, and sets no cookies.

Alternative: keep the game local-only. That would not meet the hosting request.

## Cloud agent orchestration

This environment can launch Cursor subagents (`CreateAgent`) and specialised reviewers. It does not install a six-role Cursor IDE agent roster by itself. Agent briefs live in `.cursor/agents/` and `AGENTS.md`. Independent QA is run against the built game rather than treating implementation as self-approved.
