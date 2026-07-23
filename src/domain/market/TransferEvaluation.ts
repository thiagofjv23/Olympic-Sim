import type { Athlete } from '@/domain/athlete/Athlete';
import type { Contract } from '@/domain/contract/Contract';
import type { MarketConfig } from '@/config/balance/market';
import { averageAbility, perceivedMarketValue } from '@/domain/market/MarketValue';

export interface SellerEvaluationContext {
  listed: boolean;
  askingFee?: number;
  contract?: Contract;
  squadMatesInSport: Athlete[];
}

export interface SellerEvaluation {
  outcome: 'ACCEPT' | 'COUNTER' | 'REJECT';
  perceivedValue: number;
  minimumFee: number;
  counterFee?: number;
}

/**
 * Taxa mínima do vendedor. Atletas não anunciados recebem prêmio; importância no
 * elenco, escassez na modalidade e temporadas restantes do contrato também contam.
 */
export function sellerMinimumFee(
  athlete: Athlete,
  context: SellerEvaluationContext,
  config: MarketConfig,
): number {
  const value = perceivedMarketValue(athlete, config);
  const peers = context.squadMatesInSport;
  const peerAverage = peers.length
    ? peers.reduce((sum, peer) => sum + averageAbility(peer), 0) / peers.length
    : averageAbility(athlete);
  const relativeImportance = Math.max(0, (averageAbility(athlete) - peerAverage) / 100);
  const importanceFactor = 1 + relativeImportance * config.squadImportancePremium;
  const scarcityFactor = 1 + (peers.length <= 2 ? config.scarcityPremium : 0);
  const remaining = Math.min(
    config.maxContractPremiumSeasons,
    Math.max(0, context.contract?.seasonsRemaining ?? 0),
  );
  const contractFactor = 1 + remaining * config.contractSeasonPremium;
  const availabilityFactor = context.listed
    ? config.listedAcceptanceFactor
    : config.unlistedAcceptanceFactor;
  const calculated = value * availabilityFactor * importanceFactor * scarcityFactor * contractFactor;
  return Math.round(Math.max(calculated, context.askingFee ?? 0));
}

/** Avalia a taxa oferecida sem consultar qualquer atributo oculto. */
export function evaluateSellerOffer(
  athlete: Athlete,
  offeredFee: number,
  context: SellerEvaluationContext,
  config: MarketConfig,
): SellerEvaluation {
  const perceivedValue = perceivedMarketValue(athlete, config);
  const minimumFee = sellerMinimumFee(athlete, context, config);
  if (offeredFee >= minimumFee) return { outcome: 'ACCEPT', perceivedValue, minimumFee };
  if (offeredFee >= minimumFee * config.counterOfferFloorFactor) {
    return { outcome: 'COUNTER', perceivedValue, minimumFee, counterFee: minimumFee };
  }
  return { outcome: 'REJECT', perceivedValue, minimumFee };
}
