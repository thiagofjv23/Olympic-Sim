import { describe, expect, it } from 'vitest';
import {
  OlympicQualificationService,
  markWithinQualificationWindow,
  meetsStandard,
  type OlympicQualificationConfig,
  type QualificationCandidate,
} from '@/domain/olympics/OlympicQualification';
import { createGameDate } from '@/shared/dates/GameDate';

const config: OlympicQualificationConfig = {
  eventId: '100m-male',
  standardSlots: 2,
  rankingSlots: 3,
  continentalSlots: 2,
  universalitySlots: 1,
  maxAthletesPerCountry: 2,
  qualificationStandard: 10.0,
  higherIsBetter: false, // tempo: menor é melhor
};

function cand(
  id: string,
  countryId: string,
  continentId: string,
  rankingPosition: number,
  bestMark?: number,
): QualificationCandidate {
  return { athleteId: id, countryId, continentId, rankingPosition, bestMark };
}

describe('meetsStandard', () => {
  it('respeita a direção da prova', () => {
    expect(meetsStandard(9.9, 10.0, false)).toBe(true); // tempo menor cumpre
    expect(meetsStandard(10.1, 10.0, false)).toBe(false);
    expect(meetsStandard(8.5, 8.0, true)).toBe(true); // marca maior cumpre
    expect(meetsStandard(undefined, 10, false)).toBe(false);
  });
});

describe('markWithinQualificationWindow (janela classificatória)', () => {
  const windowConfig = {
    qualificationStartDate: createGameDate(2, 1, 1),
    qualificationEndDate: createGameDate(4, 12, 31),
  };

  it('aceita marca exatamente na abertura da janela', () => {
    expect(markWithinQualificationWindow(createGameDate(2, 1, 1), windowConfig)).toBe(true);
  });

  it('aceita marca exatamente no encerramento da janela', () => {
    expect(markWithinQualificationWindow(createGameDate(4, 12, 31), windowConfig)).toBe(true);
  });

  it('rejeita marca anterior à abertura', () => {
    expect(markWithinQualificationWindow(createGameDate(1, 12, 31), windowConfig)).toBe(false);
  });

  it('rejeita marca posterior ao encerramento', () => {
    expect(markWithinQualificationWindow(createGameDate(5, 1, 1), windowConfig)).toBe(false);
  });

  it('rejeita quando a janela existe mas a marca não tem data', () => {
    expect(markWithinQualificationWindow(undefined, windowConfig)).toBe(false);
  });

  it('mantém comportamento retrocompatível sem janela configurada', () => {
    expect(markWithinQualificationWindow(undefined, {})).toBe(true);
    expect(markWithinQualificationWindow(createGameDate(99, 6, 1), {})).toBe(true);
  });
});

describe('OlympicQualificationService — validação explícita da janela no índice', () => {
  const service = new OlympicQualificationService();
  const windowed: OlympicQualificationConfig = {
    ...config,
    standardSlots: 1,
    rankingSlots: 0,
    continentalSlots: 0,
    universalitySlots: 0,
    qualificationStartDate: createGameDate(2, 1, 1),
    qualificationEndDate: createGameDate(4, 12, 31),
  };

  it('classifica por índice quando a marca está dentro da janela', () => {
    const inWindow: QualificationCandidate = {
      athleteId: 'a',
      countryId: 'BRA',
      continentId: 'america',
      rankingPosition: 1,
      bestMark: 9.5,
      bestMarkDate: createGameDate(3, 6, 1),
    };
    const qualified = service.qualify(windowed, [inWindow]);
    expect(qualified.map((q) => q.athleteId)).toEqual(['a']);
    expect(qualified[0]?.method).toBe('STANDARD');
  });

  it('não classifica por índice quando a marca (melhor) está fora da janela', () => {
    const outOfWindow: QualificationCandidate = {
      athleteId: 'a',
      countryId: 'BRA',
      continentId: 'america',
      rankingPosition: 1,
      bestMark: 9.0, // marca ainda melhor, mas fora da janela
      bestMarkDate: createGameDate(1, 6, 1),
    };
    const qualified = service.qualify(windowed, [outOfWindow]);
    expect(qualified).toHaveLength(0);
  });
});

describe('OlympicQualificationService', () => {
  it('classifica por índice, depois ranking', () => {
    const service = new OlympicQualificationService();
    const candidates = [
      cand('a', 'BRA', 'america', 1, 9.8),
      cand('b', 'USA', 'america', 2, 9.9),
      cand('c', 'GER', 'europe', 3, 10.5),
      cand('d', 'KEN', 'africa', 4, 10.6),
    ];
    const qualified = service.qualify(config, candidates);
    const byId = new Map(qualified.map((q) => [q.athleteId, q.method]));
    expect(byId.get('a')).toBe('STANDARD');
    expect(byId.get('b')).toBe('STANDARD');
    expect(byId.get('c')).toBe('RANKING');
  });

  it('respeita o limite por país', () => {
    const service = new OlympicQualificationService();
    const candidates = [
      cand('a', 'USA', 'america', 1, 9.7),
      cand('b', 'USA', 'america', 2, 9.8),
      cand('c', 'USA', 'america', 3, 9.9), // 3º dos EUA não deve entrar (limite 2)
      cand('d', 'GER', 'europe', 4, 10.4),
    ];
    const qualified = service.qualify(config, candidates);
    const usa = qualified.filter((q) => q.countryId === 'USA');
    expect(usa).toHaveLength(2);
    expect(qualified.some((q) => q.athleteId === 'c')).toBe(false);
  });

  it('dá vaga continental a continentes sem representação', () => {
    const service = new OlympicQualificationService();
    // Vagas de ranking escassas: a Ásia só entra pela cota continental.
    const scarce = { ...config, rankingSlots: 1, continentalSlots: 2 };
    const candidates = [
      cand('a', 'USA', 'america', 1, 9.7),
      cand('b', 'USA', 'america', 2, 9.8),
      cand('c', 'GER', 'europe', 3, 10.4),
      cand('d', 'JPN', 'asia', 20, 11.0),
    ];
    const qualified = service.qualify(scarce, candidates);
    const jpn = qualified.find((q) => q.athleteId === 'd');
    expect(jpn?.method).toBe('CONTINENTAL');
  });

  it('concede universalidade a país ainda sem classificados', () => {
    const service = new OlympicQualificationService();
    const smallConfig = { ...config, rankingSlots: 1, continentalSlots: 0 };
    const candidates = [
      cand('a', 'USA', 'america', 1, 9.7),
      cand('b', 'USA', 'america', 2, 9.8),
      cand('c', 'BRA', 'america', 3, 10.4),
      cand('d', 'FIJI', 'oceania', 30, 12.0),
    ];
    const qualified = service.qualify(smallConfig, candidates);
    const fiji = qualified.find((q) => q.athleteId === 'd');
    expect(fiji?.method).toBe('UNIVERSALITY');
  });

  it('não classifica o mesmo atleta duas vezes', () => {
    const service = new OlympicQualificationService();
    const candidates = [cand('a', 'BRA', 'america', 1, 9.5)];
    const qualified = service.qualify(config, candidates);
    expect(qualified.filter((q) => q.athleteId === 'a')).toHaveLength(1);
  });
});
