import { describe, expect, it } from 'vitest';
import { AthleteGenerator } from '@/domain/athlete/AthleteGenerator';
import type { Country, CountrySportProfile } from '@/domain/country/Country';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { DEFAULT_ATHLETE_GENERATION } from '@/config/balance/athleteGeneration';
import { IdFactory } from '@/shared/ids/IdFactory';

function profile(overrides: Partial<CountrySportProfile> = {}): CountrySportProfile {
  return {
    sportId: 'athletics',
    sportPopularity: 70,
    sportTradition: 60,
    nationalSportInfrastructure: 60,
    competitiveness: 60,
    ...overrides,
  };
}

function country(population: number, overrides: Partial<Country> = {}): Country {
  return {
    id: 'X',
    name: 'País X',
    continentId: 'c',
    population,
    wealth: 50,
    sportsInvestment: 50,
    prestige: 50,
    sportProfiles: [profile()],
    ...overrides,
  };
}

function newGenerator(): AthleteGenerator {
  return new AthleteGenerator(DEFAULT_ATHLETE_GENERATION, new IdFactory());
}

describe('AthleteGenerator', () => {
  it('gera mais atletas para países mais populosos (escala logarítmica)', () => {
    const gen = newGenerator();
    const small = gen.generationVolume(profile(), 1_000_000);
    const large = gen.generationVolume(profile(), 300_000_000);
    expect(large).toBeGreaterThan(small);
    // Crescimento logarítmico: 300× a população não gera 300× os atletas.
    expect(large).toBeLessThan(small * 5);
  });

  it('qualidade média cresce com tradição e investimento', () => {
    const gen = newGenerator();
    const weak = gen.averageQuality(country(50_000_000, { sportsInvestment: 20 }), profile({ sportTradition: 20 }));
    const strong = gen.averageQuality(country(50_000_000, { sportsInvestment: 90 }), profile({ sportTradition: 95 }));
    expect(strong).toBeGreaterThan(weak);
  });

  it('a coorte é reprodutível para a mesma seed', () => {
    const a = newGenerator().generateCohort(
      { country: country(50_000_000), sportId: 'athletics', gender: 'MALE', ageRange: { min: 16, max: 19 } },
      new SeededRandomGenerator(99),
    );
    const b = newGenerator().generateCohort(
      { country: country(50_000_000), sportId: 'athletics', gender: 'MALE', ageRange: { min: 16, max: 19 } },
      new SeededRandomGenerator(99),
    );
    expect(a).toEqual(b);
  });

  it('retorna coorte vazia para esporte não disputado no país', () => {
    const gen = newGenerator();
    const cohort = gen.generateCohort(
      { country: country(50_000_000), sportId: 'fencing', gender: 'MALE', ageRange: { min: 16, max: 19 } },
      new SeededRandomGenerator(1),
    );
    expect(cohort).toHaveLength(0);
  });

  it('produz talentos raros com potencial acima da média (cauda da distribuição)', () => {
    const gen = new AthleteGenerator(DEFAULT_ATHLETE_GENERATION, new IdFactory());
    const bigCountry = country(300_000_000, { sportsInvestment: 80, prestige: 80, sportProfiles: [profile({ sportTradition: 80, nationalSportInfrastructure: 85 })] });

    const potentials: number[] = [];
    const rng = new SeededRandomGenerator(2024);
    // Gera muitas coortes para observar a cauda.
    for (let i = 0; i < 40; i++) {
      const cohort = gen.generateCohort(
        { country: bigCountry, sportId: 'athletics', gender: 'MALE', ageRange: { min: 16, max: 19 } },
        rng,
      );
      for (const athlete of cohort) potentials.push(athlete.hidden.truePotential);
    }

    const average = potentials.reduce((s, v) => s + v, 0) / potentials.length;
    const max = Math.max(...potentials);
    expect(potentials.length).toBeGreaterThan(100);
    // Existem talentos claramente acima da média (elite/geracionais).
    expect(max).toBeGreaterThan(average + 15);
    expect(max).toBeLessThanOrEqual(100);
  });

  it('atletas jovens têm aptidão atual abaixo do potencial real', () => {
    const gen = newGenerator();
    const cohort = gen.generateCohort(
      { country: country(100_000_000), sportId: 'athletics', gender: 'FEMALE', ageRange: { min: 16, max: 17 } },
      new SeededRandomGenerator(7),
    );
    for (const athlete of cohort) {
      const currentPeak = Math.max(
        athlete.abilities.primary,
        athlete.abilities.secondary,
        athlete.abilities.tertiary,
        athlete.abilities.quaternary,
      );
      expect(currentPeak).toBeLessThanOrEqual(athlete.hidden.truePotential + 10);
    }
  });
});
