import { describe, expect, it } from 'vitest';
import { simulateAirToss, simulateTabletopSpin, sampleAt } from '../src/physics/coinPhysics';

describe('coin physics', () => {
  it('settles a tabletop spin onto heads or tails', () => {
    const outcome = simulateTabletopSpin({ power: 0.8, clockwise: true }, 42);
    expect(['heads', 'tails']).toContain(outcome.face);
    expect(outcome.duration).toBeGreaterThan(0.6);
    const last = outcome.samples.at(-1);
    expect(last?.settled).toBe(true);
    expect(last?.tilt).toBeGreaterThan(1.4);
  });

  it('is deterministic for the same seed and flick', () => {
    const a = simulateTabletopSpin({ power: 0.67, clockwise: false }, 99);
    const b = simulateTabletopSpin({ power: 0.67, clockwise: false }, 99);
    expect(a.face).toBe(b.face);
    expect(a.duration).toBe(b.duration);
  });

  it('can produce both faces across seeds', () => {
    const faces = new Set(
      Array.from({ length: 40 }, (_, i) => simulateTabletopSpin({ power: 0.75, clockwise: true }, i + 1).face),
    );
    expect(faces.has('heads')).toBe(true);
    expect(faces.has('tails')).toBe(true);
  });

  it('interpolates samples along the spin', () => {
    const outcome = simulateTabletopSpin({ power: 0.9, clockwise: true }, 7);
    const mid = sampleAt(outcome, outcome.duration / 2);
    expect(mid.t).toBeCloseTo(outcome.duration / 2, 5);
    expect(mid.settled).toBe(false);
  });

  it('locks an air-toss face from flight spin', () => {
    const outcome = simulateAirToss({ power: 0.85, clockwise: true }, 3);
    expect(['heads', 'tails']).toContain(outcome.face);
    expect(outcome.samples.at(-1)?.settled).toBe(true);
  });
});
