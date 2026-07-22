import type { Athlete, SportAbilities } from '@/domain/athlete/Athlete';
import type { AttributeWeights } from '@/domain/competition/SportEvent';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import { clamp } from '@/shared/math/clamp';

/**
 * Parâmetros de balanceamento da fórmula de desempenho.
 *
 * Ficam centralizados aqui (e não espalhados como números mágicos) para poderem
 * migrar para configuração externa sem alterar o motor.
 */
export const PERFORMANCE_TUNING = {
  /** Amplitude-base do Fator de sorte antes do amortecimento pela Constância. */
  luckAmplitudeBase: 0.08,
  /** Divisor que amortece a amplitude conforme a Constância cresce. */
  consistencyDamping: 125,
  /** Peso da Constância na Resistência à pressão. */
  pressureConsistencyWeight: 0.65,
  /** Peso da Experiência na Resistência à pressão. */
  pressureExperienceWeight: 0.35,
  /** Penalidade máxima de pressão (fração) para resistência mínima e importância máxima. */
  maxPressurePenalty: 0.05,
  /** Fração do azar (sorte negativa) neutralizada por Estrela máxima. */
  starLuckProtection: 0.5,
  /** Contribuição da Estrela para a Resistência à pressão (pontos por Estrela máxima). */
  starPressureResistance: 20,
  /** Bônus aditivo máximo da Estrela em uma final de importância máxima. */
  starBonusMax: 2,
} as const;

/** Contexto de uma disputa que influencia o desempenho. */
export interface SimulationContext {
  /** Importância da competição (0–1); amplia pressão, moral e legado. */
  competitionImportance: number;
}

/**
 * Força técnica: combinação ponderada das aptidões esportivas.
 *
 * Com pesos somando 1, o resultado permanece na escala 0–100 das aptidões.
 */
export function technicalStrength(
  abilities: SportAbilities,
  weights: AttributeWeights,
): number {
  return (
    abilities.primary * weights.primary +
    abilities.secondary * weights.secondary +
    abilities.tertiary * weights.tertiary +
    abilities.quaternary * weights.quaternary
  );
}

/** Modificador de moral: 0,97 (moral 0) → 1,00 (moral 50) → 1,03 (moral 100). */
export function moraleModifier(morale: number): number {
  return 0.97 + morale / 1666;
}

/** Modificador de condição: 0,90 (condição 0) → 1,00 (condição 100). */
export function conditionModifier(condition: number): number {
  return 0.9 + condition / 1000;
}

/**
 * Resistência à pressão (0–100+), derivada de Constância, Experiência e Estrela.
 */
export function pressureResistance(athlete: Athlete): number {
  const { consistency, experience } = athlete.attributes;
  const base =
    consistency * PERFORMANCE_TUNING.pressureConsistencyWeight +
    experience * PERFORMANCE_TUNING.pressureExperienceWeight;
  const starContribution =
    (athlete.hidden.starFactor / 100) * PERFORMANCE_TUNING.starPressureResistance;
  return base + starContribution;
}

/**
 * Modificador de pressão competitiva (≤ 1). A pressão só prejudica: atletas com
 * alta Resistência à pressão quase não são afetados; a penalidade cresce com a
 * importância da competição.
 */
export function pressureModifier(importance: number, resistance: number): number {
  const normalizedImportance = clamp(importance, 0, 1);
  const vulnerability = clamp(1 - resistance / 100, 0, 1);
  return 1 - normalizedImportance * vulnerability * PERFORMANCE_TUNING.maxPressurePenalty;
}

/** Amplitude real do Fator de sorte, amortecida pela Constância. */
export function luckAmplitude(consistency: number): number {
  const damped = 1 - consistency / PERFORMANCE_TUNING.consistencyDamping;
  return PERFORMANCE_TUNING.luckAmplitudeBase * Math.max(damped, 0);
}

/**
 * Fator de sorte: variação aproximadamente normal em torno de zero. A Estrela
 * amortece parte da sorte negativa (protege contra resultados muito ruins).
 */
export function luckFactor(athlete: Athlete, rng: RandomGenerator): number {
  const amplitude = luckAmplitude(athlete.attributes.consistency);
  const raw = rng.normal(0, amplitude);
  if (raw < 0) {
    const protection =
      (athlete.hidden.starFactor / 100) * PERFORMANCE_TUNING.starLuckProtection;
    return raw * (1 - protection);
  }
  return raw;
}

/**
 * Bônus da Estrela: pequeno acréscimo aditivo que cresce com a importância da
 * competição, representando a rara capacidade de produzir momentos históricos.
 */
export function starBonus(athlete: Athlete, importance: number): number {
  const normalizedImportance = clamp(importance, 0, 1);
  return (
    (athlete.hidden.starFactor / 100) *
    normalizedImportance *
    PERFORMANCE_TUNING.starBonusMax
  );
}

/**
 * Desempenho final de um atleta em uma disputa. Valor abstrato que os motores
 * convertem em tempo, marca ou pontuação.
 *
 *   finalPerformance =
 *     forçaTécnica × modMoral × modCondição × modPressão × (1 + sorte) + bônusEstrela
 */
export function computeFinalPerformance(
  athlete: Athlete,
  weights: AttributeWeights,
  context: SimulationContext,
  rng: RandomGenerator,
): number {
  const strength = technicalStrength(athlete.abilities, weights);
  const mMod = moraleModifier(athlete.attributes.morale);
  const cMod = conditionModifier(athlete.attributes.condition);
  const pMod = pressureModifier(context.competitionImportance, pressureResistance(athlete));
  const luck = luckFactor(athlete, rng);
  const bonus = starBonus(athlete, context.competitionImportance);

  return strength * mMod * cMod * pMod * (1 + luck) + bonus;
}
