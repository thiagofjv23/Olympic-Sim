<script setup lang="ts">
import { useGameStore } from '@/app/stores/gameStore';
import { eventById } from '@/config/events/mvpEvents';
import { MVP_SPORTS } from '@/config/sports/mvpSports';

const game = useGameStore();

const athleteName = (athleteId: string): string =>
  game.world.athletes.find((a) => a.id === athleteId)?.name ?? athleteId;

const countryName = (countryId: string): string =>
  game.world.countries.find((c) => c.id === countryId)?.name ?? countryId;

const eventLabel = (eventId: string): string => {
  const event = eventById(eventId);
  if (!event) return eventId;
  const sport = MVP_SPORTS.find((s) => s.id === event.sportId)?.name ?? event.sportId;
  const gender = event.gender === 'MALE' ? 'M' : 'F';
  return `${sport} · ${event.disciplineId} (${gender})`;
};
</script>

<template>
  <section>
    <h1>Competições</h1>
    <p class="subtitle">
      Temporada {{ game.currentYear }} · ano {{ game.olympicCycleYear }} do ciclo
    </p>

    <button
      class="btn primary"
      type="button"
      @click="game.advanceSeason()"
    >
      Avançar temporada
    </button>

    <section
      v-if="game.latestResults.length"
      class="card"
    >
      <h2>Resultados da última temporada</h2>
      <ul>
        <li
          v-for="result in game.latestResults"
          :key="result.editionId"
        >
          <span class="ev">{{ eventLabel(result.eventId) }}</span>
          <span class="who">
            🥇 {{ athleteName(result.standings[0].athleteId) }} ({{ result.standings[0].countryId }})
          </span>
        </li>
      </ul>
    </section>

    <section
      v-if="game.medalTable.length"
      class="card"
    >
      <h2>Jogos Olímpicos — quadro de medalhas</h2>
      <table>
        <thead>
          <tr><th>País</th><th>🥇</th><th>🥈</th><th>🥉</th></tr>
        </thead>
        <tbody>
          <tr
            v-for="row in game.medalTable.slice(0, 8)"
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
  </section>
</template>

<style scoped>
.subtitle {
  opacity: 0.7;
  margin-top: 0.25rem;
}

.btn {
  border: 1px solid rgba(128, 128, 128, 0.35);
  background: transparent;
  color: inherit;
  border-radius: 8px;
  padding: 0.6rem 1rem;
  cursor: pointer;
  width: 100%;
  margin: 1rem 0;
}

.btn.primary {
  border-color: transparent;
  background: #2e6be6;
  color: #fff;
}

.card {
  margin-top: 1.25rem;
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
  font-size: 0.88rem;
}

.ev {
  opacity: 0.75;
}

table {
  width: 100%;
  border-collapse: collapse;
}

th,
td {
  text-align: left;
  padding: 0.35rem 0.5rem;
  border-bottom: 1px solid rgba(128, 128, 128, 0.2);
}

th:not(:first-child),
td:not(:first-child) {
  text-align: center;
  font-variant-numeric: tabular-nums;
}
</style>
