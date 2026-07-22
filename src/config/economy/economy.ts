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
}

export const DEFAULT_ECONOMY: EconomyConfig = {
  baseClubSponsor: 120_000,
  sponsorPerPrestige: 4_000,
  maintenancePerFacilityLevel: 400,
  athleteSalaryPerAbility: 300,
  coachSalaryPerQuality: 900,
};
