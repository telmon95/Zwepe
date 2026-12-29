import type { CoinDenomination, CoinSeries } from '../core/types';

export interface CoinSpec {
  denomination: CoinDenomination;
  series: CoinSeries;
  diameterMm: number;
  thicknessMm: number;
  massG: number;
  metal: 'nickel' | 'bimetal';
  reverseMotif: string;
  eraLabel: string;
}

const CLASSIC: Record<CoinDenomination, CoinSpec> = {
  R1: {
    denomination: 'R1',
    series: 'classic',
    diameterMm: 20,
    thicknessMm: 1.9,
    massG: 4.0,
    metal: 'nickel',
    reverseMotif: 'springbok',
    eraLabel: '1989–2022 circulation',
  },
  R2: {
    denomination: 'R2',
    series: 'classic',
    diameterMm: 23,
    thicknessMm: 2.1,
    massG: 5.5,
    metal: 'nickel',
    reverseMotif: 'kudu',
    eraLabel: '1989–2022 circulation',
  },
  R5: {
    denomination: 'R5',
    series: 'classic',
    diameterMm: 26,
    thicknessMm: 2.4,
    massG: 9.5,
    metal: 'bimetal',
    reverseMotif: 'wildebeest',
    eraLabel: '2004–2022 circulation',
  },
};

const FOURTH: Record<CoinDenomination, CoinSpec> = {
  R1: {
    denomination: 'R1',
    series: 'fourth',
    diameterMm: 20,
    thicknessMm: 2.0,
    massG: 5.0,
    metal: 'nickel',
    reverseMotif: 'protea',
    eraLabel: '2023 fourth decimal series',
  },
  R2: {
    denomination: 'R2',
    series: 'fourth',
    diameterMm: 23,
    thicknessMm: 2.2,
    massG: 6.5,
    metal: 'nickel',
    reverseMotif: 'springbok',
    eraLabel: '2023 fourth decimal series',
  },
  R5: {
    denomination: 'R5',
    series: 'fourth',
    diameterMm: 26,
    thicknessMm: 2.5,
    massG: 9.5,
    metal: 'bimetal',
    reverseMotif: 'whale',
    eraLabel: '2023 fourth decimal series',
  },
};

export function getCoinSpec(denomination: CoinDenomination, series: CoinSeries): CoinSpec {
  return series === 'classic' ? CLASSIC[denomination] : FOURTH[denomination];
}

/** World units: 1 unit ≈ 10 mm, so an R2 is about 2.3 units across. */
export function coinRadiusUnits(spec: CoinSpec): number {
  return spec.diameterMm / 20;
}

export function coinThicknessUnits(spec: CoinSpec): number {
  return spec.thicknessMm / 10;
}
