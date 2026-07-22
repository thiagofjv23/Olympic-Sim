import type { CompetitionGender } from '@/domain/athlete/Athlete';
import type { SportEvent } from '@/domain/competition/SportEvent';

/**
 * Provas do MVP (configuração), expandidas para os gêneros masculino e feminino.
 *
 * Os parâmetros de conversão de cada motor ficam aqui para poderem ser ajustados
 * sem alterar o código dos motores.
 */

type BaseEvent = Omit<SportEvent, 'id' | 'gender'> & { idBase: string };

const BASE_EVENTS: readonly BaseEvent[] = [
  {
    idBase: '100m',
    sportId: 'athletics',
    disciplineId: 'sprints',
    engine: 'RACE',
    unit: 's',
    weights: { primary: 0.4, secondary: 0.3, tertiary: 0.2, quaternary: 0.1 },
    race: { referenceTime: 13.0, conversionFactor: 0.037, reactionPenalty: 0.15 },
  },
  {
    idBase: '400m',
    sportId: 'athletics',
    disciplineId: 'sprints',
    engine: 'RACE',
    unit: 's',
    weights: { primary: 0.35, secondary: 0.35, tertiary: 0.2, quaternary: 0.1 },
    race: { referenceTime: 52.0, conversionFactor: 0.13, reactionPenalty: 0.2 },
  },
  {
    idBase: 'long-jump',
    sportId: 'athletics',
    disciplineId: 'jumps',
    engine: 'MARK',
    unit: 'm',
    weights: { primary: 0.35, secondary: 0.3, tertiary: 0.25, quaternary: 0.1 },
    mark: { referenceMark: 4.0, conversionFactor: 0.05, attempts: 6, higherIsBetter: true },
  },
  {
    idBase: 'shot-put',
    sportId: 'athletics',
    disciplineId: 'throws',
    engine: 'MARK',
    unit: 'm',
    weights: { primary: 0.4, secondary: 0.3, tertiary: 0.2, quaternary: 0.1 },
    mark: { referenceMark: 12.0, conversionFactor: 0.1, attempts: 6, higherIsBetter: true },
  },
  {
    idBase: '100m-free',
    sportId: 'swimming',
    disciplineId: 'freestyle',
    engine: 'RACE',
    unit: 's',
    weights: { primary: 0.35, secondary: 0.3, tertiary: 0.25, quaternary: 0.1 },
    race: { referenceTime: 60.0, conversionFactor: 0.13, reactionPenalty: 0.7 },
  },
  {
    idBase: '200m-free',
    sportId: 'swimming',
    disciplineId: 'freestyle',
    engine: 'RACE',
    unit: 's',
    weights: { primary: 0.3, secondary: 0.35, tertiary: 0.25, quaternary: 0.1 },
    race: { referenceTime: 130.0, conversionFactor: 0.3, reactionPenalty: 0.7 },
  },
  {
    idBase: 'taekwondo-lightweight',
    sportId: 'taekwondo',
    disciplineId: 'kyorugi',
    engine: 'DUEL',
    unit: 'pts',
    weights: { primary: 0.3, secondary: 0.3, tertiary: 0.2, quaternary: 0.2 },
    duel: { rounds: 3 },
  },
  {
    idBase: 'taekwondo-heavyweight',
    sportId: 'taekwondo',
    disciplineId: 'kyorugi',
    engine: 'DUEL',
    unit: 'pts',
    weights: { primary: 0.3, secondary: 0.25, tertiary: 0.2, quaternary: 0.25 },
    duel: { rounds: 3 },
  },
  {
    idBase: 'archery-individual',
    sportId: 'archery',
    disciplineId: 'recurve',
    engine: 'MARK',
    unit: 'pts',
    weights: { primary: 0.4, secondary: 0.3, tertiary: 0.2, quaternary: 0.1 },
    mark: { referenceMark: 550, conversionFactor: 1.2, attempts: 1, higherIsBetter: true },
  },
];

const GENDERS: readonly CompetitionGender[] = ['MALE', 'FEMALE'];

function expand(base: BaseEvent, gender: CompetitionGender): SportEvent {
  const { idBase, ...rest } = base;
  return { id: `${idBase}-${gender.toLowerCase()}`, gender, ...rest };
}

export const MVP_EVENTS: readonly SportEvent[] = BASE_EVENTS.flatMap((base) =>
  GENDERS.map((gender) => expand(base, gender)),
);

const EVENTS_BY_ID = new Map(MVP_EVENTS.map((event) => [event.id, event]));

export function eventById(id: string): SportEvent | undefined {
  return EVENTS_BY_ID.get(id);
}

/** Provas de um esporte e gênero. */
export function eventsOf(sportId: string, gender: CompetitionGender): SportEvent[] {
  return MVP_EVENTS.filter((event) => event.sportId === sportId && event.gender === gender);
}
