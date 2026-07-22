import type { World } from '@/domain/world/World';
import type { GameDate } from '@/shared/dates/GameDate';

/**
 * Save: conjunto persistido que permite continuar uma campanha (ver glossário:
 * Save → GameSave).
 *
 * Datas reais (criação/atualização) usam `string` ISO para serem serializáveis; a
 * data do calendário do jogo vive dentro do `World` como `GameDate`.
 */
export interface GameSave {
  id: string;
  name: string;
  /** Versão do schema do payload, para migrações. */
  schemaVersion: number;
  /** Data real de criação (ISO). */
  createdAt: string;
  /** Data real da última atualização (ISO). */
  updatedAt: string;
  /** Clube controlado pelo jogador. */
  playerClubId: string;
  seed: number;
  world: World;
}

/** Metadados leves de um Save, para listagem sem carregar o Mundo inteiro. */
export interface GameSaveMetadata {
  id: string;
  name: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  seed: number;
  currentDate: GameDate;
}

export function toSaveMetadata(save: GameSave): GameSaveMetadata {
  return {
    id: save.id,
    name: save.name,
    schemaVersion: save.schemaVersion,
    createdAt: save.createdAt,
    updatedAt: save.updatedAt,
    seed: save.seed,
    currentDate: save.world.currentDate,
  };
}
