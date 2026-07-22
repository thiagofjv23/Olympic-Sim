import type { Athlete } from '@/domain/athlete/Athlete';
import type {
  CompetitionEdition,
  CompetitionResult,
} from '@/domain/competition/CompetitionEdition';
import {
  competitionImportanceOf,
  type CompetitionTemplate,
} from '@/domain/competition/CompetitionTemplate';
import { DirectFinalFormat } from '@/domain/competition/formats/DirectFinalFormat';
import { KnockoutFormat } from '@/domain/competition/formats/KnockoutFormat';
import type { SportEvent } from '@/domain/competition/SportEvent';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import { technicalStrength } from '@/domain/simulation/formulas/performance';

/**
 * Simula uma edição de competição e produz o resultado final.
 *
 * Escolhe o executor de formato adequado; para chaves eliminatórias, ordena os
 * atletas por Força técnica antes de montar a chave (melhor cabeça de chave primeiro).
 */
export class SimulateCompetitionService {
  private readonly directFinal = new DirectFinalFormat();
  private readonly knockout = new KnockoutFormat();

  execute(
    edition: CompetitionEdition,
    template: CompetitionTemplate,
    event: SportEvent,
    athletesById: Map<string, Athlete>,
    rng: RandomGenerator,
  ): CompetitionResult {
    const athletes = edition.entries.map((entry) => {
      const athlete = athletesById.get(entry.athleteId);
      if (!athlete) {
        throw new Error(`SimulateCompetitionService: atleta "${entry.athleteId}" não encontrado.`);
      }
      return athlete;
    });

    const context = { competitionImportance: competitionImportanceOf(template) };

    if (template.format === 'KNOCKOUT') {
      const seeded = [...athletes].sort(
        (a, b) =>
          technicalStrength(b.abilities, event.weights) -
          technicalStrength(a.abilities, event.weights),
      );
      const { standings, bracket } = this.knockout.run(event, seeded, context, rng);
      return { editionId: edition.id, eventId: edition.eventId, standings, bracket };
    }

    const standings = this.directFinal.run(event, athletes, context, rng);
    return { editionId: edition.id, eventId: edition.eventId, standings };
  }
}
