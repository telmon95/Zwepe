import { mixSeed } from '../core/rng';
import type {
  Face,
  LockedOutcome,
  MatchConfig,
  Phase,
  RoundRecord,
  SpinCommand,
} from '../core/types';
import { simulateAirToss, simulateTabletopSpin, winsNeeded, type SpinOutcome } from '../physics/coinPhysics';

export interface EngineSnapshot {
  phase: Phase;
  config: MatchConfig;
  scores: [number, number];
  round: number;
  spinnerId: 0 | 1;
  guesserId: 0 | 1;
  locked: LockedOutcome | null;
  prediction: Face | null;
  history: RoundRecord[];
  lastFoul: string | null;
  matchWinnerId: 0 | 1 | null;
}

const MIN_SLAM_POWER = 0.72;

export class GameEngine {
  private config: MatchConfig;
  private phase: Phase = 'ready';
  private scores: [number, number] = [0, 0];
  private round = 1;
  private spinnerId: 0 | 1 = 0;
  private locked: LockedOutcome | null = null;
  private prediction: Face | null = null;
  private history: RoundRecord[] = [];
  private lastFoul: string | null = null;
  private matchWinnerId: 0 | 1 | null = null;
  private outcome: SpinOutcome | null = null;

  constructor(config: MatchConfig) {
    this.config = config;
  }

  snapshot(): EngineSnapshot {
    return {
      phase: this.phase,
      config: this.config,
      scores: [...this.scores] as [number, number],
      round: this.round,
      spinnerId: this.spinnerId,
      guesserId: this.guesserId(),
      locked: this.locked ? { ...this.locked } : null,
      prediction: this.prediction,
      history: this.history.map((row) => ({ ...row })),
      lastFoul: this.lastFoul,
      matchWinnerId: this.matchWinnerId,
    };
  }

  getOutcome(): SpinOutcome | null {
    return this.outcome;
  }

  visibleFace(): Face | null {
    if (this.phase === 'revealing' || this.phase === 'roundOver' || this.phase === 'matchOver') {
      return this.locked?.face ?? null;
    }
    return null;
  }

  startSpin(command: SpinCommand): { ok: true } | { ok: false; reason: string } {
    const canSpinFromReady = this.phase === 'ready' && this.config.mode === 'tabletop';
    const canSpinAfterCall =
      this.phase === 'ready' && this.config.mode !== 'tabletop' && this.prediction !== null;
    if (!canSpinFromReady && !canSpinAfterCall) {
      if (this.config.mode !== 'tabletop' && this.prediction === null) {
        return { ok: false, reason: 'Call heads or tails before the spin.' };
      }
      return { ok: false, reason: 'The coin is not ready to spin.' };
    }
    if (this.config.slamOnly && command.power < MIN_SLAM_POWER) {
      this.lastFoul = 'Slam-only rule: the flick was too soft. Spin again.';
      return { ok: false, reason: this.lastFoul };
    }

    this.lastFoul = null;
    const roundSeed = mixSeed(this.config.seed, this.round * 17 + this.spinnerId + 3);
    this.outcome =
      this.config.mode === 'air'
        ? simulateAirToss(command, roundSeed)
        : simulateTabletopSpin(command, roundSeed);

    this.locked = {
      face: this.outcome.face,
      lockedAtPhase: 'spinning',
      seed: roundSeed,
    };
    this.phase = 'spinning';
    return { ok: true };
  }

  /** Called when the spin animation finishes. */
  onSpinAnimationComplete(): void {
    if (this.phase !== 'spinning') return;
    if (this.config.mode === 'tabletop') {
      this.lastFoul = 'The coin settled before it was covered. Round reset.';
      this.clearRoundKeepScore();
      return;
    }
    this.phase = 'revealing';
  }

  cover(): { ok: true } | { ok: false; reason: string } {
    if (this.config.mode !== 'tabletop') {
      return { ok: false, reason: 'This mode does not use a palm cover.' };
    }
    if (this.phase !== 'spinning') {
      return { ok: false, reason: 'Cover the coin while it is still spinning.' };
    }
    if (!this.locked) {
      return { ok: false, reason: 'The outcome is not locked yet.' };
    }
    this.phase = 'covering';
    return { ok: true };
  }

  finishCover(): void {
    if (this.phase !== 'covering') return;
    this.phase = 'predicting';
  }

  predict(face: Face): { ok: true } | { ok: false; reason: string } {
    if (this.config.mode === 'tabletop') {
      if (this.phase !== 'predicting') {
        return { ok: false, reason: 'A prediction is only allowed while the coin is concealed.' };
      }
    } else if (this.phase !== 'ready' || this.prediction !== null) {
      return { ok: false, reason: 'Call heads or tails before the coin is spun.' };
    }
    if (this.config.mode === 'tabletop' && !this.locked) {
      return { ok: false, reason: 'Cannot predict before the outcome is locked.' };
    }
    this.prediction = face;
    if (this.config.mode === 'tabletop') {
      this.phase = 'revealing';
    }
    return { ok: true };
  }

  finishReveal(): void {
    if (this.phase !== 'revealing') return;
    if (!this.locked || !this.prediction) return;

    const guesserWon = this.prediction === this.locked.face;
    const winnerId = guesserWon ? this.guesserId() : this.spinnerId;
    this.scores[winnerId] += 1;
    this.history.push({
      round: this.round,
      spinnerId: this.spinnerId,
      guesserId: this.guesserId(),
      outcome: this.locked.face,
      prediction: this.prediction,
      winnerId,
    });

    const needed = winsNeeded(this.config.bestOf);
    if (this.scores[0] >= needed || this.scores[1] >= needed) {
      this.matchWinnerId = this.scores[0] >= this.scores[1] ? 0 : 1;
      this.phase = 'matchOver';
      return;
    }
    this.phase = 'roundOver';
  }

  nextRound(): void {
    if (this.phase !== 'roundOver') return;
    this.round += 1;
    this.spinnerId = this.spinnerId === 0 ? 1 : 0;
    this.clearRoundKeepScore();
  }

  tryRewriteOutcome(_face: Face): false {
    return false;
  }

  private clearRoundKeepScore(): void {
    this.locked = null;
    this.prediction = null;
    this.outcome = null;
    this.phase = 'ready';
  }

  private guesserId(): 0 | 1 {
    return this.spinnerId === 0 ? 1 : 0;
  }
}

export function defaultMatchConfig(partial?: Partial<MatchConfig>): MatchConfig {
  return {
    mode: 'tabletop',
    bestOf: 3,
    players: [
      { id: 0, name: 'Player A', kind: 'human' },
      { id: 1, name: 'Player B', kind: 'human' },
    ],
    coin: 'R2',
    series: 'classic',
    surface: 'concrete',
    slamOnly: false,
    seed: 20261229,
    ...partial,
  };
}
