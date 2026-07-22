import { describe, expect, it } from 'vitest';
import {
  competitionImportanceOf,
  rankingPointsFor,
  type CompetitionTemplate,
} from './CompetitionTemplate';

const template: CompetitionTemplate = {
  id: 't',
  nameKey: 'k',
  level: 'WORLD',
  format: 'DIRECT_FINAL',
  competitionPrestige: 80,
  entryFee: 0,
  maxParticipants: 8,
  maxAthletesPerCountry: 3,
  pointsTable: [
    { position: 1, points: 12 },
    { position: 2, points: 9 },
  ],
};

describe('CompetitionTemplate', () => {
  it('deriva a importância do prestígio', () => {
    expect(competitionImportanceOf(template)).toBeCloseTo(0.8);
  });

  it('retorna os pontos da colocação, ou zero fora da tabela', () => {
    expect(rankingPointsFor(template, 1)).toBe(12);
    expect(rankingPointsFor(template, 2)).toBe(9);
    expect(rankingPointsFor(template, 5)).toBe(0);
  });
});
