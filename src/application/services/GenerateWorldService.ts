import type { Athlete, CompetitionGender } from '@/domain/athlete/Athlete';
import { AthleteGenerator } from '@/domain/athlete/AthleteGenerator';
import type { Club } from '@/domain/club/Club';
import type { Coach } from '@/domain/coach/Coach';
import type { Contract } from '@/domain/contract/Contract';
import type { Continent, Country } from '@/domain/country/Country';
import type { World } from '@/domain/world/World';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { AthleteGenerationConfig } from '@/config/balance/athleteGeneration';
import type { EconomyConfig } from '@/config/economy/economy';
import type { SportConfig } from '@/config/sports/mvpSports';
import type { GameDate } from '@/shared/dates/GameDate';
import { IdFactory } from '@/shared/ids/IdFactory';
import { clamp } from '@/shared/math/clamp';

export interface GenerateWorldConfig {
  seed: number;
  continents: readonly Continent[];
  countries: readonly Country[];
  sports: readonly SportConfig[];
  generation: AthleteGenerationConfig;
  economy: EconomyConfig;
  /** Número de clubes criados por país. */
  clubsPerCountry: number;
  /** Faixa etária das coortes iniciais. */
  cohortAgeRange: { min: number; max: number };
  /** Gêneros para os quais gerar coortes. */
  genders: readonly CompetitionGender[];
  /** Data inicial do calendário do Mundo. */
  startDate: GameDate;
}

/**
 * Gera um Mundo completo a partir de configurações e de uma seed.
 *
 * Coordena clubes (com instalações), treinadores, atletas e contratos, distribuindo
 * os atletas entre os clubes de cada país. O resultado é reprodutível.
 */
export class GenerateWorldService {
  execute(config: GenerateWorldConfig): World {
    const rng = new SeededRandomGenerator(config.seed);
    const ids = new IdFactory();
    const generator = new AthleteGenerator(config.generation, ids);

    const clubs: Club[] = [];
    const athletes: Athlete[] = [];
    const coaches: Coach[] = [];
    const contracts: Contract[] = [];

    for (const country of config.countries) {
      const countryClubs = this.createClubs(country, config.clubsPerCountry, ids, rng);
      clubs.push(...countryClubs);

      const countryAthletes = this.generateCountryAthletes(country, config, generator, rng);
      this.assignToClubs(countryAthletes, countryClubs);
      athletes.push(...countryAthletes);

      for (const athlete of countryAthletes) {
        contracts.push(this.athleteContract(athlete, ids, config.economy, rng));
      }

      for (const club of countryClubs) {
        const coach = this.createCoach(country, club, ids, rng);
        coaches.push(coach);
        contracts.push(this.staffContract(coach, ids, config.economy, rng));
      }
    }

    return {
      seed: config.seed,
      currentDate: config.startDate,
      continents: [...config.continents],
      countries: [...config.countries],
      clubs,
      athletes,
      coaches,
      contracts,
    };
  }

  private createClubs(
    country: Country,
    count: number,
    ids: IdFactory,
    rng: SeededRandomGenerator,
  ): Club[] {
    const clubs: Club[] = [];
    for (let i = 0; i < count; i++) {
      const prestige = clamp(country.prestige + rng.normal(0, 12), 1, 100);
      const facilityLevel = () => clamp(prestige + rng.normal(0, 10), 10, 100);
      clubs.push({
        id: ids.next('club'),
        name: `${country.name} Clube ${i + 1}`,
        countryId: country.id,
        prestige,
        financialReserve: Math.round(50_000 + prestige * 5_000),
        facilities: {
          training: facilityLevel(),
          recovery: facilityLevel(),
          recruitment: facilityLevel(),
        },
        athleteIds: [],
      });
    }
    return clubs;
  }

  private createCoach(
    country: Country,
    club: Club,
    ids: IdFactory,
    rng: SeededRandomGenerator,
  ): Coach {
    // Especialidade: o esporte mais tradicional do país.
    const bestSport = [...country.sportProfiles].sort(
      (a, b) => b.sportTradition - a.sportTradition,
    )[0];
    const quality = clamp(club.prestige + rng.normal(0, 12), 20, 100);
    return {
      id: ids.next('coach'),
      name: `Treinador ${club.name}`,
      clubId: club.id,
      sportId: bestSport?.sportId ?? 'athletics',
      coachingQuality: quality,
      youthDevelopment: clamp(quality + rng.normal(0, 12), 10, 100),
      eliteDevelopment: clamp(quality + rng.normal(0, 12), 10, 100),
      motivation: clamp(quality + rng.normal(0, 15), 10, 100),
      reputation: clamp(club.prestige + rng.normal(0, 10), 10, 100),
    };
  }

  private athleteContract(
    athlete: Athlete,
    ids: IdFactory,
    economy: EconomyConfig,
    rng: SeededRandomGenerator,
  ): Contract {
    const avgAbility =
      (athlete.abilities.primary +
        athlete.abilities.secondary +
        athlete.abilities.tertiary +
        athlete.abilities.quaternary) /
      4;
    return {
      id: ids.next('contract'),
      party: 'ATHLETE',
      personId: athlete.id,
      clubId: athlete.clubId!,
      salary: Math.round(avgAbility * economy.athleteSalaryPerAbility),
      seasonsRemaining: rng.nextInt(1, 4),
    };
  }

  private staffContract(
    coach: Coach,
    ids: IdFactory,
    economy: EconomyConfig,
    rng: SeededRandomGenerator,
  ): Contract {
    return {
      id: ids.next('contract'),
      party: 'STAFF',
      personId: coach.id,
      clubId: coach.clubId!,
      salary: Math.round(coach.coachingQuality * economy.coachSalaryPerQuality),
      seasonsRemaining: rng.nextInt(1, 4),
    };
  }

  private generateCountryAthletes(
    country: Country,
    config: GenerateWorldConfig,
    generator: AthleteGenerator,
    rng: SeededRandomGenerator,
  ): Athlete[] {
    const athletes: Athlete[] = [];
    for (const sport of config.sports) {
      for (const gender of config.genders) {
        athletes.push(
          ...generator.generateCohort(
            { country, sportId: sport.id, gender, ageRange: config.cohortAgeRange },
            rng,
          ),
        );
      }
    }
    return athletes;
  }

  /** Distribui os atletas entre os clubes do país em round-robin. */
  private assignToClubs(athletes: Athlete[], clubs: Club[]): void {
    if (clubs.length === 0) return;
    athletes.forEach((athlete, index) => {
      const club = clubs[index % clubs.length];
      athlete.clubId = club.id;
      club.athleteIds.push(athlete.id);
    });
  }
}
