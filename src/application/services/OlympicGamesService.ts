import {
  RegisterCompetitionHistoryService,
  type HistoryState,
} from '@/application/services/RegisterCompetitionHistoryService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { CompetitionResult } from '@/domain/competition/CompetitionEdition';
import type { CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import type { SportEvent } from '@/domain/competition/SportEvent';
import { buildMedalTable, type MedalTableRow } from '@/domain/olympics/MedalTable';
import type { QualifiedAthlete } from '@/domain/olympics/OlympicQualification';
import type { RandomGenerator } from '@/domain/simulation/RandomGenerator';
import { OLYMPIC_TEMPLATE_BASE } from '@/config/olympics/olympicConfig';
import type { GameDate } from '@/shared/dates/GameDate';

/** Uma prova do programa olímpico com seus classificados. */
export interface OlympicEventProgram {
  event: SportEvent;
  qualified: QualifiedAthlete[];
}

export interface OlympicGamesOptions {
  season: number;
  achievedAt: GameDate;
  /** Estado histórico a atualizar (medalhas, recordes) e mapa país→continente. */
  history?: HistoryState;
  continentByCountry?: Map<string, string>;
}

export interface OlympicGamesOutcome {
  results: CompetitionResult[];
  medalTable: MedalTableRow[];
}

/**
 * Disputa os Jogos Olímpicos: roda cada prova do programa com seus classificados,
 * escolhendo o formato conforme o motor da prova, e agrega o quadro de medalhas.
 * Quando um estado histórico é fornecido, registra medalhas e recordes.
 */
export class OlympicGamesService {
  private readonly simulate = new SimulateCompetitionService();
  private readonly history = new RegisterCompetitionHistoryService();

  execute(
    program: OlympicEventProgram[],
    athletesById: Map<string, Athlete>,
    rng: RandomGenerator,
    options: OlympicGamesOptions,
  ): OlympicGamesOutcome {
    const results: CompetitionResult[] = [];

    for (const { event, qualified } of program) {
      if (qualified.length < 2) continue;

      const template: CompetitionTemplate = {
        ...OLYMPIC_TEMPLATE_BASE,
        format: event.engine === 'DUEL' ? 'KNOCKOUT' : 'DIRECT_FINAL',
      };
      const editionId = `olympic-${options.season}-${event.id}`;
      const result = this.simulate.execute(
        {
          id: editionId,
          templateId: template.id,
          eventId: event.id,
          season: options.season,
          entries: qualified.map((q) => ({ athleteId: q.athleteId, countryId: q.countryId })),
        },
        template,
        event,
        athletesById,
        rng,
      );

      if (options.history) {
        this.history.execute(
          result,
          {
            event,
            level: 'OLYMPIC',
            editionId,
            achievedAt: options.achievedAt,
            athletesById,
            continentByCountry: options.continentByCountry ?? new Map(),
          },
          options.history,
        );
      }

      results.push(result);
    }

    return { results, medalTable: buildMedalTable(results) };
  }
}
