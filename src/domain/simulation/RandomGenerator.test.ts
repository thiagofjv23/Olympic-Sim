import { describe, expect, it } from 'vitest';
import { SeededRandomGenerator } from './RandomGenerator';

describe('SeededRandomGenerator', () => {
  it('produz a mesma sequência para a mesma seed (reprodutível)', () => {
    const a = new SeededRandomGenerator(12345);
    const b = new SeededRandomGenerator(12345);

    const seqA = Array.from({ length: 10 }, () => a.next());
    const seqB = Array.from({ length: 10 }, () => b.next());

    expect(seqA).toEqual(seqB);
  });

  it('produz sequências diferentes para seeds diferentes', () => {
    const a = new SeededRandomGenerator(1);
    const b = new SeededRandomGenerator(2);

    expect(a.next()).not.toBe(b.next());
  });

  it('next() retorna valores em [0, 1)', () => {
    const rng = new SeededRandomGenerator(42);
    for (let i = 0; i < 1000; i++) {
      const value = rng.next();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('nextInt() respeita os limites inclusivos', () => {
    const rng = new SeededRandomGenerator(7);
    for (let i = 0; i < 1000; i++) {
      const value = rng.nextInt(3, 6);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(6);
      expect(Number.isInteger(value)).toBe(true);
    }
  });

  it('nextInt() lança erro quando max < min', () => {
    const rng = new SeededRandomGenerator(1);
    expect(() => rng.nextInt(5, 1)).toThrow(RangeError);
  });

  it('normal() aproxima a média e o desvio padrão informados', () => {
    const rng = new SeededRandomGenerator(2024);
    const samples = Array.from({ length: 50000 }, () => rng.normal(100, 15));

    const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
    const variance =
      samples.reduce((sum, v) => sum + (v - mean) ** 2, 0) / samples.length;
    const stdDev = Math.sqrt(variance);

    expect(mean).toBeGreaterThan(99);
    expect(mean).toBeLessThan(101);
    expect(stdDev).toBeGreaterThan(14);
    expect(stdDev).toBeLessThan(16);
  });
});
