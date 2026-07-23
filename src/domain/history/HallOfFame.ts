import { legacyScore, type AthleteAchievements } from '@/domain/history/Legacy';
import type { LegacyConfig } from '@/config/balance/history';
import type { IdFactory } from '@/shared/ids/IdFactory';
import type { GameDate } from '@/shared/dates/GameDate';

/** Âmbito do Hall da Fama (ver glossário: HallOfFame → HallOfFameEntry). */
export type HallOfFameScope = 'CLUB' | 'NATIONAL' | 'WORLD';

export interface HallOfFameEntry {
  id: string;
  athleteId: string;
  scope: HallOfFameScope;
  legacyScore: number;
  inductedAt: GameDate;
}

/** Um atleta é elegível ao Hall da Fama mundial se seu legado atinge o limiar. */
export function isHallOfFameEligible(
  achievements: AthleteAchievements,
  config: LegacyConfig,
): boolean {
  return legacyScore(achievements, config) >= config.hallOfFameThreshold;
}

/**
 * Hall da Fama: registra os atletas induzidos ao se aposentarem.
 */
export class HallOfFame {
  private readonly entries: HallOfFameEntry[] = [];

  constructor(private readonly ids: IdFactory) {}

  /** Reconstrói o Hall da Fama a partir de induções persistidas. */
  static fromEntries(entries: readonly HallOfFameEntry[], ids: IdFactory): HallOfFame {
    const hof = new HallOfFame(ids);
    for (const entry of entries) hof.entries.push({ ...entry });
    return hof;
  }

  /**
   * Considera a indução de um atleta ao se aposentar. Retorna a entrada criada, ou
   * `null` se o legado não atingir o limiar.
   */
  consider(
    achievements: AthleteAchievements,
    config: LegacyConfig,
    inductedAt: GameDate,
    scope: HallOfFameScope = 'WORLD',
  ): HallOfFameEntry | null {
    if (!isHallOfFameEligible(achievements, config)) return null;

    const entry: HallOfFameEntry = {
      id: this.ids.next('hof'),
      athleteId: achievements.athleteId,
      scope,
      legacyScore: legacyScore(achievements, config),
      inductedAt,
    };
    this.entries.push(entry);
    return entry;
  }

  members(): readonly HallOfFameEntry[] {
    return this.entries;
  }
}
