<script setup lang="ts">
import { computed, ref } from 'vue';
import { useGameStore } from '@/app/stores/gameStore';
import AbilityBar from '@/presentation/components/AbilityBar.vue';
import { MVP_SPORTS } from '@/config/sports/mvpSports';

const game = useGameStore();
const expandedId = ref<string | null>(null);

const club = computed(() => game.world.clubs.find((c) => c.id === game.playerClubId));

const roster = computed(() =>
  game.world.athletes
    .filter((a) => a.clubId === game.playerClubId)
    .sort((a, b) => b.estimatedPotential - a.estimatedPotential),
);

const sportName = (sportId: string): string =>
  MVP_SPORTS.find((s) => s.id === sportId)?.name ?? sportId;

function toggle(id: string): void {
  expandedId.value = expandedId.value === id ? null : id;
}
</script>

<template>
  <section>
    <h1>{{ club?.name ?? 'Clube' }}</h1>
    <p
      v-if="club"
      class="subtitle"
    >
      Prestígio {{ Math.round(club.prestige) }} · reserva
      {{ Math.round(club.financialReserve).toLocaleString('pt-BR') }} · {{ roster.length }} atletas
    </p>

    <ul class="roster">
      <li
        v-for="athlete in roster"
        :key="athlete.id"
        class="athlete"
        @click="toggle(athlete.id)"
      >
        <div class="head">
          <span class="name">
            {{ athlete.name }}
            <span
              v-if="athlete.hidden.starFactor >= 60"
              title="Talento geracional"
            >⭐</span>
          </span>
          <span class="meta">{{ sportName(athlete.sportId) }} · {{ athlete.age }}a</span>
        </div>
        <div class="pot">
          Potencial estimado: {{ Math.round(athlete.estimatedPotential) }}
        </div>
        <div
          v-if="expandedId === athlete.id"
          class="details"
        >
          <AbilityBar
            label="Primário"
            :value="athlete.abilities.primary"
          />
          <AbilityBar
            label="Secundário"
            :value="athlete.abilities.secondary"
          />
          <AbilityBar
            label="Terciário"
            :value="athlete.abilities.tertiary"
          />
          <AbilityBar
            label="Quaternário"
            :value="athlete.abilities.quaternary"
          />
          <div class="attrs">
            <span>Moral {{ Math.round(athlete.attributes.morale) }}</span>
            <span>Constância {{ Math.round(athlete.attributes.consistency) }}</span>
            <span>Experiência {{ Math.round(athlete.attributes.experience) }}</span>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.subtitle {
  opacity: 0.7;
  margin-top: 0.25rem;
  font-size: 0.85rem;
}

.roster {
  list-style: none;
  padding: 0;
  margin-top: 1rem;
}

.athlete {
  background: rgba(128, 128, 128, 0.1);
  border-radius: 10px;
  padding: 0.75rem;
  margin-bottom: 0.5rem;
  cursor: pointer;
}

.head {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}

.name {
  font-weight: 600;
}

.meta {
  opacity: 0.7;
  font-size: 0.85rem;
  white-space: nowrap;
}

.pot {
  font-size: 0.8rem;
  opacity: 0.7;
  margin-top: 0.25rem;
}

.details {
  margin-top: 0.6rem;
  display: grid;
  gap: 0.4rem;
}

.attrs {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  font-size: 0.8rem;
  opacity: 0.8;
  margin-top: 0.25rem;
}
</style>
