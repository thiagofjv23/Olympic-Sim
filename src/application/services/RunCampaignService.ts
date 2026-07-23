import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { createCampaign } from '@/application/campaign/createCampaign';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import { buildMedalTable } from '@/domain/olympics/MedalTable';
import { OLYMPIC_TEMPLATE_BASE } from '@/config/olympics/olympicConfig';

export interface CampaignConfig {
  seed: number;
  seasons: number;
}

export interface CampaignStats {
  seasons: number;
  recordBreaks: number;
  retirements: number;
  worldChampionAges: number[];
  olympicMedalsByCountry: Map<string, number>;
  generationalTalents: number;
  finalAvgClubReserve: number;
}

export interface CampaignOutcome {
  campaign: CampaignState;
  stats: CampaignStats;
}

/** Considera "geracional" um atleta com traço Estrela elevado. */
const GENERATIONAL_STAR = 60;

/**
 * Harness de balanceamento: roda uma campanha de várias temporadas **repetindo o
 * avanço canônico** (`AdvanceCampaignSeasonService`) e deriva métricas do estado
 * final. Não duplica nenhuma lógica olímpica nem de temporada — para a mesma seed,
 * produz exatamente o mesmo `CampaignState` que o fluxo normal.
 */
export class RunCampaignService {
  private readonly advance = new AdvanceCampaignSeasonService();

  execute(config: CampaignConfig): CampaignOutcome {
    let state = createCampaign(config.seed);
    const worldChampionAges: number[] = [];

    for (let season = 0; season < config.seasons; season++) {
      // Idades antes do avanço: as competições da temporada rodam com estas idades.
      const ageById = new Map(state.world.athletes.map((a) => [a.id, a.age]));
      const resultsBefore = state.results.length;

      state = this.advance.execute(state);

      const olympicEditions = new Set(
        state.competitions
          .filter((c) => c.templateId === OLYMPIC_TEMPLATE_BASE.id)
          .map((c) => c.editionId),
      );
      for (const result of state.results.slice(resultsBefore)) {
        if (olympicEditions.has(result.editionId)) continue; // só Mundiais
        const champion = result.standings.find((s) => s.position === 1);
        const age = champion ? ageById.get(champion.athleteId) : undefined;
        if (age !== undefined) worldChampionAges.push(age);
      }
    }

    return { campaign: state, stats: this.deriveStats(state, config.seasons, worldChampionAges) };
  }

  private deriveStats(
    state: CampaignState,
    seasons: number,
    worldChampionAges: number[],
  ): CampaignStats {
    const olympicEditions = new Set(
      state.competitions
        .filter((c) => c.templateId === OLYMPIC_TEMPLATE_BASE.id)
        .map((c) => c.editionId),
    );
    const olympicResults = state.results.filter((r) => olympicEditions.has(r.editionId));
    const olympicMedalsByCountry = new Map<string, number>();
    for (const row of buildMedalTable(olympicResults)) {
      olympicMedalsByCountry.set(row.countryId, row.gold + row.silver + row.bronze);
    }

    return {
      seasons,
      recordBreaks: state.records.length,
      retirements: state.retiredAthletes.length,
      worldChampionAges,
      olympicMedalsByCountry,
      generationalTalents: state.world.athletes.filter((a) => a.hidden.starFactor >= GENERATIONAL_STAR)
        .length,
      finalAvgClubReserve:
        state.world.clubs.reduce((sum, club) => sum + club.financialReserve, 0) /
        Math.max(state.world.clubs.length, 1),
    };
  }
}
