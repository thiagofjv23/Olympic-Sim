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
  /** Peso da experiência e constância visíveis na avaliação pública. */
  visibleTrackRecordFactor: number;
  /** Multiplicador mínimo para aceitar atleta já anunciado. */
  listedAcceptanceFactor: number;
  /** Multiplicador mínimo para atleta que o clube não pretende vender. */
  unlistedAcceptanceFactor: number;
  /** Parcela do limiar abaixo da qual o vendedor recusa sem contraproposta. */
  counterOfferFloorFactor: number;
  /** Prêmio máximo por importância e escassez no elenco. */
  squadImportancePremium: number;
  scarcityPremium: number;
  /** Influência de cada temporada restante do contrato na taxa. */
  contractSeasonPremium: number;
  maxContractPremiumSeasons: number;
  /** Quantidade máxima de rodadas por negociação. */
  maxNegotiationRounds: number;
  /** Quantidade máxima de propostas de IA recebidas por janela. */
  maxIncomingOffersPerWindow: number;
}

export const DEFAULT_MARKET: MarketConfig = {
  abilityFactor: 60,
  potentialFactor: 400,
  starMultiplier: 1.5,
  ageDeclinePerYear: 0.08,
  valuePeakAge: 27,
  visibleTrackRecordFactor: 0.12,
  listedAcceptanceFactor: 0.9,
  unlistedAcceptanceFactor: 1.12,
  counterOfferFloorFactor: 0.82,
  squadImportancePremium: 0.3,
  scarcityPremium: 0.2,
  contractSeasonPremium: 0.07,
  maxContractPremiumSeasons: 5,
  maxNegotiationRounds: 3,
  maxIncomingOffersPerWindow: 4,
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
