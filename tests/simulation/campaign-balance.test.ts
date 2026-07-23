import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { createCampaign } from '@/application/campaign/createCampaign';
import { RunCampaignService } from '@/application/services/RunCampaignService';
import { BalanceAnalyzer } from '@/domain/analysis/BalanceAnalyzer';

describe('RunCampaignService', () => {
  it('roda uma campanha produzindo recordes, campeões, medalhas e aposentadorias', () => {
    const { campaign, stats } = new RunCampaignService().execute({ seed: 42, seasons: 5 });

    expect(campaign.world.currentDate.year).toBe(6); // começou no ano 1, +5 temporadas
    expect(stats.recordBreaks).toBeGreaterThan(0);
    expect(stats.worldChampionAges.length).toBeGreaterThan(0);
    // A 4ª temporada disparou os Jogos Olímpicos.
    expect(stats.olympicMedalsByCountry.size).toBeGreaterThan(0);
    // A campanha acumulou registros de recordes.
    expect(campaign.records.length).toBeGreaterThan(0);
  });

  it('é reprodutível para a mesma seed', () => {
    const run = () => new RunCampaignService().execute({ seed: 7, seasons: 4 }).stats;
    expect(run()).toEqual(run());
  });

  it('o harness produz estado idêntico ao fluxo normal (4 avanços)', () => {
    const seed = 12345;
    // Fluxo normal: quatro avanços canônicos.
    const advancer = new AdvanceCampaignSeasonService();
    let normal = createCampaign(seed);
    for (let i = 0; i < 4; i++) normal = advancer.execute(normal);

    // Harness: quatro temporadas.
    const { campaign } = new RunCampaignService().execute({ seed, seasons: 4 });

    // Classificados, resultados, medalhas, notificações e estado final idênticos.
    expect(campaign.olympicQualification).toEqual(normal.olympicQualification);
    expect(campaign.results).toEqual(normal.results);
    expect(campaign.notifications).toEqual(normal.notifications);
    expect(campaign).toEqual(normal);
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
