import type { SaveRepository } from '@/application/ports/SaveRepository';
import { toSaveMetadata, type GameSave, type GameSaveMetadata } from '@/domain/save/GameSave';
import type { GameDatabase } from '@/infrastructure/database/GameDatabase';

/** Implementação de `SaveRepository` sobre o Dexie/IndexedDB. */
export class DexieSaveRepository implements SaveRepository {
  constructor(private readonly db: GameDatabase) {}

  async put(save: GameSave): Promise<void> {
    await this.db.saves.put(save);
  }

  async findById(id: string): Promise<GameSave | undefined> {
    return this.db.saves.get(id);
  }

  async listMetadata(): Promise<GameSaveMetadata[]> {
    const saves = await this.db.saves.toArray();
    return saves
      .map(toSaveMetadata)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async delete(id: string): Promise<void> {
    await this.db.saves.delete(id);
  }
}
