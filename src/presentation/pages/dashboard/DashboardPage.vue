<script setup lang="ts">
import { computed } from 'vue';
import { useGameStore } from '@/app/stores/gameStore';

const game = useGameStore();

const athleteName = (athleteId: string): string =>
  game.world.athletes.find((a) => a.id === athleteId)?.name ?? athleteId;

const year = computed(() => game.world.currentDate.year);
</script>

<template>
  <section>
    <h1>Olympics Sim</h1>
    <p class="subtitle">
      Temporada {{ year }} · seed #{{ game.seed }}
    </p>

    <div class="stats">
      <div class="stat">
        <span>{{ game.world.athletes.length }}</span> atletas
      </div>
      <div class="stat">
        <span>{{ game.world.clubs.length }}</span> clubes
      </div>
      <div class="stat">
        <span>{{ game.seasonsPlayed }}</span> temporadas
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
      v-if="game.podium.length"
      class="card"
    >
      <h2>Mundial de 100 m — pódio</h2>
      <p
        v-if="game.worldRecord"
        class="record"
      >
        🌍 Recorde mundial: {{ game.worldRecord.value.toFixed(2) }} s —
        {{ athleteName(game.worldRecord.holderAthleteId) }} (ano {{ game.worldRecord.achievedAt.year }})
      </p>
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

.record {
  font-size: 0.85rem;
  opacity: 0.85;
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
</style>
