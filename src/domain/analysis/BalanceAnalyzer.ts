import { RunCampaignService } from '@/application/services/RunCampaignService';

export interface BalanceReport {
  campaigns: number;
  seasonsPerCampaign: number;
  avgWorldChampionAge: number;
  avgRecordBreaksPerCampaign: number;
  avgRetirementsPerCampaign: number;
  /** Fração média das medalhas conquistadas pelo país mais medalhista. */
  medalConcentrationTopCountry: number;
  avgGenerationalTalents: number;
  avgFinalClubReserve: number;
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

/**
 * Roda muitas campanhas e agrega indicadores de balanceamento (visão, seção 26):
 * idade média dos campeões, recordes por ciclo, aposentadorias, concentração de
 * medalhas, talentos geracionais e saúde financeira dos clubes.
 */
export class BalanceAnalyzer {
  private readonly runner = new RunCampaignService();

  run(campaigns: number, seasonsPerCampaign: number, seedBase = 1): BalanceReport {
    const championAges: number[] = [];
    const recordBreaks: number[] = [];
    const retirements: number[] = [];
    const medalConcentration: number[] = [];
    const generational: number[] = [];
    const clubReserves: number[] = [];

    for (let i = 0; i < campaigns; i++) {
      const { stats } = this.runner.execute({ seed: seedBase + i, seasons: seasonsPerCampaign });

      championAges.push(...stats.worldChampionAges);
      recordBreaks.push(stats.recordBreaks);
      retirements.push(stats.retirements);
      generational.push(stats.generationalTalents);
      clubReserves.push(stats.finalAvgClubReserve);

      const medals = [...stats.olympicMedalsByCountry.values()];
      const totalMedals = medals.reduce((sum, m) => sum + m, 0);
      if (totalMedals > 0) {
        medalConcentration.push(Math.max(...medals) / totalMedals);
      }
    }

    return {
      campaigns,
      seasonsPerCampaign,
      avgWorldChampionAge: mean(championAges),
      avgRecordBreaksPerCampaign: mean(recordBreaks),
      avgRetirementsPerCampaign: mean(retirements),
      medalConcentrationTopCountry: mean(medalConcentration),
      avgGenerationalTalents: mean(generational),
      avgFinalClubReserve: mean(clubReserves),
    };
  }
}
