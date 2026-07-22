import type { Athlete } from '@/domain/athlete/Athlete';
import type { SportEvent } from '@/domain/competition/SportEvent';

/** Cria um atleta de teste com valores medianos, aceitando sobrescritas rasas. */
export function makeAthlete(id: string, overrides: Partial<Athlete> = {}): Athlete {
  return {
    id,
    name: `Atleta ${id}`,
    countryId: 'BR',
    sportId: 'athletics',
    gender: 'MALE',
    age: 24,
    attributes: { experience: 50, morale: 50, consistency: 50, condition: 50 },
    abilities: { primary: 60, secondary: 60, tertiary: 60, quaternary: 60 },
    estimatedPotential: 70,
    hidden: {
      truePotential: 75,
      maturation: 'NORMAL',
      longevity: 50,
      ambition: 50,
      starFactor: 0,
    },
    ...overrides,
  };
}

/** Ajusta as quatro aptidões de um atleta para o mesmo nível. */
export function withAbilityLevel(athlete: Athlete, level: number): Athlete {
  return {
    ...athlete,
    abilities: { primary: level, secondary: level, tertiary: level, quaternary: level },
  };
}

/** Prova de corrida de referência (estilo 100 m). */
export const RACE_100M: SportEvent = {
  id: '100m-male',
  sportId: 'athletics',
  disciplineId: 'sprints',
  gender: 'MALE',
  engine: 'RACE',
  unit: 's',
  weights: { primary: 0.4, secondary: 0.3, tertiary: 0.2, quaternary: 0.1 },
  race: { referenceTime: 13.0, conversionFactor: 0.037, reactionPenalty: 0.15 },
};

/** Prova de marca de referência (estilo salto em distância). */
export const LONG_JUMP: SportEvent = {
  id: 'long-jump-male',
  sportId: 'athletics',
  disciplineId: 'jumps',
  gender: 'MALE',
  engine: 'MARK',
  unit: 'm',
  weights: { primary: 0.35, secondary: 0.3, tertiary: 0.25, quaternary: 0.1 },
  mark: { referenceMark: 4.0, conversionFactor: 0.05, attempts: 6, higherIsBetter: true },
};

/** Prova de duelo de referência (estilo taekwondo). */
export const TAEKWONDO: SportEvent = {
  id: 'taekwondo-68kg-male',
  sportId: 'taekwondo',
  disciplineId: 'kyorugi',
  gender: 'MALE',
  engine: 'DUEL',
  unit: 'pts',
  weights: { primary: 0.3, secondary: 0.3, tertiary: 0.2, quaternary: 0.2 },
  duel: { rounds: 3 },
};
