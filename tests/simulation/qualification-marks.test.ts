import { describe, expect, it } from 'vitest';
import {
  accumulateWindowMarks,
  isMarkWithinWindow,
} from '@/domain/campaign/qualificationMarks';
import type { OlympicCycleWindow, SeasonBestMark } from '@/domain/campaign/CampaignState';
import { createGameDate } from '@/shared/dates/GameDate';

const window: OlympicCycleWindow = {
  cycleIndex: 0,
  startYear: 2,
  endYear: 4,
  startDate: createGameDate(2, 1, 1),
  endDate: createGameDate(4, 12, 31),
};

function mark(overrides: Partial<SeasonBestMark>): SeasonBestMark {
  return {
    athleteId: 'a',
    eventId: '100m-male',
    seasonNumber: 2,
    achievedAt: createGameDate(3, 6, 1),
    value: 10.0,
    higherIsBetter: false, // tempo: menor é melhor
    ...overrides,
  };
}

describe('isMarkWithinWindow (limites da janela olímpica)', () => {
  it('aceita marca exatamente na abertura', () => {
    expect(isMarkWithinWindow(mark({ achievedAt: createGameDate(2, 1, 1) }), window)).toBe(true);
  });

  it('aceita marca exatamente no encerramento', () => {
    expect(isMarkWithinWindow(mark({ achievedAt: createGameDate(4, 12, 31) }), window)).toBe(true);
  });

  it('rejeita marca anterior à abertura', () => {
    expect(isMarkWithinWindow(mark({ achievedAt: createGameDate(1, 12, 31) }), window)).toBe(false);
  });

  it('rejeita marca posterior ao encerramento', () => {
    expect(isMarkWithinWindow(mark({ achievedAt: createGameDate(5, 1, 1) }), window)).toBe(false);
  });
});

describe('accumulateWindowMarks', () => {
  it('mantém a melhor marca válida obtida dentro da janela', () => {
    const result = accumulateWindowMarks(
      [mark({ value: 10.2, achievedAt: createGameDate(2, 3, 1) })],
      [mark({ value: 9.9, achievedAt: createGameDate(3, 3, 1) })],
      window,
    );
    expect(result).toHaveLength(1);
    expect(result[0]?.value).toBe(9.9);
  });

  it('descarta marca fora da janela mesmo quando é melhor', () => {
    // A marca existente (dentro da janela) NÃO pode ser substituída por uma marca
    // melhor obtida fora da janela.
    const valid = mark({ value: 10.1, achievedAt: createGameDate(3, 3, 1) });
    const betterButOutside = mark({ value: 9.5, achievedAt: createGameDate(5, 3, 1) });
    const result = accumulateWindowMarks([valid], [betterButOutside], window);
    expect(result).toHaveLength(1);
    expect(result[0]?.value).toBe(10.1);
    expect(result[0]?.achievedAt).toEqual(createGameDate(3, 3, 1));
  });

  it('não acumula marca alguma quando todas estão fora da janela', () => {
    const result = accumulateWindowMarks(
      [mark({ value: 9.0, achievedAt: createGameDate(1, 6, 1) })],
      [mark({ value: 8.9, achievedAt: createGameDate(5, 6, 1) })],
      window,
    );
    expect(result).toHaveLength(0);
  });

  it('acumula a melhor marca por atleta/prova independentemente', () => {
    const result = accumulateWindowMarks(
      [
        mark({ athleteId: 'a', value: 10.0 }),
        mark({ athleteId: 'b', value: 10.5 }),
      ],
      [
        mark({ athleteId: 'a', value: 9.8 }),
        mark({ athleteId: 'b', value: 10.6 }),
      ],
      window,
    );
    const byAthlete = new Map(result.map((m) => [m.athleteId, m.value]));
    expect(byAthlete.get('a')).toBe(9.8);
    expect(byAthlete.get('b')).toBe(10.5);
  });
});
