import { describe, expect, it } from 'vitest';
import { RaceEngine } from '@/domain/simulation/engines/RaceEngine';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { LONG_JUMP, RACE_100M, makeAthlete, withAbilityLevel } from './fixtures';

const CONTEXT = { competitionImportance: 0.5 };

describe('RaceEngine', () => {
  it('classifica os atletas do menor para o maior tempo', () => {
    const engine = new RaceEngine();
    const athletes = [
      withAbilityLevel(makeAthlete('slow'), 40),
      withAbilityLevel(makeAthlete('fast'), 90),
    ];
    const result = engine.simulate(RACE_100M, athletes, CONTEXT, new SeededRandomGenerator(1));

    expect(result.rankings[0].time).toBeLessThan(result.rankings[1].time);
    expect(result.rankings[0].athleteId).toBe('fast');
  });

  it('produz tempos numa faixa esportiva plausível', () => {
    const engine = new RaceEngine();
    const elite = [withAbilityLevel(makeAthlete('elite'), 92)];
    const { rankings } = engine.simulate(RACE_100M, elite, CONTEXT, new SeededRandomGenerator(9));
    expect(rankings[0].time).toBeGreaterThan(9);
    expect(rankings[0].time).toBeLessThan(11);
  });

  it('é reprodutível para a mesma seed', () => {
    const engine = new RaceEngine();
    const athletes = [makeAthlete('a'), makeAthlete('b'), makeAthlete('c')];
    const a = engine.simulate(RACE_100M, athletes, CONTEXT, new SeededRandomGenerator(123));
    const b = engine.simulate(RACE_100M, athletes, CONTEXT, new SeededRandomGenerator(123));
    expect(a).toEqual(b);
  });

  it('rejeita provas que não sejam de corrida', () => {
    const engine = new RaceEngine();
    expect(() =>
      engine.simulate(LONG_JUMP, [makeAthlete('a')], CONTEXT, new SeededRandomGenerator(1)),
    ).toThrow();
  });
});
