import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { ClubManagementService } from '@/application/campaign/ClubManagementService';
import { createCampaign } from '@/application/campaign/createCampaign';
import type { CampaignState } from '@/domain/campaign/CampaignState';
import type { GameSave } from '@/domain/save/GameSave';
import { CURRENT_SCHEMA_VERSION } from '@/infrastructure/persistence/migrations';
import { exportSave, importSave } from '@/infrastructure/persistence/saveSerialization';

const runner = new AdvanceCampaignSeasonService();
const mgmt = new ClubManagementService();

function advance(state: CampaignState, seasons: number): CampaignState {
  let current = state;
  for (let i = 0; i < seasons; i++) current = runner.execute(current);
  return current;
}

/** Salvar → serializar → carregar (mesmo caminho da persistência real). */
function saveAndLoad(state: CampaignState): CampaignState {
  const save: GameSave = {
    id: 'save-snap',
    name: state.name,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    campaign: state,
  };
  return importSave(exportSave(save)).campaign;
}

function snapshotsOf(state: CampaignState, athleteId: string) {
  return state.athleteSnapshots.filter((s) => s.athleteId === athleteId);
}

describe('retratos anuais de evolução (AthleteSeasonSnapshot)', () => {
  it('avançar uma temporada cria um snapshot por atleta', () => {
    const base = createCampaign(3);
    const someId = base.world.athletes[0].id;

    const next = advance(base, 1);
    // Um snapshot por atleta presente ao fim da temporada.
    expect(next.athleteSnapshots.length).toBe(next.world.athletes.length);
    const snaps = snapshotsOf(next, someId);
    expect(snaps).toHaveLength(1);
    expect(snaps[0].season).toBe(0);
    expect(snaps[0].year).toBe(next.world.currentDate.year);
  });

  it('avançar cinco temporadas cria cinco snapshots por atleta sobrevivente', () => {
    const base = createCampaign(3);
    const initialIds = new Set(base.world.athletes.map((a) => a.id));

    const final = advance(base, 5);
    const survivors = final.world.athletes.filter((a) => initialIds.has(a.id));
    expect(survivors.length).toBeGreaterThan(0);
    for (const survivor of survivors) {
      expect(snapshotsOf(final, survivor.id)).toHaveLength(5);
    }
  });

  it('o snapshot reflete o estado após a progressão da temporada', () => {
    const base = createCampaign(3);
    const young = base.world.athletes
      .filter((a) => a.age >= 18 && a.age <= 20)
      .sort((a, b) => a.age - b.age)[0];

    const next = advance(base, 1);
    const snap = snapshotsOf(next, young.id)[0];
    const progressed = next.world.athletes.find((a) => a.id === young.id)!;
    // O retrato traz o estado já progredido (idade +1 e aptidões atuais).
    expect(snap.age).toBe(progressed.age);
    expect(snap.abilities.primary).toBe(progressed.abilities.primary);
    expect(snap.estimatedPotential).toBe(progressed.estimatedPotential);
  });

  it('aposentadoria não apaga os snapshots já registrados', () => {
    // Avança até haver aposentados; escolhe um com histórico de snapshots.
    let state = advance(createCampaign(5), 12);
    expect(state.retiredAthletes.length).toBeGreaterThan(0);
    const retiredWithHistory = state.retiredAthletes.find(
      (r) => snapshotsOf(state, r.athlete.id).length > 0,
    );
    expect(retiredWithHistory).toBeDefined();
    const id = retiredWithHistory!.athlete.id;
    const countBefore = snapshotsOf(state, id).length;

    // Mais temporadas não recriam nem apagam os retratos do aposentado.
    state = advance(state, 3);
    expect(snapshotsOf(state, id)).toHaveLength(countBefore);
  });

  it('save/load preserva todos os snapshots', () => {
    const played = advance(createCampaign(7), 4);
    expect(played.athleteSnapshots.length).toBeGreaterThan(0);
    const reloaded = saveAndLoad(played);
    expect(reloaded.athleteSnapshots).toEqual(played.athleteSnapshots);
  });

  it('duas campanhas com a mesma seed produzem snapshots equivalentes', () => {
    const a = advance(createCampaign(99), 4);
    const b = advance(createCampaign(99), 4);
    expect(a.athleteSnapshots).toEqual(b.athleteSnapshots);
  });

  it('o DTO de evolução não expõe nenhum atributo oculto', () => {
    const state = advance(createCampaign(3), 2);
    const json = JSON.stringify(state.athleteSnapshots);
    for (const hidden of ['truePotential', 'starFactor', 'maturation', 'longevity', 'ambition', 'hidden']) {
      expect(json).not.toContain(hidden);
    }
    // Sanidade: o retrato tem apenas campos visíveis.
    const snap = state.athleteSnapshots[0];
    expect(Object.keys(snap.visibleAttributes).sort()).toEqual([
      'condition',
      'consistency',
      'experience',
      'morale',
    ]);
    expect(snap).not.toHaveProperty('hidden');
  });

  it('registra treinador designado e diretriz de descanso no retrato do atleta', () => {
    let state = createCampaign(11);
    const athlete = state.world.athletes.find((a) => a.clubId === state.playerClubId)!;
    const freeId = state.world.coaches.find((c) => !c.clubId)!.id;
    state = mgmt.hireCoach(state, freeId);
    state = mgmt.assignCoach(state, athlete.id, freeId);
    state = mgmt.setParticipation(state, athlete.id, 'REST');

    const next = advance(state, 1);
    const snap = snapshotsOf(next, athlete.id)[0];
    expect(snap.coachId).toBe(freeId);
    expect(snap.directive).toBe('REST');
  });
});
