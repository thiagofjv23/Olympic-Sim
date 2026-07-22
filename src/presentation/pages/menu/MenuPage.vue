<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useGameStore } from '@/app/stores/gameStore';
import { SaveManager } from '@/application/services/SaveManager';
import { DexieSaveRepository } from '@/infrastructure/database/repositories/DexieSaveRepository';
import { GameDatabase } from '@/infrastructure/database/GameDatabase';
import type { GameSaveMetadata } from '@/domain/save/GameSave';

const game = useGameStore();
const seedInput = ref(game.seed);
const saves = ref<GameSaveMetadata[]>([]);
const status = ref('');

const manager = new SaveManager(new DexieSaveRepository(new GameDatabase()));

async function refreshSaves(): Promise<void> {
  try {
    saves.value = await manager.list();
  } catch {
    status.value = 'Não foi possível listar os saves.';
  }
}

function startNewGame(): void {
  game.newGame(Number(seedInput.value) || 1);
  status.value = `Novo mundo gerado (seed #${game.seed}).`;
}

function randomGame(): void {
  seedInput.value = Math.floor(Math.random() * 1_000_000);
  startNewGame();
}

async function saveGame(): Promise<void> {
  const save = manager.createSave(
    `Temporada ${game.world.currentDate.year} — seed #${game.seed}`,
    game.world,
    game.playerClubId,
  );
  await manager.persist(save);
  status.value = 'Campanha salva.';
  await refreshSaves();
}

async function loadGame(id: string): Promise<void> {
  const save = await manager.load(id);
  if (!save) return;
  game.loadWorld(save.world, save.playerClubId, save.seed);
  status.value = `Campanha "${save.name}" carregada.`;
}

async function removeSave(id: string): Promise<void> {
  await manager.remove(id);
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
          @click="startNewGame"
        >
          Gerar mundo
        </button>
        <button
          class="btn"
          type="button"
          @click="randomGame"
        >
          Seed aleatória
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

.btn.full {
  width: 100%;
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
