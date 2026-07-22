import { describe, expect, it } from 'vitest';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import {
  TransferMarketService,
  type TransferMarketConfig,
} from '@/application/services/TransferMarketService';
import { DEFAULT_CLUB_AI, DEFAULT_MARKET } from '@/config/balance/market';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { IdFactory } from '@/shared/ids/IdFactory';

const config: TransferMarketConfig = {
  market: DEFAULT_MARKET,
  ai: DEFAULT_CLUB_AI,
  economy: DEFAULT_ECONOMY,
};

describe('TransferMarketService', () => {
  it('contrata agentes livres, dando-lhes clube e contrato', () => {
    const base = new GenerateWorldService().execute(mvpWorldConfig(1));
    // Libera alguns atletas (agentes livres).
    const freed = base.athletes.slice(0, 5).map((a) => a.id);
    const world = {
      ...base,
      athletes: base.athletes.map((a) => (freed.includes(a.id) ? { ...a, clubId: undefined } : a)),
      clubs: base.clubs.map((c) => ({
        ...c,
        athleteIds: c.athleteIds.filter((id) => !freed.includes(id)),
        financialReserve: 500_000,
      })),
      contracts: base.contracts.filter((c) => !(c.party === 'ATHLETE' && freed.includes(c.personId))),
    };

    const { world: after, signings } = new TransferMarketService().runFreeAgentRound(
      world,
      config,
      new IdFactory(),
    );

    expect(signings.length).toBeGreaterThan(0);
    for (const signing of signings) {
      const athlete = after.athletes.find((a) => a.id === signing.athleteId)!;
      expect(athlete.clubId).toBe(signing.clubId);
      const club = after.clubs.find((c) => c.id === signing.clubId)!;
      expect(club.athleteIds).toContain(signing.athleteId);
      expect(after.contracts.some((c) => c.personId === signing.athleteId)).toBe(true);
    }
  });

  it('não muta o mundo original', () => {
    const base = new GenerateWorldService().execute(mvpWorldConfig(2));
    const world = {
      ...base,
      athletes: base.athletes.map((a, i) => (i === 0 ? { ...a, clubId: undefined } : a)),
    };
    const snapshot = JSON.stringify(world);
    new TransferMarketService().runFreeAgentRound(world, config, new IdFactory());
    expect(JSON.stringify(world)).toBe(snapshot);
  });

  it('não contrata quando nenhum clube tem reserva suficiente', () => {
    const base = new GenerateWorldService().execute(mvpWorldConfig(3));
    const world = {
      ...base,
      athletes: base.athletes.map((a, i) => (i === 0 ? { ...a, clubId: undefined } : a)),
      clubs: base.clubs.map((c) => ({ ...c, financialReserve: 0 })),
    };
    const { signings } = new TransferMarketService().runFreeAgentRound(world, config, new IdFactory());
    expect(signings).toHaveLength(0);
  });
});
