/**
 * Edição de competição e seus resultados (ver glossário: Edição de competição →
 * CompetitionEdition; Inscrição → CompetitionEntry).
 *
 * No MVP, uma edição corresponde à disputa de uma única Prova. Competições que
 * reúnem várias provas poderão agregar edições no futuro.
 */

/** Inscrição de um atleta em uma edição. */
export interface CompetitionEntry {
  athleteId: string;
  countryId: string;
}

/** Colocação de um atleta no resultado final. */
export interface CompetitionStanding {
  position: number;
  athleteId: string;
  countryId: string;
  /** Marca de tempo, distância ou pontos, quando aplicável. */
  value?: number;
}

/** Confronto de chave (para o formato KNOCKOUT). */
export interface BracketMatchup {
  round: number;
  athleteAId: string;
  athleteBId: string | null;
  winnerId: string;
}

export interface CompetitionResult {
  editionId: string;
  eventId: string;
  standings: CompetitionStanding[];
  /** Confrontos disputados, presente apenas em formatos eliminatórios. */
  bracket?: BracketMatchup[];
}

export interface CompetitionEdition {
  id: string;
  templateId: string;
  eventId: string;
  season: number;
  entries: CompetitionEntry[];
}
