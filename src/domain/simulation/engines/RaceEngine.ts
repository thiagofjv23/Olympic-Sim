import type { Athlete } from '@/domain/athlete/Athlete';
import type { SportEvent } from '@/domain/competition/SportEvent';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import {
  computeFinalPerformance,
  type SimulationContext,
} from '@/domain/simulation/formulas/performance';

/** Performance individual em uma corrida. */
export interface RacePerformance {
  athleteId: string;
  /** Tempo em segundos (menor é melhor). */
  time: number;
  /** Desempenho abstrato que gerou o tempo. */
  performance: number;
}

/** Resultado de uma corrida, ordenado da menor para a maior marca de tempo. */
export interface RaceResult {
  eventId: string;
  rankings: RacePerformance[];
}

/**
 * Motor de corrida (Motor A): produz um tempo por atleta.
 *
 *   tempo = tempoReferência − desempenho × fatorConversão + penalidadeReação
 */
export class RaceEngine {
  simulate(
    event: SportEvent,
    athletes: Athlete[],
    context: SimulationContext,
    rng: RandomGenerator,
  ): RaceResult {
    const conversion = event.race;
    if (event.engine !== 'RACE' || !conversion) {
      throw new Error(`RaceEngine: Prova "${event.id}" não está configurada como corrida.`);
    }

    const rankings: RacePerformance[] = athletes.map((athlete) => {
      const performance = computeFinalPerformance(athlete, event.weights, context, rng);
      const time =
        conversion.referenceTime -
        performance * conversion.conversionFactor +
        conversion.reactionPenalty;
      return { athleteId: athlete.id, time, performance };
    });

    rankings.sort((a, b) => a.time - b.time);
    return { eventId: event.id, rankings };
  }
}
