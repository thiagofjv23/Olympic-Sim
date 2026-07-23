import { describe, expect, it } from 'vitest';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { Coach } from '@/domain/coach/Coach';
import {
  athleteExpectedSalary,
  coachExpectedSalary,
  evaluateAthleteOffer,
  evaluateCoachOffer,
} from '@/domain/market/OfferEvaluation';
import {
  athleteSigningBonus,
  coachSigningBonus,
  firingPenalty,
  suggestedTransferFee,
} from '@/domain/market/ContractEconomics';
import { filterAthletes } from '@/domain/market/MarketFilter';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { DEFAULT_NEGOTIATION } from '@/config/balance/negotiation';

const eco = DEFAULT_ECONOMY;
const neg = DEFAULT_NEGOTIATION;

function athlete(overrides: Partial<Athlete> = {}, ambition = 50): Athlete {
  return {
    id: 'a-1',
    name: 'Atleta',
    countryId: 'BRA',
    clubId: undefined,
    sportId: 'athletics',
    gender: 'MALE',
    age: 24,
    attributes: { experience: 40, morale: 60, consistency: 60, condition: 70 },
    abilities: { primary: 50, secondary: 50, tertiary: 50, quaternary: 50 },
    estimatedPotential: 70,
    hidden: { truePotential: 80, maturation: 'NORMAL', longevity: 60, ambition, starFactor: 10 },
    ...overrides,
  };
}

function coach(overrides: Partial<Coach> = {}): Coach {
  return {
    id: 'coach-1',
    name: 'Treinador',
    clubId: undefined,
    sportId: 'athletics',
    coachingQuality: 70,
    youthDevelopment: 70,
    eliteDevelopment: 70,
    motivation: 60,
    reputation: 60,
    ...overrides,
  };
}

const freeAgentCtx = { hiringClubPrestige: 60, needInSport: 0 };

describe('OfferEvaluation — atletas', () => {
  it('aceita quando a proposta cobre o salário esperado', () => {
    const a = athlete();
    const expected = athleteExpectedSalary(a, freeAgentCtx, eco, neg);
    const res = evaluateAthleteOffer(a, { salary: expected, seasons: 3 }, freeAgentCtx, eco, neg);
    expect(res.outcome).toBe('ACCEPT');
  });

  it('faz contraproposta quando fica pouco abaixo do esperado', () => {
    const a = athlete();
    const expected = athleteExpectedSalary(a, freeAgentCtx, eco, neg);
    const res = evaluateAthleteOffer(a, { salary: Math.round(expected * 0.9), seasons: 3 }, freeAgentCtx, eco, neg);
    expect(res.outcome).toBe('COUNTER');
    expect(res.counterSalary).toBe(expected);
  });

  it('recusa quando a proposta fica muito abaixo', () => {
    const a = athlete();
    const expected = athleteExpectedSalary(a, freeAgentCtx, eco, neg);
    const res = evaluateAthleteOffer(a, { salary: Math.round(expected * 0.5), seasons: 3 }, freeAgentCtx, eco, neg);
    expect(res.outcome).toBe('REJECT');
  });

  it('contrapropõe uma duração dentro dos limites', () => {
    const a = athlete();
    const res = evaluateAthleteOffer(a, { salary: 999_999, seasons: 0 }, freeAgentCtx, eco, neg);
    expect(res.outcome).toBe('COUNTER');
    expect(res.counterSeasons).toBe(neg.minSeasons);
  });

  it('mais ambição eleva o salário esperado', () => {
    const low = athleteExpectedSalary(athlete({}, 10), freeAgentCtx, eco, neg);
    const high = athleteExpectedSalary(athlete({}, 90), freeAgentCtx, eco, neg);
    expect(high).toBeGreaterThan(low);
  });

  it('entrar num clube menos prestigiado custa mais', () => {
    const a = athlete({ clubId: 'club-x' });
    const neutral = athleteExpectedSalary(a, { hiringClubPrestige: 60, currentClubPrestige: 60, needInSport: 0 }, eco, neg);
    const downgrade = athleteExpectedSalary(a, { hiringClubPrestige: 40, currentClubPrestige: 80, needInSport: 0 }, eco, neg);
    expect(downgrade).toBeGreaterThan(neutral);
  });

  it('a resposta não expõe a fórmula nem atributos ocultos', () => {
    const res = evaluateAthleteOffer(athlete(), { salary: 1, seasons: 3 }, freeAgentCtx, eco, neg);
    const json = JSON.stringify(res);
    for (const hidden of ['ambition', 'truePotential', 'starFactor']) {
      expect(json).not.toContain(hidden);
    }
    // Só expõe números de salário/duração.
    expect(Object.keys(res).sort()).toEqual(
      ['counterSalary', 'counterSeasons', 'expectedSalary', 'outcome'].filter((k) => k in res).sort(),
    );
  });
});

describe('OfferEvaluation — treinadores', () => {
  it('aceita/contrapropõe/recusa conforme o salário esperado', () => {
    const c = coach();
    const ctx = { hiringClubPrestige: 60 };
    const expected = coachExpectedSalary(c, ctx, eco, neg);
    expect(evaluateCoachOffer(c, { salary: expected, seasons: 3 }, ctx, eco, neg).outcome).toBe('ACCEPT');
    expect(evaluateCoachOffer(c, { salary: Math.round(expected * 0.9), seasons: 3 }, ctx, eco, neg).outcome).toBe('COUNTER');
    expect(evaluateCoachOffer(c, { salary: Math.round(expected * 0.4), seasons: 3 }, ctx, eco, neg).outcome).toBe('REJECT');
  });
});

describe('ContractEconomics', () => {
  it('multa de rescisão cresce com salário e temporadas restantes; zero ao fim', () => {
    expect(firingPenalty(100_000, 2, 0.5)).toBe(100_000);
    expect(firingPenalty(100_000, 0, 0.5)).toBe(0);
    expect(firingPenalty(100_000, 3, 0.5)).toBeGreaterThan(firingPenalty(100_000, 1, 0.5));
  });

  it('bônus e taxa de transferência derivam da configuração', () => {
    expect(coachSigningBonus(100_000, eco)).toBe(Math.round(100_000 * eco.coachHiringSalaryMultiple));
    expect(athleteSigningBonus(100_000, eco)).toBe(Math.round(100_000 * eco.athleteSigningBonusMultiple));
    expect(suggestedTransferFee(200_000, eco)).toBe(Math.round(200_000 * eco.transferFeeMarketFraction));
  });
});

describe('MarketFilter', () => {
  const pool: Athlete[] = [
    athlete({ id: 'a', sportId: 'athletics', countryId: 'BRA', age: 20, estimatedPotential: 80 }),
    athlete({ id: 'b', sportId: 'swimming', countryId: 'USA', age: 30, estimatedPotential: 55 }),
    athlete({ id: 'c', sportId: 'athletics', countryId: 'USA', age: 25, estimatedPotential: 65 }),
  ];
  const valueOf = (a: Athlete) => a.age * 1000;

  it('combina os filtros por E lógico', () => {
    expect(filterAthletes(pool, { sportId: 'athletics' }, valueOf).map((a) => a.id)).toEqual(['a', 'c']);
    expect(filterAthletes(pool, { countryId: 'USA', maxAge: 26 }, valueOf).map((a) => a.id)).toEqual(['c']);
    expect(filterAthletes(pool, { minEstimatedPotential: 70 }, valueOf).map((a) => a.id)).toEqual(['a']);
    expect(filterAthletes(pool, { minValue: 24_000 }, valueOf).map((a) => a.id)).toEqual(['b', 'c']);
  });
});
