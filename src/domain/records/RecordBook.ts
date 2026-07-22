import {
  isBetterMark,
  type RecordBreak,
  type RecordEntry,
  type RecordScopeType,
} from '@/domain/records/RecordEntry';
import type { IdFactory } from '@/shared/ids/IdFactory';
import type { GameDate } from '@/shared/dates/GameDate';

/** Dados de uma Performance a serem confrontados com os recordes. */
export interface PerformanceRecordInput {
  eventId: string;
  unit: string;
  /** Direção da prova: `true` para distância/pontos, `false` para tempo. */
  higherIsBetter: boolean;
  value: number;
  athleteId: string;
  clubId: string;
  countryId: string;
  continentId: string;
  competitionEditionId: string;
  achievedAt: GameDate;
}

/** Escopos verificados, do mais amplo ao mais restrito. */
const SCOPE_ORDER: readonly RecordScopeType[] = [
  'WORLD',
  'CONTINENT',
  'COUNTRY',
  'CLUB',
  'PERSONAL',
];

/**
 * Livro de recordes (ver glossário: RecordHistory / RecordBreak).
 *
 * Nunca substitui um recorde: o anterior é marcado como `isActive = false` e o novo
 * aponta para ele via `previousRecordId`, preservando a progressão histórica.
 */
export class RecordBook {
  private readonly entries: RecordEntry[] = [];
  private readonly activeByKey = new Map<string, RecordEntry>();

  constructor(private readonly ids: IdFactory) {}

  /**
   * Reconstrói um livro de recordes a partir de registros persistidos, restaurando
   * o índice dos recordes ativos.
   */
  static fromEntries(entries: readonly RecordEntry[], ids: IdFactory): RecordBook {
    const book = new RecordBook(ids);
    for (const entry of entries) {
      // Copia para que o runtime seja dono dos objetos: mutações de supersessão
      // (`isActive = false`) nunca alteram o array persistido de origem.
      const copy = { ...entry };
      book.entries.push(copy);
      if (copy.isActive) {
        book.activeByKey.set(`${copy.scopeType}:${copy.scopeId}:${copy.eventId}`, copy);
      }
    }
    return book;
  }

  /** Confronta uma performance com todos os escopos e registra as quebras. */
  registerPerformance(input: PerformanceRecordInput): RecordBreak[] {
    const scopeIds: Record<RecordScopeType, string> = {
      WORLD: 'world',
      CONTINENT: input.continentId,
      COUNTRY: input.countryId,
      CLUB: input.clubId,
      PERSONAL: input.athleteId,
    };

    const breaks: RecordBreak[] = [];
    for (const scopeType of SCOPE_ORDER) {
      const scopeId = scopeIds[scopeType];
      if (!scopeId) continue;

      const key = `${scopeType}:${scopeId}:${input.eventId}`;
      const current = this.activeByKey.get(key);
      if (current && !isBetterMark(input.value, current.value, input.higherIsBetter)) {
        continue;
      }

      if (current) current.isActive = false;
      const record: RecordEntry = {
        id: this.ids.next('record'),
        eventId: input.eventId,
        scopeType,
        scopeId,
        holderAthleteId: input.athleteId,
        clubIdAtTheTime: input.clubId,
        countryIdAtTheTime: input.countryId,
        value: input.value,
        unit: input.unit,
        achievedAt: input.achievedAt,
        competitionEditionId: input.competitionEditionId,
        // Só inclui a chave quando há recorde anterior, para não introduzir um
        // `undefined` que a serialização JSON descartaria (quebrando a igualdade).
        ...(current ? { previousRecordId: current.id } : {}),
        isActive: true,
      };
      this.entries.push(record);
      this.activeByKey.set(key, record);
      breaks.push({ record, previous: current });
    }
    return breaks;
  }

  /** Recorde ativo de um escopo/prova, se houver. */
  getActive(scopeType: RecordScopeType, scopeId: string, eventId: string): RecordEntry | undefined {
    return this.activeByKey.get(`${scopeType}:${scopeId}:${eventId}`);
  }

  /** Todos os registros (ativos e superados), na ordem em que foram criados. */
  allRecords(): readonly RecordEntry[] {
    return this.entries;
  }

  /** Histórico de uma prova em um escopo, do mais antigo ao mais recente. */
  history(scopeType: RecordScopeType, scopeId: string, eventId: string): RecordEntry[] {
    return this.entries.filter(
      (entry) =>
        entry.scopeType === scopeType && entry.scopeId === scopeId && entry.eventId === eventId,
    );
  }
}
