/**
 * Ranking e suas entradas (ver glossário: Ranking → Ranking; Entrada de ranking →
 * RankingEntry).
 */

export type RankingScope = 'WORLD' | 'NATIONAL' | 'CONTINENTAL';

export interface RankingEntry {
  athleteId: string;
  countryId: string;
  rankingPoints: number;
  rankingPosition: number;
}

export interface Ranking {
  eventId: string;
  scope: RankingScope;
  /** Restrição do escopo (ex.: countryId para ranking nacional), se houver. */
  scopeId?: string;
  entries: RankingEntry[];
}
