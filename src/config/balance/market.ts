/** Parâmetros de balanceamento do mercado e da IA de contratação (configuração). */
export interface MarketConfig {
  /** Peso da aptidão atual (superlinear) no valor de mercado. */
  abilityFactor: number;
  /** Peso do potencial ainda não atingido. */
  potentialFactor: number;
  /** Multiplicador do valor por traço Estrela máximo. */
  starMultiplier: number;
  /** Queda de valor por ano após o auge de valorização. */
  ageDeclinePerYear: number;
  /** Idade a partir da qual o valor começa a cair. */
  valuePeakAge: number;
}

export const DEFAULT_MARKET: MarketConfig = {
  abilityFactor: 60,
  potentialFactor: 400,
  starMultiplier: 1.5,
  ageDeclinePerYear: 0.08,
  valuePeakAge: 27,
};

/** Pesos da avaliação de interesse da IA de clubes (visão, seção 17). */
export interface ClubAIConfig {
  needWeight: number;
  potentialWeight: number;
  qualityWeight: number;
  resaleWeight: number;
  nationalPrestigeWeight: number;
  costWeight: number;
  agePenaltyWeight: number;
  financialRiskWeight: number;
  /** Fração da reserva acima da qual a contratação é vista como arriscada. */
  riskReserveFraction: number;
  /** Limite de atletas por modalidade num clube da IA; o excedente é liberado. */
  maxAthletesPerSport: number;
  /** Probabilidade de a IA renovar o contrato de um treinador expirado (senão o libera). */
  staffRenewalChance: number;
}

export const DEFAULT_CLUB_AI: ClubAIConfig = {
  needWeight: 0.8,
  potentialWeight: 0.6,
  qualityWeight: 0.5,
  resaleWeight: 0.4,
  nationalPrestigeWeight: 0.2,
  costWeight: 0.5,
  agePenaltyWeight: 0.6,
  financialRiskWeight: 1.0,
  riskReserveFraction: 0.5,
  maxAthletesPerSport: 8,
  staffRenewalChance: 0.8,
};
