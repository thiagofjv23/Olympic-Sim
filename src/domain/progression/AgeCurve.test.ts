import { describe, expect, it } from 'vitest';
import { declineFraction, growthFactor } from './AgeCurve';
import { DEFAULT_AGE_CURVE } from '@/config/balance/progression';

const curve = DEFAULT_AGE_CURVE;

describe('growthFactor', () => {
  it('é zero antes do início do desenvolvimento', () => {
    expect(growthFactor(curve.developmentStart - 1, curve)).toBe(0);
  });

  it('é maior na juventude do que perto do auge', () => {
    expect(growthFactor(19, curve)).toBeGreaterThan(growthFactor(29, curve));
  });

  it('é zero a partir do fim do auge', () => {
    expect(growthFactor(curve.peakEnd, curve)).toBe(0);
  });
});

describe('declineFraction', () => {
  it('é zero antes do início do declínio', () => {
    expect(declineFraction(curve.declineStart - 1, curve)).toBe(0);
  });

  it('cresce a cada ano de declínio', () => {
    expect(declineFraction(curve.declineStart + 3, curve)).toBeGreaterThan(
      declineFraction(curve.declineStart, curve),
    );
  });
});
