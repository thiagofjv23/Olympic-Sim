import type { Athlete, CompetitionGender } from '@/domain/athlete/Athlete';
import { AthleteGenerator } from '@/domain/athlete/AthleteGenerator';
import type { Club } from '@/domain/club/Club';
import type { Continent, Country } from '@/domain/country/Country';
import type { World } from '@/domain/world/World';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { AthleteGenerationConfig } from '@/config/balance/athleteGeneration';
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
 * Coordena a criação de clubes e a geração de atletas por país/esporte/gênero,
 * distribuindo os atletas entre os clubes de cada país. O resultado é reprodutível.
 */
export class GenerateWorldService {
  execute(config: GenerateWorldConfig): World {
    const rng = new SeededRandomGenerator(config.seed);
    const ids = new IdFactory();
    const generator = new AthleteGenerator(config.generation, ids);

    const clubs: Club[] = [];
    const athletes: Athlete[] = [];

    for (const country of config.countries) {
      const countryClubs = this.createClubs(country, config.clubsPerCountry, ids, rng);
      clubs.push(...countryClubs);

      const countryAthletes = this.generateCountryAthletes(country, config, generator, rng);
      this.assignToClubs(countryAthletes, countryClubs);
      athletes.push(...countryAthletes);
    }

    return {
      seed: config.seed,
      currentDate: config.startDate,
      continents: [...config.continents],
      countries: [...config.countries],
      clubs,
      athletes,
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
      clubs.push({
        id: ids.next('club'),
        name: `${country.name} Clube ${i + 1}`,
        countryId: country.id,
        prestige,
        financialReserve: Math.round(50_000 + prestige * 5_000),
        athleteIds: [],
      });
    }
    return clubs;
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
