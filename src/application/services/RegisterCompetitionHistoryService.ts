import type { Athlete } from '@/domain/athlete/Athlete';
import type { CompetitionResult } from '@/domain/competition/CompetitionEdition';
import type { CompetitionLevel } from '@/domain/competition/CompetitionTemplate';
import {
  higherIsBetterFor,
  producesMeasurableResult,
  type SportEvent,
} from '@/domain/competition/SportEvent';
import { emptyAchievements, type AthleteAchievements } from '@/domain/history/Legacy';
import type { RecordBook } from '@/domain/records/RecordBook';
import type { RecordBreak } from '@/domain/records/RecordEntry';
import type { EncounterStage } from '@/domain/rivalry/Rivalry';
import type { RivalryTracker } from '@/domain/rivalry/RivalryTracker';
import type { GameDate } from '@/shared/dates/GameDate';

/** Estado histórico acumulado, atualizado a cada competição. */
export interface HistoryState {
  records: RecordBook;
  rivalries: RivalryTracker;
  achievements: Map<string, AthleteAchievements>;
}

export interface CompetitionHistoryContext {
  event: SportEvent;
  level: CompetitionLevel;
  editionId: string;
  achievedAt: GameDate;
  athletesById: Map<string, Athlete>;
  continentByCountry: Map<string, string>;
}

/** Fração de diferença entre 1º e 2º considerada "mínima" para rivalidade. */
const MINIMAL_DIFFERENCE_RATIO = 0.01;

/**
 * Registra os efeitos históricos de uma competição: recordes quebrados,
 * conquistas (títulos, medalhas, recordes) e a pontuação de rivalidade do pódio.
 */
export class RegisterCompetitionHistoryService {
  execute(
    result: CompetitionResult,
    ctx: CompetitionHistoryContext,
    state: HistoryState,
  ): RecordBreak[] {
    const allBreaks: RecordBreak[] = [];

    if (producesMeasurableResult(ctx.event)) {
      allBreaks.push(...this.registerRecords(result, ctx, state));
    }
    this.registerAchievements(result, ctx, state);
    this.registerRivalry(result, ctx, state);

    return allBreaks;
  }

  private registerRecords(
    result: CompetitionResult,
    ctx: CompetitionHistoryContext,
    state: HistoryState,
  ): RecordBreak[] {
    const higherIsBetter = higherIsBetterFor(ctx.event);
    const breaks: RecordBreak[] = [];

    for (const standing of result.standings) {
      if (standing.value === undefined) continue;
      const athlete = ctx.athletesById.get(standing.athleteId);
      if (!athlete) continue;

      const scopeBreaks = state.records.registerPerformance({
        eventId: result.eventId,
        unit: ctx.event.unit,
        higherIsBetter,
        value: standing.value,
        athleteId: athlete.id,
        clubId: athlete.clubId ?? 'none',
        countryId: athlete.countryId,
        continentId: ctx.continentByCountry.get(athlete.countryId) ?? 'none',
        competitionEditionId: ctx.editionId,
        achievedAt: ctx.achievedAt,
      });

      for (const recordBreak of scopeBreaks) {
        if (recordBreak.record.scopeType === 'WORLD') {
          this.achievementsFor(state, athlete.id).worldRecords += 1;
        } else if (recordBreak.record.scopeType === 'COUNTRY') {
          this.achievementsFor(state, athlete.id).nationalRecords += 1;
        }
      }
      breaks.push(...scopeBreaks);
    }
    return breaks;
  }

  private registerAchievements(
    result: CompetitionResult,
    ctx: CompetitionHistoryContext,
    state: HistoryState,
  ): void {
    const champion = result.standings.find((s) => s.position === 1);
    if (champion) {
      const achievements = this.achievementsFor(state, champion.athleteId);
      if (ctx.level === 'WORLD' || ctx.level === 'OLYMPIC') achievements.worldTitles += 1;
      else if (ctx.level === 'NATIONAL') achievements.nationalTitles += 1;
    }

    if (ctx.level === 'OLYMPIC') {
      for (const standing of result.standings) {
        if (standing.position <= 3) this.achievementsFor(state, standing.athleteId).olympicMedals += 1;
      }
    }
  }

  private registerRivalry(
    result: CompetitionResult,
    ctx: CompetitionHistoryContext,
    state: HistoryState,
  ): void {
    const first = result.standings.find((s) => s.position === 1);
    const second = result.standings.find((s) => s.position === 2);
    if (!first || !second) return;

    const stage: EncounterStage =
      ctx.level === 'WORLD' || ctx.level === 'OLYMPIC' ? 'MAJOR_FINAL' : 'FINAL';
    const minimalDifference =
      first.value !== undefined &&
      second.value !== undefined &&
      Math.abs(first.value - second.value) <=
        Math.abs(first.value) * MINIMAL_DIFFERENCE_RATIO;

    state.rivalries.record(first.athleteId, second.athleteId, {
      stage,
      winnerId: first.athleteId,
      minimalDifference,
    });
  }

  private achievementsFor(state: HistoryState, athleteId: string): AthleteAchievements {
    let achievements = state.achievements.get(athleteId);
    if (!achievements) {
      achievements = emptyAchievements(athleteId);
      state.achievements.set(athleteId, achievements);
    }
    return achievements;
  }
}
