import { describe, expect, it } from 'vitest';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { Coach } from '@/domain/coach/Coach';
import {
  OFF_SPECIALTY_PENALTY,
  coachFactorFor,
} from '@/domain/progression/AthleteProgression';
import {
  isAtMaxLevel,
  nextTargetLevel,
  upgradeCost,
} from '@/domain/club/facilityUpgrade';
import {
  entryFeeFor,
  prizeMoneyFor,
  travelCostFor,
} from '@/domain/economy/ClubCompetitionFinances';
import { DEFAULT_AGE_CURVE } from '@/config/balance/progression';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { DEFAULT_FACILITIES } from '@/config/balance/facilities';

function coach(overrides: Partial<Coach> = {}): Coach {
  return {
    id: 'coach-1',
    name: 'Treinador',
    clubId: 'club-1',
    sportId: 'athletics',
    coachingQuality: 80,
    youthDevelopment: 80,
    eliteDevelopment: 80,
    motivation: 70,
    reputation: 70,
    ...overrides,
  };
}

function youngAthlete(sportId = 'athletics'): Athlete {
  return {
    id: 'a-1',
    name: 'Atleta',
    countryId: 'BRA',
    clubId: 'club-1',
    sportId,
    gender: 'MALE',
    age: 19, // antes do auge → vertente de jovens
    attributes: { experience: 30, morale: 60, consistency: 60, condition: 70 },
    abilities: { primary: 50, secondary: 50, tertiary: 50, quaternary: 50 },
    estimatedPotential: 75,
    hidden: { truePotential: 85, maturation: 'NORMAL', longevity: 60, ambition: 60, starFactor: 10 },
  };
}

describe('coachFactorFor (especialidade e atributos reais do treinador)', () => {
  it('rende menos fora da especialidade do treinador', () => {
    const athlete = youngAthlete('athletics');
    const onSpec = coachFactorFor(coach({ sportId: 'athletics' }), athlete, DEFAULT_AGE_CURVE);
    const offSpec = coachFactorFor(coach({ sportId: 'swimming' }), athlete, DEFAULT_AGE_CURVE);
    expect(offSpec).toBeCloseTo(onSpec * OFF_SPECIALTY_PENALTY, 6);
    expect(offSpec).toBeLessThan(onSpec);
  });

  it('um treinador melhor produz um fator maior', () => {
    const athlete = youngAthlete();
    const strong = coachFactorFor(coach({ coachingQuality: 90, youthDevelopment: 90 }), athlete, DEFAULT_AGE_CURVE);
    const weak = coachFactorFor(coach({ coachingQuality: 30, youthDevelopment: 30 }), athlete, DEFAULT_AGE_CURVE);
    expect(strong).toBeGreaterThan(weak);
  });

  it('sem treinador o desenvolvimento é reduzido', () => {
    expect(coachFactorFor(undefined, youngAthlete(), DEFAULT_AGE_CURVE)).toBe(0.7);
  });
});

describe('regras de melhoria de instalação', () => {
  const rule = DEFAULT_FACILITIES.training;

  it('o nível-alvo respeita o limite', () => {
    expect(nextTargetLevel(50, rule)).toBe(60);
    expect(nextTargetLevel(rule.maxLevel - 5, rule)).toBe(rule.maxLevel);
    expect(isAtMaxLevel(rule.maxLevel, rule)).toBe(true);
    expect(isAtMaxLevel(rule.maxLevel - 1, rule)).toBe(false);
  });

  it('o custo cresce com o nível-alvo', () => {
    expect(upgradeCost(60, rule)).toBe(60 * rule.costPerTargetLevel);
    expect(upgradeCost(80, rule)).toBeGreaterThan(upgradeCost(60, rule));
  });
});

describe('finanças de competição (fonte única)', () => {
  const template = { entryFee: 2000, competitionPrestige: 80 } as never;

  it('inscrição e viagem escalam com o número de inscritos', () => {
    expect(entryFeeFor(3, template)).toBe(6000);
    expect(travelCostFor(3, DEFAULT_ECONOMY)).toBe(3 * DEFAULT_ECONOMY.travelCostPerEntry);
  });

  it('premia apenas o pódio, escalado pelo prestígio', () => {
    expect(prizeMoneyFor(1, template, DEFAULT_ECONOMY)).toBe(
      Math.round(DEFAULT_ECONOMY.prizeBaseByPosition[1] * 0.8),
    );
    expect(prizeMoneyFor(4, template, DEFAULT_ECONOMY)).toBe(0);
  });
});
