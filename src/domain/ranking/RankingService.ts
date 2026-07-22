import type { CompetitionResult } from '@/domain/competition/CompetitionEdition';
import { rankingPointsFor, type CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import type { Ranking, RankingEntry, RankingScope } from '@/domain/ranking/Ranking';

/** Resultado de uma edição junto do template que define seus pontos de ranking. */
export interface RankingContribution {
  result: CompetitionResult;
  template: CompetitionTemplate;
}

/**
 * Constrói rankings acumulando os pontos das colocações ao longo de várias edições.
 */
export class RankingService {
  build(
    eventId: string,
    scope: RankingScope,
    contributions: RankingContribution[],
    scopeId?: string,
  ): Ranking {
    const totals = new Map<string, { countryId: string; points: number }>();

    for (const { result, template } of contributions) {
      if (result.eventId !== eventId) continue;
      for (const standing of result.standings) {
        if (scope === 'NATIONAL' && scopeId && standing.countryId !== scopeId) continue;
        const points = rankingPointsFor(template, standing.position);
        // Todo participante entra no ranking, mesmo com zero pontos.
        const current = totals.get(standing.athleteId) ?? { countryId: standing.countryId, points: 0 };
        current.points += points;
        totals.set(standing.athleteId, current);
      }
    }

    const entries: RankingEntry[] = [...totals.entries()]
      .map(([athleteId, { countryId, points }]) => ({
        athleteId,
        countryId,
        rankingPoints: points,
        rankingPosition: 0,
      }))
      .sort((a, b) => b.rankingPoints - a.rankingPoints || a.athleteId.localeCompare(b.athleteId))
      .map((entry, index) => ({ ...entry, rankingPosition: index + 1 }));

    return { eventId, scope, scopeId, entries };
  }
}
