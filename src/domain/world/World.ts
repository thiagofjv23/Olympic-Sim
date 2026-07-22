import type { Athlete } from '@/domain/athlete/Athlete';
import type { Club } from '@/domain/club/Club';
import type { Coach } from '@/domain/coach/Coach';
import type { Contract } from '@/domain/contract/Contract';
import type { Continent, Country } from '@/domain/country/Country';
import type { GameDate } from '@/shared/dates/GameDate';

/**
 * Mundo: o universo esportivo de uma campanha (ver glossário: Mundo → World).
 *
 * Agrega os continentes, países, clubes e atletas gerados, além da data atual do
 * calendário. É reprodutível a partir da `seed`.
 */
export interface World {
  seed: number;
  currentDate: GameDate;
  continents: Continent[];
  countries: Country[];
  clubs: Club[];
  athletes: Athlete[];
  coaches: Coach[];
  contracts: Contract[];
}
