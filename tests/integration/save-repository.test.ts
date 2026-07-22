import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SaveManager, type SaveManagerClock } from '@/application/services/SaveManager';
import { GenerateWorldService } from '@/application/services/GenerateWorldService';
import { DexieSaveRepository } from '@/infrastructure/database/repositories/DexieSaveRepository';
import { GameDatabase } from '@/infrastructure/database/GameDatabase';
import { mvpWorldConfig } from '@/config/world/mvpWorldConfig';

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

function newWorld(seed = 1) {
  return new GenerateWorldService().execute(mvpWorldConfig(seed));
}

describe('DexieSaveRepository + SaveManager', () => {
  it('persiste e carrega um Save preservando o Mundo', async () => {
    const world = newWorld(5);
    const save = await manager.persist(manager.createSave('Campanha', world, world.clubs[0].id));

    const loaded = await manager.load(save.id);
    expect(loaded).toBeDefined();
    expect(loaded!.world.athletes).toHaveLength(world.athletes.length);
    expect(loaded!.playerClubId).toBe(world.clubs[0].id);
  });

  it('lista metadados sem exigir carregar o Mundo inteiro', async () => {
    const world = newWorld(2);
    await manager.persist(manager.createSave('Minha Campanha', world, world.clubs[0].id));

    const list = await manager.list();
    expect(list).toHaveLength(1);
    expect(list[0].name).toBe('Minha Campanha');
    expect(list[0].currentDate).toEqual(world.currentDate);
    // Metadados não carregam a lista de atletas.
    expect(list[0]).not.toHaveProperty('world');
  });

  it('remove um Save', async () => {
    const world = newWorld();
    const save = await manager.persist(manager.createSave('X', world, world.clubs[0].id));
    await manager.remove(save.id);
    expect(await manager.load(save.id)).toBeUndefined();
  });

  it('faz round-trip via exportação e importação para outro banco', async () => {
    const world = newWorld(8);
    const save = await manager.persist(manager.createSave('Export', world, world.clubs[0].id));
    const json = manager.export(save);

    const otherDb = new GameDatabase(`test-${Math.random().toString(36).slice(2)}`);
    const otherManager = new SaveManager(new DexieSaveRepository(otherDb), fixedClock());
    const imported = otherManager.import(json);
    await otherManager.persist(imported);

    const reloaded = await otherManager.load(imported.id);
    expect(reloaded!.world.athletes).toHaveLength(world.athletes.length);
    await otherDb.delete();
    otherDb.close();
  });
});
