<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '@/app/stores/gameStore';
import { eventById } from '@/config/events/mvpEvents';
import { MVP_SPORTS } from '@/config/sports/mvpSports';

const game = useGameStore();

const athleteName = (athleteId: string): string =>
  game.world.athletes.find((a) => a.id === athleteId)?.name ?? athleteId;

const eventLabel = (eventId: string): string => {
  const event = eventById(eventId);
  if (!event) return eventId;
  const sport = MVP_SPORTS.find((s) => s.id === event.sportId)?.name ?? event.sportId;
  const gender = event.gender === 'MALE' ? 'M' : 'F';
  return `${sport} · ${event.disciplineId} (${gender})`;
};

// Pódio (top 1) de cada resultado da última temporada, no máximo alguns.
const highlights = computed(() =>
  game.latestResults.slice(0, 6).map((result) => ({
    eventId: result.eventId,
    winner: result.standings[0],
  })),
);
</script>

<template>
  <section>
    <h1>Olympics Sim</h1>
    <p class="subtitle">
      Temporada {{ game.currentYear }} · ano {{ game.olympicCycleYear }} do ciclo · seed #{{ game.seed }}
    </p>

    <div class="stats">
      <div class="stat">
        <span>{{ game.world.athletes.length }}</span> atletas
      </div>
      <div class="stat">
        <span>{{ game.seasonsPlayed }}</span> temporadas
      </div>
      <div class="stat">
        <span>{{ game.activeWorldRecords.length }}</span> recordes mundiais
      </div>
    </div>

    <button
      class="btn primary"
      type="button"
      @click="game.advanceSeason()"
    >
      Avançar temporada
    </button>
    <p
      v-if="game.seasonsPlayed > 0"
      class="note"
    >
      {{ game.lastRetirements }} aposentadoria(s) na última temporada.
    </p>

    <section
      v-if="highlights.length"
      class="card"
    >
      <h2>Campeões da última temporada</h2>
      <ul>
        <li
          v-for="item in highlights"
          :key="item.eventId"
        >
          <span class="ev">{{ eventLabel(item.eventId) }}</span>
          <span class="who">{{ athleteName(item.winner.athleteId) }} ({{ item.winner.countryId }})</span>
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

.stats {
  display: flex;
  gap: 0.75rem;
  margin: 1.25rem 0;
}

.stat {
  flex: 1;
  background: rgba(128, 128, 128, 0.12);
  border-radius: 10px;
  padding: 0.75rem;
  font-size: 0.8rem;
  opacity: 0.9;
}

.stat span {
  display: block;
  font-size: 1.4rem;
  font-weight: 700;
}

.btn {
  border: 1px solid rgba(128, 128, 128, 0.35);
  background: transparent;
  color: inherit;
  border-radius: 8px;
  padding: 0.6rem 1rem;
  cursor: pointer;
  width: 100%;
}

.btn.primary {
  border-color: transparent;
  background: #2e6be6;
  color: #fff;
}

.note {
  font-size: 0.85rem;
  opacity: 0.75;
  margin-top: 0.5rem;
}

.card {
  margin-top: 1.5rem;
  background: rgba(128, 128, 128, 0.1);
  border-radius: 12px;
  padding: 1rem;
}

.card ul {
  list-style: none;
  padding: 0;
  margin: 0.5rem 0 0;
}

.card li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.3rem 0;
  font-size: 0.9rem;
}

.ev {
  opacity: 0.75;
}
</style>
