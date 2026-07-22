import { describe, expect, it } from 'vitest';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import type { GameSave } from '@/domain/save/GameSave';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';
import { CURRENT_SCHEMA_VERSION, migrateSave } from './migrations';
import { exportSave, importSave } from './saveSerialization';

function sampleSave(): GameSave {
  const world = new GenerateWorldService().execute(mvpWorldConfig(7));
  return {
    id: 'save-1',
    name: 'Campanha Teste',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    playerClubId: world.clubs[0].id,
    seed: world.seed,
    world,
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
});
