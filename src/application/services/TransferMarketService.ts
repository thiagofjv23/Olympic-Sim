import type { Athlete } from '@/domain/athlete/Athlete';
import type { Contract } from '@/domain/contract/Contract';
import type { World } from '@/domain/world/World';
import { evaluateInterest } from '@/domain/market/ClubAI';
import { averageAbility, marketValue } from '@/domain/market/MarketValue';
import type { ClubAIConfig, MarketConfig } from '@/config/balance/market';
import type { EconomyConfig } from '@/config/economy/economy';
import type { IdFactory } from '@/shared/ids/IdFactory';

export interface TransferMarketConfig {
  market: MarketConfig;
  ai: ClubAIConfig;
  economy: EconomyConfig;
}

export interface Signing {
  athleteId: string;
  clubId: string;
  salary: number;
}

/**
 * Mercado de transferências: os clubes da IA contratam agentes livres (atletas sem
 * clube) segundo o interesse avaliado, dentro do orçamento.
 *
 * Produz um novo Mundo (sem mutar o original) e a lista de contratações.
 */
export class TransferMarketService {
  runFreeAgentRound(
    world: World,
    config: TransferMarketConfig,
    ids: IdFactory,
  ): { world: World; signings: Signing[] } {
    const athletes = world.athletes.map((a) => ({ ...a }));
    const clubs = world.clubs.map((club) => ({ ...club, athleteIds: [...club.athleteIds] }));
    const contracts: Contract[] = [...world.contracts];

    const sportCountByClub = this.countBySport(athletes);
    const countryPrestige = new Map(world.countries.map((c) => [c.id, c.prestige]));

    const freeAgents = athletes
      .filter((a) => !a.clubId)
      .sort((a, b) => marketValue(b, config.market) - marketValue(a, config.market));

    const signings: Signing[] = [];
    for (const athlete of freeAgents) {
      const salary = Math.round(averageAbility(athlete) * config.economy.athleteSalaryPerAbility);

      let bestClub: (typeof clubs)[number] | undefined;
      let bestInterest = 0;
      for (const club of clubs) {
        if (club.financialReserve < salary) continue;
        const inSport = sportCountByClub.get(`${club.id}:${athlete.sportId}`) ?? 0;
        const interest = evaluateInterest(
          athlete,
          {
            needInSport: Math.max(0, 100 - inSport * 20),
            cost: salary,
            clubReserve: club.financialReserve,
            nationalPrestige: countryPrestige.get(athlete.countryId) ?? 50,
          },
          config.ai,
        );
        if (interest > bestInterest) {
          bestInterest = interest;
          bestClub = club;
        }
      }

      if (!bestClub) continue;
      athlete.clubId = bestClub.id;
      bestClub.athleteIds.push(athlete.id);
      sportCountByClub.set(
        `${bestClub.id}:${athlete.sportId}`,
        (sportCountByClub.get(`${bestClub.id}:${athlete.sportId}`) ?? 0) + 1,
      );
      contracts.push({
        id: ids.next('contract'),
        party: 'ATHLETE',
        personId: athlete.id,
        clubId: bestClub.id,
        salary,
        seasonsRemaining: 3,
      });
      signings.push({ athleteId: athlete.id, clubId: bestClub.id, salary });
    }

    return { world: { ...world, athletes, clubs, contracts }, signings };
  }

  private countBySport(athletes: Athlete[]): Map<string, number> {
    const counts = new Map<string, number>();
    for (const athlete of athletes) {
      if (!athlete.clubId) continue;
      const key = `${athlete.clubId}:${athlete.sportId}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }
}
