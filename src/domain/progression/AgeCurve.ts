import { clamp } from '@/shared/math/clamp';

/**
 * Curva de idade de um esporte: define quando o atleta se desenvolve, atinge o
 * auge (ver glossário: Auge → PeakPeriod) e entra em declínio (Decline).
 */
export interface AgeCurve {
  developmentStart: number;
  rapidGrowthStart: number;
  peakStart: number;
  peakEnd: number;
  declineStart: number;
  /** Fração perdida por ano, crescente, durante o declínio. */
  declineRate: number;
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * clamp(t, 0, 1);
}

/**
 * Fator de crescimento (0–1): quão rápido o atleta fecha a distância até o
 * potencial. Alto na juventude, decrescente até o auge, zero depois.
 */
export function growthFactor(age: number, curve: AgeCurve): number {
  if (age < curve.developmentStart) return 0;
  if (age < curve.rapidGrowthStart) {
    return lerp(0.5, 1, (age - curve.developmentStart) / (curve.rapidGrowthStart - curve.developmentStart));
  }
  if (age < curve.peakStart) {
    return lerp(1, 0.4, (age - curve.rapidGrowthStart) / (curve.peakStart - curve.rapidGrowthStart));
  }
  if (age < curve.peakEnd) {
    return lerp(0.4, 0, (age - curve.peakStart) / (curve.peakEnd - curve.peakStart));
  }
  return 0;
}

/**
 * Fração de declínio (0+): quanto da aptidão atual é perdido nesta temporada.
 * Zero antes do início do declínio; cresce a cada ano depois.
 */
export function declineFraction(age: number, curve: AgeCurve): number {
  if (age < curve.declineStart) return 0;
  const yearsIntoDecline = age - curve.declineStart + 1;
  return clamp(curve.declineRate * yearsIntoDecline, 0, 0.2);
}
