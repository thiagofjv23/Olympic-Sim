import { TransferNegotiationService } from '@/application/campaign/TransferNegotiationService';
import type { CampaignState, MarketWindow } from '@/domain/campaign/CampaignState';
import { evaluateInterest } from '@/domain/market/ClubAI';
import { perceivedMarketValue } from '@/domain/market/MarketValue';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { DEFAULT_CLUB_AI, DEFAULT_MARKET } from '@/config/balance/market';

const NEED_PER_ATHLETE = 20;
const MINIMUM_AI_INTEREST = 20;
const MIN_OFFER_FACTOR = 0.86;
const OFFER_FACTOR_RANGE = 0.18;
const MIN_SALARY_FACTOR = 0.94;
const SALARY_FACTOR_RANGE = 0.12;

/** Executa uma das duas janelas com clubes da IA sujeitos às regras do jogador. */
export class CampaignTransferMarketService {
  constructor(private readonly negotiations = new TransferNegotiationService()) {}

  runActiveWindow(state: CampaignState): CampaignState {
    if (state.marketWindow.activeWindow === 'CLOSED') return state;
    const currentWindow = state.marketWindow.activeWindow;
    const rng = SeededRandomGenerator.fromSnapshot(state.rng.ai);
    let next = this.resolveAiCounters(state);

    const countryPrestige = new Map(next.world.countries.map((country) => [country.id, country.prestige]));
    for (const buyer of next.world.clubs) {
      if (buyer.id === next.playerClubId) continue;
      if (next.transferOffers.some(
        (offer) => offer.buyerClubId === buyer.id && offer.marketWindow === currentWindow &&
          offer.status !== 'REJECTED' && offer.status !== 'WITHDRAWN',
      )) continue;

      const currentBuyer = next.world.clubs.find((club) => club.id === buyer.id);
      if (!currentBuyer) continue;
      const candidates = next.world.athletes
        .filter((athlete) => athlete.clubId !== buyer.id)
        .filter((athlete) => !next.transferredAthleteIds.includes(athlete.id))
        .filter((athlete) => !next.transferOffers.some(
          (offer) => offer.buyerClubId === buyer.id && offer.athleteId === athlete.id &&
            offer.status !== 'REJECTED' && offer.status !== 'WITHDRAWN',
        ))
        .map((athlete) => {
          const inSport = next.world.athletes.filter(
            (candidate) => candidate.clubId === buyer.id && candidate.sportId === athlete.sportId,
          ).length;
          const listing = next.transferListings.find((entry) => entry.athleteId === athlete.id);
          const estimatedCost = listing?.askingFee ?? perceivedMarketValue(athlete, DEFAULT_MARKET);
          return {
            athlete,
            interest: evaluateInterest(
              athlete,
              {
                needInSport: Math.max(0, 100 - inSport * NEED_PER_ATHLETE),
                cost: estimatedCost,
                clubReserve: currentBuyer.financialReserve,
                nationalPrestige: countryPrestige.get(athlete.countryId) ?? 50,
              },
              DEFAULT_CLUB_AI,
            ),
          };
        })
        .filter((candidate) => candidate.interest >= MINIMUM_AI_INTEREST)
        .sort((left, right) => right.interest - left.interest);
      if (candidates.length === 0) continue;

      // Pequena variação determinística evita que todos os clubes disputem sempre o
      // primeiro nome da mesma lista, sem usar atributos ocultos.
      const shortlist = candidates.slice(0, Math.min(3, candidates.length));
      const target = shortlist[rng.nextInt(0, shortlist.length - 1)].athlete;
      if (target.clubId === next.playerClubId) {
        const pendingForPlayer = next.transferOffers.filter(
          (offer) => offer.status === 'PLAYER_REVIEW' && offer.marketWindow === currentWindow,
        ).length;
        if (pendingForPlayer >= DEFAULT_MARKET.maxIncomingOffersPerWindow) continue;
      }
      const preview = this.negotiations.preview(next, target.id, buyer.id);
      const fee = target.clubId
        ? Math.round(preview.suggestedFee * (MIN_OFFER_FACTOR + rng.next() * OFFER_FACTOR_RANGE))
        : 0;
      const salary = Math.round(
        preview.expectedSalary * (MIN_SALARY_FACTOR + rng.next() * SALARY_FACTOR_RANGE),
      );
      const seasons = rng.nextInt(2, 4);
      if (currentBuyer.financialReserve < fee + salary) continue;
      next = this.negotiations.submitOffer(
        next,
        buyer.id,
        target.id,
        fee,
        { salary, seasons },
      );
    }

    const completedWindows = [...next.marketWindow.completedWindows, currentWindow];
    const activeWindow: MarketWindow | 'CLOSED' = currentWindow === 'FIRST' ? 'SECOND' : 'CLOSED';
    return {
      ...next,
      marketWindow: {
        seasonNumber: next.season.seasonNumber,
        activeWindow,
        completedWindows,
      },
      rng: { ...next.rng, ai: rng.snapshot() },
    };
  }

  private resolveAiCounters(state: CampaignState): CampaignState {
    let next = state;
    const counters = next.transferOffers.filter(
      (offer) =>
        (offer.status === 'CLUB_COUNTERED' || offer.status === 'CONTRACT_COUNTERED') &&
        offer.buyerClubId !== next.playerClubId &&
        (offer.counterFee !== undefined || offer.counterSalary !== undefined),
    );
    for (const offer of counters) {
      const buyer = next.world.clubs.find((club) => club.id === offer.buyerClubId);
      if (!buyer || buyer.financialReserve < (offer.counterFee ?? 0) + offer.contractSalary) continue;
      next = this.negotiations.acceptCounter(next, offer.id);
      const updated = next.transferOffers.find((candidate) => candidate.id === offer.id);
      if (updated?.status === 'CONTRACT_COUNTERED') {
        next = this.negotiations.acceptCounter(next, offer.id);
      }
    }
    return next;
  }
}
