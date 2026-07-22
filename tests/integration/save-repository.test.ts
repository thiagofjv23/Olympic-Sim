import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SaveManager, type SaveManagerClock } from '@/application/services/SaveManager';
import { createCampaign } from '@/application/campaign/createCampaign';
import { DexieSaveRepository } from '@/infrastructure/database/repositories/DexieSaveRepository';
import { GameDatabase } from '@/infrastructure/database/GameDatabase';

/** Relógio determinístico para timestamps e ids previsíveis nos testes. */
function fixedClock(): SaveManagerClock {
  let tick = 0;
  return {
    now: () => `2026-01-01T00:00:${String(tick++).padStart(2, '0')}.000Z`,
    newId: () => 'save-fixed-1',
  };
}

let db: GameDatabase;
let manager: SaveManager;

beforeEach(() => {
  db = new GameDatabase(`test-${Math.random().toString(36).slice(2)}`);
  manager = new SaveManager(new DexieSaveRepository(db), fixedClock());
});

afterEach(async () => {
  await db.delete();
  db.close();
});

describe('DexieSaveRepository + SaveManager', () => {
  it('persiste e carrega um Save preservando a campanha inteira', async () => {
    const campaign = createCampaign(5, 'Campanha');
    const save = await manager.persist(manager.createSave('Campanha', campaign));

    const loaded = await manager.load(save.id);
    expect(loaded).toBeDefined();
    expect(loaded!.campaign.world.athletes).toHaveLength(campaign.world.athletes.length);
    expect(loaded!.campaign.playerClubId).toBe(campaign.playerClubId);
    expect(loaded!.campaign.rng).toEqual(campaign.rng);
  });

  it('lista metadados sem exigir carregar a campanha inteira', async () => {
    const campaign = createCampaign(2, 'Minha Campanha');
    await manager.persist(manager.createSave('Minha Campanha', campaign));

    const list = await manager.list();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Minha Campanha');
    expect(list[0].currentDate).toEqual(campaign.world.currentDate);
    // Metadados não carregam o mundo/campanha.
    expect(list[0]).not.toHaveProperty('campaign');
  });

  it('remove um Save', async () => {
    const save = await manager.persist(manager.createSave('X', createCampaign(1)));
    await manager.remove(save.id);
    expect(await manager.load(save.id)).toBeUndefined();
  });

  it('faz round-trip via exportação e importação para outro banco', async () => {
    const campaign = createCampaign(8, 'Export');
    const save = await manager.persist(manager.createSave('Export', campaign));
    const json = manager.export(save);

    const otherDb = new GameDatabase(`test-${Math.random().toString(36).slice(2)}`);
    const otherManager = new SaveManager(new DexieSaveRepository(otherDb), fixedClock());
    const imported = otherManager.import(json);
    await otherManager.persist(imported);

    const reloaded = await otherManager.load(imported.id);
    expect(reloaded!.campaign.world.athletes).toHaveLength(campaign.world.athletes.length);
    await otherDb.delete();
    otherDb.close();
  });
});
