<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { AdvanceSeasonService, type SeasonConfig } from '@/application/services/AdvanceSeasonService';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import {
  RegisterCompetitionHistoryService,
  type HistoryState,
} from '@/application/services/RegisterCompetitionHistoryService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import {
  OlympicGamesService,
  type OlympicEventProgram,
} from '@/application/services/OlympicGamesService';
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
import { MVP_SPORTS } from '@/config/sports/mvpSports';
import { IdFactory } from '@/shared/ids/IdFactory';

const seasonConfig: SeasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

const WORLD_100M = '100m-male';

const generateService = new GenerateWorldService();
const advanceService = new AdvanceSeasonService();
const entryService = new BuildEntryListService();
const simulateService = new SimulateCompetitionService();
const historyService = new RegisterCompetitionHistoryService();
const qualificationService = new OlympicQualificationService();
const olympicGamesService = new OlympicGamesService();

const seed = ref(42);
const world = shallowRef<World>(generateService.execute(mvpWorldConfig(seed.value)));
const seasonsPlayed = ref(0);
const lastRetirements = ref(0);
const podium = ref<CompetitionStanding[]>([]);
const worldRecord = ref<RecordEntry | undefined>();
const medalTable = ref<MedalTableRow[]>([]);

const countryName = (countryId: string): string =>
  world.value.countries.find((c) => c.id === countryId)?.name ?? countryId;

let seasonRng = new SeededRandomGenerator(seed.value ^ 0x9e3779b9);
let simRng = new SeededRandomGenerator(seed.value);
let history = newHistoryState();

function newHistoryState(): HistoryState {
  const ids = new IdFactory();
  return {
    records: new RecordBook(ids),
    rivalries: new RivalryTracker(DEFAULT_RIVALRY, ids),
    achievements: new Map<string, AthleteAchievements>(),
  };
}

const athleteName = (athleteId: string): string =>
  world.value.athletes.find((a) => a.id === athleteId)?.name ?? athleteId;

/** Simula o Mundial de 100 m da temporada atual e registra o efeito histórico. */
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
  const { world: next, report } = advanceService.execute(world.value, seasonConfig, seasonRng);
  world.value = next;
  seasonsPlayed.value += 1;
  lastRetirements.value = report.retiredAthleteIds.length;
  runWorldChampionship();
}

/** Classifica e disputa os Jogos Olímpicos com o mundo atual. */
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

const countryRows = computed(() =>
  world.value.countries
    .map((country) => ({
      id: country.id,
      name: country.name,
      athletes: world.value.athletes.filter((a) => a.countryId === country.id).length,
    }))
    .sort((a, b) => b.athletes - a.athletes),
);

const topTalent = computed(() =>
  [...world.value.athletes].sort((a, b) => b.hidden.truePotential - a.hidden.truePotential)[0],
);

const sportName = (sportId: string): string =>
  MVP_SPORTS.find((sport) => sport.id === sportId)?.name ?? sportId;

function regenerate(): void {
  seed.value = Math.floor(Math.random() * 1_000_000);
  world.value = generateService.execute(mvpWorldConfig(seed.value));
  seasonRng = new SeededRandomGenerator(seed.value ^ 0x9e3779b9);
  simRng = new SeededRandomGenerator(seed.value);
  history = newHistoryState();
  seasonsPlayed.value = 0;
  lastRetirements.value = 0;
  medalTable.value = [];
  runWorldChampionship();
}

// Simula o primeiro Mundial já na carga inicial.
runWorldChampionship();
</script>

<template>
  <main class="dashboard">
    <h1>Olympics Sim</h1>
    <p class="subtitle">
      Mundo gerado por seed, com o loop de temporadas (desenvolvimento e aposentadorias).
    </p>

    <section class="stats">
      <div class="stat">
        <span>Ano {{ world.currentDate.year }}</span> temporada
      </div>
      <div class="stat">
        <span>{{ world.clubs.length }}</span> clubes
      </div>
      <div class="stat">
        <span>{{ world.athletes.length }}</span> atletas
      </div>
      <div class="stat">
        <span>#{{ seed }}</span> seed
      </div>
    </section>

    <div class="actions">
      <button
        class="btn primary"
        type="button"
        @click="advanceSeason"
      >
        Avançar temporada
      </button>
      <button
        class="btn"
        type="button"
        @click="runOlympicGames"
      >
        Disputar Jogos Olímpicos
      </button>
      <button
        class="btn"
        type="button"
        @click="regenerate"
      >
        Gerar novo mundo
      </button>
    </div>

    <p
      v-if="seasonsPlayed > 0"
      class="season-note"
    >
      {{ seasonsPlayed }} temporada(s) simulada(s) · {{ lastRetirements }} aposentadoria(s) na última.
    </p>

    <section
      v-if="topTalent"
      class="talent"
    >
      <h2>Maior potencial</h2>
      <p>
        {{ topTalent.name }} ({{ topTalent.countryId }}) — {{ sportName(topTalent.sportId) }},
        potencial real {{ Math.round(topTalent.hidden.truePotential) }},
        {{ topTalent.age }} anos<span v-if="topTalent.hidden.starFactor > 0"> · ⭐ estrela</span>
      </p>
    </section>

    <section
      v-if="podium.length"
      class="podium"
    >
      <h2>Mundial de 100 m (masculino) — pódio</h2>
      <p
        v-if="worldRecord"
        class="record"
      >
        🌍 Recorde mundial: {{ worldRecord.value.toFixed(2) }} s —
        {{ athleteName(worldRecord.holderAthleteId) }} (ano {{ worldRecord.achievedAt.year }})
      </p>
      <ol>
        <li
          v-for="place in podium"
          :key="place.athleteId"
        >
          <span class="place-name">{{ athleteName(place.athleteId) }} ({{ place.countryId }})</span>
          <span class="place-value">{{ place.value?.toFixed(2) }} s</span>
        </li>
      </ol>
    </section>

    <section
      v-if="medalTable.length"
      class="medals"
    >
      <h2>Jogos Olímpicos — quadro de medalhas</h2>
      <table>
        <thead>
          <tr>
            <th>País</th>
            <th>🥇</th>
            <th>🥈</th>
            <th>🥉</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in medalTable.slice(0, 6)"
            :key="row.countryId"
          >
            <td>{{ countryName(row.countryId) }}</td>
            <td>{{ row.gold }}</td>
            <td>{{ row.silver }}</td>
            <td>{{ row.bronze }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="countries">
      <h2>Atletas por país</h2>
      <ul>
        <li
          v-for="row in countryRows"
          :key="row.id"
        >
          <span class="country-name">{{ row.name }}</span>
          <span class="country-count">{{ row.athletes }}</span>
        </li>
      </ul>
    </section>
  </main>
</template>

<style scoped>
.dashboard {
  max-width: 640px;
  margin: 0 auto;
  padding: 2rem 1rem 4rem;
}

.subtitle {
  opacity: 0.75;
  margin-top: 0.25rem;
}

.stats {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1.5rem 0 1rem;
}

.stat {
  flex: 1 1 auto;
  min-width: 110px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 0.75rem 1rem;
  font-size: 0.85rem;
  opacity: 0.9;
}

.stat span {
  display: block;
  font-size: 1.5rem;
  font-weight: 700;
  opacity: 1;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.btn {
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: transparent;
  color: inherit;
  border-radius: 8px;
  padding: 0.5rem 1rem;
  cursor: pointer;
}

.btn:hover {
  background: rgba(255, 255, 255, 0.08);
}

.btn.primary {
  border-color: transparent;
  background: #2e6be6;
}

.btn.primary:hover {
  background: #295fce;
}

.season-note {
  margin-top: 0.75rem;
  font-size: 0.9rem;
  opacity: 0.8;
}

.talent {
  margin-top: 1.5rem;
}

.podium {
  margin-top: 1.5rem;
}

.record {
  font-size: 0.9rem;
  opacity: 0.85;
  margin: 0.25rem 0 0.75rem;
}

.podium ol {
  padding-left: 1.25rem;
}

.podium li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.35rem 0;
}

.place-value {
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
}

.medals {
  margin-top: 1.5rem;
}

.medals table {
  width: 100%;
  border-collapse: collapse;
}

.medals th,
.medals td {
  text-align: left;
  padding: 0.4rem 0.5rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.medals th:not(:first-child),
.medals td:not(:first-child) {
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.countries ul {
  list-style: none;
  padding: 0;
}

.countries li {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.country-count {
  font-weight: 700;
}
</style>
