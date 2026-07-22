import { describe, expect, it } from 'vitest';
import { RunCampaignService } from '@/application/services/RunCampaignService';
import { BalanceAnalyzer } from '@/domain/analysis/BalanceAnalyzer';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { DEFAULT_RIVALRY } from '@/config/balance/history';

const seasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

describe('RunCampaignService', () => {
  it('roda uma campanha produzindo recordes, campeões, medalhas e aposentadorias', () => {
    const { world, history, stats } = new RunCampaignService().execute({
      seed: 42,
      seasons: 5,
      season: seasonConfig,
      rivalry: DEFAULT_RIVALRY,
    });

    expect(world.currentDate.year).toBe(6); // começou no ano 1, +5 temporadas
    expect(stats.recordBreaks).toBeGreaterThan(0);
    expect(stats.worldChampionAges.length).toBeGreaterThan(0);
    // A 4ª temporada disparou os Jogos Olímpicos.
    expect(stats.olympicMedalsByCountry.size).toBeGreaterThan(0);
    // A história acumulou registros de recordes.
    expect(history.records.allRecords().length).toBeGreaterThan(0);
  });

  it('é reprodutível para a mesma seed', () => {
    const run = () =>
      new RunCampaignService().execute({ seed: 7, seasons: 4, season: seasonConfig, rivalry: DEFAULT_RIVALRY }).stats;
    expect(run()).toEqual(run());
  });
});

describe('BalanceAnalyzer', () => {
  it('agrega indicadores plausíveis entre campanhas', () => {
    const report = new BalanceAnalyzer().run(2, 5, 100);

    expect(report.campaigns).toBe(2);
    expect(report.avgWorldChampionAge).toBeGreaterThan(16);
    expect(report.avgWorldChampionAge).toBeLessThan(40);
    expect(report.avgRecordBreaksPerCampaign).toBeGreaterThan(0);
    expect(report.medalConcentrationTopCountry).toBeGreaterThan(0);
    expect(report.medalConcentrationTopCountry).toBeLessThanOrEqual(1);
  });
});
