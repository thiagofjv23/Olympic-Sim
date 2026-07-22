<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '@/app/stores/gameStore';
import { MVP_SPORTS } from '@/config/sports/mvpSports';

const game = useGameStore();

const countryRows = computed(() =>
  game.world.countries
    .map((country) => ({
      id: country.id,
      name: country.name,
      athletes: game.world.athletes.filter((a) => a.countryId === country.id).length,
    }))
    .sort((a, b) => b.athletes - a.athletes),
);

const topTalents = computed(() =>
  [...game.world.athletes]
    .sort((a, b) => b.hidden.truePotential - a.hidden.truePotential)
    .slice(0, 5),
);

const sportName = (sportId: string): string =>
  MVP_SPORTS.find((s) => s.id === sportId)?.name ?? sportId;
</script>

<template>
  <section>
    <h1>Mundo</h1>
    <p class="subtitle">
      {{ game.world.continents.length }} continentes · {{ game.world.countries.length }} países
    </p>

    <section class="card">
      <h2>Maiores talentos</h2>
      <ul class="talents">
        <li
          v-for="athlete in topTalents"
          :key="athlete.id"
        >
          <span>
            {{ athlete.name }} ({{ athlete.countryId }})
            <span v-if="athlete.hidden.starFactor >= 60">⭐</span>
          </span>
          <span class="meta">{{ sportName(athlete.sportId) }} · pot. {{ Math.round(athlete.hidden.truePotential) }}</span>
        </li>
      </ul>
    </section>

    <section class="card">
      <h2>Atletas por país</h2>
      <ul class="countries">
        <li
          v-for="row in countryRows"
          :key="row.id"
        >
          <span>{{ row.name }}</span>
          <span class="count">{{ row.athletes }}</span>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped>
.subtitle {
  opacity: 0.7;
  margin-top: 0.25rem;
}

.card {
  margin-top: 1.25rem;
  background: rgba(128, 128, 128, 0.1);
  border-radius: 12px;
  padding: 1rem;
}

ul {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
}

.talents li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.35rem 0;
  font-size: 0.9rem;
}

.meta {
  opacity: 0.7;
  white-space: nowrap;
}

.countries li {
  display: flex;
  justify-content: space-between;
  padding: 0.4rem 0;
  border-bottom: 1px solid rgba(128, 128, 128, 0.15);
}

.count {
  font-weight: 700;
}
</style>
