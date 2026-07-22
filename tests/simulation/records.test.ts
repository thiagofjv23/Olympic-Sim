import { describe, expect, it } from 'vitest';
import { RecordBook, type PerformanceRecordInput } from '@/domain/records/RecordBook';
import { IdFactory } from '@/shared/ids/IdFactory';

const date = { year: 1, month: 1, day: 1 };

function perf(overrides: Partial<PerformanceRecordInput> = {}): PerformanceRecordInput {
  return {
    eventId: '100m-male',
    unit: 's',
    higherIsBetter: false,
    value: 10.0,
    athleteId: 'ath-1',
    clubId: 'club-1',
    countryId: 'BRA',
    continentId: 'america',
    competitionEditionId: 'ed-1',
    achievedAt: date,
    ...overrides,
  };
}

describe('RecordBook', () => {
  it('a primeira performance estabelece recordes em todos os escopos', () => {
    const book = new RecordBook(new IdFactory());
    const breaks = book.registerPerformance(perf());
    const scopes = breaks.map((b) => b.record.scopeType).sort();
    expect(scopes).toEqual(['CLUB', 'CONTINENT', 'COUNTRY', 'PERSONAL', 'WORLD']);
  });

  it('uma marca pior não quebra recorde (tempo: menor é melhor)', () => {
    const book = new RecordBook(new IdFactory());
    book.registerPerformance(perf({ value: 10.0 }));
    const breaks = book.registerPerformance(perf({ value: 10.5 }));
    expect(breaks).toHaveLength(0);
  });

  it('uma marca melhor quebra o recorde e preserva o anterior no histórico', () => {
    const book = new RecordBook(new IdFactory());
    book.registerPerformance(perf({ value: 10.0 }));
    const breaks = book.registerPerformance(perf({ value: 9.8, athleteId: 'ath-2' }));

    const worldBreak = breaks.find((b) => b.record.scopeType === 'WORLD')!;
    expect(worldBreak.previous).toBeDefined();
    expect(worldBreak.previous!.isActive).toBe(false);
    expect(worldBreak.record.isActive).toBe(true);
    expect(worldBreak.record.previousRecordId).toBe(worldBreak.previous!.id);

    const active = book.getActive('WORLD', 'world', '100m-male')!;
    expect(active.value).toBe(9.8);
    expect(active.holderAthleteId).toBe('ath-2');
    expect(book.history('WORLD', 'world', '100m-male')).toHaveLength(2);
  });

  it('respeita a direção quando maior é melhor (marcas)', () => {
    const book = new RecordBook(new IdFactory());
    book.registerPerformance(perf({ higherIsBetter: true, value: 8.0, unit: 'm' }));
    const worse = book.registerPerformance(perf({ higherIsBetter: true, value: 7.5, unit: 'm' }));
    const better = book.registerPerformance(perf({ higherIsBetter: true, value: 8.4, unit: 'm' }));
    expect(worse).toHaveLength(0);
    expect(better.length).toBeGreaterThan(0);
  });
});
