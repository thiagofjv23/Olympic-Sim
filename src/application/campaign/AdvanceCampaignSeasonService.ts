import {
  AdvanceSeasonService,
  type ClubSeasonFinances,
  type SeasonConfig,
} from '@/application/services/AdvanceSeasonService';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { OlympicGamesService, type OlympicEventProgram } from '@/application/services/OlympicGamesService';
import { RegisterCompetitionHistoryService } from '@/application/services/RegisterCompetitionHistoryService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import { TransferMarketService } from '@/application/services/TransferMarketService';
import {
  restoreHistoryRuntime,
  snapshotHistoryRuntime,
  type CampaignHistoryRuntime,
} from '@/application/campaign/campaignHistory';
import { AthleteGenerator } from '@/domain/athlete/AthleteGenerator';
import type { Athlete, CompetitionGender } from '@/domain/athlete/Athlete';
import type { Club } from '@/domain/club/Club';
import type { Contract } from '@/domain/contract/Contract';
import type { CompetitionEdition, CompetitionResult } from '@/domain/competition/CompetitionEdition';
import type { CompetitionTemplate } from '@/domain/competition/CompetitionTemplate';
import {
  higherIsBetterFor,
  producesMeasurableResult,
  type SportEvent,
} from '@/domain/competition/SportEvent';
import {
  olympicCycleYearFor,
  type CampaignState,
  type ClubLedger,
  type EventQualification,
  type FinancialTransaction,
  type NotificationEntry,
  type OlympicQualificationState,
  type PlayerDecision,
  type RetiredAthlete,
  type SeasonBestMark,
} from '@/domain/campaign/CampaignState';
import { legacyScore } from '@/domain/history/Legacy';
import { averageAbility } from '@/domain/market/MarketValue';
import {
  OlympicQualificationService,
  type QualificationCandidate,
  type QualifiedAthlete,
} from '@/domain/olympics/OlympicQualification';
import { isBetterMark, type RecordBreak } from '@/domain/records/RecordEntry';
import { RankingService, type RankingContribution } from '@/domain/ranking/RankingService';
import type { Ranking } from '@/domain/ranking/Ranking';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { World } from '@/domain/world/World';
import type { GameDate } from '@/shared/dates/GameDate';
import type { IdFactory } from '@/shared/ids/IdFactory';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { DEFAULT_CONTRACT, OLYMPIC_QUALIFICATION_WINDOW, YOUTH_AGE_RANGE, YOUTH_GENERATION } from '@/config/balance/campaign';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { DEFAULT_LEGACY } from '@/config/balance/history';
import { DEFAULT_CLUB_AI, DEFAULT_MARKET } from '@/config/balance/market';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { MVP_EVENTS } from '@/config/events/mvpEvents';
import { MVP_SPORTS } from '@/config/sports/mvpSports';
import { OLYMPIC_TEMPLATE_BASE, olympicQualificationFor } from '@/config/olympics/olympicConfig';

const SEASON_CONFIG: SeasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

const OLYMPIC_YEAR = 4;
const GENDERS: readonly CompetitionGender[] = ['MALE', 'FEMALE'];
const UNRANKED_POSITION = 100_000;

/**
 * Orquestra o fluxo anual completo da campanha, coordenando os serviços existentes
 * sem duplicar fórmulas: decisões, competições, história, rankings, classificação
 * olímpica, progressão, contratos, mercado, IA, finanças, aposentadorias, nova classe
 * de jovens, avanço do calendário e geração de notificações/decisões.
 *
 * Reconstrói todos os serviços de runtime (PRNGs, história, ids) a partir do
 * `CampaignState` e escreve tudo de volta — reprodutível e serializável.
 *
 * Nota: a instalação de **recrutamento** distribui a captação de jovens entre os
 * clubes; a instalação de **recuperação** fica explicitamente fora do MVP (não há
 * fadiga/lesão modelada — ver docs).
 */
export class AdvanceCampaignSeasonService {
  private readonly entry = new BuildEntryListService();
  private readonly simulate = new SimulateCompetitionService();
  private readonly historySvc = new RegisterCompetitionHistoryService();
  private readonly advance = new AdvanceSeasonService();
  private readonly qualification = new OlympicQualificationService();
  private readonly games = new OlympicGamesService();
  private readonly rankingSvc = new RankingService();
  private readonly market = new TransferMarketService();

  execute(state: CampaignState): CampaignState {
    const competitionRng = SeededRandomGenerator.fromSnapshot(state.rng.competition);
    const seasonRng = SeededRandomGenerator.fromSnapshot(state.rng.season);
    const aiRng = SeededRandomGenerator.fromSnapshot(state.rng.ai);
    const generationRng = SeededRandomGenerator.fromSnapshot(state.rng.generation);
    const history = restoreHistoryRuntime(state);
    const ids = history.ids;

    const seasonNumber = state.season.seasonNumber;
    const cycleYear = state.olympicCycleYear;
    const baseWorld = state.world;
    const continentByCountry = new Map(baseWorld.countries.map((c) => [c.id, c.continentId]));
    const athletesById = new Map(baseWorld.athletes.map((a) => [a.id, a]));

    // 1. Resolver decisões pendentes do jogador (auto-resolvidas nesta etapa).
    // As decisões existem como dados; a escolha via interface fica para outra etapa.

    // 2-3. Competições programadas + consequências históricas.
    const wc = this.runWorldChampionships(
      baseWorld,
      history,
      competitionRng,
      seasonNumber,
      continentByCountry,
      athletesById,
    );
    const allResults = [...state.results, ...wc.results];
    const allCompetitions = [...state.competitions, ...wc.competitions];

    // 4. Rankings acumulados.
    let rankings = this.rebuildRankings(allResults, allCompetitions);

    // 5. Melhores marcas e classificação olímpica (durante a janela do ciclo).
    const qualificationMarks = wc.marks;
    let olympicQualification = state.olympicQualification;
    if (OLYMPIC_QUALIFICATION_WINDOW.includes(cycleYear)) {
      olympicQualification = this.updateOlympicQualification(
        baseWorld,
        rankings,
        qualificationMarks,
        continentByCountry,
      );
    }

    // 6. Jogos Olímpicos no ano 4, com os classificados.
    if (cycleYear === OLYMPIC_YEAR) {
      const olympic = this.runOlympics(
        baseWorld,
        olympicQualification,
        athletesById,
        competitionRng,
        history,
        seasonNumber,
      );
      allResults.push(...olympic.results);
      allCompetitions.push(...olympic.competitions);
      rankings = this.rebuildRankings(allResults, allCompetitions);
    }

    // 7-8 (parte). Progressão, declínio, aposentadoria e finanças; avança a data.
    const { world: advancedWorld, report } = this.advance.execute(baseWorld, SEASON_CONFIG, seasonRng);

    // 12. Aposentados: arquivar (não apagar) e avaliar Hall da Fama.
    const retiredAthletes: RetiredAthlete[] = report.retiredAthletes.map((athlete) => {
      const achievements = history.achievements.get(athlete.id);
      const legacy = achievements ? legacyScore(achievements, DEFAULT_LEGACY) : 0;
      if (achievements) history.hallOfFame.consider(achievements, DEFAULT_LEGACY, baseWorld.currentDate);
      return { athlete, reason: 'AGE', retiredAt: baseWorld.currentDate, legacyScore: legacy };
    });

    // 7-8. Contratos: decrementar, renovar ou virar agente livre.
    const afterContracts = this.processContracts(advancedWorld, aiRng);

    // 9-10. Janela de mercado: clubes da IA contratam agentes livres.
    const afterMarket = this.market.runFreeAgentRound(
      afterContracts.world,
      { market: DEFAULT_MARKET, ai: DEFAULT_CLUB_AI, economy: DEFAULT_ECONOMY },
      ids,
    );

    // 13. Nova classe anual de jovens (distribuída pela infraestrutura de recrutamento).
    const afterYouth = this.generateYouth(afterMarket.world, generationRng, ids);

    // 11. Finanças da temporada.
    const financialHistory = this.mergeFinances(
      state.financialHistory,
      report.clubFinances,
      seasonNumber,
      baseWorld.currentDate,
    );

    // 15. Notificações e decisões para a temporada seguinte.
    const notifications = [
      ...state.notifications,
      ...this.buildNotifications(wc.recordBreaks, retiredAthletes, ids, baseWorld.currentDate),
    ];
    const pendingDecisions = this.buildNextDecisions(
      afterYouth.world,
      state.playerClubId,
      ids,
      advancedWorld.currentDate,
    );

    // 14. Atualiza data (já avançada), temporada e ano do ciclo olímpico.
    const nextSeasonNumber = seasonNumber + 1;
    const historySnapshot = snapshotHistoryRuntime(history);

    return {
      ...state,
      world: afterYouth.world,
      season: {
        year: afterYouth.world.currentDate.year,
        seasonNumber: nextSeasonNumber,
        phase: 'PRE_SEASON',
      },
      olympicCycleYear: olympicCycleYearFor(nextSeasonNumber),
      competitions: allCompetitions,
      results: allResults,
      rankings,
      qualificationMarks,
      olympicQualification,
      retiredAthletes: [...state.retiredAthletes, ...retiredAthletes],
      financialHistory,
      notifications,
      pendingDecisions,
      rng: {
        competition: competitionRng.snapshot(),
        season: seasonRng.snapshot(),
        ai: aiRng.snapshot(),
        generation: generationRng.snapshot(),
      },
      ...historySnapshot,
    };
  }

  private templateFor(engine: SportEvent['engine']): CompetitionTemplate {
    const id = engine === 'DUEL' ? 'world-combat-championship' : 'world-championship';
    return competitionTemplateById(id)!;
  }

  private resolveTemplate(templateId: string): CompetitionTemplate {
    if (templateId === OLYMPIC_TEMPLATE_BASE.id) {
      return { ...OLYMPIC_TEMPLATE_BASE, format: 'DIRECT_FINAL' };
    }
    return competitionTemplateById(templateId)!;
  }

  private runWorldChampionships(
    world: World,
    history: CampaignHistoryRuntime,
    rng: SeededRandomGenerator,
    seasonNumber: number,
    continentByCountry: Map<string, string>,
    athletesById: Map<string, Athlete>,
  ): {
    results: CompetitionResult[];
    competitions: CampaignState['competitions'];
    marks: SeasonBestMark[];
    recordBreaks: RecordBreak[];
  } {
    const results: CompetitionResult[] = [];
    const competitions: CampaignState['competitions'] = [];
    const recordBreaks: RecordBreak[] = [];
    const year = world.currentDate.year;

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
      const result = this.simulate.execute(edition, template, event, athletesById, rng);
      const breaks = this.historySvc.execute(
        result,
        { event, level: template.level, editionId, achievedAt: world.currentDate, athletesById, continentByCountry },
        history,
      );
      recordBreaks.push(...breaks);
      results.push(result);
      competitions.push({ editionId, templateId: template.id, eventId: event.id, seasonNumber, date: world.currentDate });
    }

    return { results, competitions, marks: this.computeSeasonBestMarks(results, seasonNumber), recordBreaks };
  }

  private computeSeasonBestMarks(results: CompetitionResult[], seasonNumber: number): SeasonBestMark[] {
    const best = new Map<string, SeasonBestMark>();
    for (const result of results) {
      const event = MVP_EVENTS.find((e) => e.id === result.eventId);
      if (!event || !producesMeasurableResult(event)) continue;
      const higher = higherIsBetterFor(event);
      for (const standing of result.standings) {
        if (standing.value === undefined) continue;
        const key = `${standing.athleteId}:${result.eventId}`;
        const current = best.get(key);
        if (!current || isBetterMark(standing.value, current.value, higher)) {
          best.set(key, {
            athleteId: standing.athleteId,
            eventId: result.eventId,
            seasonNumber,
            value: standing.value,
            higherIsBetter: higher,
          });
        }
      }
    }
    return [...best.values()];
  }

  private updateOlympicQualification(
    world: World,
    rankings: Ranking[],
    marks: SeasonBestMark[],
    continentByCountry: Map<string, string>,
  ): OlympicQualificationState {
    const rankingByEvent = new Map(rankings.map((r) => [r.eventId, r]));
    const markByKey = new Map(marks.map((m) => [`${m.athleteId}:${m.eventId}`, m.value]));

    const perEvent: EventQualification[] = MVP_EVENTS.map((event) => {
      const ranking = rankingByEvent.get(event.id);
      const positionByAthlete = new Map(
        (ranking?.entries ?? []).map((e) => [e.athleteId, e.rankingPosition]),
      );
      const candidates: QualificationCandidate[] = world.athletes
        .filter((a) => a.sportId === event.sportId && a.gender === event.gender)
        .map((a) => ({
          athleteId: a.id,
          countryId: a.countryId,
          continentId: continentByCountry.get(a.countryId) ?? 'none',
          bestMark: markByKey.get(`${a.id}:${event.id}`),
          rankingPosition: positionByAthlete.get(a.id) ?? UNRANKED_POSITION,
        }));
      return {
        eventId: event.id,
        qualified: this.qualification.qualify(olympicQualificationFor(event), candidates),
        updatedAt: world.currentDate,
      };
    });

    return { cycleStartYear: world.currentDate.year, perEvent };
  }

  private runOlympics(
    world: World,
    qualification: OlympicQualificationState,
    athletesById: Map<string, Athlete>,
    rng: SeededRandomGenerator,
    history: CampaignHistoryRuntime,
    seasonNumber: number,
  ): { results: CompetitionResult[]; competitions: CampaignState['competitions'] } {
    const qualifiedByEvent = new Map<string, QualifiedAthlete[]>(
      qualification.perEvent.map((e) => [e.eventId, e.qualified]),
    );
    const continentByCountry = new Map(world.countries.map((c) => [c.id, c.continentId]));

    const program: OlympicEventProgram[] = MVP_EVENTS.map((event) => ({
      event,
      qualified: qualifiedByEvent.get(event.id) ?? [],
    }));

    const outcome = this.games.execute(program, athletesById, rng, {
      season: seasonNumber,
      achievedAt: world.currentDate,
      history,
      continentByCountry,
    });

    const competitions: CampaignState['competitions'] = outcome.results.map((result) => ({
      editionId: result.editionId,
      templateId: OLYMPIC_TEMPLATE_BASE.id,
      eventId: result.eventId,
      seasonNumber,
      date: world.currentDate,
    }));
    return { results: outcome.results, competitions };
  }

  private rebuildRankings(
    results: CompetitionResult[],
    competitions: CampaignState['competitions'],
  ): Ranking[] {
    const templateByEdition = new Map(competitions.map((c) => [c.editionId, c.templateId]));
    const contributions: RankingContribution[] = results.map((result) => ({
      result,
      template: this.resolveTemplate(templateByEdition.get(result.editionId) ?? 'world-championship'),
    }));
    const eventIds = [...new Set(results.map((r) => r.eventId))];
    return eventIds.map((eventId) => this.rankingSvc.build(eventId, 'WORLD', contributions));
  }

  /** Decrementa contratos; renova os expirados ou transforma o atleta em agente livre. */
  private processContracts(world: World, aiRng: SeededRandomGenerator): { world: World } {
    const athleteById = new Map(world.athletes.map((a) => [a.id, a]));
    const freed = new Set<string>();
    const contracts: Contract[] = [];
    const duration = () => aiRng.nextInt(DEFAULT_CONTRACT.duration.min, DEFAULT_CONTRACT.duration.max);

    for (const contract of world.contracts) {
      const remaining = contract.seasonsRemaining - 1;
      if (remaining > 0) {
        contracts.push({ ...contract, seasonsRemaining: remaining });
        continue;
      }
      // Expirado.
      if (contract.party === 'STAFF') {
        contracts.push({ ...contract, seasonsRemaining: duration() });
      } else if (athleteById.has(contract.personId) && aiRng.next() < DEFAULT_CONTRACT.renewalChance) {
        contracts.push({ ...contract, seasonsRemaining: duration() });
      } else {
        freed.add(contract.personId); // vira agente livre: contrato encerrado
      }
    }

    const athletes = world.athletes.map((a) => (freed.has(a.id) ? { ...a, clubId: undefined } : a));
    const clubs = world.clubs.map((club) => ({
      ...club,
      athleteIds: club.athleteIds.filter((id) => !freed.has(id)),
    }));
    return { world: { ...world, athletes, clubs, contracts } };
  }

  /** Gera a classe anual de jovens e a distribui pelos clubes conforme o recrutamento. */
  private generateYouth(
    world: World,
    rng: SeededRandomGenerator,
    ids: IdFactory,
  ): { world: World } {
    const generator = new AthleteGenerator(YOUTH_GENERATION, ids);
    const clubsById = new Map(
      world.clubs.map((club) => [club.id, { ...club, athleteIds: [...club.athleteIds] }]),
    );
    const newAthletes: Athlete[] = [];
    const newContracts: Contract[] = [];

    for (const country of world.countries) {
      const countryClubs = world.clubs.filter((c) => c.countryId === country.id);
      if (countryClubs.length === 0) continue;
      const weights = countryClubs.map((c) => Math.max(1, c.facilities.recruitment));

      for (const sport of MVP_SPORTS) {
        for (const gender of GENDERS) {
          const cohort = generator.generateCohort(
            { country, sportId: sport.id, gender, ageRange: { min: YOUTH_AGE_RANGE.min, max: YOUTH_AGE_RANGE.max } },
            rng,
          );
          for (const youth of cohort) {
            const club = this.weightedPick(countryClubs, weights, rng);
            youth.clubId = club.id;
            clubsById.get(club.id)!.athleteIds.push(youth.id);
            newAthletes.push(youth);
            newContracts.push({
              id: ids.next('contract'),
              party: 'ATHLETE',
              personId: youth.id,
              clubId: club.id,
              salary: Math.round(averageAbility(youth) * DEFAULT_ECONOMY.athleteSalaryPerAbility),
              seasonsRemaining: rng.nextInt(DEFAULT_CONTRACT.duration.min, DEFAULT_CONTRACT.duration.max),
            });
          }
        }
      }
    }

    return {
      world: {
        ...world,
        athletes: [...world.athletes, ...newAthletes],
        clubs: [...clubsById.values()],
        contracts: [...world.contracts, ...newContracts],
      },
    };
  }

  private weightedPick(clubs: Club[], weights: number[], rng: SeededRandomGenerator): Club {
    const total = weights.reduce((sum, w) => sum + w, 0);
    let roll = rng.next() * total;
    for (let i = 0; i < clubs.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return clubs[i];
    }
    return clubs[clubs.length - 1];
  }

  private mergeFinances(
    existing: ClubLedger[],
    clubFinances: ClubSeasonFinances[],
    seasonNumber: number,
    date: GameDate,
  ): ClubLedger[] {
    const byClub = new Map(
      existing.map((ledger) => [ledger.clubId, { ...ledger, transactions: [...ledger.transactions] }]),
    );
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

  private buildNotifications(
    recordBreaks: RecordBreak[],
    retired: RetiredAthlete[],
    ids: IdFactory,
    date: GameDate,
  ): NotificationEntry[] {
    const notifications: NotificationEntry[] = [];
    for (const rb of recordBreaks) {
      if (rb.record.scopeType !== 'WORLD') continue;
      notifications.push({
        id: ids.next('notif'),
        date,
        kind: 'RECORD',
        message: `Novo recorde mundial em ${rb.record.eventId}: ${rb.record.value.toFixed(2)} ${rb.record.unit}.`,
        read: false,
      });
    }
    for (const r of retired) {
      notifications.push({
        id: ids.next('notif'),
        date,
        kind: 'RETIREMENT',
        message: `${r.athlete.name} encerrou a carreira (legado ${Math.round(r.legacyScore)}).`,
        read: false,
      });
    }
    return notifications;
  }

  private buildNextDecisions(
    world: World,
    playerClubId: string,
    ids: IdFactory,
    deadline: GameDate,
  ): PlayerDecision[] {
    // Decisões de renovação para contratos do clube do jogador que expiram em breve.
    return world.contracts
      .filter((c) => c.clubId === playerClubId && c.party === 'ATHLETE' && c.seasonsRemaining <= 1)
      .map((c) => ({
        id: ids.next('decision'),
        type: 'CONTRACT_RENEWAL',
        subjectId: c.personId,
        deadline,
        resolved: false,
      }));
  }
}
