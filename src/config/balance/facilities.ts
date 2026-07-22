import type { ClubFacilities } from '@/domain/club/Club';

/** Instalação melhorável do clube (ver glossário: Instalação → Facility). */
export type FacilityKind = keyof ClubFacilities;

export const FACILITY_KINDS: readonly FacilityKind[] = ['training', 'recovery', 'recruitment'];

/**
 * Regra de melhoria de uma instalação: cada melhoria eleva o nível em `levelStep`
 * (respeitando o `maxLevel` — o **limite**), leva `durationSeasons` temporadas para
 * concluir (a **duração**) e custa `costPerTargetLevel` por ponto do nível-alvo (o
 * **custo**). O **efeito** de cada instalação está documentado abaixo.
 */
export interface FacilityUpgradeRule {
  /** Incremento de nível por melhoria concluída. */
  levelStep: number;
  /** Nível máximo (limite). */
  maxLevel: number;
  /** Temporadas até a melhoria concluir (duração). */
  durationSeasons: number;
  /** Custo por ponto do nível-alvo. */
  costPerTargetLevel: number;
}

export interface FacilitiesConfig {
  /** Treino: acelera a progressão (facilityFactor em AthleteProgression). */
  training: FacilityUpgradeRule;
  /** Recuperação: melhora o ganho de condição/moral entre temporadas. */
  recovery: FacilityUpgradeRule;
  /** Recrutamento: aumenta o peso do clube na captação da classe de jovens. */
  recruitment: FacilityUpgradeRule;
}

export const DEFAULT_FACILITIES: FacilitiesConfig = {
  training: { levelStep: 10, maxLevel: 100, durationSeasons: 1, costPerTargetLevel: 3_000 },
  recovery: { levelStep: 10, maxLevel: 100, durationSeasons: 1, costPerTargetLevel: 2_400 },
  recruitment: { levelStep: 10, maxLevel: 100, durationSeasons: 1, costPerTargetLevel: 2_600 },
};
