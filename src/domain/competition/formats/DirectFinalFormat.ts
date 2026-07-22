import type { Athlete } from '@/domain/athlete/Athlete';
import type { CompetitionStanding } from '@/domain/competition/CompetitionEdition';
import type { SportEvent } from '@/domain/competition/SportEvent';
import { MarkEngine } from '@/domain/simulation/engines/MarkEngine';
import { RaceEngine } from '@/domain/simulation/engines/RaceEngine';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { SimulationContext } from '@/domain/simulation/formulas/performance';

/**
 * Formato de final direta: todos os participantes disputam de uma vez.
 *
 * Aplica-se a corridas (Motor de corrida) e marcas (Motor de marca); o resultado
 * do motor, já ordenado, vira as colocações finais.
 */
export class DirectFinalFormat {
  private readonly raceEngine = new RaceEngine();
  private readonly markEngine = new MarkEngine();

  run(
    event: SportEvent,
    athletes: Athlete[],
    context: SimulationContext,
    rng: RandomGenerator,
  ): CompetitionStanding[] {
    const countryById = new Map(athletes.map((a) => [a.id, a.countryId]));

    if (event.engine === 'RACE') {
      const { rankings } = this.raceEngine.simulate(event, athletes, context, rng);
      return rankings.map((entry, index) => ({
        position: index + 1,
        athleteId: entry.athleteId,
        countryId: countryById.get(entry.athleteId)!,
        value: entry.time,
      }));
    }

    if (event.engine === 'MARK') {
      const { rankings } = this.markEngine.simulate(event, athletes, context, rng);
      return rankings.map((entry, index) => ({
        position: index + 1,
        athleteId: entry.athleteId,
        countryId: countryById.get(entry.athleteId)!,
        value: entry.bestMark,
      }));
    }

    throw new Error(
      `DirectFinalFormat: motor "${event.engine}" não suportado neste formato.`,
    );
  }
}
