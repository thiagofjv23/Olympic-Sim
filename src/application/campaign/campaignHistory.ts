import type { HistoryState } from '@/application/services/RegisterCompetitionHistoryService';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import type { AthleteAchievements } from '@/domain/history/Legacy';
import { HallOfFame } from '@/domain/history/HallOfFame';
import { RecordBook } from '@/domain/records/RecordBook';
import { RivalryTracker } from '@/domain/rivalry/RivalryTracker';
import { DEFAULT_RIVALRY } from '@/config/balance/history';
import { IdFactory } from '@/shared/ids/IdFactory';

/**
 * Serviços de runtime de história reconstruídos a partir do `CampaignState`.
 * `HistoryState` (records/rivalries/achievements) é o subconjunto que
 * `RegisterCompetitionHistoryService` consome.
 */
export interface CampaignHistoryRuntime extends HistoryState {
  ids: IdFactory;
  hallOfFame: HallOfFame;
}

/**
 * Reconstrói os serviços de história a partir dos dados planos persistidos.
 *
 * Aceita uma `IdFactory` compartilhada para que a mesma sequência de ids seja usada
 * por história, geração de jovens e contratos na mesma temporada.
 */
export function restoreHistoryRuntime(
  state: CampaignState,
  ids: IdFactory = new IdFactory(state.idCounters),
): CampaignHistoryRuntime {
  // Copia cada conquista: o runtime a muta em lugar (títulos/medalhas/recordes),
  // então não pode compartilhar referências com o array persistido de origem.
  const achievements = new Map<string, AthleteAchievements>(
    state.achievements.map((entry) => [entry.athleteId, { ...entry }]),
  );
  return {
    ids,
    records: RecordBook.fromEntries(state.records, ids),
    rivalries: RivalryTracker.fromRivalries(state.rivalries, DEFAULT_RIVALRY, ids),
    hallOfFame: HallOfFame.fromEntries(state.hallOfFame, ids),
    achievements,
  };
}

/** Extrai de volta os dados planos (para escrever no `CampaignState`). */
export function snapshotHistoryRuntime(
  runtime: CampaignHistoryRuntime,
): Pick<CampaignState, 'records' | 'rivalries' | 'achievements' | 'hallOfFame' | 'idCounters'> {
  return {
    records: [...runtime.records.allRecords()],
    rivalries: runtime.rivalries.all(),
    achievements: [...runtime.achievements.values()],
    hallOfFame: [...runtime.hallOfFame.members()],
    idCounters: runtime.ids.snapshot(),
  };
}
