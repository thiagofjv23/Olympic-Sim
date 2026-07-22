import type { CompetitionResult } from '@/domain/competition/CompetitionEdition';

/** Contagem de medalhas de um país (ver glossário: OlympicMedal). */
export interface MedalTableRow {
  countryId: string;
  gold: number;
  silver: number;
  bronze: number;
}

/**
 * Monta o quadro de medalhas a partir dos resultados olímpicos, ordenado por ouro,
 * depois prata e bronze.
 */
export function buildMedalTable(results: CompetitionResult[]): MedalTableRow[] {
  const rows = new Map<string, MedalTableRow>();

  const rowFor = (countryId: string): MedalTableRow => {
    let row = rows.get(countryId);
    if (!row) {
      row = { countryId, gold: 0, silver: 0, bronze: 0 };
      rows.set(countryId, row);
    }
    return row;
  };

  for (const result of results) {
    for (const standing of result.standings) {
      if (standing.position === 1) rowFor(standing.countryId).gold++;
      else if (standing.position === 2) rowFor(standing.countryId).silver++;
      else if (standing.position === 3) rowFor(standing.countryId).bronze++;
    }
  }

  return [...rows.values()].sort(
    (a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze,
  );
}
