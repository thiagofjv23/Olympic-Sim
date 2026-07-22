/** Parâmetros de balanceamento dos sistemas de história (configuração). */

/** Pontos de rivalidade por tipo de encontro (ver visão, seção 14). */
export interface RivalryConfig {
  pointsCommon: number;
  pointsSemifinal: number;
  pointsFinal: number;
  pointsMajorFinal: number;
  pointsMinimalDifference: number;
  pointsAlternatingWinner: number;
  /** Pontuação necessária para que a rivalidade se torne ativa. */
  activationThreshold: number;
}

export const DEFAULT_RIVALRY: RivalryConfig = {
  pointsCommon: 1,
  pointsSemifinal: 3,
  pointsFinal: 5,
  pointsMajorFinal: 8,
  pointsMinimalDifference: 4,
  pointsAlternatingWinner: 5,
  activationThreshold: 15,
};

/** Pesos do cálculo de legado e limiar do Hall da Fama. */
export interface LegacyConfig {
  olympicMedalWeight: number;
  worldTitleWeight: number;
  worldRecordWeight: number;
  nationalTitleWeight: number;
  nationalRecordWeight: number;
  seasonWeight: number;
  rivalryWeight: number;
  hallOfFameThreshold: number;
}

export const DEFAULT_LEGACY: LegacyConfig = {
  olympicMedalWeight: 40,
  worldTitleWeight: 25,
  worldRecordWeight: 20,
  nationalTitleWeight: 6,
  nationalRecordWeight: 8,
  seasonWeight: 2,
  rivalryWeight: 3,
  hallOfFameThreshold: 100,
};
