export type Face = 'heads' | 'tails';

export type GameMode = 'tabletop' | 'natural' | 'air';

export type CoinDenomination = 'R1' | 'R2' | 'R5';

export type CoinSeries = 'classic' | 'fourth';

export type SurfaceKind = 'concrete' | 'desk' | 'counter' | 'table';

export type PlayerKind = 'human' | 'cpu';

export type BestOf = 1 | 3 | 5 | 7;

export type Phase =
  | 'menu'
  | 'ready'
  | 'spinning'
  | 'awaitingCover'
  | 'covering'
  | 'concealed'
  | 'predicting'
  | 'revealing'
  | 'roundOver'
  | 'matchOver';

export interface PlayerConfig {
  id: 0 | 1;
  name: string;
  kind: PlayerKind;
}

export interface MatchConfig {
  mode: GameMode;
  bestOf: BestOf;
  players: [PlayerConfig, PlayerConfig];
  coin: CoinDenomination;
  series: CoinSeries;
  surface: SurfaceKind;
  slamOnly: boolean;
  seed: number;
}

export interface SpinCommand {
  power: number;
  clockwise: boolean;
}

export interface RoundRecord {
  round: number;
  spinnerId: 0 | 1;
  guesserId: 0 | 1;
  outcome: Face;
  prediction: Face;
  winnerId: 0 | 1;
}

export interface LockedOutcome {
  face: Face;
  lockedAtPhase: Phase;
  seed: number;
}
