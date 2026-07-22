import type { Athlete } from '@/domain/athlete/Athlete';
import type { MarketConfig } from '@/config/balance/market';

/** Média das quatro aptidões esportivas de um atleta. */
export function averageAbility(athlete: Athlete): number {
  const { primary, secondary, tertiary, quaternary } = athlete.abilities;
  return (primary + secondary + tertiary + quaternary) / 4;
}

/**
 * Valor de mercado de um atleta (ver glossário: Valor de mercado → marketValue).
 *
 * Combina a aptidão atual (superlinear, para valorizar a elite), o potencial ainda
 * não atingido e o traço Estrela, com queda pela idade após o auge de valorização.
 */
export function marketValue(athlete: Athlete, config: MarketConfig): number {
  const ability = averageAbility(athlete);
  const base = Math.pow(ability, 1.5) * config.abilityFactor;
  const potentialHeadroom = Math.max(0, athlete.hidden.truePotential - ability);
  const potentialBonus = potentialHeadroom * config.potentialFactor;

  const yearsPastPeak = Math.max(0, athlete.age - config.valuePeakAge);
  const ageFactor = Math.max(0.1, 1 - yearsPastPeak * config.ageDeclinePerYear);
  const starFactor = 1 + (athlete.hidden.starFactor / 100) * config.starMultiplier;

  return Math.round((base + potentialBonus) * ageFactor * starFactor);
}
