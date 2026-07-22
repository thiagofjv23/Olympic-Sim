import { AdvanceSeasonService, type SeasonConfig } from '@/application/services/AdvanceSeasonService';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import {
  OlympicGamesService,
  type OlympicEventProgram,
} from '@/application/services/OlympicGamesService';
import {
  RegisterCompetitionHistoryService,
  type HistoryState,
} from '@/application/services/RegisterCompetitionHistoryService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import type { World } from '@/domain/world/World';
import { RecordBook } from '@/domain/records/RecordBook';
import { RivalryTracker } from '@/domain/rivalry/RivalryTracker';
import type { AthleteAchievements } from '@/domain/history/Legacy';
import {
  OlympicQualificationService,
  type QualificationCandidate,
} from '@/domain/olympics/OlympicQualification';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { technicalStrength } from '@/domain/simulation/formulas/performance';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import type { RivalryConfig } from '@/config/balance/history';
import { MVP_EVENTS } from '@/config/events/mvpEvents';
import { olympicQualificationFor } from '@/config/olympics/olympicConfig';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { IdFactory } from '@/shared/ids/IdFactory';

export interface CampaignConfig {
  seed: number;
  seasons: number;
  season: SeasonConfig;
  rivalry: RivalryConfig;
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
  world: World;
  history: HistoryState;
  stats: CampaignStats;
}

/** Considera "geracional" um atleta com traço Estrela elevado. */
const GENERATIONAL_STAR = 60;

/**
 * Roda uma campanha de várias temporadas sobre um mundo gerado, encadeando os
 * Mundiais de cada prova, os Jogos Olímpicos a cada quatro temporadas e o avanço de
 * temporada (progressão, aposentadorias, finanças). Coleta métricas de balanceamento.
 */
export class RunCampaignService {
  private readonly entry = new BuildEntryListService();
  private readonly simulate = new SimulateCompetitionService();
  private readonly historySvc = new RegisterCompetitionHistoryService();
  private readonly advance = new AdvanceSeasonService();
  private readonly qualification = new OlympicQualificationService();
  private readonly games = new OlympicGamesService();

  execute(config: CampaignConfig): CampaignOutcome {
    let world = new GenerateWorldService().execute(mvpWorldConfig(config.seed));
    const ids = new IdFactory();
    const history: HistoryState = {
      records: new RecordBook(ids),
      rivalries: new RivalryTracker(config.rivalry, ids),
      achievements: new Map<string, AthleteAchievements>(),
    };
    const continentByCountry = new Map(world.countries.map((c) => [c.id, c.continentId]));
    const simRng = new SeededRandomGenerator(config.seed ^ 0x0f0f0f0f);
    const seasonRng = new SeededRandomGenerator(config.seed ^ 0x1e1e1e1e);

    const stats: CampaignStats = {
      seasons: config.seasons,
      recordBreaks: 0,
      retirements: 0,
      worldChampionAges: [],
      olympicMedalsByCountry: new Map<string, number>(),
      generationalTalents: 0,
      finalAvgClubReserve: 0,
    };

    for (let season = 0; season < config.seasons; season++) {
      const athletesById = new Map(world.athletes.map((a) => [a.id, a]));
      this.runWorldChampionships(world, athletesById, continentByCountry, history, simRng, stats);

      if ((season + 1) % 4 === 0) {
        this.runOlympics(world, athletesById, continentByCountry, history, simRng, stats);
      }

      const step = this.advance.execute(world, config.season, seasonRng);
      world = step.world;
      stats.retirements += step.report.retiredAthleteIds.length;
    }

    stats.generationalTalents = world.athletes.filter(
      (a) => a.hidden.starFactor >= GENERATIONAL_STAR,
    ).length;
    stats.finalAvgClubReserve =
      world.clubs.reduce((sum, club) => sum + club.financialReserve, 0) /
      Math.max(world.clubs.length, 1);

    return { world, history, stats };
  }

  private templateFor(engine: string): CompetitionTemplate {
    const id = engine === 'DUEL' ? 'world-combat-championship' : 'world-championship';
    return competitionTemplateById(id)!;
  }

  private runWorldChampionships(
    world: World,
    athletesById: Map<string, Athlete>,
    continentByCountry: Map<string, string>,
    history: HistoryState,
    rng: SeededRandomGenerator,
    stats: CampaignStats,
  ): void {
    for (const event of MVP_EVENTS) {
      const template = this.templateFor(event.engine);
      const entries = this.entry.execute(world.athletes, event, template);
      if (entries.length < 2) continue;

      const editionId = `wc-${world.currentDate.year}-${event.id}`;
      const result = this.simulate.execute(
        { id: editionId, templateId: template.id, eventId: event.id, season: world.currentDate.year, entries },
        template,
        event,
        athletesById,
        rng,
      );
      const breaks = this.historySvc.execute(
        result,
        {
          event,
          level: template.level,
          editionId,
          achievedAt: world.currentDate,
          athletesById,
          continentByCountry,
        },
        history,
      );
      stats.recordBreaks += breaks.length;

      const champion = result.standings.find((s) => s.position === 1);
      const athlete = champion ? athletesById.get(champion.athleteId) : undefined;
      if (athlete) stats.worldChampionAges.push(athlete.age);
    }
  }

  private runOlympics(
    world: World,
    athletesById: Map<string, Athlete>,
    continentByCountry: Map<string, string>,
    history: HistoryState,
    rng: SeededRandomGenerator,
    stats: CampaignStats,
  ): void {
    const program: OlympicEventProgram[] = MVP_EVENTS.map((event) => {
      const config = olympicQualificationFor(event);
      const ranked = world.athletes
        .filter((a) => a.sportId === event.sportId && a.gender === event.gender)
        .sort(
          (a, b) =>
            technicalStrength(b.abilities, event.weights) -
            technicalStrength(a.abilities, event.weights),
        );
      const candidates: QualificationCandidate[] = ranked.map((a, index) => ({
        athleteId: a.id,
        countryId: a.countryId,
        continentId: continentByCountry.get(a.countryId) ?? 'none',
        rankingPosition: index + 1,
      }));
      return { event, qualified: this.qualification.qualify(config, candidates) };
    });

    const outcome = this.games.execute(program, athletesById, rng, {
      season: world.currentDate.year,
      achievedAt: world.currentDate,
      history,
      continentByCountry,
    });

    for (const row of outcome.medalTable) {
      const total = row.gold + row.silver + row.bronze;
      stats.olympicMedalsByCountry.set(
        row.countryId,
        (stats.olympicMedalsByCountry.get(row.countryId) ?? 0) + total,
      );
    }
  }
}
