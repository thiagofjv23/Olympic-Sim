import { describe, expect, it } from 'vitest';
import { DuelEngine } from '@/domain/simulation/engines/DuelEngine';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { RACE_100M, TAEKWONDO, makeAthlete, withAbilityLevel } from './fixtures';

const CONTEXT = { competitionImportance: 0.6 };

describe('DuelEngine', () => {
  it('disputa o número de rounds configurado', () => {
    const engine = new DuelEngine();
    const result = engine.simulate(
      TAEKWONDO,
      makeAthlete('a'),
      makeAthlete('b'),
      CONTEXT,
      new SeededRandomGenerator(2),
    );
    expect(result.rounds).toHaveLength(TAEKWONDO.duel!.rounds);
    expect(result.scoreA + result.scoreB).toBeLessThanOrEqual(TAEKWONDO.duel!.rounds);
  });

  it('define um vencedor consistente com o placar', () => {
    const engine = new DuelEngine();
    const result = engine.simulate(
      TAEKWONDO,
      withAbilityLevel(makeAthlete('champion'), 95),
      withAbilityLevel(makeAthlete('rookie'), 40),
      CONTEXT,
      new SeededRandomGenerator(11),
    );
    expect(result.winnerId).toBe('champion');
    expect(result.scoreA).toBeGreaterThanOrEqual(result.scoreB);
  });

  it('é reprodutível para a mesma seed', () => {
    const engine = new DuelEngine();
    const a = engine.simulate(TAEKWONDO, makeAthlete('a'), makeAthlete('b'), CONTEXT, new SeededRandomGenerator(7));
    const b = engine.simulate(TAEKWONDO, makeAthlete('a'), makeAthlete('b'), CONTEXT, new SeededRandomGenerator(7));
    expect(a).toEqual(b);
  });

  it('rejeita provas que não sejam de duelo', () => {
    const engine = new DuelEngine();
    expect(() =>
      engine.simulate(RACE_100M, makeAthlete('a'), makeAthlete('b'), CONTEXT, new SeededRandomGenerator(1)),
    ).toThrow();
  });
});
