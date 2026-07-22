import { describe, expect, it } from 'vitest';
import { MarkEngine } from '@/domain/simulation/engines/MarkEngine';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { LONG_JUMP, RACE_100M, makeAthlete, withAbilityLevel } from './fixtures';

const CONTEXT = { competitionImportance: 0.4 };

describe('MarkEngine', () => {
  it('registra uma tentativa por rodada configurada', () => {
    const engine = new MarkEngine();
    const { rankings } = engine.simulate(
      LONG_JUMP,
      [makeAthlete('a')],
      CONTEXT,
      new SeededRandomGenerator(3),
    );
    expect(rankings[0].attempts).toHaveLength(LONG_JUMP.mark!.attempts);
  });

  it('a melhor marca é a maior tentativa quando maior é melhor', () => {
    const engine = new MarkEngine();
    const { rankings } = engine.simulate(
      LONG_JUMP,
      [makeAthlete('a')],
      CONTEXT,
      new SeededRandomGenerator(3),
    );
    expect(rankings[0].bestMark).toBe(Math.max(...rankings[0].attempts));
  });

  it('classifica a maior marca em primeiro', () => {
    const engine = new MarkEngine();
    const athletes = [
      withAbilityLevel(makeAthlete('weak'), 45),
      withAbilityLevel(makeAthlete('strong'), 90),
    ];
    const { rankings } = engine.simulate(LONG_JUMP, athletes, CONTEXT, new SeededRandomGenerator(5));
    expect(rankings[0].athleteId).toBe('strong');
    expect(rankings[0].bestMark).toBeGreaterThan(rankings[1].bestMark);
  });

  it('rejeita provas que não sejam de marca', () => {
    const engine = new MarkEngine();
    expect(() =>
      engine.simulate(RACE_100M, [makeAthlete('a')], CONTEXT, new SeededRandomGenerator(1)),
    ).toThrow();
  });
});
