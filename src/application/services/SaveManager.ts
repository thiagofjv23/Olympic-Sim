import type { SaveRepository } from '@/application/ports/SaveRepository';
import type { GameSave, GameSaveMetadata } from '@/domain/save/GameSave';
import type { World } from '@/domain/world/World';
import { CURRENT_SCHEMA_VERSION, migrateSave } from '@/infrastructure/persistence/migrations';
import { exportSave, importSave } from '@/infrastructure/persistence/saveSerialization';

/** Fontes de tempo e id injetáveis, para saves determinísticos em teste. */
export interface SaveManagerClock {
  now(): string;
  newId(): string;
}

const defaultClock: SaveManagerClock = {
  now: () => new Date().toISOString(),
  newId: () =>
    globalThis.crypto?.randomUUID?.() ??
    `save-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
};

/**
 * Orquestra a criação, persistência, listagem e exportação/importação de Saves.
 *
 * Depende apenas da porta `SaveRepository`; não conhece o Dexie.
 */
export class SaveManager {
  constructor(
    private readonly repository: SaveRepository,
    private readonly clock: SaveManagerClock = defaultClock,
  ) {}

  /** Cria um novo Save a partir de um Mundo gerado (ainda não persistido). */
  createSave(name: string, world: World, playerClubId: string): GameSave {
    const timestamp = this.clock.now();
    return {
      id: this.clock.newId(),
      name,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      createdAt: timestamp,
      updatedAt: timestamp,
      playerClubId,
      seed: world.seed,
      world,
    };
  }

  /** Persiste um Save, atualizando a data de modificação. */
  async persist(save: GameSave): Promise<GameSave> {
    const updated = { ...save, updatedAt: this.clock.now() };
    await this.repository.put(updated);
    return updated;
  }

  /** Carrega um Save por id, migrando-o para a versão atual do schema. */
  async load(id: string): Promise<GameSave | undefined> {
    const save = await this.repository.findById(id);
    return save ? migrateSave(save) : undefined;
  }

  list(): Promise<GameSaveMetadata[]> {
    return this.repository.listMetadata();
  }

  remove(id: string): Promise<void> {
    return this.repository.delete(id);
  }

  /** Exporta um Save para uma string JSON com checksum. */
  export(save: GameSave): string {
    return exportSave(save);
  }

  /** Importa um Save de uma string JSON, validando e migrando. */
  import(json: string): GameSave {
    return importSave(json);
  }
}
