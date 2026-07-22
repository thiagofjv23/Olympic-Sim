import type { GameSave } from '@/domain/save/GameSave';
import { checksumOf } from '@/infrastructure/persistence/checksum';
import { CURRENT_SCHEMA_VERSION, migrateSave } from '@/infrastructure/persistence/migrations';

/** Envelope de exportação de um Save (ver glossário: Exportação → SaveExport). */
export interface SaveEnvelope {
  format: 'olympics-sim-save';
  schemaVersion: number;
  checksum: string;
  exportedAt: string;
  save: GameSave;
}

/** Serializa um Save em JSON, com versão de schema e checksum. */
export function exportSave(save: GameSave): string {
  const envelope: SaveEnvelope = {
    format: 'olympics-sim-save',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    checksum: checksumOf(save),
    exportedAt: new Date().toISOString(),
    save,
  };
  return JSON.stringify(envelope);
}

/**
 * Lê um Save exportado: valida o formato e o checksum e migra até a versão atual.
 */
export function importSave(json: string): GameSave {
  let envelope: SaveEnvelope;
  try {
    envelope = JSON.parse(json) as SaveEnvelope;
  } catch {
    throw new Error('Save inválido: JSON malformado.');
  }

  if (envelope.format !== 'olympics-sim-save' || !envelope.save) {
    throw new Error('Save inválido: formato desconhecido.');
  }

  if (checksumOf(envelope.save) !== envelope.checksum) {
    throw new Error('Save corrompido: checksum não confere.');
  }

  return migrateSave(envelope.save);
}
