import { describe, expect, it } from 'vitest';
import {
  addDays,
  compareGameDate,
  createGameDate,
  DAYS_PER_YEAR,
  toOrdinal,
} from './GameDate';

describe('GameDate', () => {
  it('valida mês e dia ao criar', () => {
    expect(() => createGameDate(1, 13, 1)).toThrow(RangeError);
    expect(() => createGameDate(1, 2, 29)).toThrow(RangeError);
    expect(createGameDate(1, 2, 28)).toEqual({ year: 1, month: 2, day: 28 });
  });

  it('compara datas corretamente', () => {
    const early = createGameDate(1, 1, 1);
    const late = createGameDate(1, 6, 15);
    expect(compareGameDate(early, late)).toBeLessThan(0);
    expect(compareGameDate(late, early)).toBeGreaterThan(0);
    expect(compareGameDate(early, early)).toBe(0);
  });

  it('soma dias atravessando meses', () => {
    expect(addDays(createGameDate(1, 1, 31), 1)).toEqual({ year: 1, month: 2, day: 1 });
  });

  it('soma dias atravessando anos', () => {
    expect(addDays(createGameDate(1, 12, 31), 1)).toEqual({ year: 2, month: 1, day: 1 });
  });

  it('avançar um ano inteiro retorna à mesma data no ano seguinte', () => {
    const start = createGameDate(3, 5, 10);
    expect(addDays(start, DAYS_PER_YEAR)).toEqual({ year: 4, month: 5, day: 10 });
  });

  it('toOrdinal é monotônico', () => {
    expect(toOrdinal(createGameDate(2, 1, 1))).toBeGreaterThan(toOrdinal(createGameDate(1, 12, 31)));
  });
});
