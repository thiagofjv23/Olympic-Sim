import { describe, expect, it } from 'vitest';
import { AdvanceSeasonService, type SeasonConfig } from '@/application/services/AdvanceSeasonService';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';

const seasonConfig: SeasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

function freshWorld(seed = 1) {
  return new GenerateWorldService().execute(mvpWorldConfig(seed));
}

describe('AdvanceSeasonService', () => {
  it('envelhece todos os atletas em um ano e avança o calendário', () => {
    const world = freshWorld();
    const service = new AdvanceSeasonService();
    const { world: next } = service.execute(world, seasonConfig, new SeededRandomGenerator(1));

    expect(next.currentDate.year).toBe(world.currentDate.year + 1);
    const byId = new Map(world.athletes.map((a) => [a.id, a]));
    for (const athlete of next.athletes) {
      expect(athlete.age).toBe(byId.get(athlete.id)!.age + 1);
    }
  });

  it('desenvolve a coorte jovem em direção ao potencial', () => {
    const world = freshWorld(4);
    const before = new Map(world.athletes.map((a) => [a.id, a.abilities.primary]));
    const { world: next } = new AdvanceSeasonService().execute(world, seasonConfig, new SeededRandomGenerator(2));

    const improved = next.athletes.filter((a) => a.abilities.primary > before.get(a.id)!).length;
    // A grande maioria dos jovens melhora numa temporada.
    expect(improved).toBeGreaterThan(next.athletes.length * 0.8);
  });

  it('não mantém contratos de atletas aposentados', () => {
    // Envelhece o mundo por muitas temporadas para forçar aposentadorias.
    let world = freshWorld(3);
    const service = new AdvanceSeasonService();
    const rng = new SeededRandomGenerator(5);
    let anyRetired = false;
    for (let i = 0; i < 25; i++) {
      const step = service.execute(world, seasonConfig, rng);
      world = step.world;
      if (step.report.retiredAthleteIds.length > 0) anyRetired = true;
    }
    expect(anyRetired).toBe(true);
    const athleteIds = new Set(world.athletes.map((a) => a.id));
    for (const contract of world.contracts) {
      if (contract.party === 'ATHLETE') {
        expect(athleteIds.has(contract.personId)).toBe(true);
      }
    }
  });

  it('atualiza a reserva financeira dos clubes pelo saldo da temporada', () => {
    const world = freshWorld(6);
    const { world: next, report } = new AdvanceSeasonService().execute(world, seasonConfig, new SeededRandomGenerator(7));

    const beforeById = new Map(world.clubs.map((c) => [c.id, c.financialReserve]));
    for (const finance of report.clubFinances) {
      const club = next.clubs.find((c) => c.id === finance.clubId)!;
      expect(club.financialReserve).toBe(beforeById.get(finance.clubId)! + finance.net);
    }
  });

  it('é reprodutível para a mesma seed e não muta o mundo original', () => {
    const world = freshWorld(8);
    const snapshot = JSON.stringify(world);
    const service = new AdvanceSeasonService();
    const a = service.execute(world, seasonConfig, new SeededRandomGenerator(9));
    const b = service.execute(world, seasonConfig, new SeededRandomGenerator(9));
    expect(a.world).toEqual(b.world);
    expect(JSON.stringify(world)).toBe(snapshot); // original intacto
  });
});
