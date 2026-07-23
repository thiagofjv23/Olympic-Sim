import type { Athlete } from '@/domain/athlete/Athlete';
import type { Coach } from '@/domain/coach/Coach';
import { averageAbility } from '@/domain/market/MarketValue';
import type { EconomyConfig } from '@/config/economy/economy';
import type { NegotiationConfig } from '@/config/balance/negotiation';
import { clamp } from '@/shared/math/clamp';

/**
 * Avaliação de propostas de contrato por atletas e treinadores (ver visão, seção 17).
 *
 * A decisão pondera ambição/reputação, salário, prestígio do clube, oportunidade
 * esportiva, duração e clube atual. **A fórmula completa e os atributos ocultos nunca
 * são revelados ao jogador**: a interface só recebe o `expectedSalary` — o salário que
 * seria aceito — como número, para orientar uma proposta.
 */

export interface Offer {
  salary: number;
  seasons: number;
}

export type OfferOutcome = 'ACCEPT' | 'COUNTER' | 'REJECT';

export interface OfferResponse {
  outcome: OfferOutcome;
  /** Salário que seria aceito (presente em ACCEPT como referência e em COUNTER). */
  expectedSalary: number;
  /** Contraproposta de salário (quando `outcome === 'COUNTER'`). */
  counterSalary?: number;
  /** Contraproposta de duração (quando a duração ofertada é inaceitável). */
  counterSeasons?: number;
}

export interface AthleteOfferContext {
  /** Prestígio do clube que faz a proposta (0–100). */
  hiringClubPrestige: number;
  /** Prestígio do clube atual do atleta (ausente = agente livre). */
  currentClubPrestige?: number;
  /** Oportunidade esportiva no clube contratante: necessidade no esporte (0–100). */
  needInSport: number;
}

export interface CoachOfferContext {
  hiringClubPrestige: number;
  currentClubPrestige?: number;
}

/** Salário-base de um atleta pela aptidão (mesma regra da simulação). */
function athleteBaseSalary(athlete: Athlete, economy: EconomyConfig): number {
  return averageAbility(athlete) * economy.athleteSalaryPerAbility;
}

/** Salário-base de um treinador pela qualidade (mesma regra da simulação). */
function coachBaseSalary(coach: Coach, economy: EconomyConfig): number {
  return coach.coachingQuality * economy.coachSalaryPerQuality;
}

/**
 * Fator de ajuste ao prestígio relativo: entrar num clube menos prestigiado que o
 * atual custa mais; num mais prestigiado, um pouco menos. Agente livre é neutro.
 */
function prestigeAdjust(
  hiring: number,
  current: number | undefined,
  negotiation: NegotiationConfig,
): number {
  if (current === undefined) return 1;
  return clamp(1 + ((current - hiring) / 100) * negotiation.prestigeSalaryWeight, 0.7, 1.5);
}

/** Salário esperado por um atleta (o valor que seria aceito). */
export function athleteExpectedSalary(
  athlete: Athlete,
  ctx: AthleteOfferContext,
  economy: EconomyConfig,
  negotiation: NegotiationConfig,
): number {
  const ambition = 1 + (athlete.hidden.ambition / 100) * negotiation.ambitionSalaryPremium;
  const prestige = prestigeAdjust(ctx.hiringClubPrestige, ctx.currentClubPrestige, negotiation);
  const opportunity = 1 - (clamp(ctx.needInSport, 0, 100) / 100) * negotiation.opportunityDiscount;
  return Math.round(athleteBaseSalary(athlete, economy) * ambition * prestige * opportunity);
}

/** Salário esperado por um treinador (o valor que seria aceito). */
export function coachExpectedSalary(
  coach: Coach,
  ctx: CoachOfferContext,
  economy: EconomyConfig,
  negotiation: NegotiationConfig,
): number {
  const ambition = 1 + (coach.reputation / 100) * negotiation.ambitionSalaryPremium;
  const prestige = prestigeAdjust(ctx.hiringClubPrestige, ctx.currentClubPrestige, negotiation);
  return Math.round(coachBaseSalary(coach, economy) * ambition * prestige);
}

/**
 * Decide sobre uma proposta dado o salário esperado. Duração fora dos limites vira
 * contraproposta de duração; salário abaixo do esperado, mas dentro da margem, vira
 * contraproposta de salário; muito abaixo, recusa.
 */
function respondToOffer(
  expectedSalary: number,
  offer: Offer,
  negotiation: NegotiationConfig,
): OfferResponse {
  const boundedSeasons = clamp(offer.seasons, negotiation.minSeasons, negotiation.maxSeasons);
  // Contrato muito curto exige prêmio salarial.
  const required =
    boundedSeasons <= negotiation.minSeasons
      ? Math.round(expectedSalary * (1 + negotiation.shortContractPremium))
      : expectedSalary;

  if (offer.seasons !== boundedSeasons) {
    return {
      outcome: 'COUNTER',
      expectedSalary: required,
      counterSalary: required,
      counterSeasons: boundedSeasons,
    };
  }
  if (offer.salary >= required) {
    return { outcome: 'ACCEPT', expectedSalary: required };
  }
  if (offer.salary >= required * (1 - negotiation.counterMarginPct)) {
    return { outcome: 'COUNTER', expectedSalary: required, counterSalary: required, counterSeasons: offer.seasons };
  }
  return { outcome: 'REJECT', expectedSalary: required };
}

export function evaluateAthleteOffer(
  athlete: Athlete,
  offer: Offer,
  ctx: AthleteOfferContext,
  economy: EconomyConfig,
  negotiation: NegotiationConfig,
): OfferResponse {
  return respondToOffer(athleteExpectedSalary(athlete, ctx, economy, negotiation), offer, negotiation);
}

export function evaluateCoachOffer(
  coach: Coach,
  offer: Offer,
  ctx: CoachOfferContext,
  economy: EconomyConfig,
  negotiation: NegotiationConfig,
): OfferResponse {
  return respondToOffer(coachExpectedSalary(coach, ctx, economy, negotiation), offer, negotiation);
}
