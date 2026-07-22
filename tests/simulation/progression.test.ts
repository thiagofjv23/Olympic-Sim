import { describe, expect, it } from 'vitest';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { Coach } from '@/domain/coach/Coach';
import {
  coachFactorFor,
  facilityFactorFor,
  progressAthlete,
} from '@/domain/progression/AthleteProgression';
import { retirementChance } from '@/domain/progression/Retirement';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { makeAthlete } from './fixtures';

const curve = DEFAULT_AGE_CURVE;

function young(age: number, ability = 40, potential = 85): Athlete {
  return {
    ...makeAthlete('dev'),
    age,
    abilities: { primary: ability, secondary: ability, tertiary: ability, quaternary: ability },
    hidden: { ...makeAthlete('dev').hidden, truePotential: potential, maturation: 'NORMAL' },
  };
}

const neutralInputs = { coachFactor: 1, facilityFactor: 1 };

describe('progressAthlete — desenvolvimento', () => {
  it('jovem evolui em direção ao potencial', () => {
    const before = young(18, 40, 85);
    const after = progressAthlete(before, curve, neutralInputs, DEFAULT_PROGRESSION);
    expect(after.abilities.primary).toBeGreaterThan(before.abilities.primary);
    expect(after.abilities.primary).toBeLessThanOrEqual(before.hidden.truePotential);
  });

  it('nunca ultrapassa o potencial real', () => {
    let athlete = young(18, 40, 70);
    for (let i = 0; i < 20; i++) {
      athlete = progressAthlete({ ...athlete, age: 18 }, curve, neutralInputs, DEFAULT_PROGRESSION);
    }
    expect(athlete.abilities.primary).toBeLessThanOrEqual(70 + 1e-6);
  });

  it('melhor treinador e infraestrutura aceleram a evolução', () => {
    const before = young(18, 40, 90);
    const slow = progressAthlete(before, curve, { coachFactor: 0.7, facilityFactor: 0.7 }, DEFAULT_PROGRESSION);
    const fast = progressAthlete(before, curve, { coachFactor: 1.4, facilityFactor: 1.4 }, DEFAULT_PROGRESSION);
    expect(fast.abilities.primary).toBeGreaterThan(slow.abilities.primary);
  });

  it('acumula experiência a cada temporada', () => {
    const before = young(18);
    const after = progressAthlete(before, curve, neutralInputs, DEFAULT_PROGRESSION);
    expect(after.attributes.experience).toBeGreaterThan(before.attributes.experience);
  });
});

describe('progressAthlete — declínio', () => {
  it('atleta veterano perde aptidão', () => {
    const before = young(35, 80, 90);
    const after = progressAthlete(before, curve, neutralInputs, DEFAULT_PROGRESSION);
    expect(after.abilities.primary).toBeLessThan(before.abilities.primary);
  });
});

describe('coachFactorFor / facilityFactorFor', () => {
  it('sem treinador o fator é reduzido', () => {
    expect(coachFactorFor(undefined, young(18), curve)).toBeLessThan(coachFactorFor(elite(), young(18), curve));
  });

  it('infraestrutura melhor gera fator maior', () => {
    expect(facilityFactorFor(90)).toBeGreaterThan(facilityFactorFor(30));
  });

  function elite(): Coach {
    return {
      id: 'c',
      name: 'C',
      sportId: 'athletics',
      coachingQuality: 95,
      youthDevelopment: 95,
      eliteDevelopment: 95,
      motivation: 90,
      reputation: 90,
    };
  }
});

describe('retirementChance', () => {
  it('é zero antes do declínio e cresce com a idade', () => {
    expect(retirementChance(young(25), curve, DEFAULT_RETIREMENT)).toBe(0);
    const early = retirementChance(young(32), curve, DEFAULT_RETIREMENT);
    const late = retirementChance(young(37), curve, DEFAULT_RETIREMENT);
    expect(late).toBeGreaterThan(early);
  });

  it('é certa na idade forçada', () => {
    expect(retirementChance(young(40), curve, DEFAULT_RETIREMENT)).toBe(1);
  });
});
