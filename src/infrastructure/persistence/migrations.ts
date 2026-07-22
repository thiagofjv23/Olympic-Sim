import type { GameSave } from '@/domain/save/GameSave';

/** Versão atual do schema de Save. Incrementar a cada mudança incompatível. */
export const CURRENT_SCHEMA_VERSION = 1;

/**
 * Migração de Save: transforma o payload da versão `toVersion - 1` para `toVersion`.
 */
export type SaveMigration = (save: GameSave) => GameSave;

/**
 * Registro de migrações, indexado pela versão de destino. Para chegar da versão N à
 * versão atual, aplica-se, em ordem, cada migração de N+1 até CURRENT_SCHEMA_VERSION.
 *
 * Ainda vazio (schema v1 é o inicial); novas versões registram suas migrações aqui.
 */
export const SAVE_MIGRATIONS: Readonly<Record<number, SaveMigration>> = {};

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

  let migrated = save;
  for (let version = save.schemaVersion + 1; version <= CURRENT_SCHEMA_VERSION; version++) {
    const migration = SAVE_MIGRATIONS[version];
    if (!migration) {
      throw new Error(`Migração ausente para a versão de schema ${version}.`);
    }
    migrated = { ...migration(migrated), schemaVersion: version };
  }
  return migrated;
}
