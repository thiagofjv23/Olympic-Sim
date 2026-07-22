/**
 * País e seu perfil esportivo (ver glossário: País → Country).
 */

/** Perfil de um País para um Esporte específico. */
export interface CountrySportProfile {
  sportId: string;
  /** Interesse e participação no esporte (0–100). */
  sportPopularity: number;
  /** Força histórica do país no esporte (0–100). */
  sportTradition: number;
  /** Qualidade dos recursos disponíveis para o esporte (0–100). */
  nationalSportInfrastructure: number;
  /** Nível competitivo geral no esporte (0–100). */
  competitiveness: number;
}

export interface Country {
  id: string;
  name: string;
  continentId: string;
  /** População absoluta (usada de forma logarítmica na geração de atletas). */
  population: number;
  /** Riqueza relativa (0–100). */
  wealth: number;
  /** Investimento esportivo geral (0–100). */
  sportsInvestment: number;
  /** Prestígio esportivo do país (0–100). */
  prestige: number;
  sportProfiles: CountrySportProfile[];
}

/** Continente: agrupamento de Países para competições e rankings continentais. */
export interface Continent {
  id: string;
  name: string;
}

/** Perfil esportivo do país para um esporte, ou `undefined` se não disputado. */
export function sportProfileOf(
  country: Country,
  sportId: string,
): CountrySportProfile | undefined {
  return country.sportProfiles.find((profile) => profile.sportId === sportId);
}
