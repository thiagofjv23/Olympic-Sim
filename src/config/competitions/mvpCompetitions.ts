import type {
  CompetitionTemplate,
  RankingPointsRule,
} from '@/domain/competition/CompetitionTemplate';

/**
 * Templates de competição do MVP (configuração).
 *
 * A tabela de pontos segue a sugestão da visão (seção 8.4).
 */

export const DEFAULT_POINTS_TABLE: readonly RankingPointsRule[] = [
  { position: 1, points: 12 },
  { position: 2, points: 9 },
  { position: 3, points: 7 },
  { position: 4, points: 5 },
  { position: 5, points: 4 },
  { position: 6, points: 3 },
  { position: 7, points: 2 },
  { position: 8, points: 1 },
];

export const MVP_COMPETITION_TEMPLATES: readonly CompetitionTemplate[] = [
  {
    id: 'national-championship',
    nameKey: 'competition.nationalChampionship',
    level: 'NATIONAL',
    format: 'DIRECT_FINAL',
    competitionPrestige: 45,
    entryFee: 500,
    maxParticipants: 8,
    maxAthletesPerCountry: 0,
    pointsTable: DEFAULT_POINTS_TABLE,
  },
  {
    id: 'world-championship',
    nameKey: 'competition.worldChampionship',
    level: 'WORLD',
    format: 'DIRECT_FINAL',
    competitionPrestige: 85,
    entryFee: 2000,
    maxParticipants: 8,
    maxAthletesPerCountry: 3,
    pointsTable: DEFAULT_POINTS_TABLE.map((rule) => ({ ...rule, points: rule.points * 2 })),
  },
  {
    id: 'world-combat-championship',
    nameKey: 'competition.worldCombatChampionship',
    level: 'WORLD',
    format: 'KNOCKOUT',
    competitionPrestige: 85,
    entryFee: 2000,
    maxParticipants: 16,
    maxAthletesPerCountry: 2,
    pointsTable: DEFAULT_POINTS_TABLE.map((rule) => ({ ...rule, points: rule.points * 2 })),
  },
];

const TEMPLATES_BY_ID = new Map(MVP_COMPETITION_TEMPLATES.map((t) => [t.id, t]));

export function competitionTemplateById(id: string): CompetitionTemplate | undefined {
  return TEMPLATES_BY_ID.get(id);
}
