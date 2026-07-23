import type { CampaignState } from '@/domain/campaign/CampaignState';
import type { GameDate } from '@/shared/dates/GameDate';

/**
 * Save: conjunto persistido que permite continuar uma campanha (ver glossário:
 * Save → GameSave).
 *
 * A partir do schema v2 o save embute a **campanha inteira** (`CampaignState`), não
 * apenas o Mundo. Datas reais (criação/atualização) usam `string` ISO.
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
  campaign: CampaignState;
}

/** Metadados leves de um Save, para listagem sem carregar a campanha inteira. */
export interface GameSaveMetadata {
  id: string;
  name: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  seed: number;
  currentDate: GameDate;
  seasonNumber: number;
}

export function toSaveMetadata(save: GameSave): GameSaveMetadata {
  return {
    id: save.id,
    name: save.name,
    schemaVersion: save.schemaVersion,
    createdAt: save.createdAt,
    updatedAt: save.updatedAt,
    seed: save.campaign.seed,
    currentDate: save.campaign.world.currentDate,
    seasonNumber: save.campaign.season.seasonNumber,
  };
}
