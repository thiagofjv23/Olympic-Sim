import {
  AdvanceSeasonService,
  type ClubSeasonFinances,
  type SeasonConfig,
} from '@/application/services/AdvanceSeasonService';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { OlympicGamesService, type OlympicEventProgram } from '@/application/services/OlympicGamesService';
import { RegisterCompetitionHistoryService } from '@/application/services/RegisterCompetitionHistoryService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import {
  restoreHistoryRuntime,
  snapshotHistoryRuntime,
  type CampaignHistoryRuntime,
} from '@/application/campaign/campaignHistory';
import type { Athlete } from '@/domain/athlete/Athlete';
import type { CompetitionEdition, CompetitionResult } from '@/domain/competition/CompetitionEdition';
import { type CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import type { SportEvent } from '@/domain/competition/SportEvent';
import {
  olympicCycleYearFor,
  type CampaignState,
  type ClubLedger,
  type CompetitionEditionRecord,
  type FinancialTransaction,
  type RetiredAthlete,
} from '@/domain/campaign/CampaignState';
import { legacyScore } from '@/domain/history/Legacy';
import {
  OlympicQualificationService,
  type QualificationCandidate,
} from '@/domain/olympics/OlympicQualification';
import { RankingService, type RankingContribution } from '@/domain/ranking/RankingService';
import type { Ranking } from '@/domain/ranking/Ranking';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { technicalStrength } from '@/domain/simulation/formulas/performance';
import type { GameDate } from '@/shared/dates/GameDate';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { DEFAULT_LEGACY } from '@/config/balance/history';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { MVP_EVENTS } from '@/config/events/mvpEvents';
import { OLYMPIC_TEMPLATE_BASE, olympicQualificationFor } from '@/config/olympics/olympicConfig';

const SEASON_CONFIG: SeasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

const OLYMPIC_YEAR = 4;

/**
 * Avança a campanha em uma temporada, dirigido por configuração (nunca por uma prova
 * fixa na store): disputa os Mundiais de todas as provas, os Jogos Olímpicos no ano 4
 * do ciclo, e processa a pós-temporada (progressão, aposentadoria, finanças).
 *
 * Reconstrói todos os serviços de runtime (PRNGs, história, ids) a partir do
 * `CampaignState` e escreve tudo de volta — o resultado é reprodutível e serializável.
 */
export class RunSeasonService {
  private readonly entry = new BuildEntryListService();
  private readonly simulate = new SimulateCompetitionService();
  private readonly historySvc = new RegisterCompetitionHistoryService();
  private readonly advance = new AdvanceSeasonService();
  private readonly qualification = new OlympicQualificationService();
  private readonly games = new OlympicGamesService();
  private readonly rankingSvc = new RankingService();

  execute(state: CampaignState): CampaignState {
    const competitionRng = SeededRandomGenerator.fromSnapshot(state.rng.competition);
    const seasonRng = SeededRandomGenerator.fromSnapshot(state.rng.season);
    const history = restoreHistoryRuntime(state);

    const world = state.world;
    const athletesById = new Map(world.athletes.map((a) => [a.id, a]));
    const continentByCountry = new Map(world.countries.map((c) => [c.id, c.continentId]));
    const year = world.currentDate.year;
    const seasonNumber = state.season.seasonNumber;

    const newResults: CompetitionResult[] = [];
    const newCompetitions: CompetitionEditionRecord[] = [];

    // 1. Mundiais de cada prova (dirigido pela config de provas).
    for (const event of MVP_EVENTS) {
      const template = this.templateFor(event.engine);
      const entries = this.entry.execute(world.athletes, event, template);
      if (entries.length < 2) continue;

      const editionId = `wc-${year}-${event.id}`;
      const edition: CompetitionEdition = {
        id: editionId,
        templateId: template.id,
        eventId: event.id,
        season: seasonNumber,
        entries,
      };
      const result = this.simulate.execute(edition, template, event, athletesById, competitionRng);
      this.historySvc.execute(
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
      newResults.push(result);
      newCompetitions.push({
        editionId,
        templateId: template.id,
        eventId: event.id,
        seasonNumber,
        date: world.currentDate,
      });
    }

    // 2. Jogos Olímpicos no ano 4 do ciclo.
    if (state.olympicCycleYear === OLYMPIC_YEAR) {
      const { results, competitions } = this.runOlympics(
        state,
        athletesById,
        continentByCountry,
        competitionRng,
        history,
      );
      newResults.push(...results);
      newCompetitions.push(...competitions);
    }

    // 3. Pós-temporada: progressão, aposentadoria e finanças.
    const { world: advancedWorld, report } = this.advance.execute(world, SEASON_CONFIG, seasonRng);

    const retiredAthletes: RetiredAthlete[] = report.retiredAthletes.map((athlete) => {
      const achievements = history.achievements.get(athlete.id);
      const legacy = achievements ? legacyScore(achievements, DEFAULT_LEGACY) : 0;
      if (achievements) {
        history.hallOfFame.consider(achievements, DEFAULT_LEGACY, world.currentDate);
      }
      return { athlete, reason: 'AGE', retiredAt: world.currentDate, legacyScore: legacy };
    });

    const financialHistory = this.mergeFinances(
      state.financialHistory,
      report.clubFinances,
      seasonNumber,
      world.currentDate,
    );

    // 4. Rankings acumulados (mundiais) a partir de todos os resultados.
    const allResults = [...state.results, ...newResults];
    const allCompetitions = [...state.competitions, ...newCompetitions];
    const rankings = this.rebuildRankings(allResults, allCompetitions);

    const nextSeasonNumber = seasonNumber + 1;
    const historySnapshot = snapshotHistoryRuntime(history);

    return {
      ...state,
      world: advancedWorld,
      season: {
        year: advancedWorld.currentDate.year,
        seasonNumber: nextSeasonNumber,
        phase: 'PRE_SEASON',
      },
      olympicCycleYear: olympicCycleYearFor(nextSeasonNumber),
      competitions: allCompetitions,
      results: allResults,
      rankings,
      retiredAthletes: [...state.retiredAthletes, ...retiredAthletes],
      financialHistory,
      rng: {
        competition: competitionRng.snapshot(),
        season: seasonRng.snapshot(),
        ai: state.rng.ai,
      },
      ...historySnapshot,
    };
  }

  private templateFor(engine: SportEvent['engine']): CompetitionTemplate {
    const id = engine === 'DUEL' ? 'world-combat-championship' : 'world-championship';
    return competitionTemplateById(id)!;
  }

  /** Resolve um template (para pontos de ranking) a partir do seu id. */
  private resolveTemplate(templateId: string): CompetitionTemplate {
    if (templateId === OLYMPIC_TEMPLATE_BASE.id) {
      return { ...OLYMPIC_TEMPLATE_BASE, format: 'DIRECT_FINAL' };
    }
    return competitionTemplateById(templateId)!;
  }

  private runOlympics(
    state: CampaignState,
    athletesById: Map<string, Athlete>,
    continentByCountry: Map<string, string>,
    rng: SeededRandomGenerator,
    history: CampaignHistoryRuntime,
  ): { results: CompetitionResult[]; competitions: CompetitionEditionRecord[] } {
    const world = state.world;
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
      season: state.season.seasonNumber,
      achievedAt: world.currentDate,
      history,
      continentByCountry,
    });

    // O quadro de medalhas é derivado na store a partir dos resultados olímpicos.
    const competitions: CompetitionEditionRecord[] = outcome.results.map((result) => ({
      editionId: result.editionId,
      templateId: OLYMPIC_TEMPLATE_BASE.id,
      eventId: result.eventId,
      seasonNumber: state.season.seasonNumber,
      date: world.currentDate,
    }));
    return { results: outcome.results, competitions };
  }

  private rebuildRankings(
    results: CompetitionResult[],
    competitions: CompetitionEditionRecord[],
  ): Ranking[] {
    const templateByEdition = new Map(competitions.map((c) => [c.editionId, c.templateId]));
    const contributions: RankingContribution[] = results.map((result) => ({
      result,
      template: this.resolveTemplate(templateByEdition.get(result.editionId) ?? 'world-championship'),
    }));

    const eventIds = [...new Set(results.map((r) => r.eventId))];
    return eventIds.map((eventId) => this.rankingSvc.build(eventId, 'WORLD', contributions));
  }

  private mergeFinances(
    existing: ClubLedger[],
    clubFinances: ClubSeasonFinances[],
    seasonNumber: number,
    date: GameDate,
  ): ClubLedger[] {
    const byClub = new Map(existing.map((ledger) => [ledger.clubId, { ...ledger, transactions: [...ledger.transactions] }]));

    for (const finance of clubFinances) {
      const ledger = byClub.get(finance.clubId) ?? { clubId: finance.clubId, transactions: [] };
      const push = (category: FinancialTransaction['category'], amount: number) =>
        ledger.transactions.push({ seasonNumber, category, amount, date });
      push('SPONSORSHIP', finance.sponsorship);
      push('PAYROLL', -finance.payroll);
      push('MAINTENANCE', -finance.maintenance);
      byClub.set(finance.clubId, ledger);
    }
    return [...byClub.values()];
  }
}
