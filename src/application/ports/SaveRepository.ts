import type { GameSave, GameSaveMetadata } from '@/domain/save/GameSave';

/**
 * Porta de persistência de Saves (ver glossário: Repositório → Repository).
 *
 * A camada de aplicação e a interface dependem desta abstração, nunca do Dexie
 * diretamente. Implementações concretas vivem na infraestrutura.
 */
export interface SaveRepository {
  put(save: GameSave): Promise<void>;
  findById(id: string): Promise<GameSave | undefined>;
  listMetadata(): Promise<GameSaveMetadata[]>;
  delete(id: string): Promise<void>;
}
