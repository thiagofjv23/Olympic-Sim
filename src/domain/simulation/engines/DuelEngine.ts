import type { Athlete } from '@/domain/athlete/Athlete';
import type { SportEvent } from '@/domain/competition/SportEvent';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import {
  computeFinalPerformance,
  type SimulationContext,
} from '@/domain/simulation/formulas/performance';

/** Resultado de um round de duelo. */
export interface DuelRound {
  performanceA: number;
  performanceB: number;
  /** Vencedor do round, ou `null` em empate técnico exato. */
  winnerId: string | null;
}

/** Resultado de um confronto direto. */
export interface DuelResult {
  eventId: string;
  athleteAId: string;
  athleteBId: string;
  scoreA: number;
  scoreB: number;
  rounds: DuelRound[];
  /** Vencedor do confronto, ou `null` em empate. */
  winnerId: string | null;
}

/**
 * Motor de duelo (Motor C): confronto direto dividido em rounds.
 *
 * Cada round compara o Desempenho final dos dois atletas; quem for maior pontua.
 * Vence quem somar mais rounds; o desempate usa o desempenho total acumulado.
 */
export class DuelEngine {
  simulate(
    event: SportEvent,
    athleteA: Athlete,
    athleteB: Athlete,
    context: SimulationContext,
    rng: RandomGenerator,
  ): DuelResult {
    const config = event.duel;
    if (event.engine !== 'DUEL' || !config) {
      throw new Error(`DuelEngine: Prova "${event.id}" não está configurada como duelo.`);
    }

    const rounds: DuelRound[] = [];
    let scoreA = 0;
    let scoreB = 0;
    let totalA = 0;
    let totalB = 0;

    for (let i = 0; i < config.rounds; i++) {
      const performanceA = computeFinalPerformance(athleteA, event.weights, context, rng);
      const performanceB = computeFinalPerformance(athleteB, event.weights, context, rng);
      totalA += performanceA;
      totalB += performanceB;

      let winnerId: string | null = null;
      if (performanceA > performanceB) {
        winnerId = athleteA.id;
        scoreA++;
      } else if (performanceB > performanceA) {
        winnerId = athleteB.id;
        scoreB++;
      }
      rounds.push({ performanceA, performanceB, winnerId });
    }

    return {
      eventId: event.id,
      athleteAId: athleteA.id,
      athleteBId: athleteB.id,
      scoreA,
      scoreB,
      rounds,
      winnerId: resolveWinner(athleteA.id, athleteB.id, scoreA, scoreB, totalA, totalB),
    };
  }
}

function resolveWinner(
  idA: string,
  idB: string,
  scoreA: number,
  scoreB: number,
  totalA: number,
  totalB: number,
): string | null {
  if (scoreA !== scoreB) {
    return scoreA > scoreB ? idA : idB;
  }
  if (totalA !== totalB) {
    return totalA > totalB ? idA : idB;
  }
  return null;
}
