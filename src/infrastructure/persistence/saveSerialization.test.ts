import { describe, expect, it } from 'vitest';
import { createCampaign } from '@/application/campaign/createCampaign';
import { CAMPAIGN_SCHEMA_VERSION } from '@/domain/campaign/CampaignState';
import type { GameSave } from '@/domain/save/GameSave';
import { CURRENT_SCHEMA_VERSION, migrateSave } from './migrations';
import { exportSave, importSave } from './saveSerialization';

function sampleSave(): GameSave {
  return {
    id: 'save-1',
    name: 'Campanha Teste',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    campaign: createCampaign(7, 'Campanha Teste'),
  };
}

describe('serialização de Save', () => {
  it('exporta e importa preservando o conteúdo', () => {
    const save = sampleSave();
    const restored = importSave(exportSave(save));
    expect(restored).toEqual(save);
  });

  it('rejeita um Save com checksum adulterado', () => {
    const save = sampleSave();
    const envelope = JSON.parse(exportSave(save));
    envelope.save.name = 'Adulterado';
    expect(() => importSave(JSON.stringify(envelope))).toThrow(/checksum/i);
  });

  it('rejeita JSON malformado e formato desconhecido', () => {
    expect(() => importSave('{ nao é json')).toThrow(/malformado/i);
    expect(() => importSave(JSON.stringify({ format: 'outro' }))).toThrow(/formato/i);
  });
});

describe('migração de Save', () => {
  it('mantém um Save já na versão atual', () => {
    const save = sampleSave();
    expect(migrateSave(save)).toEqual(save);
  });

  it('rejeita um Save de versão futura', () => {
    const save = { ...sampleSave(), schemaVersion: CURRENT_SCHEMA_VERSION + 1 };
    expect(() => migrateSave(save)).toThrow(/mais novo/i);
  });

  it('migra um Save antigo (v1, apenas World) para v2 (CampaignState)', () => {
    const campaign = createCampaign(3);
    // Simula o formato v1: World embutido no topo, sem CampaignState.
    const legacyV1 = {
      id: 'old-1',
      name: 'Save antigo',
      schemaVersion: 1,
      createdAt: '2020-01-01T00:00:00.000Z',
      updatedAt: '2020-01-01T00:00:00.000Z',
      playerClubId: campaign.playerClubId,
      seed: campaign.seed,
      world: campaign.world,
    };

    const migrated = migrateSave(legacyV1 as unknown as GameSave);

    expect(migrated.schemaVersion).toBe(CAMPAIGN_SCHEMA_VERSION);
    expect(migrated.campaign.world.athletes).toHaveLength(campaign.world.athletes.length);
    expect(migrated.campaign.playerClubId).toBe(campaign.playerClubId);
    expect(migrated.campaign.seed).toBe(campaign.seed);
    // Estruturas históricas começam vazias; RNGs inicializados.
    expect(migrated.campaign.records).toEqual([]);
    expect(migrated.campaign.rng.competition.state).toBeTypeOf('number');
    expect(migrated).not.toHaveProperty('world');
  });

  it('migra v5 para v6 preservando saldo e criando o mercado persistente', () => {
    const current = sampleSave();
    const legacyCampaign = structuredClone(current.campaign) as unknown as Record<string, unknown>;
    legacyCampaign.schemaVersion = 5;
    delete legacyCampaign.marketWindow;
    delete legacyCampaign.transferOffers;
    delete legacyCampaign.transferHistory;
    delete legacyCampaign.contractHistory;
    delete legacyCampaign.transferredAthleteIds;
    const legacy = {
      ...current,
      schemaVersion: 5,
      campaign: legacyCampaign,
    } as unknown as GameSave;

    const migrated = migrateSave(legacy);
    expect(migrated.schemaVersion).toBe(6);
    expect(migrated.campaign.marketWindow.activeWindow).toBe('FIRST');
    expect(migrated.campaign.transferOffers).toEqual([]);
    expect(migrated.campaign.transferHistory).toEqual([]);
    expect(migrated.campaign.contractHistory).toEqual([]);
    expect(migrated.campaign.financialHistory).toHaveLength(migrated.campaign.world.clubs.length);
    for (const club of migrated.campaign.world.clubs) {
      const ledger = migrated.campaign.financialHistory.find((candidate) => candidate.clubId === club.id)!;
      expect(ledger.openingBalance).toBe(club.financialReserve);
    }
  });
});
