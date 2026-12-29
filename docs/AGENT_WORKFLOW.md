# Agent workflow

## Principal

Owns architecture, integration, verification, and documentation.

## Parallel work

Independent tasks may be delegated when file ownership does not overlap. Core files (`src/gameplay/engine.ts`, `src/physics/coinPhysics.ts`, `src/app.ts`) stay with one owner at a time.

## Honesty

A task is complete only after build, tests, and a playable check. Agent self-reports are not enough.

## Briefs

See `.cursor/agents/` for gameplay, frontend, graphics, cultural design, QA, and devops briefs.
