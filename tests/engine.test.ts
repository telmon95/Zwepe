import { describe, expect, it } from 'vitest';
import { defaultMatchConfig, GameEngine } from '../src/gameplay/engine';

function playTabletopRound(engine: GameEngine, prediction: 'heads' | 'tails') {
  const started = engine.startSpin({ power: 0.84, clockwise: true });
  expect(started.ok).toBe(true);
  const locked = engine.snapshot().locked?.face;
  expect(locked).toBeTruthy();
  expect(engine.cover().ok).toBe(true);
  engine.finishCover();
  expect(engine.snapshot().phase).toBe('predicting');
  expect(engine.visibleFace()).toBeNull();
  expect(engine.predict(prediction).ok).toBe(true);
  expect(engine.snapshot().locked?.face).toBe(locked);
  engine.finishReveal();
  return locked!;
}

describe('game engine fairness and scoring', () => {
  it('locks the outcome at spin, before cover and prediction', () => {
    const engine = new GameEngine(defaultMatchConfig({ seed: 11 }));
    engine.startSpin({ power: 0.8, clockwise: true });
    const snap = engine.snapshot();
    expect(snap.phase).toBe('spinning');
    expect(snap.locked?.face).toBeTruthy();
    expect(snap.locked?.lockedAtPhase).toBe('spinning');
    expect(engine.predict('heads').ok).toBe(false);
  });

  it('never lets a prediction rewrite the locked face', () => {
    const engine = new GameEngine(defaultMatchConfig({ seed: 21 }));
    engine.startSpin({ power: 0.8, clockwise: true });
    const locked = engine.snapshot().locked!.face;
    engine.cover();
    engine.finishCover();
    const opposite = locked === 'heads' ? 'tails' : 'heads';
    engine.predict(opposite);
    expect(engine.snapshot().locked?.face).toBe(locked);
    expect(engine.tryRewriteOutcome(opposite)).toBe(false);
    engine.finishReveal();
    expect(engine.snapshot().history[0]?.outcome).toBe(locked);
  });

  it('awards the round to the correct guesser and switches spinner', () => {
    const engine = new GameEngine(defaultMatchConfig({ seed: 5, bestOf: 3 }));
    const face = playTabletopRound(engine, 'heads');
    const snap = engine.snapshot();
    expect(snap.history).toHaveLength(1);
    if (face === 'heads') {
      expect(snap.scores).toEqual([0, 1]);
    } else {
      expect(snap.scores).toEqual([1, 0]);
    }
    engine.nextRound();
    expect(engine.snapshot().spinnerId).toBe(1);
    expect(engine.snapshot().phase).toBe('ready');
  });

  it('awards the spinner when the guess is wrong', () => {
    const engine = new GameEngine(defaultMatchConfig({ seed: 5, bestOf: 3 }));
    engine.startSpin({ power: 0.84, clockwise: true });
    const face = engine.snapshot().locked!.face;
    engine.cover();
    engine.finishCover();
    engine.predict(face === 'heads' ? 'tails' : 'heads');
    engine.finishReveal();
    expect(engine.snapshot().scores).toEqual([1, 0]);
  });

  it('ends a best-of-three match at two points', () => {
    const engine = new GameEngine(defaultMatchConfig({ seed: 8, bestOf: 3 }));
    let guard = 0;
    while (engine.snapshot().phase !== 'matchOver' && guard < 6) {
      guard += 1;
      engine.startSpin({ power: 0.9, clockwise: true });
      engine.cover();
      engine.finishCover();
      const face = engine.snapshot().locked!.face;
      engine.predict(face);
      engine.finishReveal();
      if (engine.snapshot().phase === 'roundOver') engine.nextRound();
    }
    const snap = engine.snapshot();
    expect(snap.phase).toBe('matchOver');
    expect(Math.max(...snap.scores)).toBe(2);
  });

  it('rejects a soft flick under the slam-only rule', () => {
    const engine = new GameEngine(defaultMatchConfig({ slamOnly: true }));
    const result = engine.startSpin({ power: 0.4, clockwise: true });
    expect(result.ok).toBe(false);
    expect(engine.snapshot().phase).toBe('ready');
    expect(engine.snapshot().locked).toBeNull();
  });

  it('voids a tabletop round if the coin settles uncovered', () => {
    const engine = new GameEngine(defaultMatchConfig({ seed: 4 }));
    engine.startSpin({ power: 0.8, clockwise: true });
    engine.onSpinAnimationComplete();
    const snap = engine.snapshot();
    expect(snap.phase).toBe('ready');
    expect(snap.scores).toEqual([0, 0]);
    expect(snap.lastFoul).toMatch(/settled/);
  });

  it('requires a call before natural-settle spins', () => {
    const engine = new GameEngine(defaultMatchConfig({ mode: 'natural', seed: 2 }));
    expect(engine.startSpin({ power: 0.8, clockwise: true }).ok).toBe(false);
    expect(engine.predict('tails').ok).toBe(true);
    expect(engine.startSpin({ power: 0.8, clockwise: true }).ok).toBe(true);
    expect(engine.cover().ok).toBe(false);
  });
});
