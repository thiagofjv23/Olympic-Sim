<script setup lang="ts">
import { useGameStore } from '@/app/stores/gameStore';

const game = useGameStore();

const athleteName = (athleteId: string): string =>
  game.world.athletes.find((a) => a.id === athleteId)?.name ?? athleteId;

const countryName = (countryId: string): string =>
  game.world.countries.find((c) => c.id === countryId)?.name ?? countryId;
</script>

<template>
  <section>
    <h1>Competições</h1>
    <p class="subtitle">
      Temporada {{ game.world.currentDate.year }}
    </p>

    <div class="actions">
      <button
        class="btn"
        type="button"
        @click="game.runWorldChampionship()"
      >
        Disputar Mundial de 100 m
      </button>
      <button
        class="btn primary"
        type="button"
        @click="game.runOlympicGames()"
      >
        Disputar Jogos Olímpicos
      </button>
    </div>

    <section
      v-if="game.podium.length"
      class="card"
    >
      <h2>Mundial de 100 m — pódio</h2>
      <ol>
        <li
          v-for="place in game.podium"
          :key="place.athleteId"
        >
          <span>{{ athleteName(place.athleteId) }} ({{ place.countryId }})</span>
          <span class="value">{{ place.value?.toFixed(2) }} s</span>
        </li>
      </ol>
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

.actions {
  display: grid;
  gap: 0.5rem;
  margin: 1rem 0;
}

.btn {
  border: 1px solid rgba(128, 128, 128, 0.35);
  background: transparent;
  color: inherit;
  border-radius: 8px;
  padding: 0.6rem 1rem;
  cursor: pointer;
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

.card ol {
  padding-left: 1.2rem;
  margin: 0.5rem 0 0;
}

.card li {
  display: flex;
  justify-content: space-between;
  padding: 0.3rem 0;
}

.value {
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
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
