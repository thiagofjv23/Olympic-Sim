/** Parâmetros econômicos do clube (configuração). */
export interface EconomyConfig {
  /** Patrocínio-base por temporada, antes do ajuste por prestígio. */
  baseClubSponsor: number;
  /** Patrocínio adicional por ponto de prestígio do clube. */
  sponsorPerPrestige: number;
  /** Custo de manutenção por ponto de nível de instalação, por temporada. */
  maintenancePerFacilityLevel: number;
  /** Salário-base de um atleta por ponto de aptidão média, por temporada. */
  athleteSalaryPerAbility: number;
  /** Salário-base de um treinador por ponto de qualidade, por temporada. */
  coachSalaryPerQuality: number;
  /** Custo de viagem por inscrição de atleta em uma competição. */
  travelCostPerEntry: number;
  /** Premiação-base por pódio (posição 1..3), escalada pelo prestígio da competição. */
  prizeBaseByPosition: Record<number, number>;
  /** Bônus de assinatura de um treinador: múltiplo do salário anual (contratação/renovação). */
  coachHiringSalaryMultiple: number;
  /** Bônus de assinatura de um atleta contratado do mercado: múltiplo do salário anual. */
  athleteSigningBonusMultiple: number;
  /** Percentual de rescisão: multa = salário × temporadas restantes × este percentual. */
  firingRescissionPct: number;
  /** Taxa de transferência sugerida como fração do valor de mercado do atleta. */
  transferFeeMarketFraction: number;
}

export const DEFAULT_ECONOMY: EconomyConfig = {
  baseClubSponsor: 120_000,
  sponsorPerPrestige: 4_000,
  maintenancePerFacilityLevel: 400,
  athleteSalaryPerAbility: 300,
  coachSalaryPerQuality: 900,
  travelCostPerEntry: 800,
  prizeBaseByPosition: { 1: 20_000, 2: 12_000, 3: 8_000 },
  coachHiringSalaryMultiple: 0.5,
  athleteSigningBonusMultiple: 0.25,
  firingRescissionPct: 0.5,
  transferFeeMarketFraction: 1.0,
};
