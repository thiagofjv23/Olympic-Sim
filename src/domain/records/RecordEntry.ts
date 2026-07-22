import type { GameDate } from '@/shared/dates/GameDate';

/**
 * Recorde e seu escopo (ver glossário: Recorde → RecordEntry; Escopo → RecordScope).
 */
export type RecordScopeType = 'PERSONAL' | 'CLUB' | 'COUNTRY' | 'CONTINENT' | 'WORLD';

export interface RecordEntry {
  id: string;
  eventId: string;
  scopeType: RecordScopeType;
  /** Id do dono do escopo (atleta, clube, país, continente) ou 'world'. */
  scopeId: string;
  holderAthleteId: string;
  clubIdAtTheTime: string;
  countryIdAtTheTime: string;
  value: number;
  unit: string;
  achievedAt: GameDate;
  competitionEditionId: string;
  /** Recorde anterior que este superou (histórico). */
  previousRecordId?: string;
  isActive: boolean;
}

/** Quebra de recorde: o novo registro e o que foi superado (se havia). */
export interface RecordBreak {
  record: RecordEntry;
  previous?: RecordEntry;
}

/** Uma marca `candidate` é melhor que `current`, conforme a direção da prova. */
export function isBetterMark(candidate: number, current: number, higherIsBetter: boolean): boolean {
  return higherIsBetter ? candidate > current : candidate < current;
}
