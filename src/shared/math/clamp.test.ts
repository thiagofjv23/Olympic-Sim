import { describe, expect, it } from 'vitest';
import { clamp } from './clamp';

describe('clamp', () => {
  it('mantém valores dentro do intervalo', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('limita abaixo do mínimo', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  it('limita acima do máximo', () => {
    expect(clamp(42, 0, 10)).toBe(10);
  });

  it('lança erro quando min > max', () => {
    expect(() => clamp(1, 10, 0)).toThrow(RangeError);
  });
});
