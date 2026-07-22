<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useGameStore } from '@/app/stores/gameStore';
import type { SelectableClub } from '@/application/campaign/createCampaign';
import type { GameSaveMetadata } from '@/domain/save/GameSave';
import { countryName, facilityLabel, formatCurrency } from '@/presentation/formatters/labels';

const game = useGameStore();
const router = useRouter();

const seedInput = ref(game.seed);
const clubOptions = ref<SelectableClub[]>([]);
const selectedClubId = ref<string | null>(null);
const saves = ref<GameSaveMetadata[]>([]);
const status = ref('');

async function refreshSaves(): Promise<void> {
  try {
    saves.value = await game.listSaves();
  } catch {
    status.value = 'Não foi possível listar os saves.';
  }
}

/** Gera o mundo e apresenta os clubes; o jogador precisa escolher (não auto-seleciona). */
function previewClubs(): void {
  clubOptions.value = game.previewClubs(Number(seedInput.value) || 1);
  selectedClubId.value = null;
  status.value = `Escolha o clube que você vai comandar (seed #${Number(seedInput.value) || 1}).`;
}

function randomSeed(): void {
  seedInput.value = Math.floor(Math.random() * 1_000_000);
  previewClubs();
}

function confirmClub(): void {
  if (!selectedClubId.value) return;
  game.newGame(Number(seedInput.value) || 1, selectedClubId.value);
  status.value = `Campanha iniciada com ${clubName(selectedClubId.value)}.`;
  clubOptions.value = [];
  selectedClubId.value = null;
  void router.push('/');
}

function clubName(clubId: string): string {
  return clubOptions.value.find((c) => c.clubId === clubId)?.name ?? clubId;
}

async function saveGame(): Promise<void> {
  try {
    await game.saveCampaign(`Temporada ${game.currentYear} — seed #${game.seed}`);
    status.value = 'Campanha salva.';
    await refreshSaves();
  } catch {
    status.value = 'Não foi possível salvar.';
  }
}

async function loadGame(id: string): Promise<void> {
  const ok = await game.loadCampaign(id);
  status.value = ok ? 'Campanha carregada.' : 'Não foi possível carregar.';
}

async function removeSave(id: string): Promise<void> {
  await game.deleteSave(id);
  await refreshSaves();
}

onMounted(refreshSaves);
</script>

<template>
  <section>
    <h1>Menu</h1>

    <section class="card">
      <h2>Nova campanha</h2>
      <div class="row">
        <label for="seed">Seed</label>
        <input
          id="seed"
          v-model="seedInput"
          type="number"
          class="input"
        >
      </div>
      <div class="actions">
        <button
          class="btn primary"
          type="button"
          @click="previewClubs"
        >
          Gerar mundo
        </button>
        <button
          class="btn"
          type="button"
          @click="randomSeed"
        >
          Seed aleatória
        </button>
      </div>

      <div
        v-if="clubOptions.length"
        class="clubs"
      >
        <p class="hint">
          Selecione o clube controlado:
        </p>
        <button
          v-for="club in clubOptions"
          :key="club.clubId"
          type="button"
          class="club"
          :class="{ selected: selectedClubId === club.clubId }"
          @click="selectedClubId = club.clubId"
        >
          <div class="club-head">
            <span class="club-name">{{ club.name }}</span>
            <span class="club-country">{{ countryName(club.countryId) }}</span>
          </div>
          <div class="club-meta">
            <span>Prestígio {{ Math.round(club.prestige) }}</span>
            <span>Orçamento {{ formatCurrency(club.budget) }}</span>
            <span>{{ club.rosterSize }} atletas</span>
          </div>
          <div class="club-meta">
            <span>{{ facilityLabel('training') }} {{ Math.round(club.facilities.training) }}</span>
            <span>{{ facilityLabel('recovery') }} {{ Math.round(club.facilities.recovery) }}</span>
            <span>{{ facilityLabel('recruitment') }} {{ Math.round(club.facilities.recruitment) }}</span>
          </div>
          <div class="club-coach">
            Treinador: {{ club.coachName ?? '—' }}
          </div>
        </button>

        <button
          class="btn primary full"
          type="button"
          :disabled="!selectedClubId"
          @click="confirmClub"
        >
          Iniciar campanha
        </button>
      </div>
    </section>

    <section class="card">
      <h2>Salvar / carregar</h2>
      <button
        class="btn primary full"
        type="button"
        @click="saveGame"
      >
        Salvar campanha atual
      </button>
      <ul
        v-if="saves.length"
        class="saves"
      >
        <li
          v-for="save in saves"
          :key="save.id"
        >
          <span class="save-name">{{ save.name }}</span>
          <span class="save-actions">
            <button
              class="link"
              type="button"
              @click="loadGame(save.id)"
            >Carregar</button>
            <button
              class="link danger"
              type="button"
              @click="removeSave(save.id)"
            >Excluir</button>
          </span>
        </li>
      </ul>
      <p
        v-else
        class="empty"
      >
        Nenhuma campanha salva ainda.
      </p>
    </section>

    <p
      v-if="status"
      class="status"
    >
      {{ status }}
    </p>
  </section>
</template>

<style scoped>
.card {
  margin-top: 1.25rem;
  background: rgba(128, 128, 128, 0.1);
  border-radius: 12px;
  padding: 1rem;
}

.row {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 0.75rem 0;
}

.input {
  flex: 1;
  padding: 0.5rem;
  border-radius: 8px;
  border: 1px solid rgba(128, 128, 128, 0.4);
  background: transparent;
  color: inherit;
}

.actions {
  display: flex;
  gap: 0.5rem;
}

.btn {
  border: 1px solid rgba(128, 128, 128, 0.35);
  background: transparent;
  color: inherit;
  border-radius: 8px;
  padding: 0.55rem 1rem;
  cursor: pointer;
}

.btn.primary {
  border-color: transparent;
  background: #2e6be6;
  color: #fff;
}

.btn.primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn.full {
  width: 100%;
  margin-top: 0.75rem;
}

.clubs {
  margin-top: 1rem;
  display: grid;
  gap: 0.5rem;
}

.hint {
  font-size: 0.85rem;
  opacity: 0.75;
}

.club {
  text-align: left;
  background: rgba(128, 128, 128, 0.08);
  border: 1px solid rgba(128, 128, 128, 0.25);
  border-radius: 10px;
  padding: 0.7rem;
  color: inherit;
  cursor: pointer;
  display: grid;
  gap: 0.3rem;
}

.club.selected {
  border-color: #2e6be6;
  background: rgba(46, 107, 230, 0.12);
}

.club-head {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
}

.club-name {
  font-weight: 600;
}

.club-country {
  opacity: 0.7;
  font-size: 0.85rem;
}

.club-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  font-size: 0.78rem;
  opacity: 0.85;
}

.club-coach {
  font-size: 0.78rem;
  opacity: 0.7;
}

.saves {
  list-style: none;
  padding: 0;
  margin: 0.75rem 0 0;
}

.saves li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0;
  border-bottom: 1px solid rgba(128, 128, 128, 0.15);
  font-size: 0.9rem;
}

.save-actions {
  display: flex;
  gap: 0.75rem;
}

.link {
  background: none;
  border: none;
  color: #5aa0ff;
  cursor: pointer;
  padding: 0;
}

.link.danger {
  color: #e0607a;
}

.empty {
  opacity: 0.6;
  font-size: 0.85rem;
  margin-top: 0.5rem;
}

.status {
  margin-top: 1rem;
  opacity: 0.85;
  font-size: 0.9rem;
}
</style>
