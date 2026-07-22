<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { AdvanceSeasonService, type SeasonConfig } from '@/application/services/AdvanceSeasonService';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import type { World } from '@/domain/world/World';
import { DEFAULT_RETIREMENT } from '@/domain/progression/Retirement';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import { DEFAULT_AGE_CURVE, DEFAULT_PROGRESSION } from '@/config/balance/progression';
import { DEFAULT_ECONOMY } from '@/config/economy/economy';
import { eventById } from '@/config/events/mvpEvents';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { MVP_SPORTS } from '@/config/sports/mvpSports';

const seasonConfig: SeasonConfig = {
  ageCurve: DEFAULT_AGE_CURVE,
  progression: DEFAULT_PROGRESSION,
  retirement: DEFAULT_RETIREMENT,
  economy: DEFAULT_ECONOMY,
};

const generateService = new GenerateWorldService();
const advanceService = new AdvanceSeasonService();

const seed = ref(42);
const world = shallowRef<World>(generateService.execute(mvpWorldConfig(seed.value)));
const seasonsPlayed = ref(0);
const lastRetirements = ref(0);
let seasonRng = new SeededRandomGenerator(seed.value ^ 0x9e3779b9);

const athleteName = (athleteId: string): string =>
  world.value.athletes.find((a) => a.id === athleteId)?.name ?? athleteId;

function advanceSeason(): void {
  const { world: next, report } = advanceService.execute(world.value, seasonConfig, seasonRng);
  world.value = next;
  seasonsPlayed.value += 1;
  lastRetirements.value = report.retiredAthleteIds.length;
}

const podium = computed(() => {
  const event = eventById('100m-male');
  const template = competitionTemplateById('world-championship');
  if (!event || !template) return [];

  const entries = new BuildEntryListService().execute(world.value.athletes, event, template);
  const byId = new Map(world.value.athletes.map((a) => [a.id, a]));
  const result = new SimulateCompetitionService().execute(
    { id: 'demo', templateId: template.id, eventId: event.id, season: 1, entries },
    template,
    event,
    byId,
    new SeededRandomGenerator(seed.value),
  );
  return result.standings.slice(0, 3);
});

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
  seasonsPlayed.value = 0;
  lastRetirements.value = 0;
}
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
