import type { GenerateWorldConfig } from '@/application/services/GenerateWorldService';
import { DEFAULT_ATHLETE_GENERATION } from '@/config/balance/athleteGeneration';
import { MVP_CONTINENTS, MVP_COUNTRIES } from '@/config/countries/mvpCountries';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { MVP_SPORTS } from '@/config/sports/mvpSports';
import { createGameDate } from '@/shared/dates/GameDate';

/** Configuração de geração do Mundo mínimo (MVP) para uma dada seed. */
export function mvpWorldConfig(seed: number): GenerateWorldConfig {
  return {
    seed,
    continents: MVP_CONTINENTS,
    countries: MVP_COUNTRIES,
    sports: MVP_SPORTS,
    generation: DEFAULT_ATHLETE_GENERATION,
    economy: DEFAULT_ECONOMY,
    clubsPerCountry: 3,
    cohortAgeRange: { min: 16, max: 19 },
    genders: ['MALE', 'FEMALE'],
    startDate: createGameDate(1, 1, 1),
  };
}
