import { describe, expect, it } from 'vitest';
import { RaceEngine } from '@/domain/simulation/engines/RaceEngine';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import {
  computeFinalPerformance,
  type SimulationContext,
} from '@/domain/simulation/formulas/performance';
import { RACE_100M, makeAthlete, withAbilityLevel } from './fixtures';

const CONTEXT: SimulationContext = { competitionImportance: 0.8 };

function stdDev(values: number[]): number {
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

describe('propriedades estatísticas da simulação', () => {
  it('o favorito vence a maioria das vezes, mas há zebras', () => {
    const engine = new RaceEngine();
    const strong = withAbilityLevel(makeAthlete('strong'), 68);
    const weak = withAbilityLevel(makeAthlete('weak'), 60);

    const runs = 500;
    let strongWins = 0;
    for (let seed = 0; seed < runs; seed++) {
      const { rankings } = engine.simulate(
        RACE_100M,
        [strong, weak],
        CONTEXT,
        new SeededRandomGenerator(seed),
      );
      if (rankings[0].athleteId === 'strong') strongWins++;
    }

    const winRate = strongWins / runs;
    expect(winRate).toBeGreaterThan(0.6); // favorito domina
    expect(winRate).toBeLessThan(0.98); // mas zebras acontecem
  });

  it('menor constância produz maior variação nos resultados', () => {
    const inconsistent = { ...makeAthlete('lo'), attributes: { experience: 50, morale: 50, consistency: 20, condition: 50 } };
    const consistent = { ...makeAthlete('hi'), attributes: { experience: 50, morale: 50, consistency: 90, condition: 50 } };

    const runs = 2000;
    const loSamples: number[] = [];
    const hiSamples: number[] = [];
    for (let seed = 0; seed < runs; seed++) {
      loSamples.push(computeFinalPerformance(inconsistent, RACE_100M.weights, CONTEXT, new SeededRandomGenerator(seed)));
      hiSamples.push(computeFinalPerformance(consistent, RACE_100M.weights, CONTEXT, new SeededRandomGenerator(seed)));
    }

    expect(stdDev(loSamples)).toBeGreaterThan(stdDev(hiSamples));
  });

  it('a Estrela protege contra o azar e melhora a atuação em finais', () => {
    const base = { ...makeAthlete('base'), attributes: { experience: 50, morale: 50, consistency: 30, condition: 50 } };
    const plain = { ...base, hidden: { ...base.hidden, starFactor: 0 } };
    const star = { ...base, hidden: { ...base.hidden, starFactor: 90 } };

    const runs = 1000;
    let plainSum = 0;
    let starSum = 0;
    for (let seed = 0; seed < runs; seed++) {
      // Mesma seed nos dois geradores → mesmo sorteio de sorte, isolando o efeito da Estrela.
      const pPlain = computeFinalPerformance(plain, RACE_100M.weights, CONTEXT, new SeededRandomGenerator(seed));
      const pStar = computeFinalPerformance(star, RACE_100M.weights, CONTEXT, new SeededRandomGenerator(seed));
      // Para qualquer sorteio, a Estrela nunca deixa o atleta pior.
      expect(pStar).toBeGreaterThanOrEqual(pPlain - 1e-9);
      plainSum += pPlain;
      starSum += pStar;
    }

    expect(starSum / runs).toBeGreaterThan(plainSum / runs);
  });
});
