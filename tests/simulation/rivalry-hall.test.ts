import { describe, expect, it } from 'vitest';
import { RivalryTracker } from '@/domain/rivalry/RivalryTracker';
import { HallOfFame, isHallOfFameEligible } from '@/domain/history/HallOfFame';
import { emptyAchievements, legacyScore } from '@/domain/history/Legacy';
import { DEFAULT_LEGACY, DEFAULT_RIVALRY } from '@/config/balance/history';
import { IdFactory } from '@/shared/ids/IdFactory';

describe('RivalryTracker', () => {
  it('acumula pontos e ativa a rivalidade ao cruzar o limiar', () => {
    const tracker = new RivalryTracker(DEFAULT_RIVALRY, new IdFactory());
    const first = tracker.record('a', 'b', { stage: 'FINAL', winnerId: 'a', minimalDifference: false });
    expect(first.isActive).toBe(false); // 5 < 15

    tracker.record('a', 'b', { stage: 'MAJOR_FINAL', winnerId: 'a', minimalDifference: false }); // +8 = 13
    const third = tracker.record('a', 'b', { stage: 'FINAL', winnerId: 'b', minimalDifference: false }); // +5 final +5 alternância = 23
    expect(third.rivalryScore).toBeGreaterThanOrEqual(DEFAULT_RIVALRY.activationThreshold);
    expect(third.isActive).toBe(true);
    expect(third.encounters).toBe(3);
  });

  it('usa uma chave estável independente da ordem dos atletas', () => {
    const tracker = new RivalryTracker(DEFAULT_RIVALRY, new IdFactory());
    tracker.record('x', 'y', { stage: 'FINAL', winnerId: 'x', minimalDifference: false });
    tracker.record('y', 'x', { stage: 'FINAL', winnerId: 'y', minimalDifference: false });
    expect(tracker.all()).toHaveLength(1);
    expect(tracker.get('x', 'y')!.encounters).toBe(2);
  });

  it('pontua a alternância de vencedores', () => {
    const tracker = new RivalryTracker(DEFAULT_RIVALRY, new IdFactory());
    tracker.record('a', 'b', { stage: 'COMMON', winnerId: 'a', minimalDifference: false }); // 1
    const alt = tracker.record('a', 'b', { stage: 'COMMON', winnerId: 'b', minimalDifference: false }); // 1 + 5 alternância
    expect(alt.rivalryScore).toBe(DEFAULT_RIVALRY.pointsCommon * 2 + DEFAULT_RIVALRY.pointsAlternatingWinner);
  });
});

describe('legado e Hall da Fama', () => {
  it('soma o legado pelos pesos configurados', () => {
    const ach = { ...emptyAchievements('a'), olympicMedals: 2, worldTitles: 3, seasonsActive: 10 };
    const expected =
      2 * DEFAULT_LEGACY.olympicMedalWeight +
      3 * DEFAULT_LEGACY.worldTitleWeight +
      10 * DEFAULT_LEGACY.seasonWeight;
    expect(legacyScore(ach, DEFAULT_LEGACY)).toBe(expected);
  });

  it('só é elegível ao Hall da Fama acima do limiar', () => {
    const modest = { ...emptyAchievements('a'), nationalTitles: 1 };
    const legend = { ...emptyAchievements('b'), olympicMedals: 3 };
    expect(isHallOfFameEligible(modest, DEFAULT_LEGACY)).toBe(false);
    expect(isHallOfFameEligible(legend, DEFAULT_LEGACY)).toBe(true);
  });

  it('induz apenas atletas elegíveis', () => {
    const hof = new HallOfFame(new IdFactory());
    const date = { year: 5, month: 1, day: 1 };
    expect(hof.consider({ ...emptyAchievements('a'), nationalTitles: 1 }, DEFAULT_LEGACY, date)).toBeNull();
    const entry = hof.consider({ ...emptyAchievements('b'), olympicMedals: 3 }, DEFAULT_LEGACY, date);
    expect(entry).not.toBeNull();
    expect(hof.members()).toHaveLength(1);
  });
});
