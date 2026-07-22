<script setup lang="ts">
import { computed, ref } from 'vue';
import { BuildEntryListService } from '@/application/services/BuildEntryListService';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { SimulateCompetitionService } from '@/application/services/SimulateCompetitionService';
import { SeededRandomGenerator } from '@/domain/simulation/RandomGenerator';
import { competitionTemplateById } from '@/config/competitions/mvpCompetitions';
import { eventById } from '@/config/events/mvpEvents';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { MVP_SPORTS } from '@/config/sports/mvpSports';

const seed = ref(42);
const service = new GenerateWorldService();

const world = computed(() => service.execute(mvpWorldConfig(seed.value)));

const athleteName = (athleteId: string): string =>
  world.value.athletes.find((a) => a.id === athleteId)?.name ?? athleteId;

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
}
</script>

<template>
  <main class="dashboard">
    <h1>Olympics Sim</h1>
    <p class="subtitle">
      Fase 2 — Mundo mínimo gerado a partir de uma seed.
    </p>

    <section class="stats">
      <div class="stat">
        <span>{{ world.countries.length }}</span> países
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

    <button
      class="regen"
      type="button"
      @click="regenerate"
    >
      Gerar novo mundo
    </button>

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

.regen {
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: transparent;
  color: inherit;
  border-radius: 8px;
  padding: 0.5rem 1rem;
  cursor: pointer;
}

.regen:hover {
  background: rgba(255, 255, 255, 0.08);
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
