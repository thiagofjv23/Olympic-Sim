import {
  wrapWorldIntoCampaign,
  type CampaignState,
} from '@/domain/campaign/CampaignState';
import type { GameSave } from '@/domain/save/GameSave';
import type { World } from '@/domain/world/World';

/** Versão atual do schema de Save. Incrementar a cada mudança incompatível. */
export const CURRENT_SCHEMA_VERSION = 6;

/**
 * Migração de Save: transforma o payload da versão `toVersion - 1` para `toVersion`.
 * Recebe o payload cru (o formato antigo não satisfaz o tipo `GameSave` atual).
 */
export type SaveMigration = (save: unknown) => GameSave;

/** Formato do Save no schema v1 (embutia apenas o Mundo). */
interface GameSaveV1 {
  id: string;
  name: string;
  schemaVersion: number;
  createdAt: string;
  updatedAt: string;
  playerClubId: string;
  seed: number;
  world: World;
}

/**
 * Registro de migrações, indexado pela versão de destino. Para chegar da versão N à
 * versão atual, aplica-se, em ordem, cada migração de N+1 até CURRENT_SCHEMA_VERSION.
 */
export const SAVE_MIGRATIONS: Readonly<Record<number, SaveMigration>> = {
  // v1 (apenas World) → v2 (CampaignState). Históricos vazios e RNGs reinicializados
  // pela seed; a progressão do RNG do save v1 é irrecuperável (perda documentada).
  2: (save) => {
    const v1 = save as GameSaveV1;
    return {
      id: v1.id,
      name: v1.name,
      schemaVersion: 2,
      createdAt: v1.createdAt,
      updatedAt: v1.updatedAt,
      campaign: wrapWorldIntoCampaign(v1.world, v1.playerClubId, v1.seed, v1.name),
    };
  },
  // v2 → v3: gestão do clube (diretrizes de atletas + melhorias de instalação).
  // Campos novos começam vazios; nada mais muda.
  3: (save) => {
    const v2 = save as GameSave;
    const campaign = v2.campaign as CampaignState & Partial<Pick<CampaignState, 'athleteDirectives' | 'facilityUpgrades'>>;
    return {
      ...v2,
      schemaVersion: 3,
      campaign: {
        ...campaign,
        schemaVersion: 3,
        athleteDirectives: campaign.athleteDirectives ?? [],
        facilityUpgrades: campaign.facilityUpgrades ?? [],
      },
    };
  },
  // v3 → v4: histórico de evolução (retratos anuais por atleta). Começa vazio; o
  // histórico anterior a esta versão não é reconstruído (só passa a acumular daqui).
  4: (save) => {
    const v3 = save as GameSave;
    const campaign = v3.campaign as CampaignState & Partial<Pick<CampaignState, 'athleteSnapshots'>>;
    return {
      ...v3,
      schemaVersion: 4,
      campaign: {
        ...campaign,
        schemaVersion: 4,
        athleteSnapshots: campaign.athleteSnapshots ?? [],
      },
    };
  },
  // v4 → v5: mercado de transferências (anúncios de atletas). Começa vazio.
  5: (save) => {
    const v4 = save as GameSave;
    const campaign = v4.campaign as CampaignState & Partial<Pick<CampaignState, 'transferListings'>>;
    return {
      ...v4,
      schemaVersion: 5,
      campaign: {
        ...campaign,
        schemaVersion: 5,
        transferListings: campaign.transferListings ?? [],
      },
    };
  },
  // v5 → v6: negociações persistentes, duas janelas, históricos e extrato de todos
  // os clubes. Saldos iniciais são inferidos sem alterar a reserva já salva.
  6: (save) => {
    const v5 = save as GameSave;
    const campaign = v5.campaign as CampaignState & Partial<Pick<CampaignState,
      'marketWindow' | 'transferOffers' | 'transferHistory' | 'contractHistory' | 'transferredAthleteIds'
    >>;
    const existing = new Map(campaign.financialHistory.map((ledger) => [ledger.clubId, ledger]));
    const financialHistory = campaign.world.clubs.map((club) => {
      const ledger = existing.get(club.id);
      const total = ledger?.transactions.reduce((sum, transaction) => sum + transaction.amount, 0) ?? 0;
      return {
        clubId: club.id,
        openingBalance: ledger?.openingBalance ?? club.financialReserve - total,
        transactions: ledger?.transactions ?? [],
      };
    });
    return {
      ...v5,
      schemaVersion: 6,
      campaign: {
        ...campaign,
        schemaVersion: 6,
        financialHistory,
        marketWindow: campaign.marketWindow ?? {
          seasonNumber: campaign.season.seasonNumber,
          activeWindow: 'FIRST',
          completedWindows: [],
        },
        transferOffers: campaign.transferOffers ?? [],
        transferHistory: campaign.transferHistory ?? [],
        contractHistory: campaign.contractHistory ?? [],
        transferredAthleteIds: campaign.transferredAthleteIds ?? [],
      },
    };
  },
};

/**
 * Migra um Save até a versão atual do schema.
 *
 * Lança erro se o Save for de uma versão futura (produzido por um jogo mais novo).
 */
export function migrateSave(save: GameSave): GameSave {
  if (save.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Save com schema ${save.schemaVersion} é mais novo que o suportado (${CURRENT_SCHEMA_VERSION}).`,
    );
  }

  let migrated: GameSave = save;
  for (let version = save.schemaVersion + 1; version <= CURRENT_SCHEMA_VERSION; version++) {
    const migration = SAVE_MIGRATIONS[version];
    if (!migration) {
      throw new Error(`Migração ausente para a versão de schema ${version}.`);
    }
    migrated = { ...migration(migrated), schemaVersion: version };
  }
  return migrated;
}
