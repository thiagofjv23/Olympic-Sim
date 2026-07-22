import type { Athlete } from '@/domain/athlete/Athlete';
import type { SportEvent } from '@/domain/competition/SportEvent';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import {
  computeFinalPerformance,
  type SimulationContext,
} from '@/domain/simulation/formulas/performance';

/** Performance individual em uma prova de marca. */
export interface MarkPerformance {
  athleteId: string;
  /** Melhor marca válida entre as tentativas. */
  bestMark: number;
  /** Marca de cada tentativa, na ordem de execução. */
  attempts: number[];
}

/** Resultado de uma prova de marca, ordenado do melhor para o pior. */
export interface MarkResult {
  eventId: string;
  rankings: MarkPerformance[];
}

/**
 * Motor de marca (Motor B): produz distância, altura, peso ou pontos.
 *
 * Cada tentativa reutiliza a mesma capacidade-base com nova variação de sorte; o
 * resultado é a melhor marca válida (maior ou menor, conforme a Prova).
 */
export class MarkEngine {
  simulate(
    event: SportEvent,
    athletes: Athlete[],
    context: SimulationContext,
    rng: RandomGenerator,
  ): MarkResult {
    const conversion = event.mark;
    if (event.engine !== 'MARK' || !conversion) {
      throw new Error(`MarkEngine: Prova "${event.id}" não está configurada como marca.`);
    }

    const rankings: MarkPerformance[] = athletes.map((athlete) => {
      const attempts: number[] = [];
      for (let i = 0; i < conversion.attempts; i++) {
        const performance = computeFinalPerformance(athlete, event.weights, context, rng);
        attempts.push(conversion.referenceMark + performance * conversion.conversionFactor);
      }
      const bestMark = conversion.higherIsBetter
        ? Math.max(...attempts)
        : Math.min(...attempts);
      return { athleteId: athlete.id, bestMark, attempts };
    });

    rankings.sort((a, b) =>
      conversion.higherIsBetter ? b.bestMark - a.bestMark : a.bestMark - b.bestMark,
    );
    return { eventId: event.id, rankings };
  }
}
