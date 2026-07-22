import { describe, expect, it } from 'vitest';
import type { CompetitionResult } from '@/domain/competition/CompetitionEdition';
import type { CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import { RankingService } from '@/domain/ranking/RankingService';
import { DEFAULT_POINTS_TABLE } from '@/config/competitions/mvpCompetitions';

const national: CompetitionTemplate = {
  id: 'nat',
  nameKey: 'k',
  level: 'NATIONAL',
  format: 'DIRECT_FINAL',
  competitionPrestige: 45,
  entryFee: 0,
  maxParticipants: 8,
  maxAthletesPerCountry: 0,
  pointsTable: DEFAULT_POINTS_TABLE,
};

function result(editionId: string, order: string[]): CompetitionResult {
  return {
    editionId,
    eventId: '100m-male',
    standings: order.map((athleteId, index) => ({
      position: index + 1,
      athleteId,
      countryId: athleteId.slice(0, 3).toUpperCase(),
    })),
  };
}

describe('RankingService', () => {
  it('acumula pontos das colocações ao longo das edições', () => {
    const r1 = result('e1', ['ana', 'bia', 'cid']);
    const r2 = result('e2', ['bia', 'ana', 'cid']);

    const ranking = new RankingService().build('100m-male', 'WORLD', [
      { result: r1, template: national },
      { result: r2, template: national },
    ]);

    // ana: 12 + 9 = 21; bia: 9 + 12 = 21; cid: 7 + 7 = 14.
    const points = new Map(ranking.entries.map((e) => [e.athleteId, e.rankingPoints]));
    expect(points.get('ana')).toBe(21);
    expect(points.get('bia')).toBe(21);
    expect(points.get('cid')).toBe(14);
  });

  it('atribui posições sequenciais ordenadas por pontos', () => {
    const ranking = new RankingService().build('100m-male', 'WORLD', [
      { result: result('e1', ['ana', 'bia', 'cid']), template: national },
    ]);
    expect(ranking.entries[0]).toMatchObject({ athleteId: 'ana', rankingPosition: 1 });
    expect(ranking.entries.at(-1)).toMatchObject({ athleteId: 'cid', rankingPosition: 3 });
  });

  it('ignora resultados de outra prova', () => {
    const other: CompetitionResult = { ...result('e1', ['ana']), eventId: '400m-male' };
    const ranking = new RankingService().build('100m-male', 'WORLD', [
      { result: other, template: national },
    ]);
    expect(ranking.entries).toHaveLength(0);
  });

  it('restringe o ranking nacional ao país informado', () => {
    const mixed: CompetitionResult = {
      editionId: 'e1',
      eventId: '100m-male',
      standings: [
        { position: 1, athleteId: 'a', countryId: 'BRA' },
        { position: 2, athleteId: 'b', countryId: 'USA' },
      ],
    };
    const ranking = new RankingService().build('100m-male', 'NATIONAL', [
      { result: mixed, template: national },
    ], 'BRA');
    expect(ranking.entries).toHaveLength(1);
    expect(ranking.entries[0].athleteId).toBe('a');
  });
});
