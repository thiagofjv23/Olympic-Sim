import type { Athlete } from '@/domain/athlete/Athlete';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { AgeCurve } from '@/domain/progression/AgeCurve';
import { clamp } from '@/shared/math/clamp';

/** Parâmetros de balanceamento da aposentadoria. */
export interface RetirementConfig {
  /** Chance-base adicionada por ano além do início do declínio. */
  chancePerDeclineYear: number;
  /** Idade a partir da qual a aposentadoria é praticamente certa. */
  forcedRetirementAge: number;
}

export const DEFAULT_RETIREMENT: RetirementConfig = {
  chancePerDeclineYear: 0.08,
  forcedRetirementAge: 40,
};

/**
 * Chance de aposentadoria (0–1) ao fim de uma temporada.
 *
 * Cresce com os anos de declínio; a alta longevidade adia e a baixa moral antecipa.
 * A aposentadoria não é automática numa idade fixa (salvo a idade forçada).
 */
export function retirementChance(
  athlete: Athlete,
  curve: AgeCurve,
  config: RetirementConfig,
): number {
  if (athlete.age >= config.forcedRetirementAge) return 1;
  if (athlete.age < curve.declineStart) return 0;

  const yearsIntoDecline = athlete.age - curve.declineStart + 1;
  const longevityFactor = 1 - (athlete.hidden.longevity / 100) * 0.5; // 0,5–1,0
  const moraleFactor = 1 + (50 - athlete.attributes.morale) / 100; // baixa moral aumenta

  const chance = config.chancePerDeclineYear * yearsIntoDecline * longevityFactor * moraleFactor;
  return clamp(chance, 0, 1);
}

/** Decide, com o gerador com seed, se o atleta se aposenta nesta temporada. */
export function decidesToRetire(
  athlete: Athlete,
  curve: AgeCurve,
  config: RetirementConfig,
  rng: RandomGenerator,
): boolean {
  return rng.next() < retirementChance(athlete, curve, config);
}
