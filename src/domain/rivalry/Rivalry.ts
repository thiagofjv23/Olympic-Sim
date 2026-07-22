/**
 * Rivalidade entre dois atletas (ver glossário: Rivalidade → Rivalry).
 */
export interface Rivalry {
  id: string;
  /** Ids ordenados, para uma chave estável do par. */
  athleteAId: string;
  athleteBId: string;
  rivalryScore: number;
  encounters: number;
  isActive: boolean;
  /** Vencedor do último encontro, para detectar alternância. */
  lastWinnerId?: string;
}

/** Tipo de encontro, que define a pontuação-base da rivalidade. */
export type EncounterStage = 'COMMON' | 'SEMIFINAL' | 'FINAL' | 'MAJOR_FINAL';

export interface EncounterContext {
  stage: EncounterStage;
  /** Vencedor do encontro, ou `null` em empate. */
  winnerId: string | null;
  /** Se a diferença entre os dois foi mínima. */
  minimalDifference: boolean;
}

/** Chave estável e ordenada de um par de atletas. */
export function rivalryKey(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}
