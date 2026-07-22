import type { Athlete, SportAbilities } from '@/domain/athlete/Athlete';
import type { Coach } from '@/domain/coach/Coach';
import { declineFraction, growthFactor, type AgeCurve } from '@/domain/progression/AgeCurve';
import type { ProgressionConfig } from '@/config/balance/progression';
import { clamp } from '@/shared/math/clamp';

/** Fatores externos que aceleram (ou não) o desenvolvimento do atleta. */
export interface ProgressionInputs {
  /** Fator do treinador (~0,6–1,4); 1 é neutro, ausência de treinador reduz. */
  coachFactor: number;
  /** Fator da infraestrutura de treino (~0,6–1,4). */
  facilityFactor: number;
}

const ABILITY_KEYS: readonly (keyof SportAbilities)[] = [
  'primary',
  'secondary',
  'tertiary',
  'quaternary',
];

/**
 * Fator do treinador para um atleta, combinando qualidade técnica com a vertente
 * de desenvolvimento relevante (jovens antes do auge, elite depois).
 */
export function coachFactorFor(
  coach: Coach | undefined,
  athlete: Athlete,
  curve: AgeCurve,
): number {
  if (!coach) return 0.7; // sem treinador, desenvolvimento reduzido
  const relevantDevelopment =
    athlete.age < curve.peakStart ? coach.youthDevelopment : coach.eliteDevelopment;
  const blended = (coach.coachingQuality * 0.5 + relevantDevelopment * 0.5) / 100;
  return 0.6 + blended * 0.8;
}

/** Fator da instalação de treino (0–100) para a progressão. */
export function facilityFactorFor(trainingLevel: number): number {
  return 0.6 + (trainingLevel / 100) * 0.8;
}

/**
 * Aplica uma temporada de progressão ao atleta, retornando uma cópia atualizada.
 *
 * Antes do auge, cada aptidão avança na direção do potencial real; a partir do
 * declínio, as aptidões caem uma fração crescente. A idade não é alterada aqui.
 */
export function progressAthlete(
  athlete: Athlete,
  curve: AgeCurve,
  inputs: ProgressionInputs,
  config: ProgressionConfig,
): Athlete {
  const growth = growthFactor(athlete.age, curve);
  const decline = declineFraction(athlete.age, curve);
  const maturation = config.maturationMultiplier[athlete.hidden.maturation];
  const moraleFactor = 0.85 + (athlete.attributes.morale / 100) * 0.3;

  const abilities = { ...athlete.abilities };
  for (const key of ABILITY_KEYS) {
    const current = abilities[key];
    if (decline > 0) {
      abilities[key] = clamp(current - current * decline, 1, 100);
      continue;
    }
    const gap = athlete.hidden.truePotential - current;
    if (gap <= 0 || growth === 0) continue;
    const gain =
      config.developmentRate *
      gap *
      growth *
      inputs.coachFactor *
      inputs.facilityFactor *
      moraleFactor *
      maturation;
    abilities[key] = clamp(current + gain, 1, 100);
  }

  return {
    ...athlete,
    abilities,
    attributes: {
      ...athlete.attributes,
      experience: clamp(
        athlete.attributes.experience + config.experiencePerSeason,
        0,
        100,
      ),
    },
  };
}
