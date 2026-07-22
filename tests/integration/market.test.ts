import { describe, expect, it } from 'vitest';
import { AdvanceCampaignSeasonService } from '@/application/campaign/AdvanceCampaignSeasonService';
import { ClubManagementService } from '@/application/campaign/ClubManagementService';
import { createCampaign } from '@/application/campaign/createCampaign';
import type { CampaignState } from '@/domain/campaign/CampaignState';

const runner = new AdvanceCampaignSeasonService();
const mgmt = new ClubManagementService();

function playerClub(state: CampaignState) {
  return state.world.clubs.find((c) => c.id === state.playerClubId)!;
}

/** Verifica a consistência de clubes e contratos após uma operação de mercado. */
function assertConsistent(state: CampaignState): void {
  const clubById = new Map(state.world.clubs.map((c) => [c.id, c]));
  const athleteIds = new Set(state.world.athletes.map((a) => a.id));
  const coachIds = new Set(state.world.coaches.map((c) => c.id));

  for (const a of state.world.athletes) {
    if (a.clubId) expect(clubById.get(a.clubId)?.athleteIds).toContain(a.id);
  }
  for (const club of state.world.clubs) {
    for (const id of club.athleteIds) {
      const a = state.world.athletes.find((x) => x.id === id);
      expect(a?.clubId).toBe(club.id);
    }
  }
  for (const c of state.world.contracts) {
    expect(c.seasonsRemaining).toBeGreaterThan(0);
    expect((c.party === 'ATHLETE' ? athleteIds : coachIds).has(c.personId)).toBe(true);
  }
}

/** Torna um atleta agente livre num estado de teste (fora de clube e sem contrato). */
function makeFreeAgent(state: CampaignState, athleteId: string): CampaignState {
  return {
    ...state,
    world: {
      ...state.world,
      athletes: state.world.athletes.map((a) => (a.id === athleteId ? { ...a, clubId: undefined } : a)),
      clubs: state.world.clubs.map((c) => ({ ...c, athleteIds: c.athleteIds.filter((id) => id !== athleteId) })),
      contracts: state.world.contracts.filter((c) => !(c.party === 'ATHLETE' && c.personId === athleteId)),
    },
  };
}

describe('mercado integrado à campanha (IA)', () => {
  it('produz movimentações de IA e mantém clubes/contratos consistentes por 10 temporadas', () => {
    let state = createCampaign(2024);
    assertConsistent(state);

    let athleteMoves = 0;
    let coachMoves = 0;
    for (let i = 0; i < 10; i++) {
      const clubBefore = new Map(state.world.athletes.map((a) => [a.id, a.clubId]));
      const coachClubBefore = new Map(state.world.coaches.map((c) => [c.id, c.clubId]));
      state = runner.execute(state);
      assertConsistent(state);

      for (const a of state.world.athletes) {
        if (clubBefore.has(a.id) && clubBefore.get(a.id) !== a.clubId) athleteMoves++;
      }
      for (const c of state.world.coaches) {
        if (coachClubBefore.has(c.id) && coachClubBefore.get(c.id) !== c.clubId) coachMoves++;
      }
    }

    // A IA movimentou o mercado de atletas e ocupou vagas de treinador.
    expect(athleteMoves).toBeGreaterThan(0);
    expect(coachMoves).toBeGreaterThan(0);
  });

  it('a IA publica anúncios de transferência reais para o jogador negociar', () => {
    const state = runner.execute(createCampaign(2024));
    expect(state.transferListings.length).toBeGreaterThan(0);
    for (const listing of state.transferListings) {
      // Anúncio de outro clube, referente a um atleta existente daquele clube.
      expect(listing.clubId).not.toBe(state.playerClubId);
      expect(listing.askingFee).toBeGreaterThanOrEqual(0);
      const athlete = state.world.athletes.find((a) => a.id === listing.athleteId);
      expect(athlete?.clubId).toBe(listing.clubId);
    }
  });
});

describe('contratos de treinador (negociação)', () => {
  function withHiredCoach(seed = 7): { state: CampaignState; coachId: string } {
    let state = createCampaign(seed);
    const coachId = state.world.coaches.find((c) => !c.clubId)!.id;
    state = mgmt.hireCoach(state, coachId);
    return { state, coachId };
  }

  it('renovação aceita atualiza o contrato e cobra o bônus (sem taxa arbitrária)', () => {
    const { state, coachId } = withHiredCoach();
    const preview = mgmt.previewCoachRenewal(state, coachId);
    const before = playerClub(state).financialReserve;

    const next = mgmt.renewCoach(state, coachId, { salary: preview.expectedSalary, seasons: 4 });
    const contract = next.world.contracts.find((c) => c.party === 'STAFF' && c.personId === coachId)!;
    expect(contract.salary).toBe(preview.expectedSalary);
    expect(contract.seasonsRemaining).toBe(4);
    // Único custo: o bônus de assinatura (nada de taxa só por renovar).
    expect(playerClub(next).financialReserve).toBe(before - preview.signingBonus);
    const ledger = next.financialHistory.find((l) => l.clubId === next.playerClubId)!;
    expect(ledger.transactions.some((t) => t.category === 'SIGNING_BONUS')).toBe(true);
  });

  it('renovação recusada (proposta muito baixa) é rejeitada', () => {
    const { state, coachId } = withHiredCoach();
    const preview = mgmt.previewCoachRenewal(state, coachId);
    expect(() =>
      mgmt.renewCoach(state, coachId, { salary: Math.round(preview.expectedSalary * 0.4), seasons: 3 }),
    ).toThrow();
  });

  it('renovação pouco abaixo gera contraproposta (recusa com sugestão)', () => {
    const { state, coachId } = withHiredCoach();
    const preview = mgmt.previewCoachRenewal(state, coachId);
    expect(() =>
      mgmt.renewCoach(state, coachId, { salary: Math.round(preview.expectedSalary * 0.9), seasons: 3 }),
    ).toThrow(/contraproposta/i);
  });

  it('demissão antecipada (durante o contrato) gera multa de rescisão no extrato', () => {
    const { state, coachId } = withHiredCoach();
    const contract = state.world.contracts.find((c) => c.party === 'STAFF' && c.personId === coachId)!;
    const before = playerClub(state).financialReserve;

    const next = mgmt.fireCoach(state, coachId);
    const penalty = Math.round(contract.salary * contract.seasonsRemaining * 0.5);
    expect(penalty).toBeGreaterThan(0);
    expect(playerClub(next).financialReserve).toBe(before - penalty);
    const ledger = next.financialHistory.find((l) => l.clubId === next.playerClubId)!;
    expect(ledger.transactions.some((t) => t.category === 'RELEASE_PENALTY' && t.amount === -penalty)).toBe(true);
  });

  it('demissão ao fim do contrato (0 temporada restante) não gera multa', () => {
    const hired = withHiredCoach();
    const coachId = hired.coachId;
    // Contrato encerrado: zera as temporadas restantes.
    const state: CampaignState = {
      ...hired.state,
      world: {
        ...hired.state.world,
        contracts: hired.state.world.contracts.map((c) =>
          c.party === 'STAFF' && c.personId === coachId ? { ...c, seasonsRemaining: 0 } : c,
        ),
      },
    };
    const before = playerClub(state).financialReserve;

    const next = mgmt.fireCoach(state, coachId);
    expect(playerClub(next).financialReserve).toBe(before); // sem multa
    const ledger = next.financialHistory.find((l) => l.clubId === next.playerClubId);
    expect(ledger?.transactions.some((t) => t.category === 'RELEASE_PENALTY')).not.toBe(true);
    expect(next.world.coaches.find((c) => c.id === coachId)!.clubId).toBeUndefined();
  });
});

describe('mercado de atletas (jogador)', () => {
  it('contrata um agente livre com proposta aceita, mantendo a consistência', () => {
    const base = createCampaign(7);
    // Cria um agente livre a partir de um atleta de outro clube.
    const target = base.world.athletes.find((a) => a.clubId && a.clubId !== base.playerClubId)!;
    const state = makeFreeAgent(base, target.id);

    const preview = mgmt.previewAthleteSigning(state, target.id);
    const next = mgmt.signFreeAgent(state, target.id, { salary: preview.expectedSalary, seasons: 3 });

    expect(next.world.athletes.find((a) => a.id === target.id)!.clubId).toBe(next.playerClubId);
    expect(playerClub(next).athleteIds).toContain(target.id);
    expect(next.world.contracts.some((c) => c.party === 'ATHLETE' && c.personId === target.id && c.clubId === next.playerClubId)).toBe(true);
    const ledger = next.financialHistory.find((l) => l.clubId === next.playerClubId)!;
    expect(ledger.transactions.some((t) => t.category === 'SIGNING_BONUS')).toBe(true);
    assertConsistent(next);
  });

  it('compra um atleta anunciado: paga a taxa ao vendedor e move o atleta', () => {
    const base = createCampaign(7);
    const seller = base.world.clubs.find((c) => c.id !== base.playerClubId && c.athleteIds.length > 0)!;
    const target = base.world.athletes.find((a) => a.clubId === seller.id)!;
    const askingFee = 40_000;
    const state: CampaignState = {
      ...base,
      transferListings: [{ athleteId: target.id, clubId: seller.id, askingFee }],
    };
    const sellerBefore = seller.financialReserve;
    const playerBefore = playerClub(state).financialReserve;
    const preview = mgmt.previewAthleteSigning(state, target.id);
    expect(preview.transferFee).toBe(askingFee);

    const next = mgmt.buyListedAthlete(state, target.id, { salary: preview.expectedSalary, seasons: 3 });

    expect(next.world.athletes.find((a) => a.id === target.id)!.clubId).toBe(next.playerClubId);
    expect(next.world.clubs.find((c) => c.id === seller.id)!.athleteIds).not.toContain(target.id);
    // Taxa: sai do jogador, entra no vendedor.
    expect(next.world.clubs.find((c) => c.id === seller.id)!.financialReserve).toBe(sellerBefore + askingFee);
    expect(playerClub(next).financialReserve).toBe(playerBefore - askingFee - preview.signingBonus);
    expect(next.transferListings.some((l) => l.athleteId === target.id)).toBe(false);
    assertConsistent(next);
  });

  it('lista e retira um atleta do próprio clube do mercado', () => {
    const base = createCampaign(7);
    const mine = base.world.athletes.find((a) => a.clubId === base.playerClubId)!;
    const listed = mgmt.listAthleteForTransfer(base, mine.id);
    expect(listed.transferListings.some((l) => l.athleteId === mine.id && l.askingFee > 0)).toBe(true);
    const unlisted = mgmt.unlistAthlete(listed, mine.id);
    expect(unlisted.transferListings.some((l) => l.athleteId === mine.id)).toBe(false);
  });

  it('libera um atleta do clube, tornando-o agente livre', () => {
    const base = createCampaign(7);
    const mine = base.world.athletes.find((a) => a.clubId === base.playerClubId)!;
    const next = mgmt.releaseAthlete(base, mine.id);
    expect(next.world.athletes.find((a) => a.id === mine.id)!.clubId).toBeUndefined();
    expect(next.world.contracts.some((c) => c.party === 'ATHLETE' && c.personId === mine.id)).toBe(false);
    assertConsistent(next);
  });
});
