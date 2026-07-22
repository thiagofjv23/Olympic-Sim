import type { AgeCurve } from '@/domain/progression/AgeCurve';

/** Parâmetros de balanceamento da progressão de atletas (configuração). */
export interface ProgressionConfig {
  /** Taxa-base de desenvolvimento por temporada (fração da distância ao potencial). */
  developmentRate: number;
  /** Ganho de experiência por temporada disputada. */
  experiencePerSeason: number;
  /** Multiplicador de ganho por curva de maturação. */
  maturationMultiplier: Record<'EARLY' | 'NORMAL' | 'LATE', number>;
}

export const DEFAULT_PROGRESSION: ProgressionConfig = {
  developmentRate: 0.35,
  experiencePerSeason: 8,
  maturationMultiplier: { EARLY: 1.15, NORMAL: 1.0, LATE: 0.88 },
};

/** Curva de idade genérica do MVP (inspirada na visão, seção 12). */
export const DEFAULT_AGE_CURVE: AgeCurve = {
  developmentStart: 15,
  rapidGrowthStart: 18,
  peakStart: 23,
  peakEnd: 30,
  declineStart: 31,
  declineRate: 0.035,
};
