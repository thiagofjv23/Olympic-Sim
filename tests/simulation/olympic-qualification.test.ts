import { describe, expect, it } from 'vitest';
import {
  OlympicQualificationService,
  meetsStandard,
  type OlympicQualificationConfig,
  type QualificationCandidate,
} from '@/domain/olympics/OlympicQualification';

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
