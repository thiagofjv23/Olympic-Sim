import { defineStore } from 'pinia';
import { computed, shallowRef } from 'vue';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { createCampaign } from '@/application/campaign/createCampaign';
import type { SaveManager } from '@/application/services/SaveManager';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import type { GameSaveMetadata } from '@/domain/save/GameSave';
import { buildMedalTable } from '@/domain/olympics/MedalTable';
import { OLYMPIC_TEMPLATE_BASE } from '@/config/olympics/olympicConfig';

const DEFAULT_SEED = 42;

/**
 * Estado central da campanha. Guarda um único `CampaignState` serializável e expõe
 * ações; nenhuma tela executa regra de jogo nem toca no Dexie. A persistência é
 * injetada pelo composition root (`configurePersistence`).
 */
export const useGameStore = defineStore('game', () => {
  const advanceSeasonService = new AdvanceCampaignSeasonService();
  const state = shallowRef<CampaignState>(createCampaign(DEFAULT_SEED));
  let saveManager: SaveManager | null = null;

  function configurePersistence(manager: SaveManager): void {
    saveManager = manager;
  }

  // --- estado derivado (somente leitura) ---
  const campaign = computed(() => state.value);
  const world = computed(() => state.value.world);
  const seed = computed(() => state.value.seed);
  const playerClubId = computed(() => state.value.playerClubId);
  const seasonsPlayed = computed(() => state.value.season.seasonNumber);
  const currentYear = computed(() => state.value.world.currentDate.year);
  const olympicCycleYear = computed(() => state.value.olympicCycleYear);

  /** Índice da última temporada disputada (ou -1 se nenhuma). */
  const lastSeasonPlayed = computed(() => state.value.season.seasonNumber - 1);

  const lastRetirements = computed(
    () => state.value.retiredAthletes.filter((r) => r.retiredAt.year === currentYear.value - 1).length,
  );

  /** Resultados da última temporada disputada (qualquer prova; sem prova fixa). */
  const latestResults = computed(() => {
    if (lastSeasonPlayed.value < 0) return [];
    const editions = new Set(
      state.value.competitions
        .filter((c) => c.seasonNumber === lastSeasonPlayed.value)
        .map((c) => c.editionId),
    );
    return state.value.results.filter((r) => editions.has(r.editionId));
  });

  /** Recordes mundiais atualmente ativos. */
  const activeWorldRecords = computed(() =>
    state.value.records.filter((r) => r.scopeType === 'WORLD' && r.isActive),
  );

  /** Quadro de medalhas dos Jogos Olímpicos mais recentes. */
  const medalTable = computed(() => {
    const olympicEditions = state.value.competitions.filter(
      (c) => c.templateId === OLYMPIC_TEMPLATE_BASE.id,
    );
    if (olympicEditions.length === 0) return [];
    const lastOlympicSeason = Math.max(...olympicEditions.map((c) => c.seasonNumber));
    const editions = new Set(
      olympicEditions.filter((c) => c.seasonNumber === lastOlympicSeason).map((c) => c.editionId),
    );
    return buildMedalTable(state.value.results.filter((r) => editions.has(r.editionId)));
  });

  // --- ações ---
  function newGame(nextSeed: number): void {
    state.value = createCampaign(nextSeed);
  }

  function advanceSeason(): void {
    state.value = advanceSeasonService.execute(state.value);
  }

  async function saveCampaign(name?: string): Promise<void> {
    if (!saveManager) throw new Error('Persistência não configurada.');
    const save = saveManager.createSave(name ?? state.value.name, state.value);
    await saveManager.persist(save);
  }

  async function listSaves(): Promise<GameSaveMetadata[]> {
    return saveManager ? saveManager.list() : [];
  }

  /** Carrega um save inteiro. Não zera temporadas, história, rankings nem RNGs. */
  async function loadCampaign(id: string): Promise<boolean> {
    if (!saveManager) return false;
    const save = await saveManager.load(id);
    if (!save) return false;
    state.value = save.campaign;
    return true;
  }

  async function deleteSave(id: string): Promise<void> {
    if (saveManager) await saveManager.remove(id);
  }

  return {
    campaign,
    world,
    seed,
    playerClubId,
    seasonsPlayed,
    currentYear,
    olympicCycleYear,
    lastRetirements,
    latestResults,
    activeWorldRecords,
    medalTable,
    configurePersistence,
    newGame,
    advanceSeason,
    saveCampaign,
    listSaves,
    loadCampaign,
    deleteSave,
  };
});
