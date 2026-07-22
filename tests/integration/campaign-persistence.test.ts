import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { createCampaign } from '@/application/campaign/createCampaign';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import type { GameSave } from '@/domain/save/GameSave';
import { CURRENT_SCHEMA_VERSION } from '@/infrastructure/persistence/migrations';
import { exportSave, importSave } from '@/infrastructure/persistence/saveSerialization';

const runner = new AdvanceCampaignSeasonService();

function advance(state: CampaignState, seasons: number): CampaignState {
  let current = state;
  for (let i = 0; i < seasons; i++) current = runner.execute(current);
  return current;
}

/** Simula um ciclo real de salvar → serializar → carregar. */
function saveAndLoad(state: CampaignState): CampaignState {
  const save: GameSave = {
    id: 'save-eq',
    name: state.name,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    campaign: state,
  };
  return importSave(exportSave(save)).campaign;
}

describe('equivalência de campanha (persistência e RNG)', () => {
  const SEED = 12345;

  it('avanço direto é determinístico para a mesma seed', () => {
    const a = advance(createCampaign(SEED), 8);
    const b = advance(createCampaign(SEED), 8);
    expect(a).toEqual(b);
  });

  it('8 temporadas diretas == 4 + salvar/carregar + 4 (inclusive resultados e RNG)', () => {
    // Campanha A: oito temporadas sem interrupção.
    const finalA = advance(createCampaign(SEED), 8);

    // Campanha B: quatro, salva, carrega, mais quatro.
    const halfB = advance(createCampaign(SEED), 4);
    const reloadedB = saveAndLoad(halfB);
    const finalB = advance(reloadedB, 4);

    // O save/load não deve zerar temporadas, história, rankings nem RNGs.
    expect(reloadedB.season.seasonNumber).toBe(4);
    expect(reloadedB.rng).toEqual(halfB.rng);
    expect(reloadedB.records).toEqual(halfB.records);
    expect(reloadedB.rankings).toEqual(halfB.rankings);

    // Estados finais equivalentes por completo.
    expect(finalB.season).toEqual(finalA.season);
    expect(finalB.rng).toEqual(finalA.rng);
    expect(finalB.results).toEqual(finalA.results);
    expect(finalB.records).toEqual(finalA.records);
    expect(finalB.rankings).toEqual(finalA.rankings);
    expect(finalB.rivalries).toEqual(finalA.rivalries);
    expect(finalB.retiredAthletes).toEqual(finalA.retiredAthletes);
    expect(finalB.world).toEqual(finalA.world);
    expect(finalB).toEqual(finalA);
  });

  it('carregar não dispara nova simulação nem apaga histórico', () => {
    const played = advance(createCampaign(SEED), 5);
    const reloaded = saveAndLoad(played);
    // Nada é recriado ou perdido: o estado carregado é idêntico ao salvo.
    expect(reloaded).toEqual(played);
    expect(reloaded.results.length).toBe(played.results.length);
    expect(reloaded.records.length).toBe(played.records.length);
  });
});
