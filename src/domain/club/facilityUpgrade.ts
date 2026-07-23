import type { FacilityUpgradeRule } from '@/config/balance/facilities';

/**
 * Regras puras de melhoria de instalação. A melhoria **nunca** é aplicada de forma
 * instantânea nem gratuita: tem custo (`upgradeCost`), nível-alvo limitado
 * (`nextTargetLevel`, nunca acima de `maxLevel`) e duração (a instalação só sobe de
 * nível quando a melhoria conclui, ver `FacilityUpgrade.seasonsRemaining`).
 */

/** Próximo nível-alvo ao melhorar a partir de `currentLevel` (respeita o limite). */
export function nextTargetLevel(currentLevel: number, rule: FacilityUpgradeRule): number {
  return Math.min(currentLevel + rule.levelStep, rule.maxLevel);
}

/** Já atingiu o limite (não há melhoria possível)? */
export function isAtMaxLevel(currentLevel: number, rule: FacilityUpgradeRule): boolean {
  return currentLevel >= rule.maxLevel;
}

/** Custo de uma melhoria até `targetLevel` (cresce com o nível-alvo). */
export function upgradeCost(targetLevel: number, rule: FacilityUpgradeRule): number {
  return Math.round(targetLevel * rule.costPerTargetLevel);
}
