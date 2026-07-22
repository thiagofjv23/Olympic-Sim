import type { Athlete } from '@/domain/athlete/Athlete';
import { averageAbility } from '@/domain/market/MarketValue';
import type { ClubAIConfig } from '@/config/balance/market';

/** Contexto de uma avaliação de contratação pela IA. */
export interface HiringContext {
  /** Necessidade do clube no esporte do atleta (0–100). */
  needInSport: number;
  /** Custo total estimado (taxa + primeiro salário). */
  cost: number;
  /** Reserva financeira do clube avaliador. */
  clubReserve: number;
  /** Prestígio esportivo do país do atleta (0–100). */
  nationalPrestige: number;
}

/**
 * Interesse da IA de um clube por um atleta (ver visão, seção 17).
 *
 *   interesse = necessidade + potencial + qualidade + revenda + prestígio
 *             − custo − idade − risco financeiro
 *
 * Valores maiores indicam mais interesse; pode ser negativo.
 */
export function evaluateInterest(
  athlete: Athlete,
  ctx: HiringContext,
  config: ClubAIConfig,
): number {
  const ability = averageAbility(athlete);
  const potentialHeadroom = Math.max(0, athlete.hidden.truePotential - ability);
  const resaleScore = Math.min(100, ability + potentialHeadroom);

  const costRatio = ctx.clubReserve > 0 ? ctx.cost / ctx.clubReserve : 1;
  const costScore = Math.min(100, costRatio * 100);
  const financialRisk = Math.max(0, costRatio - config.riskReserveFraction) * 100;
  const agePenalty = Math.max(0, athlete.age - 27) * 5;

  return (
    ctx.needInSport * config.needWeight +
    athlete.estimatedPotential * config.potentialWeight +
    ability * config.qualityWeight +
    resaleScore * config.resaleWeight +
    ctx.nationalPrestige * config.nationalPrestigeWeight -
    costScore * config.costWeight -
    agePenalty * config.agePenaltyWeight -
    financialRisk * config.financialRiskWeight
  );
}
