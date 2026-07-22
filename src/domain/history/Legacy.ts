import type { LegacyConfig } from '@/config/balance/history';

/**
 * Conquistas acumuladas de um atleta na carreira (ver glossário: Conquista,
 * Legado → legacyScore).
 */
export interface AthleteAchievements {
  athleteId: string;
  olympicMedals: number;
  worldTitles: number;
  worldRecords: number;
  nationalTitles: number;
  nationalRecords: number;
  seasonsActive: number;
  significantRivalries: number;
}

export function emptyAchievements(athleteId: string): AthleteAchievements {
  return {
    athleteId,
    olympicMedals: 0,
    worldTitles: 0,
    worldRecords: 0,
    nationalTitles: 0,
    nationalRecords: 0,
    seasonsActive: 0,
    significantRivalries: 0,
  };
}

/** Pontuação de legado a partir das conquistas e dos pesos configurados. */
export function legacyScore(achievements: AthleteAchievements, config: LegacyConfig): number {
  return (
    achievements.olympicMedals * config.olympicMedalWeight +
    achievements.worldTitles * config.worldTitleWeight +
    achievements.worldRecords * config.worldRecordWeight +
    achievements.nationalTitles * config.nationalTitleWeight +
    achievements.nationalRecords * config.nationalRecordWeight +
    achievements.seasonsActive * config.seasonWeight +
    achievements.significantRivalries * config.rivalryWeight
  );
}
