import { defineStore } from 'pinia';
import { ref, shallowRef } from 'vue';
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
import type { CompetitionStanding } from '@/domain/competition/CompetitionEdition';
import type { RecordEntry } from '@/domain/records/RecordEntry';
import { RecordBook } from '@/domain/records/RecordBook';
import { RivalryTracker } from '@/domain/rivalry/RivalryTracker';
import type { AthleteAchievements } from '@/domain/history/Legacy';
import type { MedalTableRow } from '@/domain/olympics/MedalTable';
import {
  OlympicQualificationService,
  type QualificationCandidate,
} from '@/domain/olympics/OlympicQualification';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { technicalStrength } from '@/domain/simulation/formulas/performance';
import type { World } from '@/domain/world/World';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { DEFAULT_RIVALRY } from '@/config/balance/history';
import { eventById, MVP_EVENTS } from '@/config/events/mvpEvents';
import { olympicQualificationFor } from '@/config/olympics/olympicConfig';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { IdFactory } from '@/shared/ids/IdFactory';

const SEASON_CONFIG: SeasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

const WORLD_100M = '100m-male';

function newHistoryState(): HistoryState {
  const ids = new IdFactory();
  return {
    records: new RecordBook(ids),
    rivalries: new RivalryTracker(DEFAULT_RIVALRY, ids),
    achievements: new Map<string, AthleteAchievements>(),
  };
}

/**
 * Estado central da campanha em curso. Encapsula os serviços de aplicação e expõe
 * ações para a interface; nenhuma tela executa a lógica do jogo diretamente.
 */
export const useGameStore = defineStore('game', () => {
  const generateService = new GenerateWorldService();
  const advanceService = new AdvanceSeasonService();
  const entryService = new BuildEntryListService();
  const simulateService = new SimulateCompetitionService();
  const historyService = new RegisterCompetitionHistoryService();
  const qualificationService = new OlympicQualificationService();
  const olympicGamesService = new OlympicGamesService();

  const seed = ref(42);
  const world = shallowRef<World>(generateService.execute(mvpWorldConfig(seed.value)));
  const playerClubId = ref<string>(world.value.clubs[0]?.id ?? '');
  const seasonsPlayed = ref(0);
  const lastRetirements = ref(0);
  const podium = ref<CompetitionStanding[]>([]);
  const worldRecord = ref<RecordEntry | undefined>();
  const medalTable = ref<MedalTableRow[]>([]);

  let history = newHistoryState();
  let seasonRng = new SeededRandomGenerator(seed.value ^ 0x9e3779b9);
  let simRng = new SeededRandomGenerator(seed.value);

  function resetRuntime(): void {
    history = newHistoryState();
    seasonRng = new SeededRandomGenerator(seed.value ^ 0x9e3779b9);
    simRng = new SeededRandomGenerator(seed.value);
    seasonsPlayed.value = 0;
    lastRetirements.value = 0;
    medalTable.value = [];
    runWorldChampionship();
  }

  function newGame(nextSeed: number): void {
    seed.value = nextSeed;
    world.value = generateService.execute(mvpWorldConfig(nextSeed));
    playerClubId.value = world.value.clubs[0]?.id ?? '';
    resetRuntime();
  }

  function loadWorld(loaded: World, clubId: string, loadedSeed: number): void {
    seed.value = loadedSeed;
    world.value = loaded;
    playerClubId.value = clubId;
    resetRuntime();
  }

  function runWorldChampionship(): void {
    const event = eventById(WORLD_100M);
    const template = competitionTemplateById('world-championship');
    if (!event || !template) return;

    const entries = entryService.execute(world.value.athletes, event, template);
    const byId = new Map(world.value.athletes.map((a) => [a.id, a]));
    const result = simulateService.execute(
      { id: `wc-${world.value.currentDate.year}`, templateId: template.id, eventId: event.id, season: 1, entries },
      template,
      event,
      byId,
      simRng,
    );
    historyService.execute(
      result,
      {
        event,
        level: template.level,
        editionId: `wc-${world.value.currentDate.year}`,
        achievedAt: world.value.currentDate,
        athletesById: byId,
        continentByCountry: new Map(world.value.countries.map((c) => [c.id, c.continentId])),
      },
      history,
    );

    podium.value = result.standings.slice(0, 3);
    worldRecord.value = history.records.getActive('WORLD', 'world', WORLD_100M);
  }

  function advanceSeason(): void {
    const { world: next, report } = advanceService.execute(world.value, SEASON_CONFIG, seasonRng);
    world.value = next;
    seasonsPlayed.value += 1;
    lastRetirements.value = report.retiredAthleteIds.length;
    runWorldChampionship();
  }

  function runOlympicGames(): void {
    const continentByCountry = new Map(world.value.countries.map((c) => [c.id, c.continentId]));
    const athletesById = new Map(world.value.athletes.map((a) => [a.id, a]));

    const program: OlympicEventProgram[] = MVP_EVENTS.map((event) => {
      const config = olympicQualificationFor(event);
      const ranked = world.value.athletes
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
      return { event, qualified: qualificationService.qualify(config, candidates) };
    });

    const outcome = olympicGamesService.execute(program, athletesById, simRng, {
      season: world.value.currentDate.year,
      achievedAt: world.value.currentDate,
      history,
      continentByCountry,
    });
    medalTable.value = outcome.medalTable;
    worldRecord.value = history.records.getActive('WORLD', 'world', WORLD_100M);
  }

  function getHistory(): HistoryState {
    return history;
  }

  // Simula o primeiro Mundial já na inicialização.
  runWorldChampionship();

  return {
    seed,
    world,
    playerClubId,
    seasonsPlayed,
    lastRetirements,
    podium,
    worldRecord,
    medalTable,
    newGame,
    loadWorld,
    advanceSeason,
    runWorldChampionship,
    runOlympicGames,
    getHistory,
  };
});
