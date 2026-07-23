import type { Athlete } from '@/domain/athlete/Athlete';
import type { MarketConfig } from '@/config/balance/market';

/** Média das quatro aptidões esportivas de um atleta. */
export function averageAbility(athlete: Athlete): number {
  const { primary, secondary, tertiary, quaternary } = athlete.abilities;
  return (primary + secondary + tertiary + quaternary) / 4;
}

/**
 * Valor interno completo, usado apenas por análises de balanceamento. Pode incluir
 * características ocultas e, por isso, não deve orientar a IA ou a interface.
 */
export function marketValue(athlete: Athlete, config: MarketConfig): number {
  const ability = averageAbility(athlete);
  const base = Math.pow(ability, 1.5) * config.abilityFactor;
  const potentialHeadroom = Math.max(0, athlete.hidden.truePotential - ability);
  const potentialBonus = potentialHeadroom * config.potentialFactor;
  const starFactor = 1 + (athlete.hidden.starFactor / 100) * config.starMultiplier;

  const yearsPastPeak = Math.max(0, athlete.age - config.valuePeakAge);
  const ageFactor = Math.max(0.1, 1 - yearsPastPeak * config.ageDeclinePerYear);
  return Math.round((base + potentialBonus) * ageFactor * starFactor);
}

/**
 * Avaliação percebida por clubes e jogador, formada exclusivamente por informações
 * observáveis. Esta é a fonte canônica para propostas e anúncios.
 */
export function perceivedMarketValue(athlete: Athlete, config: MarketConfig): number {
  const ability = averageAbility(athlete);
  const base = Math.pow(ability, 1.5) * config.abilityFactor;
  const potentialHeadroom = Math.max(0, athlete.estimatedPotential - ability);
  const potentialBonus = potentialHeadroom * config.potentialFactor;
  const visibleTrackRecord =
    ((athlete.attributes.experience + athlete.attributes.consistency) / 2) *
    config.visibleTrackRecordFactor;

  const yearsPastPeak = Math.max(0, athlete.age - config.valuePeakAge);
  const ageFactor = Math.max(0.1, 1 - yearsPastPeak * config.ageDeclinePerYear);
  return Math.round((base + potentialBonus) * ageFactor * (1 + visibleTrackRecord / 100));
}
