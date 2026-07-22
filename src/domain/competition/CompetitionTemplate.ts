/**
 * Template de competição: configuração reutilizável das regras gerais de uma
 * Competição (ver glossário: Template de competição → CompetitionTemplate).
 */

/** Nível hierárquico de uma competição. */
export type CompetitionLevel =
  | 'LOCAL'
  | 'REGIONAL'
  | 'NATIONAL'
  | 'CONTINENTAL'
  | 'WORLD'
  | 'OLYMPIC';

/**
 * Formato de competição. No MVP:
 * - `DIRECT_FINAL`: todos os participantes disputam diretamente (corridas e marcas);
 * - `KNOCKOUT`: chave eliminatória de confrontos diretos (duelos).
 */
export type CompetitionFormat = 'DIRECT_FINAL' | 'KNOCKOUT';

/** Regra de pontos de ranking por colocação. */
export interface RankingPointsRule {
  position: number;
  points: number;
}

export interface CompetitionTemplate {
  id: string;
  nameKey: string;
  level: CompetitionLevel;
  format: CompetitionFormat;
  /** Prestígio/importância (0–100); também define a pressão na simulação. */
  competitionPrestige: number;
  entryFee: number;
  maxParticipants: number;
  /** Máximo de atletas por país (0 = sem limite). */
  maxAthletesPerCountry: number;
  /** Tabela de pontos de ranking por colocação. */
  pointsTable: readonly RankingPointsRule[];
}

/** Importância da competição (0–1) usada pela simulação, derivada do prestígio. */
export function competitionImportanceOf(template: CompetitionTemplate): number {
  return template.competitionPrestige / 100;
}

/** Pontos de ranking atribuídos a uma colocação (0 se fora da tabela). */
export function rankingPointsFor(template: CompetitionTemplate, position: number): number {
  return template.pointsTable.find((rule) => rule.position === position)?.points ?? 0;
}
