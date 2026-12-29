import { createRng, mixSeed } from '../core/rng';
import type { Face, SpinCommand } from '../core/types';

export interface CoinSample {
  t: number;
  yaw: number;
  tilt: number;
  lean: number;
  hop: number;
  x: number;
  z: number;
  spinRate: number;
  settled: boolean;
}

export interface SpinOutcome {
  face: Face;
  duration: number;
  samples: CoinSample[];
  seed: number;
  power: number;
}

const FIXED_DT = 1 / 120;
const SETTLE_TILT = Math.PI / 2 - 0.02;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function faceFromLean(lean: number, headsLean: number): Face {
  const delta = Math.atan2(Math.sin(lean - headsLean), Math.cos(lean - headsLean));
  return Math.abs(delta) < Math.PI / 2 ? 'tails' : 'heads';
}

/**
 * Tabletop spin: coin stands on its rim, loses angular momentum, wobbles,
 * then tips onto one face. The settled face is a physical result of lean
 * direction, not a coin-flip RNG labelled as physics.
 */
export function simulateTabletopSpin(command: SpinCommand, seed: number): SpinOutcome {
  const rng = createRng(mixSeed(seed, Math.round(command.power * 1000)));
  const power = clamp(command.power, 0.28, 1);
  const direction = command.clockwise ? 1 : -1;

  let yaw = rng() * Math.PI * 2;
  let spinRate = direction * (18 + power * 28);
  let tilt = 0.04 + rng() * 0.03;
  let lean = rng() * Math.PI * 2;
  const headsOffset = rng() * Math.PI * 2;
  let hop = 0.02;
  let x = 0;
  let z = 0;
  let vx = (rng() - 0.5) * 0.15 * power;
  let vz = (rng() - 0.5) * 0.15 * power;
  const imbalance = 0.55 + rng() * 0.7;
  const friction = 0.28 + (1 - power) * 0.12;
  const samples: CoinSample[] = [];
  let t = 0;
  let settled = false;
  let face: Face | null = null;

  const push = () => {
    samples.push({
      t,
      yaw,
      tilt,
      lean,
      hop,
      x,
      z,
      spinRate,
      settled,
    });
  };

  push();

  while (t < 8 && !settled) {
    t += FIXED_DT;
    const speed = Math.abs(spinRate);
    const decay = Math.exp(-friction * FIXED_DT * (speed < 8 ? 1.35 : 1));
    spinRate *= decay;

    const wobbleAmp = clamp((10.5 / (speed + 2.2)) * imbalance, 0.02, 0.85);
    const wobble = Math.sin(t * (speed * 0.85 + 7)) * wobbleAmp;
    lean += spinRate * 0.11 * FIXED_DT + wobble * FIXED_DT * 2.1;

    if (speed > 9) {
      tilt = 0.05 + Math.abs(wobble) * 0.22;
    } else {
      const tip = (9 - speed) * 0.55 * FIXED_DT * (1.1 + imbalance * 0.2);
      tilt = clamp(tilt + tip + Math.abs(wobble) * 0.04, 0, Math.PI / 2);
    }

    hop = Math.max(0, Math.sin(t * 22) * 0.012 * (speed / 30));
    x += vx * FIXED_DT;
    z += vz * FIXED_DT;
    vx *= 0.985;
    vz *= 0.985;
    yaw += spinRate * FIXED_DT;

    if (tilt >= SETTLE_TILT || speed < 1.15) {
      tilt = Math.PI / 2;
      hop = 0;
      spinRate = 0;
      settled = true;
      face = faceFromLean(lean, yaw + headsOffset);
    }

    push();
  }

  if (!face) {
    tilt = Math.PI / 2;
    settled = true;
    face = faceFromLean(lean, yaw + headsOffset);
    push();
  }

  return {
    face,
    duration: t,
    samples,
    seed,
    power,
  };
}

export function simulateAirToss(command: SpinCommand, seed: number): SpinOutcome {
  const rng = createRng(mixSeed(seed, 91 + Math.round(command.power * 100)));
  const power = clamp(command.power, 0.35, 1);
  const direction = command.clockwise ? 1 : -1;
  const flight = 0.85 + power * 0.45;
  let yaw = 0;
  let spinRate = direction * (22 + power * 20);
  const samples: CoinSample[] = [];
  let t = 0;
  const headsStart = rng() > 0.5;

  while (t <= flight) {
    const u = t / flight;
    const hop = 4 * u * (1 - u) * (1.6 + power * 1.1);
    samples.push({
      t,
      yaw,
      tilt: Math.PI / 2,
      lean: 0,
      hop,
      x: 0,
      z: 0,
      spinRate,
      settled: false,
    });
    yaw += spinRate * FIXED_DT;
    spinRate *= 0.997;
    t += FIXED_DT;
  }

  const spins = Math.abs(yaw) / (Math.PI * 2);
  const odd = Math.round(spins) % 2 === 1;
  const heads = headsStart !== odd;
  const face: Face = heads ? 'heads' : 'tails';
  samples.push({
    t,
    yaw,
    tilt: Math.PI / 2,
    lean: 0,
    hop: 0,
    x: 0,
    z: 0,
    spinRate: 0,
    settled: true,
  });

  return { face, duration: t, samples, seed, power };
}

export function sampleAt(outcome: SpinOutcome, time: number): CoinSample {
  const samples = outcome.samples;
  if (samples.length === 0) {
    throw new Error('Spin outcome has no samples');
  }
  if (time <= 0) return samples[0]!;
  const last = samples[samples.length - 1]!;
  if (time >= last.t) return last;

  let lo = 0;
  let hi = samples.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid]!.t <= time) lo = mid;
    else hi = mid;
  }
  const a = samples[lo]!;
  const b = samples[hi]!;
  const span = b.t - a.t || 1;
  const u = (time - a.t) / span;
  const lerp = (x: number, y: number) => x + (y - x) * u;
  return {
    t: time,
    yaw: lerp(a.yaw, b.yaw),
    tilt: lerp(a.tilt, b.tilt),
    lean: lerp(a.lean, b.lean),
    hop: lerp(a.hop, b.hop),
    x: lerp(a.x, b.x),
    z: lerp(a.z, b.z),
    spinRate: lerp(a.spinRate, b.spinRate),
    settled: b.settled && u > 0.98,
  };
}

export function winsNeeded(bestOf: 1 | 3 | 5 | 7): number {
  return Math.floor(bestOf / 2) + 1;
}
