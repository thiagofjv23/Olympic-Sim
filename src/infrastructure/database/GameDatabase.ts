import Dexie, { type Table } from 'dexie';
import type { GameSave } from '@/domain/save/GameSave';

/**
 * Banco de dados local do jogo sobre IndexedDB, via Dexie.
 *
 * O versionamento do schema fica em `version(n).stores(...)`. Cada mudança de schema
 * do banco exige uma nova versão aqui (ver glossário: Migração → Migration).
 */
export class GameDatabase extends Dexie {
  saves!: Table<GameSave, string>;

  constructor(name = 'olympics-sim') {
    super(name);
    // v1: um registro por Save, indexado por id, nome e data de atualização.
    this.version(1).stores({
      saves: 'id, name, updatedAt',
    });
  }
}
