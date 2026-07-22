/**
 * Parâmetros de balanceamento da geração de atletas.
 *
 * Configuração (dados), separada do motor de geração. Ajustar estes valores muda o
 * jogo sem alterar o código do gerador.
 */
export interface AthleteGenerationConfig {
  /** Multiplicador global aplicado ao volume de atletas gerados. */
  globalVolumeFactor: number;
  /** Divisor do log10(população) que normaliza a significância populacional. */
  populationLogDivisor: number;
  /** Volume mínimo garantido por coorte quando o esporte é disputado no país. */
  minVolumePerCohort: number;
  /** Qualidade média mundial de base (0–100), antes dos ajustes do país. */
  worldBaseQuality: number;
  /** Desvio-padrão da distribuição normal de qualidade. */
  qualitySpread: number;
  /** Probabilidade de um talento ser de elite (cauda superior). */
  eliteChance: number;
  /** Probabilidade de um talento ser geracional (cauda extrema). */
  generationalChance: number;
  /** Bônus de potencial dos talentos de elite. */
  eliteBonus: number;
  /** Bônus de potencial dos talentos geracionais. */
  generationalBonus: number;
}

export const DEFAULT_ATHLETE_GENERATION: AthleteGenerationConfig = {
  globalVolumeFactor: 4,
  populationLogDivisor: 1.2,
  minVolumePerCohort: 3,
  worldBaseQuality: 50,
  qualitySpread: 12,
  eliteChance: 0.045,
  generationalChance: 0.005,
  eliteBonus: 18,
  generationalBonus: 30,
};
