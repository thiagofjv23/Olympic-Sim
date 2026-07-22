import { describe, expect, it } from 'vitest';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { AttributeWeights } from '@/domain/competition/SportEvent';
import {
  conditionModifier,
  luckAmplitude,
  moraleModifier,
  pressureModifier,
  pressureResistance,
  starBonus,
  technicalStrength,
} from './performance';

const EVEN_WEIGHTS: AttributeWeights = {
  primary: 0.25,
  secondary: 0.25,
  tertiary: 0.25,
  quaternary: 0.25,
};

function baseAthlete(overrides: Partial<Athlete> = {}): Athlete {
  return {
    id: 'a1',
    name: 'Teste',
    countryId: 'BR',
    sportId: 'athletics',
    gender: 'MALE',
    age: 24,
    attributes: { experience: 50, morale: 50, consistency: 50, condition: 50 },
    abilities: { primary: 80, secondary: 80, tertiary: 80, quaternary: 80 },
    estimatedPotential: 80,
    hidden: {
      truePotential: 85,
      maturation: 'NORMAL',
      longevity: 50,
      ambition: 50,
      starFactor: 0,
    },
    ...overrides,
  };
}

describe('technicalStrength', () => {
  it('com pesos somando 1, mantém a escala das aptidões', () => {
    expect(technicalStrength({ primary: 80, secondary: 80, tertiary: 80, quaternary: 80 }, EVEN_WEIGHTS)).toBe(80);
  });

  it('pondera cada aptidão pelo seu peso', () => {
    const value = technicalStrength(
      { primary: 100, secondary: 0, tertiary: 0, quaternary: 0 },
      { primary: 0.4, secondary: 0.3, tertiary: 0.2, quaternary: 0.1 },
    );
    expect(value).toBeCloseTo(40);
  });
});

describe('moraleModifier', () => {
  it('mapeia moral 0/50/100 para ~0,97/1,00/1,03', () => {
    expect(moraleModifier(0)).toBeCloseTo(0.97, 3);
    expect(moraleModifier(50)).toBeCloseTo(1.0, 2);
    expect(moraleModifier(100)).toBeCloseTo(1.03, 2);
  });
});

describe('conditionModifier', () => {
  it('mapeia condição 0/100 para 0,90/1,00', () => {
    expect(conditionModifier(0)).toBeCloseTo(0.9, 3);
    expect(conditionModifier(100)).toBeCloseTo(1.0, 3);
  });
});

describe('pressureResistance', () => {
  it('combina constância, experiência e estrela', () => {
    const athlete = baseAthlete({
      attributes: { experience: 100, morale: 50, consistency: 100, condition: 50 },
      hidden: { ...baseAthlete().hidden, starFactor: 100 },
    });
    // 100*0.65 + 100*0.35 + 20 = 120
    expect(pressureResistance(athlete)).toBeCloseTo(120);
  });
});

describe('pressureModifier', () => {
  it('não penaliza quando a importância é zero', () => {
    expect(pressureModifier(0, 0)).toBe(1);
  });

  it('penaliza mais quem tem baixa resistência em competição importante', () => {
    const weak = pressureModifier(1, 0);
    const strong = pressureModifier(1, 100);
    expect(weak).toBeLessThan(strong);
    expect(strong).toBeCloseTo(1);
  });
});

describe('luckAmplitude', () => {
  it('diminui conforme a constância aumenta', () => {
    expect(luckAmplitude(20)).toBeCloseTo(0.0672, 4);
    expect(luckAmplitude(100)).toBeCloseTo(0.016, 4);
    expect(luckAmplitude(20)).toBeGreaterThan(luckAmplitude(100));
  });
});

describe('starBonus', () => {
  it('é zero sem estrela e positivo em finais para atletas estrela', () => {
    expect(starBonus(baseAthlete(), 1)).toBe(0);
    const star = baseAthlete({ hidden: { ...baseAthlete().hidden, starFactor: 100 } });
    expect(starBonus(star, 1)).toBeGreaterThan(0);
    expect(starBonus(star, 0)).toBe(0);
  });
});
