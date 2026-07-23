import { DEFAULT_ATHLETE_GENERATION, type AthleteGenerationConfig } from '@/config/balance/athleteGeneration';

/**
 * Geração da classe anual de jovens. Volume bem menor que a geração inicial do
 * Mundo — é uma reposição modesta, distribuída aos clubes pela infraestrutura de
 * recrutamento.
 */
export const YOUTH_GENERATION: AthleteGenerationConfig = {
  ...DEFAULT_ATHLETE_GENERATION,
  globalVolumeFactor: 0.2,
  minVolumePerCohort: 1,
};

/** Faixa etária dos jovens gerados a cada temporada. */
export const YOUTH_AGE_RANGE = { min: 16, max: 17 } as const;

/** Parâmetros de contrato (renovação e duração). */
export interface ContractConfig {
  /** Probabilidade de o clube renovar um contrato de atleta expirado. */
  renewalChance: number;
  /** Duração (temporadas) de uma renovação ou de um novo contrato de jovem. */
  duration: { min: number; max: number };
}

export const DEFAULT_CONTRACT: ContractConfig = {
  renewalChance: 0.6,
  duration: { min: 2, max: 4 },
};

/** Vínculos do clube escolhido começam cobrindo o primeiro ciclo olímpico. */
export const INITIAL_PLAYER_CONTRACT_SEASONS = 4;

/**
 * Anos do ciclo olímpico em que a classificação olímpica é atualizada (a pontuação
 * olímpica começa no ano 2 — ver visão, seção 3).
 */
export const OLYMPIC_QUALIFICATION_WINDOW: readonly number[] = [2, 3, 4];

/** Treinadores agentes livres disponíveis no mercado no início da campanha. */
export const FREE_AGENT_COACH_POOL = 6;
